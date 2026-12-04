/* ============================================================
   Deck engine — scaling, steps, reveals, builders
   → / Space / click / scroll = next    ← = back    F = fullscreen
   ============================================================ */
(() => {
  const stage = document.getElementById('stage');
  const slides = [...document.querySelectorAll('.slide')];
  const bar = document.querySelector('#progress i');
  const hint = document.getElementById('hint');
  const N = slides.length;

  /* ---------- footer ---------- */
  slides.forEach((sl, i) => {
    if (sl.hasAttribute('data-nofoot')) return;
    sl.insertAdjacentHTML('beforeend',
      `<div class="foot"><div class="l"><span>${String(i + 1).padStart(2, '0')}</span><span>${sl.dataset.tag || ''}</span></div>
       <div class="r"><span>Banking on Trust · HDFC Bank · Semester 1 research</span><span class="mark" aria-hidden="true"></span></div></div>`);
  });

  /* ---------- headline word reveal (keeps inline markup) ---------- */
  document.querySelectorAll('.split').forEach(el => {
    let i = 0;
    const walk = node => [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const f = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(p => {
          if (!p) return;
          if (/^\s+$/.test(p)) return f.appendChild(document.createTextNode(p));
          const s = document.createElement('span'); s.className = 'w'; s.style.setProperty('--i', i++); s.textContent = p; f.appendChild(s);
        });
        n.replaceWith(f);
      } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
    });
    walk(el);
  });

  /* ---------- waffles: <div class="waffle" data-n="48" data-on="34"> ---------- */
  document.querySelectorAll('.waffle').forEach(w => {
    const n = +w.dataset.n, on = +w.dataset.on, cols = +(w.dataset.cols || 12);
    w.style.gridTemplateColumns = `repeat(${cols},1fr)`;
    w.innerHTML = Array.from({ length: n }, (_, j) => `<i class="${j < on ? 'on' : ''}" style="--j:${j}"></i>`).join('');
  });

  /* ---------- numbers ---------- */
  // motion is off for now: numbers show their final value straight away
  const runCounts = sl => sl.querySelectorAll('.count[data-to]').forEach(el => { el.textContent = el.dataset.to; });

  /* ---------- scaling ---------- */
  const vp = document.getElementById('viewport');
  const fit = () => {
    const k = Math.min(vp.clientWidth / 1920, vp.clientHeight / 1080);
    stage.style.setProperty('--k', k);
  };
  addEventListener('resize', fit); fit();

  /* ---------- navigation ---------- */
  let cur = -1;
  // click-steps are off for now: every item shows with its slide, so each click/scroll is one slide.
  const steps = () => [];

  const show = (i, allSteps = false) => {
    i = Math.max(0, Math.min(N - 1, i));
    if (i === cur && !allSteps) return;
    slides.forEach((s, k) => { if (k !== i) s.classList.remove('current', 'shown'); });
    const sl = slides[i];
    steps(sl).forEach(s => s.classList.toggle('on', allSteps));
    sl.classList.add('current');
    sl.classList.remove('shown');
    void sl.offsetWidth;                       // restart reveals from the start
    requestAnimationFrame(() => sl.classList.add('shown'));
    runCounts(sl, allSteps);
    cur = i;
    bar.parentElement.style.setProperty('--p', N > 1 ? i / (N - 1) : 1);
    bar.style.setProperty('--p', N > 1 ? i / (N - 1) : 1);
    history.replaceState(null, '', '#' + (i + 1));
    renderNotes();
  };

  /* ---------- presenter notes ----------
     Each slide keeps its talking points in <aside class="notes">.
     N = notes under the slide · P = presenter window (notes, next slide, timer) */
  const notesOf = sl => (sl.querySelector('aside.notes') || {}).innerHTML || '';
  const titleOf = sl => ((sl.querySelector('h1,h2') || {}).textContent || sl.dataset.sec || '').replace(/\s+/g, ' ').trim();
  const panel = document.createElement('div');
  panel.id = 'notes-panel';
  document.body.appendChild(panel);
  let pres = null, t0 = null;

  function renderNotes() {
    const sl = slides[cur], nx = slides[cur + 1];
    const head = `${String(cur + 1).padStart(2, '0')} / ${N} · ${sl.dataset.sec || ''}`;
    panel.innerHTML = `<div class="np-h">${head}</div><div class="np-b">${notesOf(sl) || '<p><em>No notes for this slide.</em></p>'}</div>`;
    if (pres && !pres.closed) {
      const d = pres.document;
      d.getElementById('h').textContent = head;
      d.getElementById('t').textContent = titleOf(sl);
      d.getElementById('nx').textContent = nx ? `Next: ${titleOf(nx)}` : 'Last slide';
      d.getElementById('b').innerHTML = notesOf(sl) || '<p><em>No notes for this slide.</em></p>';
    }
  }

  const toggleNotes = () => { document.body.classList.toggle('notes-on'); fit(); };

  const openPresenter = () => {
    if (pres && !pres.closed) { pres.focus(); return; }
    pres = open('', 'bot-presenter', 'width=1100,height=780');
    if (!pres) return;
    t0 = t0 || Date.now();
    pres.document.write(`<!doctype html><title>Presenter · Banking on Trust</title>
<style>
body{margin:0;font:18px/1.5 system-ui,-apple-system,sans-serif;background:#0C2340;color:#fff;display:flex;flex-direction:column;height:100vh}
header{display:flex;justify-content:space-between;gap:20px;padding:18px 28px;border-bottom:1px solid rgba(255,255,255,.15);font:600 14px/1.3 ui-monospace,Menlo,monospace;letter-spacing:.06em;text-transform:uppercase;color:#BFD6F0}
#tm{color:#fff;font-size:20px}
#t{padding:22px 28px 0;font:700 30px/1.2 system-ui,sans-serif;letter-spacing:-.02em}
#nx{padding:6px 28px 0;color:#8DB6E3;font-size:16px}
#b{flex:1;overflow:auto;padding:14px 28px 28px;font-size:21px;line-height:1.55}
#b p{margin:0 0 12px}#b ul{margin:0 0 12px;padding-left:22px}#b li{margin:4px 0}#b b{color:#FFD5D6}
footer{padding:12px 28px;font:500 13px/1 ui-monospace,Menlo,monospace;color:#8DB6E3;border-top:1px solid rgba(255,255,255,.15)}
</style>
<header><span id="h"></span><span id="tm">00:00</span></header>
<div id="t"></div><div id="nx"></div><div id="b"></div>
<footer>→ / Space next · ← back · this window follows the deck</footer>`);
    pres.document.close();
    pres.addEventListener('keydown', e => {
      if (['ArrowRight', 'ArrowDown', ' ', 'PageDown', 'Enter'].includes(e.key)) { e.preventDefault(); next(); }
      else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); prev(); }
    });
    const tick = () => {
      if (!pres || pres.closed) return;
      const s = Math.floor((Date.now() - t0) / 1000);
      pres.document.getElementById('tm').textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
      setTimeout(tick, 1000);
    };
    tick();
    renderNotes();
  };

  const next = () => {
    const pending = steps(slides[cur]).filter(s => !s.classList.contains('on'));
    if (pending.length) { pending[0].classList.add('on'); return; }
    if (cur < N - 1) show(cur + 1);
  };
  const prev = () => {
    const done = steps(slides[cur]).filter(s => s.classList.contains('on'));
    if (done.length) { done[done.length - 1].classList.remove('on'); return; }
    if (cur > 0) show(cur - 1, true);
  };

  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const k = e.key;
    if (['ArrowRight', 'ArrowDown', ' ', 'PageDown', 'Enter'].includes(k)) { e.preventDefault(); next(); }
    else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(k)) { e.preventDefault(); prev(); }
    else if (k === 'Home') show(0);
    else if (k === 'End') show(N - 1, true);
    else if (k === 'f' || k === 'F') {
      document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
    }
    else if (k === 'n' || k === 'N') toggleNotes();
    else if (k === 'p' || k === 'P') openPresenter();
    hideHint();
  });

  // click: right two-thirds advance, left third goes back (feedback is the slide itself, instantly)
  document.getElementById('viewport').addEventListener('pointerup', e => {
    if (e.button !== 0) return;
    if (e.target.closest('a,button')) return;
    (e.clientX < innerWidth / 3 ? prev : next)();
    hideHint();
  });

  // scroll wheel / trackpad: one gesture = one step.
  // Trackpads keep firing momentum events after a flick, so after a step we stay
  // locked until the wheel has been quiet for a moment, then accept the next gesture.
  let wheelSum = 0, wheelLocked = false, wheelQuiet = null;
  addEventListener('wheel', e => {
    if (e.ctrlKey) return;                                 // pinch-zoom: leave it alone
    e.preventDefault();
    const d = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    clearTimeout(wheelQuiet);
    wheelQuiet = setTimeout(() => { wheelLocked = false; wheelSum = 0; }, 180);
    if (wheelLocked) return;
    wheelSum += e.deltaMode === 1 ? d * 16 : d;            // line-based mice → pixels
    if (Math.abs(wheelSum) < 40) return;                   // ignore tiny nudges
    (wheelSum > 0 ? next : prev)();
    wheelLocked = true; wheelSum = 0;
    hideHint();
  }, { passive: false });

  // swipe on touch
  let sx = null, sy = null;
  addEventListener('touchstart', e => { sx = e.touches[0].clientX; sy = e.touches[0].clientY; }, { passive: true });
  addEventListener('touchend', e => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) (dx < 0 ? next : prev)();
    sx = sy = null;
  }, { passive: true });

  const hideHint = () => { if (hint) hint.style.opacity = 0; };
  setTimeout(hideHint, 5000);

  // print / PDF: reveal everything
  addEventListener('beforeprint', () => slides.forEach(s => {
    s.classList.add('shown'); steps(s).forEach(x => x.classList.add('on')); runCounts(s, true);
  }));
  addEventListener('afterprint', () => slides.forEach((s, k) => { if (k !== cur) s.classList.remove('shown'); }));

  window.deckGo = n => show(n - 1, true);   // jump to slide n with every step shown

  const start = parseInt(location.hash.slice(1), 10);
  show(Number.isFinite(start) ? start - 1 : 0);
})();
