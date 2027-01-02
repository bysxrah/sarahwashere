/* Visitor counts, kept by Umami (umami.is): visits, cities and which things get clicked. No cookies, and nothing typed
   into the print page's form is ever sent here. SITE is the Website ID from Umami; it is public by design.
   Your own visits: open the site once with ?me=1 on each of your devices and they stop counting (?me=0 undoes it). */
(function () {
  const SITE = 'a0230b26-3285-4d2d-9e2b-39b9bb2fa534', HOME = 'bysxrah.github.io';
  const me = new URLSearchParams(location.search).get('me');
  if (me === '1' || me === '0') {
    let ok = true;
    try { if (me === '1') localStorage.setItem('umami.disabled', '1'); else localStorage.removeItem('umami.disabled'); } catch (e) { ok = false; }
    window.addEventListener('load', () => { // after the page has drawn itself
      const n = document.createElement('p');
      n.textContent = !ok ? 'This browser wouldn’t save that.' : me === '1' ? 'Your visits on this device won’t be counted.' : 'Visits on this device are counted again.';
      n.setAttribute('role', 'status');
      n.style.cssText = 'position:fixed;z-index:999;left:50%;bottom:64px;transform:translateX(-50%);margin:0;padding:10px 16px;background:#222;color:#fff;font-size:12px;text-align:center';
      document.body.append(n); setTimeout(() => n.remove(), 6000);
    });
  }
  if (!SITE || location.hostname !== HOME) return; // previews and copies on a computer aren't counted

  // Anything that happens before Umami has loaded waits for it.
  let waiting = [];
  const send = (name, info) => { if (waiting) waiting.push([name, info]); else if (window.umami) window.umami.track(name, info); };
  const s = document.createElement('script');
  s.src = 'https://cloud.umami.is/script.js'; s.async = true;
  s.dataset.websiteId = SITE; s.dataset.excludeSearch = 'true'; s.dataset.excludeHash = 'true';
  s.onload = () => { const w = waiting; waiting = null; w.forEach((a) => send(...a)); };
  document.head.append(s);

  // How far people get. Milestones, not every photo: the free plan allows 100,000 records a month.
  const MARKS = [10, 25, 50, 100, 150], sent = {};
  const once = (name) => { if (!sent[name]) { sent[name] = true; send(name); } };
  let clicks = 0, furthest = 0;
  window.addEventListener('nyy1:step', (e) => {
    const d = e.detail; clicks++;
    if (d.move === 'open') once('Opened the stack');
    if (d.page === 'tag') once('Reached the last page');
    else if (d.page !== 'end') { furthest = Math.max(furthest, d.photo); MARKS.forEach((m) => { if (d.photo >= m) once(`Reached photo ${m}`); }); }
  });
  // On leaving (or switching away on a phone): the clicks since the last time this was sent, so nothing counts twice.
  const leave = () => { if (!clicks) return; send('Photo clicks', { clicks: String(clicks), furthest_photo: String(furthest) }); clicks = 0; };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') leave(); });
  window.addEventListener('pagehide', leave);

  // The links. On window, so a swipe that happens to end on one (stopped in site.js) isn't taken for a click.
  const LINKS = [['.st-order', 'Clicked Get the print'], ['.st-about', 'Clicked About'], ['.st-again', 'Clicked Back to the beginning'],
    ['.order-page .bar .now', 'Clicked Back (print page)'], ['.bar a[href="zine.html"]', 'Clicked Print (menu)'], ['.bar a', 'Clicked Sarah Was Here (menu)']];
  window.addEventListener('click', (e) => {
    const hit = e.target.closest && LINKS.find(([q]) => e.target.closest(q));
    if (hit) send(hit[1]);
  });
  window.addEventListener('nyy1:joined', () => send('Joined the list'));
})();
