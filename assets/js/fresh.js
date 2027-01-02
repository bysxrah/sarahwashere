/* Browsers keep a page for about ten minutes, and phones keep open tabs for days. This asks quietly whether a newer
   version has been published, when the page opens and again when someone comes back to it, and if so loads it once,
   unless the visitor is in the middle of the photos or the form. The 🍀 page has nothing to lose, so it always may. */
(function () {
  const mark = (t) => (/<meta name="site-version" content="(\w+)">/.exec(t) || [])[1];
  const now = mark(document.head.innerHTML);
  if (!now || !/^http/.test(location.protocol)) return;
  const free = /fortune/.test(location.pathname);
  let busy = false, asked = 0;
  ['pointerdown', 'keydown', 'input'].forEach((ev) => window.addEventListener(ev, () => { busy = !free; }, { passive: true }));
  const check = () => {
    if (busy || Date.now() - asked < 5000) return;
    asked = Date.now();
    fetch(location.pathname, { cache: 'no-cache' }).then((r) => (r.ok ? r.text() : '')).then((t) => {
      const next = mark(t);
      if (!next || next === now || busy || sessionStorage.getItem('nyy1-fresh') === next) return;
      sessionStorage.setItem('nyy1-fresh', next);
      if (window.nyy1Counted && performance.now() < 18e5) sessionStorage.setItem('nyy1-again', '1'); // the same visit: stats.js doesn't count it twice
      location.reload();
    }).catch(() => { /* offline, or storage is off: keep the page as it is */ });
  };
  check();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
  window.addEventListener('pageshow', (e) => { if (e.persisted) check(); }); // back or forward to a page the phone kept
})();
