/**
 * VGMF Google Sign-In & Single Sign-In (SSO) client widget v3 for Seminar & Autism portals.
 * - Injects a single "Continue with Google / VGMF SSO" button per login/signup form (strictly deduplicated).
 * - Uses MutationObserver so dynamically rendered modals (including Autism) always show it.
 * - Auto-detects an existing .vaidyagogate.org SSO session for 1-click Single Sign-In.
 */
(function () {
    if (window.__vgmfSsoClientLoaded === 3) return;
    window.__vgmfSsoClientLoaded = 3;

    var SSO_HUB = 'https://vaidyagogate.org';
    var GOOGLE_SVG =
        '<svg viewBox="0 0 48 48" width="18" height="18" style="flex-shrink:0" aria-hidden="true">' +
        '<path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.9 6.1C12.5 13.6 17.8 9.5 24 9.5z"/>' +
        '<path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z"/>' +
        '<path fill="#FBBC05" d="M10.6 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.1C1 16.6 0 20.2 0 24s1 7.4 2.7 10.7l7.9-6.1z"/>' +
        '<path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.3-8.5 2.3-6.2 0-11.5-4.1-13.4-9.8l-7.9 6.1C6.6 42.6 14.6 48 24 48z"/>' +
        '</svg>';

    function detectSubPortal() {
        var p = (window.location.pathname || '/').toLowerCase();
        if (p.indexOf('admin') !== -1) return 'admin';
        if (p.indexOf('staff') !== -1) return 'staff';
        if (p.indexOf('judge') !== -1) return 'judge';
        if (p.indexOf('scanner') !== -1) return 'scanner';
        if (p.indexOf('support') !== -1) return 'support';
        return 'doctor';
    }

    function isLocallySignedIn(subPortal) {
        var map = {
            admin: ['seminar_admin_user', 'admin_user'],
            staff: ['seminar_staff_user'],
            judge: ['seminar_judge_user'],
            scanner: ['seminar_scanner_user'],
            support: ['seminar_support_user'],
            doctor: ['seminar_doctor_user']
        };
        var keys = map[subPortal] || ['seminar_doctor_user'];
        for (var i = 0; i < keys.length; i++) {
            try {
                var raw = localStorage.getItem(keys[i]);
                if (raw && JSON.parse(raw) && JSON.parse(raw).email) return true;
            } catch (_) {}
        }
        return false;
    }

    function buildSsoUrl(force) {
        var sub = detectSubPortal();
        var ret = window.location.pathname + window.location.search;
        return '/api/auth/google?subPortal=' + encodeURIComponent(sub) +
            '&returnTo=' + encodeURIComponent(ret || '/') +
            (force ? '&force=1' : '');
    }

    function createGoogleButton(label) {
        var wrap = document.createElement('div');
        wrap.className = 'vgmf-sso-btn-wrap';
        wrap.style.cssText = 'margin:10px 0 12px 0;width:100%;';

        var btn = document.createElement('a');
        btn.href = buildSsoUrl(false);
        btn.style.cssText =
            'display:flex;align-items:center;justify-content:center;gap:10px;width:100%;padding:11px 14px;' +
            'border-radius:10px;border:1.5px solid #cbd5e1;background:#ffffff;color:#111827;font-size:14px;' +
            'font-weight:600;text-decoration:none;box-sizing:border-box;cursor:pointer;box-shadow:0 1px 2px rgba(0,0,0,.05);';
        btn.onmouseenter = function () { btn.style.background = '#f8fafc'; };
        btn.onmouseleave = function () { btn.style.background = '#ffffff'; };
        btn.innerHTML = GOOGLE_SVG + '<span>' + (label || 'Continue with Google / VGMF SSO') + '</span>';

        var divider = document.createElement('div');
        divider.style.cssText = 'display:flex;align-items:center;gap:8px;margin-top:10px;color:#94a3b8;font-size:11px;text-transform:uppercase;letter-spacing:.06em;';
        divider.innerHTML = '<span style="flex:1;height:1px;background:#e2e8f0"></span><span>or use portal login</span><span style="flex:1;height:1px;background:#e2e8f0"></span>';

        wrap.appendChild(btn);
        wrap.appendChild(divider);
        return wrap;
    }

    function injectIntoLoginForms() {
        // Target ONLY concrete <form> elements so wrapper divs (#loginForm) and their inner <form> never duplicate!
        var formSelectors = [
            '#loginForm form',
            '#signupForm form',
            'form#doctor-login-form',
            'form#doctor-signup-form',
            'form#admin-login-form',
            'form#login-form',
            'form#staff-login-form',
            'form#judge-login-form',
            'form#scanner-login-form',
            'form[onsubmit*="handleLogin"]',
            'form[onsubmit*="handleSignup"]'
        ];
        var seen = [];
        formSelectors.forEach(function (sel) {
            document.querySelectorAll(sel).forEach(function (formEl) {
                if (seen.indexOf(formEl) !== -1) return;
                seen.push(formEl);
                // Remove any stray button on immediate parent wrapper
                if (formEl.parentElement) {
                    var stray = formEl.parentElement.querySelector(':scope > .vgmf-sso-btn-wrap');
                    if (stray) stray.remove();
                }
                var existing = formEl.querySelectorAll('.vgmf-sso-btn-wrap');
                if (existing.length > 1) {
                    for (var i = 1; i < existing.length; i++) existing[i].remove();
                    return;
                }
                if (existing.length === 1) return;
                formEl.insertBefore(createGoogleButton(), formEl.firstChild);
            });
        });
    }

    function showSsoErrorIfAny() {
        var params = new URLSearchParams(window.location.search);
        var err = params.get('sso_error');
        if (!err) return;
        var msgs = {
            expired: 'Single Sign-In expired. Please try again.',
            cancelled: 'Google sign-in was cancelled.',
            banned: 'This account has been suspended. Please contact the foundation office.',
            disabled: 'This account has been disabled.',
            unverified: 'Your Google email is not verified.'
        };
        var text = msgs[err] || 'Google / Single Sign-In could not be completed. Please try again.';
        var toast = document.createElement('div');
        toast.style.cssText =
            'position:fixed;top:16px;right:16px;z-index:99999;max-width:360px;background:#7f1d1d;color:#fff;' +
            'padding:12px 16px;border-radius:10px;font-size:13px;box-shadow:0 10px 25px rgba(0,0,0,.2);';
        toast.textContent = text;
        document.body.appendChild(toast);
        setTimeout(function () { toast.remove(); }, 6000);
    }

    function checkActiveSsoSession() {
        var sub = detectSubPortal();
        if (isLocallySignedIn(sub)) return;
        fetch(SSO_HUB + '/api/auth/sso/session', { credentials: 'include' })
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (data) {
                if (!data || !data.authenticated || !data.user || !data.user.email) return;
                if (document.getElementById('vgmf-sso-banner')) return;
                var bar = document.createElement('div');
                bar.id = 'vgmf-sso-banner';
                bar.style.cssText =
                    'position:fixed;bottom:16px;right:16px;z-index:99998;max-width:360px;background:#ffffff;' +
                    'border:1px solid #d1d5db;border-left:4px solid #7f1d1d;border-radius:12px;padding:12px 14px;' +
                    'box-shadow:0 12px 30px rgba(0,0,0,.16);font-family:system-ui,sans-serif;color:#111827;';
                bar.innerHTML =
                    '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px">' +
                    '<strong style="font-size:13px;color:#7f1d1d;">VGMF Single Sign-In Ready</strong>' +
                    '<button type="button" id="vgmf-sso-close" style="border:none;background:none;font-size:16px;cursor:pointer;color:#6b7280">&times;</button>' +
                    '</div>' +
                    '<p style="margin:0 0 10px 0;font-size:12px;color:#4b5563;">Continue as <strong>' +
                    String(data.user.email).replace(/</g, '&lt;') + '</strong> without entering a password.</p>' +
                    '<a href="' + buildSsoUrl(false) + '" style="display:flex;align-items:center;justify-content:center;gap:8px;background:#7f1d1d;color:#fff;' +
                    'text-decoration:none;padding:8px 12px;border-radius:8px;font-size:12px;font-weight:600;">' +
                    GOOGLE_SVG + '<span>Continue with Single Sign-In</span></a>';
                document.body.appendChild(bar);
                var closeBtn = document.getElementById('vgmf-sso-close');
                if (closeBtn) closeBtn.onclick = function () { bar.remove(); };
            })
            .catch(function () {});
    }

    function boot() {
        injectIntoLoginForms();
        showSsoErrorIfAny();
        checkActiveSsoSession();
        try {
            var obs = new MutationObserver(function () { injectIntoLoginForms(); });
            obs.observe(document.body, { childList: true, subtree: true });
        } catch (_) {}
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', boot);
    } else {
        boot();
    }
})();
