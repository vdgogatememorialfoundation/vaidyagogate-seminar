// VGMF Seminar Audience & Eligibility (Admin)
(function () {
  if (!window.location.pathname.startsWith('/admin')) return;

  function createModal() {
    if (document.getElementById('vgmf-elig-modal')) return;
    const wrap = document.createElement('div');
    wrap.id = 'vgmf-elig-modal';
    wrap.style.cssText = 'display:none;position:fixed;inset:0;z-index:99999;background:rgba(15,41,77,0.55);align-items:center;justify-content:center;padding:16px;';
    wrap.innerHTML = `
      <div style="background:#fff;border:1px solid #D1E7E0;border-radius:18px;max-width:540px;width:100%;padding:24px;box-shadow:0 20px 40px rgba(15,41,77,0.2);font-family:Outfit,sans-serif;">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #ECFDF5;padding-bottom:12px;margin-bottom:16px;">
          <div>
            <div style="font-size:11px;font-weight:800;text-transform:uppercase;color:#0F766E;letter-spacing:0.8px;">Event Registration Audience</div>
            <h3 id="vgmf-elig-title" style="margin:2px 0 0;font-size:18px;color:#0F172A;">Audience &amp; Eligibility</h3>
          </div>
          <button type="button" id="vgmf-elig-close" style="background:#ECFDF5;color:#0F172A;border:0;border-radius:8px;padding:6px 12px;font-weight:700;cursor:pointer;">Close</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:12px;font-size:13px;color:#0F172A;">
          <div style="background:#F4F8FF;border:1px solid #D1E7E0;border-radius:12px;padding:12px;">
            <div style="font-weight:700;margin-bottom:8px;color:#0F172A;">Who can register for this event? (Tick one or more)</div>
            <label style="display:flex;align-items:center;gap:10px;padding:6px 0;cursor:pointer;font-weight:600;">
              <input type="checkbox" id="vgmf-elig-checkedin" style="width:17px;height:17px;accent-color:#0F766E;" />
              <span>Registered &amp; Checked In (Attended seminar at venue)</span>
            </label>
            <label style="display:flex;align-items:center;gap:10px;padding:6px 0;cursor:pointer;font-weight:600;">
              <input type="checkbox" id="vgmf-elig-paidnoattend" style="width:17px;height:17px;accent-color:#0F766E;" />
              <span>Registered &amp; Paid (Did Not Attend venue check-in)</span>
            </label>
            <label style="display:flex;align-items:center;gap:10px;padding:6px 0;cursor:pointer;font-weight:600;">
              <input type="checkbox" id="vgmf-elig-public" style="width:17px;height:17px;accent-color:#10B981;" />
              <span>Open to Public / Other People (Enable for both past participants &amp; new people)</span>
            </label>
          </div>
          <div>
            <div style="font-weight:700;margin-bottom:6px;">Reference Seminar(s) to check attendance/payment against:</div>
            <div id="vgmf-elig-sources" style="max-height:130px;overflow-y:auto;border:1px solid #D1E7E0;border-radius:10px;padding:8px;background:#fff;"></div>
          </div>
          <div>
            <label style="font-weight:700;display:block;margin-bottom:4px;">Custom restriction message (optional)</label>
            <input type="text" id="vgmf-elig-note" placeholder="e.g., Exclusive follow-up session for Manas Rog 3 participants" style="width:100%;padding:9px 12px;border:1px solid #CBD5E1;border-radius:10px;font-size:13px;" />
          </div>
          <div id="vgmf-elig-msg" style="font-size:12px;font-weight:700;color:#059669;"></div>
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:6px;">
            <button type="button" id="vgmf-elig-save" style="background:#0F766E;color:#fff;border:0;border-radius:10px;padding:10px 20px;font-weight:700;cursor:pointer;">Save Audience Rules</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(wrap);
    document.getElementById('vgmf-elig-close').onclick = () => { wrap.style.display = 'none'; };
    wrap.onclick = (e) => { if (e.target === wrap) wrap.style.display = 'none'; };
  }

  async function openEligibilityModal(seminarId, seminarTitle) {
    createModal();
    const wrap = document.getElementById('vgmf-elig-modal');
    const titleEl = document.getElementById('vgmf-elig-title');
    const msgEl = document.getElementById('vgmf-elig-msg');
    const srcBox = document.getElementById('vgmf-elig-sources');
    titleEl.textContent = seminarTitle || ('Seminar #' + seminarId);
    msgEl.textContent = 'Loading...';
    wrap.style.display = 'flex';

    try {
      const [eRes, sRes] = await Promise.all([
        fetch('/api/admin/seminars/' + seminarId + '/eligibility', { credentials: 'include' }).then(r => r.json()),
        fetch('/api/admin/seminars/all', { credentials: 'include' }).then(r => r.json()).catch(() => [])
      ]);
      const p = (eRes && eRes.policy) || { allowCheckedIn: true, allowPaidNotAttended: true, allowPublic: true, sourceSeminarIds: [], customNote: '' };
      document.getElementById('vgmf-elig-checkedin').checked = p.allowCheckedIn !== false;
      document.getElementById('vgmf-elig-paidnoattend').checked = p.allowPaidNotAttended !== false;
      document.getElementById('vgmf-elig-public').checked = p.allowPublic !== false;
      document.getElementById('vgmf-elig-note').value = p.customNote || '';

      const allSems = Array.isArray(sRes) ? sRes : (sRes && sRes.seminars) || [];
      srcBox.innerHTML = allSems.length
        ? allSems.map(s => {
            const chk = (p.sourceSeminarIds || []).includes(Number(s.id)) ? 'checked' : '';
            return '<label style="display:flex;align-items:center;gap:8px;padding:4px 2px;font-size:12px;cursor:pointer;"><input type="checkbox" class="vgmf-elig-src" value="' + s.id + '" ' + chk + ' /><span>#' + s.id + ' — ' + String(s.title || '').replace(/</g, '&lt;') + '</span></label>';
          }).join('')
        : '<div style="font-size:12px;color:#64748b;">No seminars found</div>';
      msgEl.textContent = '';

      document.getElementById('vgmf-elig-save').onclick = async () => {
        msgEl.textContent = 'Saving...';
        const srcIds = Array.from(srcBox.querySelectorAll('input.vgmf-elig-src:checked')).map(el => Number(el.value));
        const payload = {
          allowCheckedIn: document.getElementById('vgmf-elig-checkedin').checked,
          allowPaidNotAttended: document.getElementById('vgmf-elig-paidnoattend').checked,
          allowPublic: document.getElementById('vgmf-elig-public').checked,
          sourceSeminarIds: srcIds,
          customNote: document.getElementById('vgmf-elig-note').value.trim()
        };
        const r = await fetch('/api/admin/seminars/' + seminarId + '/eligibility', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({ policy: payload })
        });
        msgEl.textContent = r.ok ? '✓ Audience & Eligibility rules saved!' : 'Error saving rules.';
      };
    } catch (e) {
      msgEl.textContent = 'Could not load eligibility settings.';
    }
  }

  function injectButtons() {
    const rows = document.querySelectorAll('#tab-seminars table tbody tr');
    rows.forEach((tr) => {
      if (tr.querySelector('.vgmf-elig-btn')) return;
      const cells = tr.querySelectorAll('td');
      if (cells.length < 5) return;
      const idNum = parseInt((cells[0].textContent || '').replace(/[^0-9]/g, ''), 10);
      if (!Number.isInteger(idNum)) return;
      const title = (cells[1].textContent || '').trim();
      const actionCell = cells[cells.length - 1];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'vgmf-elig-btn';
      btn.textContent = 'Audience';
      btn.style.cssText = 'margin:2px;background:#0EA5E9;color:#fff;border:0;border-radius:8px;padding:5px 10px;font-size:11px;font-weight:700;cursor:pointer;';
      btn.onclick = () => openEligibilityModal(idNum, title);
      actionCell.appendChild(btn);
    });
  }

  setInterval(injectButtons, 1200);
})();



// ===== Seminar Form: "Who can register" section controller =====
(function vgmfSeminarFormElig() {
  if (!/^\/admin/.test(location.pathname)) return;
  function $(id) { return document.getElementById(id); }
  function seminarsList() {
    try { return Array.isArray(window.globalSeminars) ? window.globalSeminars : (typeof globalSeminars !== 'undefined' ? globalSeminars : []); }
    catch (e) { return []; }
  }
  function renderSources(selected, currentId) {
    var box = $('seminar-elig-sources');
    if (!box) return;
    var list = seminarsList().filter(function (s) { return Number(s.id) !== Number(currentId); });
    if (!list.length) { box.innerHTML = '<span style="color:#64748b">No other seminars found.</span>'; return; }
    box.innerHTML = list.map(function (s) {
      var yr = s.portal_year || (s.event_date ? String(s.event_date).slice(0, 4) : '');
      var chk = selected.indexOf(Number(s.id)) >= 0 ? ' checked' : '';
      return '<label style="display:flex;gap:8px;align-items:center;padding:3px 0;cursor:pointer"><input type="checkbox" class="seminar-elig-src" value="' + s.id + '"' + chk + '> ' +
        String(s.title || ('Seminar #' + s.id)).replace(/</g, '&lt;') + (yr ? ' (' + yr + ')' : '') + '</label>';
    }).join('');
  }
  function summary() {
    var el = $('seminar-elig-summary'); if (!el) return;
    var a = $('seminar-elig-checkedin').checked, b = $('seminar-elig-paidnoattend').checked, c = $('seminar-elig-public').checked;
    if (c) el.textContent = 'Open to everyone.';
    else if (a && b) el.textContent = 'Only past participants (checked in OR paid but did not attend).';
    else if (a) el.textContent = 'Only past participants who checked in.';
    else if (b) el.textContent = 'Only past participants who paid but did not attend.';
    else el.textContent = 'Nobody selected — tick at least one option.';
    el.style.color = (!a && !b && !c) ? '#b91c1c' : '#0f766e';
  }
  function fill(p, currentId) {
    $('seminar-elig-checkedin').checked = p.allowCheckedIn !== false;
    $('seminar-elig-paidnoattend').checked = p.allowPaidNotAttended !== false;
    $('seminar-elig-public').checked = p.allowPublic !== false;
    $('seminar-elig-note').value = p.customNote || '';
    renderSources((p.sourceSeminarIds || []).map(Number), currentId);
    summary();
  }
  function collect() {
    return {
      allowCheckedIn: $('seminar-elig-checkedin').checked,
      allowPaidNotAttended: $('seminar-elig-paidnoattend').checked,
      allowPublic: $('seminar-elig-public').checked,
      customNote: ($('seminar-elig-note').value || '').trim(),
      sourceSeminarIds: Array.prototype.slice.call(document.querySelectorAll('.seminar-elig-src:checked')).map(function (x) { return Number(x.value); })
    };
  }
  function loadFor(id) {
    if (!$('seminar-elig-section')) return;
    if (!id) { fill({}, null); return; }
    fill({}, id);
    fetch('/api/admin/seminars/' + id + '/eligibility', { cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .then(function (d) { if (d && d.policy) fill(d.policy, id); })
      .catch(function () {});
  }
  function savePolicy(id) {
    return fetch('/api/admin/seminars/' + id + '/eligibility', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(collect())
    }).catch(function () {});
  }
  function hook() {
    if (!$('seminar-elig-section') || typeof window.saveSeminar !== 'function' || window.saveSeminar.__vgmfElig) return false;
    ['seminar-elig-checkedin', 'seminar-elig-paidnoattend', 'seminar-elig-public'].forEach(function (k) { $(k).addEventListener('change', summary); });

    // Load when the seminar modal opens
    var modal = $('admin-seminar-modal');
    if (modal) {
      new MutationObserver(function () {
        if (!modal.classList.contains('hidden')) loadFor(($('seminar-id') || {}).value);
      }).observe(modal, { attributes: true, attributeFilter: ['class'] });
    }

    // Save together with the seminar
    var orig = window.saveSeminar;
    var wrapped = async function (e) {
      var id = ($('seminar-id') || {}).value;
      var title = (($('seminar-title') || {}).value || '').trim();
      var c = collect();
      if (!c.allowCheckedIn && !c.allowPaidNotAttended && !c.allowPublic) {
        if (e && e.preventDefault) e.preventDefault();
        alert('Who can register: tick at least one option.');
        return;
      }
      var result = await orig.apply(this, arguments);
      try {
        if (id) {
          await savePolicy(id);
        } else {
          var r = await fetch('/api/admin/seminars/all', { cache: 'no-store' });
          var rows = await r.json();
          rows = Array.isArray(rows) ? rows : (rows.seminars || []);
          var match = rows.filter(function (s) { return String(s.title || '').trim() === title; })
                          .sort(function (a, b) { return Number(b.id) - Number(a.id); })[0];
          if (match) await savePolicy(match.id);
        }
      } catch (err) { console.error('[eligibility save]', err); }
      return result;
    };
    wrapped.__vgmfElig = true;
    window.saveSeminar = wrapped;
    return true;
  }
  var n = 0, iv = setInterval(function () { if (hook() || ++n > 60) clearInterval(iv); }, 300);
})();
