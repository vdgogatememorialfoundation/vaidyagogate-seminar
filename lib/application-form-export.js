'use strict';

/**
 * Download a seminar registration form as PDF or PNG:
 *   - filled: a submitted application (registrations.form_data) laid out on the seminar's form
 *   - blank: the seminar's configured form with empty answer boxes
 */

const { htmlToPdfBuffer, htmlToPngBuffer } = require('./certificate-pdf-server');
const { isOtpPlaceholderField } = require('./dynamic-fields');

function esc(v) {
    return String(v == null ? '' : v)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

function safeFilePart(v) {
    return String(v || '')
        .replace(/[^A-Za-z0-9_-]+/g, '_')
        .replace(/^_+|_+$/g, '')
        .slice(0, 60) || 'form';
}

function parseFormData(raw) {
    if (!raw) return {};
    if (typeof raw === 'object') return raw;
    try {
        const o = JSON.parse(raw);
        return o && typeof o === 'object' ? o : {};
    } catch (_) {
        return {};
    }
}

function fieldLabel(f) {
    return f.label || String(f.key || '').replace(/_/g, ' ');
}

function formatValue(f, raw) {
    const t = String(f.type || 'text').toLowerCase();
    if (raw === undefined || raw === null || raw === '') return '';
    if (t === 'checkbox' || t === 'boolean') {
        return raw === true || raw === 1 || raw === '1' || raw === 'on' || raw === 'true' ? 'Yes' : 'No';
    }
    if (t === 'select' && Array.isArray(f.options)) {
        const hit = f.options.find((o) => String(o.value != null ? o.value : o.label) === String(raw));
        if (hit && hit.label) return String(hit.label);
    }
    if (t === 'date') {
        const s = String(raw).slice(0, 10);
        const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s);
        if (m) return m[3] + '-' + m[2] + '-' + m[1];
    }
    return String(raw);
}

function printableFields(fields) {
    return (fields || []).filter(
        (f) => f && f.key && f.enabled !== false && !isOtpPlaceholderField(f) && String(f.type || '').toLowerCase() !== 'terms'
    );
}

function buildFormHtml(opts) {
    const { seminar, fields, formData, application, blank, branding, seminar_terms } = opts;
    const org = (branding && branding.name) || 'Vaidya Gogate Memorial Foundation';
    const logo = branding && branding.logoUrl ? '<img src="' + esc(branding.logoUrl) + '" alt="" style="height:52px;">' : '';
    const title = (seminar && seminar.title) || 'Seminar';
    const seminarTerms = String(seminar_terms || (seminar && seminar.terms_conditions) || '').trim();
    const seminarTermsHtml = seminarTerms ? esc(seminarTerms).replace(/\r?\n/g, '<br>') : '<span class="muted">No additional seminar terms and conditions provided.</span>';
    const rows = printableFields(fields)
        .map((f) => {
            const t = String(f.type || 'text').toLowerCase();
            let val = '';
            if (!blank) {
                if (f.key === 'certificate') {
                    val = formData.certificate_path || formData.certificate ? 'Uploaded' : '';
                } else {
                    val = formatValue(f, formData[f.key]);
                }
            }
            const tall = t === 'textarea' || f.key === 'address';
            const box =
                '<div class="ans' +
                (tall ? ' tall' : '') +
                '">' +
                (val ? esc(val) : blank ? '' : '<span class="muted">—</span>') +
                '</div>';
            return (
                '<div class="row">' +
                '<div class="lab">' +
                esc(fieldLabel(f)) +
                (f.required ? ' <span class="req">*</span>' : '') +
                '</div>' +
                box +
                '</div>'
            );
        })
        .join('');
    const meta = blank
        ? '<div class="meta"><span>Application No.: <span class="line"></span></span><span>Date: <span class="line short"></span></span></div>'
        : '<div class="meta">' +
          '<span><b>Application No.:</b> ' +
          esc(application.application_no || application.id) +
          '</span>' +
          '<span><b>Status:</b> ' +
          esc(String(application.status || '').replace(/_/g, ' ')) +
          '</span>' +
          (application.created_at ? '<span><b>Submitted:</b> ' + esc(String(application.created_at).slice(0, 19).replace('T', ' ')) + '</span>' : '') +
          '</div>';
    const sign = blank
        ? '<div class="sign"><div>Signature of applicant: <span class="line"></span></div><div>Date: <span class="line short"></span></div></div>'
        : '';
    return (
        '<!doctype html><html><head><meta charset="utf-8"><title>' +
        esc(title) +
        ' — Registration form</title><style>' +
        '@page{size:A4 portrait;margin:14mm 12mm;}' +
        'body{font-family:Arial,Helvetica,sans-serif;color:#0f172a;margin:0;padding:24px;background:#fff;}' +
        '.head{display:flex;align-items:center;gap:14px;border-bottom:2px solid #0f766e;padding-bottom:10px;margin-bottom:12px;}' +
        '.head h1{font-size:18px;margin:0;color:#0f766e;}.head h2{font-size:14px;margin:2px 0 0;font-weight:600;color:#334155;}' +
        '.org{font-size:12px;color:#64748b;}' +
        '.meta{display:flex;flex-wrap:wrap;gap:18px;font-size:12px;color:#334155;margin-bottom:14px;}' +
        '.row{display:grid;grid-template-columns:34% 66%;border:1px solid #cbd5e1;border-top:none;font-size:12.5px;page-break-inside:avoid;}' +
        '.row:first-of-type{border-top:1px solid #cbd5e1;}' +
        '.lab{padding:8px 10px;background:#f1f5f9;font-weight:600;border-right:1px solid #cbd5e1;}' +
        '.ans{padding:8px 10px;min-height:16px;white-space:pre-wrap;word-break:break-word;}.ans.tall{min-height:44px;}' +
        '.req{color:#dc2626;}.muted{color:#94a3b8;}' +
        '.line{display:inline-block;border-bottom:1px solid #334155;width:180px;height:12px;vertical-align:bottom;}.line.short{width:100px;}' +
        '.sign{display:flex;justify-content:space-between;gap:20px;margin-top:34px;font-size:12px;}' +
        '.foot{margin-top:18px;font-size:10.5px;color:#64748b;text-align:center;}' +
        '.terms-section{margin-top:24px;page-break-inside:auto;}' +
        '.terms-section h2{font-size:15px;color:#0f766e;border-bottom:1px solid #cbd5e1;padding-bottom:6px;}' +
        '.terms-content{font-size:11.5px;line-height:1.55;white-space:normal;word-break:break-word;}' +
        '</style></head><body>' +
        '<div class="head">' +
        logo +
        '<div><div class="org">' +
        esc(org) +
        '</div><h1>' +
        esc(title) +
        '</h1><h2>' +
        (blank ? 'Registration form' : 'Submitted application') +
        '</h2></div></div>' +
        meta +
        '<div class="grid">' +
        rows +
        '</div>' +
        sign +
        '<div class="foot">' +
        esc(org) +
        (blank ? ' · Fill in block letters. Fields marked * are mandatory.' : ' · Generated ' + new Date().toISOString().slice(0, 10)) +
        '</div>' +
        '<section class="terms-section"><h2>Terms &amp; Conditions</h2><div class="terms-content">' + seminarTermsHtml + '</div></section><!-- VGMF_FULL_SEMINAR_TERMS --></body></html>'
    );
}

function sendRendered(res, html, format, baseName) {
    const asImage = String(format || '').toLowerCase() === 'png' || String(format || '').toLowerCase() === 'image';
    const render = asImage ? htmlToPngBuffer(html, { width: 900 }) : htmlToPdfBuffer(html, { landscape: false });
    render
        .then((buf) => {
            res.setHeader('Content-Type', asImage ? 'image/png' : 'application/pdf');
            res.setHeader('Content-Disposition', 'attachment; filename="' + baseName + (asImage ? '.png' : '.pdf') + '"');
            res.setHeader('Cache-Control', 'no-store');
            res.end(buf);
        })
        .catch((err) => {
            res.status(500).json({ error: 'Could not render form: ' + (err && err.message ? err.message : err) });
        });
}

/**
 * deps: { db, requireAdminActor, loadRegistrationFormConfig, loadSiteBranding? }
 * loadRegistrationFormConfig(seminarId, cb(err, { fields }))
 */
function registerApplicationFormExportRoutes(app, deps) {
    const { db, requireAdminActor, loadRegistrationFormConfig } = deps;
    const branding = () =>
        new Promise((resolve) => {
            if (typeof deps.loadSiteBranding !== 'function') return resolve(null);
            try {
                deps.loadSiteBranding((err, b) => resolve(err ? null : b));
            } catch (_) {
                resolve(null);
            }
        });

    // Blank form for a seminar: /api/admin/seminars/:id/form-export?format=pdf|png
    app.get('/api/admin/seminars/:id/form-export', (req, res) => {
        requireAdminActor(req, res, () => {
            const sid = parseInt(req.params.id, 10);
            if (!Number.isInteger(sid)) return res.status(400).json({ error: 'Invalid seminar id' });
            db.get(`SELECT id, title FROM seminars WHERE id = ?`, [sid], (err, seminar) => {
                if (err) return res.status(500).json({ error: err.message });
                if (!seminar) return res.status(404).json({ error: 'Seminar not found' });
                loadRegistrationFormConfig(sid, (eCfg, cfg) => {
                    if (eCfg) return res.status(500).json({ error: eCfg.message });
                    branding().then((b) => {
                        const html = buildFormHtml({ seminar, fields: (cfg && cfg.fields) || [], formData: {}, blank: true, branding: b });
                        sendRendered(res, html, req.query.format, 'Registration_form_' + safeFilePart(seminar.title));
                    });
                });
            });
        });
    });

    // Filled application: /api/admin/applications/:id/form-export?format=pdf|png
    app.get('/api/admin/applications/:id/form-export', (req, res) => {
        requireAdminActor(req, res, () => {
            const rid = parseInt(req.params.id, 10);
            if (!Number.isInteger(rid)) return res.status(400).json({ error: 'Invalid application id' });
            db.get(
                `SELECT r.id, r.application_no, r.status, r.form_data, r.created_at, r.seminar_id,
                        u.first_name, u.middle_name, u.last_name, u.email, u.phone,
                        s.title AS seminar_title, s.terms_conditions AS seminar_terms
                 FROM registrations r
                 LEFT JOIN users u ON u.id = r.user_id
                 LEFT JOIN seminars s ON s.id = r.seminar_id
                 WHERE r.id = ?`,
                [rid],
                (err, row) => {
                    if (err) return res.status(500).json({ error: err.message });
                    if (!row) return res.status(404).json({ error: 'Application not found' });
                    const fd = parseFormData(row.form_data);
                    const merged = {
                        fname: row.first_name,
                        mname: row.middle_name,
                        lname: row.last_name,
                        email: row.email,
                        phone: row.phone,
                        ...fd
                    };
                    loadRegistrationFormConfig(row.seminar_id, (eCfg, cfg) => {
                        if (eCfg) return res.status(500).json({ error: eCfg.message });
                        branding().then((b) => {
                            const html = buildFormHtml({
                                seminar: { id: row.seminar_id, title: row.seminar_title, terms_conditions: row.seminar_terms },
                                seminar_terms: row.seminar_terms,
                                fields: (cfg && cfg.fields) || [],
                                formData: merged,
                                application: row,
                                blank: false,
                                branding: b
                            });
                            sendRendered(res, html, req.query.format, 'Application_' + safeFilePart(row.application_no || row.id));
                        });
                    });
                }
            );
        });
    });

    // Doctor-owned filled Registration Form PDF (Executive Design + QR Code + Barcode + Structured Tables)
    app.get('/api/doctor/applications/:id/form-export', (req, res) => {
        const rid = parseInt(req.params.id, 10);
        const uid = parseInt(req.query.userId || req.query.uid, 10);
        if (!Number.isInteger(rid) || !Number.isInteger(uid)) {
            return res.status(400).json({ error: 'Valid application id and userId required' });
        }
        const QRCode = require('qrcode');

        // Clean pure-SVG Code39 Barcode generator for Application Number
        const CODE39 = {
            '0':'nnnwwnwnn','1':'wnnwnnnnw','2':'nnwwnnnnw','3':'wnwwnnnnn','4':'nnnwwnnnw',
            '5':'wnnwwnnnn','6':'nnwwwnnnn','7':'nnnwnnwnw','8':'wnnwnnwnn','9':'nnwwnnwnn',
            'A':'wnnnnwnnw','B':'nnwnnwnnw','C':'wnwnnwnnn','D':'nnnnwwnnw','E':'wnnnwwnnn',
            'F':'nnwnwwnnn','G':'nnnnnwwnw','H':'wnnnnwwnn','I':'nnwnnwwnn','J':'nnnnwwwnn',
            'K':'wnnnnnnww','L':'nnwnnnnww','M':'wnwnnnnwn','N':'nnnnwnnww','O':'wnnnwnnwn',
            'P':'nnwnwnnwn','Q':'nnnnnnwww','R':'wnnnnnwwn','S':'nnwnnnwwn','T':'nnnnwnwwn',
            'U':'wwnnnnnnw','V':'nwwnnnnnw','W':'wwwnnnnnn','X':'nwnnwnnnw','Y':'wwnnwnnnn',
            'Z':'nwwnwnnnn','-':'nwnnnnwnw','.':'wwnnnnwnn',' ':'nwwnnnwnn','*':'nwnnwnwnn'
        };
        function makeCode39Svg(text) {
            const clean = '*' + String(text || '000000').toUpperCase().replace(/[^0-9A-Z\-. ]/g, '') + '*';
            let x = 8;
            const rects = [];
            for (const ch of clean) {
                const pat = CODE39[ch] || CODE39['0'];
                for (let i = 0; i < pat.length; i++) {
                    const w = pat[i] === 'w' ? 3 : 1.2;
                    if (i % 2 === 0) rects.push(`<rect x="${x.toFixed(1)}" y="4" width="${w}" height="38" fill="#0F294D" />`);
                    x += w;
                }
                x += 2;
            }
            const totalW = Math.ceil(x + 8);
            return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalW} 46" style="width:220px;height:42px;display:block;">${rects.join('')}</svg>`;
        }

        db.get(
            `SELECT r.id, r.application_no, r.status, r.form_data, r.created_at, r.seminar_id, r.user_id,
                    u.first_name, u.middle_name, u.last_name, u.email, u.phone, u.user_id_string,
                    s.title AS seminar_title, s.event_date, s.location_text, s.terms_conditions AS seminar_terms,
                    (SELECT t.ticket_id_string FROM tickets t JOIN orders o2 ON o2.id = t.order_id WHERE o2.registration_id = r.id ORDER BY t.id DESC LIMIT 1) AS e_ticket_id
             FROM registrations r
             LEFT JOIN users u ON u.id = r.user_id
             LEFT JOIN seminars s ON s.id = r.seminar_id
             WHERE r.id = ? AND r.user_id = ?`,
            [rid, uid],
            (err, row) => {
                if (err) return res.status(500).json({ error: err.message });
                if (!row) return res.status(404).json({ error: 'Application not found for this account' });
                const fd = parseFormData(row.form_data);
                const merged = {
                    fname: row.first_name || '',
                    mname: row.middle_name || '',
                    lname: row.last_name || '',
                    email: row.email || '',
                    phone: row.phone || '',
                    ...fd
                };
                const esc = (v) => String(v == null || String(v).trim() === '' ? '—' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
                const appCode = String(row.application_no || row.id);
                const fullName = [merged.fname, merged.mname, merged.lname].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim() || '—';
                const qrPayload = `VGMF-APP|${appCode}|UID:${row.user_id_string || row.user_id}|SEM:${row.seminar_id}|${fullName}`;

                loadRegistrationFormConfig(row.seminar_id, (eCfg, cfg) => {
                    if (eCfg) return res.status(500).json({ error: eCfg.message });
                    Promise.all([
                        branding(),
                        QRCode.toDataURL(qrPayload, { width: 150, margin: 1, color: { dark: '#0F294D', light: '#FFFFFF' } })
                    ]).then(([b, qrDataUri]) => {
                        const logoHtml = b && b.logoDataUri
                            ? `<img src="${b.logoDataUri}" alt="VGMF" style="width:54px;height:54px;border-radius:10px;background:#fff;padding:3px;object-fit:contain;" />`
                            : '';
                        const barcodeSvg = makeCode39Svg(appCode);
                        const statusLabel = String(row.status || 'Submitted').replace(/_/g, ' ').toUpperCase();
                        const submittedAt = row.created_at ? new Date(row.created_at).toLocaleString('en-IN') : '—';
                        const evDate = row.event_date ? new Date(row.event_date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';

                        const knownKeys = new Set(['fname','mname','lname','email','phone','dob','address','pin','city','state','country','qual','ncism','certificate_applicable','certificate_no','cpin','college','ccity','cstate','agree_terms','selected_day_ids','pending_fields','source','onSpot','registeredBy','day_selection_admin','certificate']);
                        const extraRows = [];
                        ((cfg && cfg.fields) || []).forEach((f) => {
                            if (f && f.key && !knownKeys.has(f.key) && merged[f.key] != null && String(merged[f.key]).trim() !== '') {
                                extraRows.push([f.label || f.key, merged[f.key]]);
                            }
                        });

                        const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>VGMF Registration Form — ${esc(appCode)}</title>
<style>
  * { box-sizing: border-box; }
  body { font-family: Arial, Helvetica, sans-serif; color: #0F172A; margin: 0; padding: 18px; background: #fff; font-size: 12px; }
  .sheet { max-width: 760px; margin: 0 auto; border: 1.5px solid #0F294D; border-radius: 12px; overflow: hidden; }
  .hdr { background: #0F294D; color: #fff; padding: 16px 20px; display: flex; align-items: center; justify-content: space-between; gap: 14px; }
  .hdr-left { display: flex; align-items: center; gap: 14px; }
  .hdr h1 { margin: 0; font-size: 17px; letter-spacing: 0.2px; }
  .hdr p { margin: 3px 0 0; font-size: 11px; color: #BFDBFE; }
  .qr-box { background: #fff; border-radius: 10px; padding: 5px; text-align: center; }
  .qr-box img { width: 78px; height: 78px; display: block; }
  .qr-cap { font-size: 8px; font-weight: 700; color: #0F294D; margin-top: 2px; letter-spacing: 0.4px; }
  .meta-bar { background: #EFF6FF; border-bottom: 1px solid #BFDBFE; padding: 12px 20px; display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; }
  .meta-grid { display: grid; grid-template-columns: repeat(3, auto); gap: 6px 20px; font-size: 11px; }
  .meta-grid b { color: #0F294D; display: block; font-size: 9px; text-transform: uppercase; letter-spacing: 0.5px; }
  .barcode-wrap { text-align: center; background: #fff; border: 1px solid #CBD5E1; border-radius: 8px; padding: 5px 10px; }
  .barcode-txt { font-family: monospace; font-size: 10px; font-weight: 700; letter-spacing: 2px; color: #0F294D; margin-top: 2px; }
  .content { padding: 16px 20px; }
  .sec-title { background: #0F294D; color: #fff; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.7px; padding: 6px 12px; border-radius: 6px 6px 0 0; margin-top: 12px; }
  .sec-title:first-child { margin-top: 0; }
  table.grid { width: 100%; border-collapse: collapse; margin-bottom: 4px; border: 1px solid #CBD5E1; }
  table.grid th, table.grid td { border: 1px solid #E2E8F0; padding: 7px 10px; text-align: left; vertical-align: top; font-size: 11.5px; }
  table.grid th { background: #F8FAFC; color: #334155; font-weight: 700; width: 22%; }
  table.grid td { color: #0F172A; width: 28%; }
  .pill { display: inline-block; padding: 2px 8px; border-radius: 999px; background: #DCFCE7; color: #166534; font-weight: 700; font-size: 10px; }
  .decl { margin-top: 12px; padding: 10px 12px; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 8px; font-size: 10.5px; color: #334155; line-height: 1.45; }
  .foot { margin-top: 14px; padding-top: 10px; border-top: 1px solid #CBD5E1; display: flex; justify-content: space-between; font-size: 10px; color: #64748B; }
</style>
</head>
<body>
  <div class="sheet">
    <div class="hdr">
      <div class="hdr-left">
        ${logoHtml}
        <div>
          <h1>Vaidya Gogate Memorial Foundation</h1>
          <p>Official National Seminar Registration Form &middot; ${esc(row.seminar_title)}</p>
          <p style="color:#E2E8F0;margin-top:2px;">Event Date: ${esc(evDate)} &middot; Venue: ${esc(row.location_text || 'Pune')}</p>
        </div>
      </div>
      <div class="qr-box">
        <img src="${qrDataUri}" alt="Application QR" />
        <div class="qr-cap">SCAN TO VERIFY</div>
      </div>
    </div>

    <div class="meta-bar">
      <div class="meta-grid">
        <div><b>Application No</b><span>${esc(appCode)}</span></div>
        <div><b>Portal User ID</b><span>${esc(row.user_id_string || row.user_id)}</span></div>
        <div><b>Status</b><span class="pill">${esc(statusLabel)}</span></div>
        <div><b>E-Ticket Ref</b><span>${esc(row.e_ticket_id)}</span></div>
        <div><b>Submitted On</b><span>${esc(submittedAt)}</span></div>
        <div><b>Mode</b><span>${merged.onSpot || merged.source === 'pos' ? 'On-Spot POS' : 'Online Portal'}</span></div>
      </div>
      <div class="barcode-wrap">
        ${barcodeSvg}
        <div class="barcode-txt">${esc(appCode)}</div>
      </div>
    </div>

    <div class="content">
      <div class="sec-title">1. Applicant Personal Details</div>
      <table class="grid">
        <tr><th>Full Name</th><td colspan="3"><strong>${esc(fullName)}</strong></td></tr>
        <tr><th>First Name</th><td>${esc(merged.fname)}</td><th>Middle / Last Name</th><td>${esc([merged.mname, merged.lname].filter(Boolean).join(' '))}</td></tr>
        <tr><th>Email Address</th><td>${esc(merged.email)}</td><th>Phone / Mobile</th><td>${esc(merged.phone)}</td></tr>
        <tr><th>Date of Birth</th><td>${esc(merged.dob)}</td><th>Qualification</th><td><strong>${esc(merged.qual)}</strong></td></tr>
      </table>

      <div class="sec-title">2. Residential Address &amp; Contact</div>
      <table class="grid">
        <tr><th>Full Address</th><td colspan="3">${esc(merged.address)}</td></tr>
        <tr><th>City</th><td>${esc(merged.city)}</td><th>State</th><td>${esc(merged.state)}</td></tr>
        <tr><th>PIN Code</th><td>${esc(merged.pin)}</td><th>Country</th><td>${esc(merged.country || 'India')}</td></tr>
      </table>

      <div class="sec-title">3. Academic &amp; Medical Registration Details</div>
      <table class="grid">
        <tr><th>NCISM / Reg. No.</th><td>${esc(merged.ncism)}</td><th>Certificate Applicable</th><td>${esc(merged.certificate_applicable)}</td></tr>
        <tr><th>Certificate No.</th><td>${esc(merged.certificate_no)}</td><th>College / Institution</th><td>${esc(merged.college)}</td></tr>
        <tr><th>College City / State</th><td>${esc([merged.ccity, merged.cstate].filter(Boolean).join(', '))}</td><th>College PIN</th><td>${esc(merged.cpin)}</td></tr>
      </table>

      ${extraRows.length > 0 ? `
      <div class="sec-title">4. Additional Registration Details</div>
      <table class="grid">
        ${extraRows.map(([k, v]) => `<tr><th>${esc(k)}</th><td colspan="3">${esc(v)}</td></tr>`).join('')}
      </table>` : ''}

      <div class="decl">
        <strong>Declaration:</strong> I hereby confirm that the information submitted above for <strong>${esc(row.seminar_title)}</strong> is accurate and I agree to abide by the Terms &amp; Conditions of Vaidya Gogate Memorial Foundation, Pune.
        (Agreed: <strong>${merged.agree_terms ? 'Yes' : 'Confirmed'}</strong>)
      </div>

      <div class="foot">
        <span>Official Computer-Generated Copy &middot; VGMF National Seminar Portal</span>
        <span>App #${esc(appCode)} &middot; Printed ${esc(new Date().toLocaleString('en-IN'))}</span>
      </div>
    </div>
  </div>
</body>
</html>`;

                        const fmt = String(req.query.format || 'pdf').toLowerCase();
                        sendRendered(res, html, fmt, 'Registration_Form_' + safeFilePart(appCode));
                    });
                });
            }
        );
    });

    // Doctor-owned Payment & Order Receipt PDF: /api/doctor/orders/:id/receipt?userId=<uid>&format=pdf
    app.get('/api/doctor/orders/:id/receipt', (req, res) => {
        const oid = parseInt(req.params.id, 10);
        const uid = parseInt(req.query.userId || req.query.uid, 10);
        if (!Number.isInteger(oid) || !Number.isInteger(uid)) {
            return res.status(400).json({ error: 'Valid order id and userId required' });
        }
        db.get(
            `SELECT o.*, r.application_no, r.seminar_id, r.user_id,
                    s.title AS seminar_title,
                    u.first_name, u.middle_name, u.last_name, u.email AS user_email, u.phone AS user_phone, u.user_id_string,
                    (SELECT t.ticket_id_string FROM tickets t WHERE t.order_id = o.id ORDER BY t.id DESC LIMIT 1) AS e_ticket_id
             FROM orders o
             LEFT JOIN registrations r ON r.id = o.registration_id
             LEFT JOIN seminars s ON s.id = r.seminar_id
             LEFT JOIN users u ON u.id = r.user_id
             WHERE o.id = ? AND r.user_id = ?`,
            [oid, uid],
            (err, o) => {
                if (err) return res.status(500).json({ error: err.message });
                if (!o) return res.status(404).json({ error: 'Order receipt not found for this account' });
                const esc = (v) => String(v == null || v === '' ? '—' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
                const docName = [o.first_name, o.middle_name, o.last_name].filter(Boolean).join(' ').trim() || 'Delegate';
                const amt = Number(o.amount || 0).toLocaleString('en-IN');
                const payDate = o.payment_date ? new Date(o.payment_date).toLocaleString('en-IN') : '—';
                branding().then((b) => {
                    const logoHtml = b && b.logoDataUri
                        ? `<img src="${b.logoDataUri}" alt="VGMF" style="width:54px;height:54px;border-radius:10px;background:#fff;padding:3px;object-fit:contain;" />`
                        : '';
                    const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8" /><title>Payment Receipt ${esc(o.order_id_string || o.id)}</title>
<style>
  body { font-family: Arial, Helvetica, sans-serif; color: #0F172A; margin: 0; padding: 24px; background: #fff; }
  .box { max-width: 720px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 12px; overflow: hidden; }
  .hdr { background: #0F294D; color: #fff; padding: 20px 24px; display: flex; align-items: center; gap: 16px; }
  .hdr h1 { margin: 0; font-size: 18px; }
  .hdr p { margin: 4px 0 0; font-size: 12px; opacity: 0.85; }
  .meta { background: #EFF6FF; padding: 12px 24px; font-size: 12px; color: #0F294D; border-bottom: 1px solid #bfdbfe; display: flex; justify-content: space-between; flex-wrap: wrap; gap: 8px; }
  .body { padding: 22px 24px; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th, td { text-align: left; padding: 10px 12px; border-bottom: 1px solid #e2e8f0; }
  th { width: 38%; background: #F8FAFC; color: #475569; font-weight: 700; }
  .amt { font-size: 18px; font-weight: 800; color: #0F294D; }
  .pill { display: inline-block; padding: 3px 10px; border-radius: 999px; background: #dcfce7; color: #166534; font-weight: 700; font-size: 11px; text-transform: uppercase; }
  .foot { margin-top: 18px; font-size: 11px; color: #64748b; display: flex; justify-content: space-between; border-top: 1px solid #e2e8f0; padding-top: 12px; }
</style></head><body>
  <div class="box">
    <div class="hdr">
      ${logoHtml}
      <div>
        <h1>Vaidya Gogate Memorial Foundation</h1>
        <p>Official Payment &amp; Order Receipt — National Seminar Portal</p>
      </div>
    </div>
    <div class="meta">
      <span><strong>Order ID:</strong> ${esc(o.order_id_string || o.id)}</span>
      <span><strong>E-Ticket:</strong> ${esc(o.e_ticket_id)}</span>
      <span><strong>Portal ID:</strong> ${esc(o.user_id_string || o.user_id)}</span>
    </div>
    <div class="body">
      <table>
        <tr><th>Delegate Name</th><td>Dr. ${esc(docName)}</td></tr>
        <tr><th>Email / Phone</th><td>${esc(o.user_email)} &middot; ${esc(o.user_phone)}</td></tr>
        <tr><th>Seminar / Event</th><td>${esc(o.seminar_title)}</td></tr>
        <tr><th>Application Number</th><td>${esc(o.application_no)}</td></tr>
        <tr><th>Payment Gateway</th><td style="text-transform:capitalize;">${esc(String(o.payment_gateway || 'Online').replace(/_/g, ' '))}</td></tr>
        <tr><th>Transaction ID</th><td>${esc(o.provider_transaction_id || o.provider_order_id)}</td></tr>
        <tr><th>Payment Date</th><td>${esc(payDate)}</td></tr>
        <tr><th>Status</th><td><span class="pill">${esc(o.status || 'Paid')}</span></td></tr>
        <tr><th>Amount Paid</th><td class="amt">&#8377;${amt}</td></tr>
      </table>
      <div class="foot">
        <span>This is a computer-generated official receipt from VGMF, Pune.</span>
        <span>Generated: ${esc(new Date().toLocaleString('en-IN'))}</span>
      </div>
    </div>
  </div>
</body></html>`;
                    const fmt = String(req.query.format || 'pdf').toLowerCase();
                    sendRendered(res, html, fmt, 'Payment_Receipt_' + safeFilePart(o.order_id_string || o.id));
                });
            }
        );
    });
}

module.exports = { registerApplicationFormExportRoutes, buildFormHtml };
