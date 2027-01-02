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
  s.dataset.websiteId = SITE; s.dataset.excludeHash = 'true';
  // When fresh.js reloads the page for a newer version, the page view has already been counted.
  let again = false;
  try { again = sessionStorage.getItem('nyy1-again') === '1'; sessionStorage.removeItem('nyy1-again'); } catch (e) { /* storage is off, and so is that reload */ }
  if (again) s.dataset.autoPageview = 'false';
  const counted = () => { window.nyy1Counted = true; };
  s.onload = () => { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', counted); else counted(); const w = waiting; waiting = null; w.forEach((a) => send(...a)); };
  document.head.append(s);

  // How far people get. Milestones and one summary on leaving, not every photo: the free plan allows 100,000 records a
  // month, and each detail on an event counts as one. Photo numbers are the ones shown between Prev and Next.
  const MARKS = [10, 25, 50, 100, 150], sent = {};
  const once = (name) => { if (!sent[name]) { sent[name] = true; send(name); } };
  let clicks = 0, furthest = 0, place = '', moved = false;
  // Time on each photo, only while the page is in view; a look longer than a minute counts as a minute (they walked away).
  const looks = {}, LONG = 5, MOST = 3;
  let photo = 0, since = 0, told = 0;
  const pause = () => { if (photo && since) looks[photo] = (looks[photo] || 0) + Math.min(60, (performance.now() - since) / 1000); since = 0; };
  const resume = () => { since = photo ? performance.now() : 0; };
  window.addEventListener('nyy1:step', (e) => {
    const d = e.detail; pause();
    photo = d.page === 'end' || d.page === 'tag' || d.page === 'intro' ? 0 : d.photo; resume();
    place = { end: 'About', tag: 'the last page', intro: 'the opening photo' }[d.page] || `photo ${d.photo}`;
    moved = true;
    if (d.move === 'open') once('Opened the stack');
    if (d.move !== 'about' && d.move !== 'home') clicks++; // those are links, counted below
    if (d.page === 'tag') once('Reached the last page');
    if (photo) { furthest = Math.max(furthest, photo); MARKS.forEach((m) => { if (photo >= m) once(`Reached photo ${m}`); }); }
  });
  // On leaving, or switching away on a phone. If they come back and move on, only what's new is sent.
  const leave = () => {
    pause();
    if (!moved) return;
    moved = false;
    if (clicks) send('Photo clicks', { clicks: String(clicks), furthest_photo: String(furthest) });
    clicks = 0;
    send(`Left at ${place}`);
    // the photos they looked at longest, at most three a visit
    Object.entries(looks).filter(([, s]) => s >= LONG).sort((a, b) => b[1] - a[1]).slice(0, MOST - told)
      .forEach(([n, s]) => { told++; looks[n] = -Infinity; send(`Lingered on photo ${n}`, { seconds: String(Math.round(s)) }); });
  };
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') leave(); else resume(); });
  window.addEventListener('pagehide', leave);
  window.addEventListener('pageshow', (e) => { if (e.persisted) resume(); });

  // How long people stay, with the page in view. Umami's own visit duration only measures from one page to the next, so
  // it reads zero for anyone who stays with the photos.
  const STAYS = [[30, '30 seconds'], [60, '1 minute'], [180, '3 minutes'], [300, '5 minutes'], [600, '10 minutes']];
  let stayed = 0;
  const clock = setInterval(() => {
    if (document.visibilityState !== 'visible' || /zine|fortune/.test(location.pathname)) return; // the photos, not the print or 🍀 pages
    stayed++;
    if (STAYS.length && stayed >= STAYS[0][0]) once(`Stayed ${STAYS.shift()[1]}`);
    if (!STAYS.length) clearInterval(clock);
  }, 1000);

  // The links. On window, so a swipe that happens to end on one (stopped in site.js) isn't taken for a click.
  const LINKS = [['.fortune-save', 'Clicked Save my luck'], ['.st-order', 'Clicked Get the print'], ['.st-about', 'Clicked About'], ['.st-again', 'Clicked Back to the beginning'],
    ['.order-page .bar .now', 'Clicked Back (print page)'], ['.fortune-page .bar .now', 'Clicked Back (🍀 page)'], ['.bar a[href="fortune.html"]', 'Clicked 🍀 (menu)'], ['.bar a[href="zine.html"]', 'Clicked Print (menu)'], ['.bar a', 'Clicked Sarah Was Here (menu)']];
  window.addEventListener('click', (e) => {
    const hit = e.target.closest && LINKS.find(([q]) => e.target.closest(q));
    if (hit) send(hit[1]);
  });
  window.addEventListener('nyy1:joined', () => send('Joined the list'));
})();
