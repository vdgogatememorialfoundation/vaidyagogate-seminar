// Seminar Registration Audience / Eligibility Policy
// Allows Admin to restrict or open any event for:
//  - Registered & Checked In (attended)
//  - Registered & Paid (did not attend)
//  - Open to Public / Other People (or combine both!)

function defaultPolicy() {
    return {
        sourceSeminarIds: [],
        allowCheckedIn: true,
        allowPaidNotAttended: true,
        allowPublic: true,
        customNote: ''
    };
}

function parsePolicy(raw) {
    if (!raw) return defaultPolicy();
    try {
        const p = typeof raw === 'string' ? JSON.parse(raw) : raw;
        return {
            sourceSeminarIds: Array.isArray(p.sourceSeminarIds)
                ? p.sourceSeminarIds.map((x) => parseInt(x, 10)).filter((n) => Number.isInteger(n) && n > 0)
                : [],
            allowCheckedIn: p.allowCheckedIn !== false,
            allowPaidNotAttended: p.allowPaidNotAttended !== false,
            allowPublic: p.allowPublic !== false,
            customNote: String(p.customNote || '').trim()
        };
    } catch {
        return defaultPolicy();
    }
}

function registerSeminarEligibilityRoutes(app, db) {
    // Ensure column exists
    db.run(`ALTER TABLE seminars ADD COLUMN IF NOT EXISTS eligibility_policy_json TEXT`, [], () => {});

    // GET policy for a seminar
    app.get('/api/admin/seminars/:id/eligibility', (req, res) => {
        const sid = parseInt(req.params.id, 10);
        if (!Number.isInteger(sid)) return res.status(400).json({ error: 'Invalid seminar id' });
        db.get(`SELECT id, title, eligibility_policy_json FROM seminars WHERE id = ?`, [sid], (err, row) => {
            if (err) return res.status(500).json({ error: err.message });
            if (!row) return res.status(404).json({ error: 'Seminar not found' });
            res.json({ ok: true, seminarId: row.id, title: row.title, policy: parsePolicy(row.eligibility_policy_json) });
        });
    });

    // POST save policy for a seminar
    app.post('/api/admin/seminars/:id/eligibility', (req, res) => {
        const sid = parseInt(req.params.id, 10);
        if (!Number.isInteger(sid)) return res.status(400).json({ error: 'Invalid seminar id' });
        const policy = parsePolicy(req.body && req.body.policy ? req.body.policy : req.body);
        const json = JSON.stringify(policy);
        db.run(`UPDATE seminars SET eligibility_policy_json = ? WHERE id = ?`, [json, sid], function (err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ ok: true, seminarId: sid, policy });
        });
    });

    // Check doctor eligibility for a seminar
    app.get('/api/doctor/seminars/:id/eligibility', (req, res) => {
        const sid = parseInt(req.params.id, 10);
        const uid = parseInt(req.query.userId || req.query.uid, 10);
        if (!Number.isInteger(sid)) return res.status(400).json({ error: 'Invalid seminar id' });

        db.get(`SELECT id, title, eligibility_policy_json FROM seminars WHERE id = ?`, [sid], (err, sem) => {
            if (err) return res.status(500).json({ error: err.message });
            if (!sem) return res.status(404).json({ error: 'Seminar not found' });
            const policy = parsePolicy(sem.eligibility_policy_json);

            // If open to public and no restriction needed
            if (policy.allowPublic) {
                return res.json({
                    eligible: true,
                    matchedGroup: 'public',
                    reason: 'Open for registration to all eligible participants.',
                    policy
                });
            }

            if (!Number.isInteger(uid) || uid <= 0) {
                return res.json({
                    eligible: false,
                    matchedGroup: null,
                    reason: 'Sign in required to verify seminar participant eligibility.',
                    policy
                });
            }

            const srcIds = policy.sourceSeminarIds.length > 0 ? policy.sourceSeminarIds : [];
            const sql = srcIds.length > 0
                ? `SELECT r.id, r.seminar_id, r.status,
                          EXISTS(SELECT 1 FROM orders o WHERE o.registration_id = r.id AND LOWER(COALESCE(o.status,'')) IN ('success','paid','captured','completed')) AS is_paid,
                          EXISTS(SELECT 1 FROM tickets t JOIN orders o2 ON o2.id = t.order_id WHERE o2.registration_id = r.id AND (COALESCE(t.is_scanned, 0) = 1)) AS is_checked_in
                   FROM registrations r
                   WHERE r.user_id = ? AND r.seminar_id IN (${srcIds.map(() => '?').join(',')})
                     AND LOWER(COALESCE(r.status,'')) NOT IN ('cancelled','rejected','expired','refunded','withdrawn')`
                : `SELECT r.id, r.seminar_id, r.status,
                          EXISTS(SELECT 1 FROM orders o WHERE o.registration_id = r.id AND LOWER(COALESCE(o.status,'')) IN ('success','paid','captured','completed')) AS is_paid,
                          EXISTS(SELECT 1 FROM tickets t JOIN orders o2 ON o2.id = t.order_id WHERE o2.registration_id = r.id AND (COALESCE(t.is_scanned, 0) = 1)) AS is_checked_in
                   FROM registrations r
                   WHERE r.user_id = ? AND r.seminar_id != ?
                     AND LOWER(COALESCE(r.status,'')) NOT IN ('cancelled','rejected','expired','refunded','withdrawn')`;

            const params = srcIds.length > 0 ? [uid, ...srcIds] : [uid, sid];
            db.all(sql, params, (e2, rows) => {
                if (e2) return res.status(500).json({ error: e2.message });
                const list = Array.isArray(rows) ? rows : [];
                let checkedIn = false;
                let paidNotAttended = false;

                for (const r of list) {
                    const st = String(r.status || '').toLowerCase();
                    const attended = Boolean(r.is_checked_in) || ['checked_in', 'attended', 'certificate_issued', 'completed'].includes(st);
                    const paid = Boolean(r.is_paid) || ['paid', 'confirmed', 'approved', 'e_ticket_issued', 'ticket_issued', 'checked_in', 'attended', 'certificate_issued'].includes(st);
                    if (attended) checkedIn = true;
                    else if (paid) paidNotAttended = true;
                }

                if (policy.allowCheckedIn && checkedIn) {
                    return res.json({ eligible: true, matchedGroup: 'checked_in', reason: 'Eligible as a registered & checked-in seminar participant.', policy });
                }
                if (policy.allowPaidNotAttended && paidNotAttended) {
                    return res.json({ eligible: true, matchedGroup: 'paid_not_attended', reason: 'Eligible as a registered & paid seminar participant.', policy });
                }

                const allowedLabels = [];
                if (policy.allowCheckedIn) allowedLabels.push('Registered & Checked-In participants');
                if (policy.allowPaidNotAttended) allowedLabels.push('Registered & Paid (Non-Attended) participants');
                return res.json({
                    eligible: false,
                    matchedGroup: null,
                    reason: policy.customNote || ('This event is restricted to: ' + (allowedLabels.join(' or ') || 'invited participants') + '.'),
                    policy
                });
            });
        });
    });
}

function evaluateEligibility(db, uid, sid, cb) {
    db.get(`SELECT id, title, eligibility_policy_json FROM seminars WHERE id = ?`, [sid], (err, sem) => {
        if (err) return cb(err);
        if (!sem) return cb(null, { eligible: true, matchedGroup: 'unknown_seminar' });
        const policy = parsePolicy(sem.eligibility_policy_json);
        if (policy.allowPublic) return cb(null, { eligible: true, matchedGroup: 'public', policy });
        if (!Number.isInteger(uid) || uid <= 0) {
            return cb(null, { eligible: false, reason: 'Sign in required to verify seminar participant eligibility.', policy });
        }
        const srcIds = policy.sourceSeminarIds.length > 0 ? policy.sourceSeminarIds : [];
        const base = `SELECT r.id, r.seminar_id, r.status,
                  EXISTS(SELECT 1 FROM orders o WHERE o.registration_id = r.id AND LOWER(COALESCE(o.status,'')) IN ('success','paid','captured','completed')) AS is_paid,
                  EXISTS(SELECT 1 FROM tickets t JOIN orders o2 ON o2.id = t.order_id WHERE o2.registration_id = r.id AND (COALESCE(t.is_scanned, 0) = 1)) AS is_checked_in
             FROM registrations r
            WHERE r.user_id = ? AND `;
        const sql = srcIds.length > 0
            ? base + `r.seminar_id IN (${srcIds.map(() => '?').join(',')}) AND LOWER(COALESCE(r.status,'')) NOT IN ('cancelled','rejected','expired','refunded','withdrawn')`
            : base + `r.seminar_id != ? AND LOWER(COALESCE(r.status,'')) NOT IN ('cancelled','rejected','expired','refunded','withdrawn')`;
        const params = srcIds.length > 0 ? [uid, ...srcIds] : [uid, sid];
        db.all(sql, params, (e2, rows) => {
            if (e2) return cb(e2);
            let checkedIn = false;
            let paidNotAttended = false;
            for (const r of rows || []) {
                const st = String(r.status || '').toLowerCase();
                const attended = Boolean(r.is_checked_in) || ['checked_in', 'attended', 'certificate_issued', 'completed'].includes(st);
                const paid = Boolean(r.is_paid) || ['paid', 'confirmed', 'approved', 'e_ticket_issued', 'ticket_issued', 'checked_in', 'attended', 'certificate_issued'].includes(st);
                if (attended) checkedIn = true;
                else if (paid) paidNotAttended = true;
            }
            if (policy.allowCheckedIn && checkedIn) return cb(null, { eligible: true, matchedGroup: 'checked_in', policy });
            if (policy.allowPaidNotAttended && paidNotAttended) return cb(null, { eligible: true, matchedGroup: 'paid_not_attended', policy });
            const labels = [];
            if (policy.allowCheckedIn) labels.push('Registered & Checked-In participants');
            if (policy.allowPaidNotAttended) labels.push('Registered & Paid (did not attend) participants');
            cb(null, {
                eligible: false,
                reason: policy.customNote || ('This event is open only to: ' + (labels.join(' or ') || 'invited participants') + ' of the previous seminar.'),
                policy
            });
        });
    });
}

module.exports = { registerSeminarEligibilityRoutes, parsePolicy, evaluateEligibility };
