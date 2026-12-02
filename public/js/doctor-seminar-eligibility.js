// VGMF Seminar Audience & Eligibility (Doctor) — blocks registration for restricted events
(function () {
  function currentUserId() {
    try {
      var raw = localStorage.getItem('seminar_user') || localStorage.getItem('doctor_user');
      if (!raw) return '';
      var u = JSON.parse(raw); u = (u && u.user) || u;
      return (u && u.id) || '';
    } catch (e) { return ''; }
  }
  function seminarIdFrom(arg) {
    if (arg == null) return null;
    if (typeof arg === 'number' || /^\d+$/.test(String(arg))) return parseInt(arg, 10);
    if (typeof arg === 'object') return parseInt(arg.id || arg.seminar_id || arg.seminarId, 10) || null;
    return null;
  }
  function showBlocked(reason) {
    var id = 'vgmf-elig-blocked';
    var el = document.getElementById(id);
    if (!el) {
      el = document.createElement('div');
      el.id = id;
      el.style.cssText = 'position:fixed;inset:0;z-index:99999;background:rgba(15,23,42,.55);display:flex;align-items:center;justify-content:center;padding:16px;';
      el.innerHTML = '<div style="background:#fff;border-radius:16px;max-width:440px;width:100%;padding:22px;font-family:inherit;box-shadow:0 20px 40px rgba(0,0,0,.2)">' +
        '<div style="font-size:12px;font-weight:800;color:#b45309;text-transform:uppercase;letter-spacing:.6px">Restricted Registration</div>' +
        '<h3 style="margin:6px 0 10px;font-size:18px;color:#0f172a">This event is not open to your account</h3>' +
        '<p id="vgmf-elig-blocked-msg" style="font-size:14px;color:#334155;line-height:1.5;margin:0 0 16px"></p>' +
        '<button type="button" id="vgmf-elig-blocked-ok" style="background:#0f766e;color:#fff;border:0;border-radius:10px;padding:10px 18px;font-weight:700;cursor:pointer">OK</button></div>';
      document.body.appendChild(el);
      el.addEventListener('click', function (e) { if (e.target === el || e.target.id === 'vgmf-elig-blocked-ok') el.style.display = 'none'; });
    }
    document.getElementById('vgmf-elig-blocked-msg').textContent = reason;
    el.style.display = 'flex';
  }
  function wrap() {
    if (typeof window.startRegistration !== 'function' || window.startRegistration.__vgmfElig) return false;
    var orig = window.startRegistration;
    var wrapped = function () {
      var args = arguments, self = this;
      var sid = seminarIdFrom(args[0]);
      if (!sid) return orig.apply(self, args);
      fetch('/api/doctor/seminars/' + sid + '/eligibility?userId=' + encodeURIComponent(currentUserId()), { cache: 'no-store' })
        .then(function (r) { return r.ok ? r.json() : { eligible: true }; })
        .catch(function () { return { eligible: true }; })
        .then(function (v) {
          if (v && v.eligible === false) return showBlocked(v.reason || 'This event is restricted to eligible past seminar participants.');
          orig.apply(self, args);
        });
    };
    wrapped.__vgmfElig = true;
    window.startRegistration = wrapped;
    return true;
  }
  if (!wrap()) {
    var n = 0, iv = setInterval(function () { if (wrap() || ++n > 40) clearInterval(iv); }, 250);
  }
})();
