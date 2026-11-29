/**
 * Unified Google Sign-In & VGMF Single Sign-In (SSO) handler for Seminar & Autism portals.
 * Uses https://vaidyagogate.org as the central Google OAuth & .vaidyagogate.org SSO hub.
 */
const crypto = require('crypto');

const SSO_HUB = (process.env.VGMF_SSO_HUB || 'https://vaidyagogate.org').replace(/\/$/, '');
const SSO_SECRET = (process.env.VGMF_SSO_SECRET || 'vgmf_sso_2026_vaidyagogate_unified_key_9f4c2a1e').trim();

function verifySsoToken(token, expectedPortal) {
    if (!token || typeof token !== 'string') return null;
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [body, sig] = parts;
    const expected = crypto.createHmac('sha256', SSO_SECRET).update(body).digest('base64url');
    const a = Buffer.from(sig);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    try {
        const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
        if (!parsed || typeof parsed.email !== 'string' || !parsed.email.includes('@')) return null;
        if (typeof parsed.exp !== 'number' || parsed.exp < Math.floor(Date.now() / 1000)) return null;
        if (expectedPortal && parsed.aud && parsed.aud !== expectedPortal) return null;
        return parsed;
    } catch (_) {
        return null;
    }
}

function safeReturnTo(raw, fallback) {
    const v = String(raw || '').trim();
    if (!v || !v.startsWith('/') || v.startsWith('//')) return fallback || '/';
    return v;
}

function generatePortalUserId() {
    const now = Date.now().toString().slice(-8);
    const rnd = Math.floor(1000 + Math.random() * 9000).toString();
    return now + rnd;
}

function mount(app, db, opts) {
    const portal = (opts && opts.portal) || 'seminar';

    // Redirect to Central VGMF Google / SSO Hub
    app.get(['/api/auth/google', '/api/auth/sso'], (req, res) => {
        const returnTo = safeReturnTo(req.query.returnTo || req.query.next, '/');
        const subPortal = String(req.query.subPortal || req.query.portal || 'doctor').trim().toLowerCase();
        const force = req.query.force === '1' ? '&force=1' : '';
        const mode = req.query.mode === 'silent' ? '&mode=silent' : '';
        const dest =
            SSO_HUB +
            '/api/auth/sso?portal=' + encodeURIComponent(portal) +
            '&returnTo=' + encodeURIComponent(returnTo) +
            '&subPortal=' + encodeURIComponent(subPortal) +
            force + mode;
        res.redirect(302, dest);
    });

    // Receive signed SSO token from vaidyagogate.org
    app.get('/api/auth/sso/callback', (req, res) => {
        const token = String(req.query.sso_token || '').trim();
        const returnTo = safeReturnTo(req.query.returnTo, '/');
        const subPortal = String(req.query.subPortal || 'doctor').trim().toLowerCase();
        const claims = verifySsoToken(token, portal);

        if (!claims) {
            return res.redirect(302, returnTo + (returnTo.includes('?') ? '&' : '?') + 'sso_error=expired');
        }

        const emailNorm = String(claims.email || '').trim().toLowerCase();
        const firstName = String(claims.firstName || (claims.name || '').split(' ')[0] || 'Member').trim().slice(0, 80);
        const lastName = String(claims.lastName || (claims.name || '').split(' ').slice(1).join(' ') || '').trim().slice(0, 80);
        const phone = String(claims.phone || '').trim().slice(0, 30);

        const finishWithRow = (row) => {
            if (!row) {
                return res.redirect(302, returnTo + (returnTo.includes('?') ? '&' : '?') + 'sso_error=account_failed');
            }
            if (Number(row.is_banned) === 1) {
                return res.redirect(302, returnTo + (returnTo.includes('?') ? '&' : '?') + 'sso_error=banned');
            }
            if (Number(row.is_disabled) === 1) {
                return res.redirect(302, returnTo + (returnTo.includes('?') ? '&' : '?') + 'sso_error=disabled');
            }

            // Update last_login_at & email_verified
            db.run(
                'UPDATE users SET last_login_at = CURRENT_TIMESTAMP, email_verified = 1 WHERE id = ?',
                [row.id],
                () => {}
            );

            const cleanUser = Object.assign({}, row);
            delete cleanUser.password;
            cleanUser.email_verified = 1;
            cleanUser.sso_provider = claims.provider || 'google';

            const role = String(cleanUser.role || '').toLowerCase();
            const userRole = String(cleanUser.user_role || '').toLowerCase();
            const isAdmin = role === 'admin' || role === 'co_admin' || userRole === 'admin' || userRole === 'co_admin';
            const isJudge = userRole === 'judge_user' || userRole === 'reviewer';
            const isScanner = userRole === 'scanner_portal_user' || userRole === 'scanner_dashboard_user';
            const isStaff = userRole === 'staff_user' || userRole === 'book_sales_staff' || userRole === 'desk_staff';
            const isSupport = userRole === 'support_agent';

            const keysToSet = [];
            if (subPortal === 'admin' && isAdmin) keysToSet.push('seminar_admin_user', 'admin_user');
            else if (subPortal === 'judge' && (isJudge || isAdmin)) keysToSet.push('seminar_judge_user');
            else if (subPortal === 'scanner' && (isScanner || isAdmin)) keysToSet.push('seminar_scanner_user');
            else if (subPortal === 'staff' && (isStaff || isAdmin)) keysToSet.push('seminar_staff_user');
            else if (subPortal === 'support' && (isSupport || isAdmin)) keysToSet.push('seminar_support_user');
            else {
                // Default doctor/attendee portal + set role-appropriate key too
                keysToSet.push('seminar_doctor_user');
                if (isAdmin) keysToSet.push('seminar_admin_user', 'admin_user');
                if (isStaff) keysToSet.push('seminar_staff_user');
            }

            const payloadJson = JSON.stringify(cleanUser).replace(/</g, '\\u003c');
            const keysJson = JSON.stringify(keysToSet);
            let finalReturnTo = returnTo;
            if (!finalReturnTo || finalReturnTo === '/' || finalReturnTo === '/index.html') {
                if (subPortal === 'admin' || isAdmin) finalReturnTo = '/admin';
                else if (subPortal === 'staff' || isStaff) finalReturnTo = '/staff';
                else if (subPortal === 'judge' || isJudge) finalReturnTo = '/judge';
                else if (subPortal === 'scanner' || isScanner) finalReturnTo = '/scanner';
                else if (subPortal === 'support' || isSupport) finalReturnTo = '/support';
                else finalReturnTo = '/doctor';
            }
            const targetUrl = JSON.stringify(finalReturnTo);

            res.setHeader('Content-Type', 'text/html; charset=utf-8');
            res.setHeader('Cache-Control', 'no-store');
            res.send(
                '<!doctype html><html><head><meta charset="utf-8"><title>Signing in…</title></head>' +
                '<body style="font-family:system-ui,sans-serif;display:flex;align-items:center;justify-content:center;min-height:100vh;color:#4a1c1c;background:#faf7f4;">' +
                '<div style="text-align:center"><p style="font-size:15px;font-weight:600;">Completing VGMF Single Sign-In…</p></div>' +
                '<script>' +
                'try{' +
                'var u=' + payloadJson + ';' +
                'var ks=' + keysJson + ';' +
                'for(var i=0;i<ks.length;i++){localStorage.setItem(ks[i],JSON.stringify(u));}' +
                'localStorage.setItem("vgmf_sso_email",u.email||"");' +
                '}catch(e){}' +
                'window.location.replace(' + targetUrl + ');' +
                '</script></body></html>'
            );
        };

        db.get(
            'SELECT * FROM users WHERE LOWER(TRIM(email)) = LOWER(TRIM(?)) ORDER BY id ASC LIMIT 1',
            [emailNorm],
            (err, existing) => {
                if (err) {
                    console.error('[vgmf-sso] lookup error:', err.message);
                    return res.redirect(302, returnTo + (returnTo.includes('?') ? '&' : '?') + 'sso_error=db');
                }
                if (existing) {
                    return finishWithRow(existing);
                }

                // Auto-provision verified account from Google / VGMF SSO
                const uidStr = generatePortalUserId();
                const randPass = crypto.randomBytes(20).toString('hex');
                db.run(
                    'INSERT INTO users (user_id_string, first_name, last_name, email, phone, password, role, user_role, email_verified, is_disabled) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 0)',
                    [uidStr, firstName, lastName, emailNorm, phone || '', randPass, 'doctor', 'doctor'],
                    (insErr) => {
                        if (insErr) {
                            console.error('[vgmf-sso] insert error:', insErr.message);
                            return res.redirect(302, returnTo + (returnTo.includes('?') ? '&' : '?') + 'sso_error=create_failed');
                        }
                        db.get(
                            'SELECT * FROM users WHERE LOWER(TRIM(email)) = LOWER(TRIM(?)) ORDER BY id DESC LIMIT 1',
                            [emailNorm],
                            (e2, created) => {
                                if (e2 || !created) {
                                    return res.redirect(302, returnTo + (returnTo.includes('?') ? '&' : '?') + 'sso_error=create_failed');
                                }
                                // Push newly synced account to VGMF ingest in background
                                try {
                                    const ingest = require('./vgmf-ingest');
                                    if (ingest && typeof ingest.pushNow === 'function') ingest.pushNow();
                                } catch (_) {}
                                finishWithRow(created);
                            }
                        );
                    }
                );
            }
        );
    });
}

module.exports = { mount, verifySsoToken };
