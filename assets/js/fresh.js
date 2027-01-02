/* Browsers keep a page for about ten minutes. This asks quietly whether a newer version has been published and, if so,
   loads it once, unless the visitor has already started using the page. */
(function () {
  const mark = (t) => (/<meta name="site-version" content="(\w+)">/.exec(t) || [])[1];
  const now = mark(document.head.innerHTML);
  if (!now || !/^http/.test(location.protocol)) return;
  let busy = false;
  ['pointerdown', 'keydown', 'input'].forEach((ev) => window.addEventListener(ev, () => { busy = true; }, { passive: true }));
  fetch(location.pathname, { cache: 'no-cache' }).then((r) => (r.ok ? r.text() : '')).then((t) => {
    const next = mark(t);
    if (!next || next === now || busy || sessionStorage.getItem('nyy1-fresh') === next) return;
    sessionStorage.setItem('nyy1-fresh', next);
    location.reload();
  }).catch(() => { /* offline, or storage is off: keep the page as it is */ });
})();
