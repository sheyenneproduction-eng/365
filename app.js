/* 365 · move every day in 2027. All data stays in localStorage on this device. */
(() => {
  const YEAR = 2027;
  const KEY = '365.v1';
  const MONTHS = [31,28,31,30,31,30,31,31,30,31,30,31];
  const MNAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const FIRST_WEEKDAY = 4; // Jan 1, 2027 is a Friday; weeks start Monday

  // ---------- Date (with ?date=YYYY-MM-DD override for testing) ----------
  const params = new URLSearchParams(location.search);
  function now() {
    const o = params.get('date');
    if (o && /^\d{4}-\d{2}-\d{2}$/.test(o)) { const [y,m,d] = o.split('-').map(Number); return new Date(y, m-1, d); }
    return new Date();
  }
  const pad2 = n => String(n).padStart(2,'0');
  const iso = d => `${d.getFullYear()}-${pad2(d.getMonth()+1)}-${pad2(d.getDate())}`;
  function dayNumber(d) { // 1..365 in 2027, <=0 before, >365 after
    const a = Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
    return Math.round((a - Date.UTC(YEAR,0,1)) / 86400000) + 1;
  }
  function fmtShort(isoStr) { const [y,m,d] = isoStr.split('-').map(Number); return `${MNAMES[m-1]} ${d}`; }

  // ---------- Storage ----------
  function blank() { return { days: [], entries: [], units: 'metric' }; }
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && Array.isArray(s.days) && Array.isArray(s.entries)) return Object.assign(blank(), s);
    } catch (e) {}
    return blank();
  }
  // ?demo shows example data for screenshots and never touches the user's storage
  const DEMO = params.has('demo');
  function demo() {
    const t = Math.min(dayNumber(now()), 365), missed = new Set([9, 23, 31]), days = [];
    for (let n = 1; n < t; n++) if (!missed.has(n)) days.push(n);
    const entries = [['2027-01-01',71.2,82],['2027-01-15',70.1,80.5],['2027-02-01',69.2,79],[iso(now()),68.4,78]]
      .filter(e => e[0] <= iso(now())).map(([date,w,c]) => ({ date, w, c }));
    return { days, entries, units: 'metric' };
  }
  let state = DEMO ? demo() : load();
  function save() { if (DEMO) return; try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {} }
  const isDone = n => state.days.includes(n);

  // ---------- Units ----------
  const imp = () => state.units === 'imperial';
  const showW = kg => imp() ? kg * 2.20462 : kg;
  const showC = cm => imp() ? cm / 2.54 : cm;
  const toKg = v => imp() ? v / 2.20462 : v;
  const toCm = v => imp() ? v * 2.54 : v;
  const uW = () => imp() ? 'lb' : 'kg';
  const uC = () => imp() ? 'in' : 'cm';
  const num = (v, dec) => { const r = Number(v.toFixed(dec)); return String(r); };

  // ---------- Render home ----------
  const $ = id => document.getElementById(id);
  function today() { return dayNumber(now()); }

  function cellState(n, t) {
    if (n > t) return 'future';
    if (isDone(n)) return 'done';
    return n === t ? 'today' : 'missed';
  }

  function renderCal() {
    const t = today();
    let n = 0, off = FIRST_WEEKDAY, h = '';
    MONTHS.forEach((len, i) => {
      h += `<div class="mo"><div class="t">${MNAMES[i].toUpperCase()}</div><div class="days">`;
      for (let p = 0; p < off; p++) h += '<span class="c pad"></span>';
      for (let k = 0; k < len; k++) {
        n++;
        h += `<button type="button" class="c ${cellState(n, t)}" data-n="${n}" aria-label="${MNAMES[i]} ${k+1}"></button>`;
      }
      off = (off + len) % 7;
      h += '</div></div>';
    });
    $('cal').innerHTML = h;
  }

  function lastWith(field) { for (let i = state.entries.length - 1; i >= 0; i--) if (state.entries[i][field] != null) return state.entries[i]; return null; }
  function firstWith(field) { return state.entries.find(e => e[field] != null) || null; }

  function renderTile(field, valEl, chEl, show, unit, dec) {
    const last = lastWith(field), first = firstWith(field);
    if (!last) { $(valEl).innerHTML = '–'; $(chEl).textContent = 'Add'; return; }
    $(valEl).innerHTML = `${num(show(last[field]), dec)} <small>${unit()}</small>`;
    if (first === last) { $(chEl).textContent = 'Starting point'; return; }
    const diff = show(last[field]) - show(first[field]);
    const arrow = diff < 0 ? '↓' : diff > 0 ? '↑' : '=';
    $(chEl).textContent = `${arrow} ${num(Math.abs(diff), dec)} since ${fmtShort(first.date)}`;
  }

  function renderHead() {
    const t = today(), d = now();
    const done = state.days.filter(n => n >= 1 && n <= Math.min(t, 365)).length;
    $('dateLabel').textContent = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
    const btn = $('moveBtn');
    btn.classList.remove('on', 'wait');
    btn.disabled = false;
    if (t < 1) {
      $('dayLabel').textContent = `${1 - t} day${1 - t > 1 ? 's' : ''} to go`;
      $('countLabel').textContent = 'Starts Jan 1, 2027';
      $('moveText').textContent = 'Starts on January 1';
      btn.classList.add('wait'); btn.disabled = true;
    } else if (t > 365) {
      $('dayLabel').textContent = 'Year done';
      $('countLabel').textContent = `${done} of 365 days moved`;
      $('moveText').textContent = `${done} days. You did it.`;
      btn.classList.add('wait'); btn.disabled = true;
    } else {
      $('dayLabel').textContent = `Day ${t}`;
      $('countLabel').textContent = `${done} day${done === 1 ? '' : 's'} moved`;
      if (isDone(t)) { btn.classList.add('on'); $('moveText').textContent = `Day ${t} done`; }
      else $('moveText').textContent = 'I moved today';
    }
  }

  // Shrink the calendar (keeping square days) so the whole screen fits without scrolling
  function fitCal() {
    const cal = $('cal'), home = $('home');
    cal.style.width = '100%';
    for (let i = 0; i < 4; i++) {
      const overflow = home.scrollHeight - home.clientHeight;
      if (overflow <= 0) break;
      const w = cal.offsetWidth, h = cal.offsetHeight;
      cal.style.width = Math.max(200, Math.floor(w * (h - overflow - 2) / h)) + 'px';
    }
  }
  window.addEventListener('resize', fitCal);
  if (document.fonts) document.fonts.ready.then(fitCal);

  function render() {
    renderHead(); renderCal(); fitCal();
    renderTile('w', 'wVal', 'wCh', showW, uW, 1);
    renderTile('c', 'cVal', 'cCh', showC, uC, 1);
  }

  function toggle(n) {
    const i = state.days.indexOf(n);
    if (i >= 0) state.days.splice(i, 1); else state.days.push(n);
    save(); render();
    if (isDone(n)) {
      const cell = document.querySelector(`.c[data-n="${n}"]`);
      if (cell) cell.classList.add('pop');
    }
  }

  $('moveBtn').addEventListener('click', () => {
    const t = today();
    if (t < 1 || t > 365) return;
    toggle(t);
    const b = $('moveBtn'); b.classList.add('pop'); setTimeout(() => b.classList.remove('pop'), 250);
  });
  $('cal').addEventListener('click', e => {
    const c = e.target.closest('.c[data-n]');
    if (!c) return;
    const n = Number(c.dataset.n);
    if (n <= today()) toggle(n);
  });

  // ---------- Measurements screen ----------
  function renderLog() {
    document.querySelectorAll('[data-units]').forEach(b => b.classList.toggle('sel', b.dataset.units === state.units));
    $('unitW').textContent = uW(); $('unitC').textContent = uC();
    const e = state.entries.find(x => x.date === iso(now()));
    $('inW').value = e && e.w != null ? num(showW(e.w), 1) : '';
    $('inC').value = e && e.c != null ? num(showC(e.c), 1) : '';
    const rows = state.entries.slice().reverse().map(x =>
      `<li><b>${fmtShort(x.date)}</b><span>${x.w != null ? num(showW(x.w),1) + ' ' + uW() : '–'} · ${x.c != null ? num(showC(x.c),1) + ' ' + uC() : '–'}</span></li>`).join('');
    $('hist').innerHTML = rows || '<li class="none">No measurements yet.</li>';
  }
  function openLog(focusId) {
    $('log').hidden = false; renderLog();
    setTimeout(() => $(focusId).focus(), 50);
  }
  function closeLog() { $('log').hidden = true; render(); }

  $('tileWeight').addEventListener('click', () => openLog('inW'));
  $('tileWaist').addEventListener('click', () => openLog('inC'));
  $('closeLog').addEventListener('click', closeLog);
  document.querySelectorAll('[data-units]').forEach(b => b.addEventListener('click', () => {
    state.units = b.dataset.units; save(); renderLog();
  }));
  $('logForm').addEventListener('submit', ev => {
    ev.preventDefault();
    const w = parseFloat($('inW').value), c = parseFloat($('inC').value);
    if (!(w > 0) && !(c > 0)) { $('inW').focus(); return; }
    const date = iso(now());
    let e = state.entries.find(x => x.date === date);
    if (!e) { e = { date, w: null, c: null }; state.entries.push(e); state.entries.sort((a,b) => a.date.localeCompare(b.date)); }
    e.w = w > 0 ? toKg(w) : null;
    e.c = c > 0 ? toCm(c) : null;
    save(); closeLog();
  });

  // ---------- Backup ----------
  $('exportBtn').addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 1)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `365-backup-${iso(now())}.json`;
    document.body.appendChild(a); a.click(); a.remove();
  });
  $('importBtn').addEventListener('click', () => $('importFile').click());
  $('importFile').addEventListener('change', async ev => {
    const f = ev.target.files[0]; if (!f) return;
    try {
      const s = JSON.parse(await f.text());
      if (!Array.isArray(s.days) || !Array.isArray(s.entries)) throw 0;
      if (!confirm('Replace the data on this phone with this backup?')) return;
      state = Object.assign(blank(), s); save(); renderLog(); render();
    } catch (e) { alert('This file is not a 365 backup.'); }
    ev.target.value = '';
  });

  // Day changes while the app stays open
  document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });

  render();
  if (DEMO && params.get('screen') === 'log') { $('log').hidden = false; renderLog(); }

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
