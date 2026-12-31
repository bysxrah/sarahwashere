/* New York, Year One: the public website.
   Renders everything from one data object (window.NYY1_SITE in the exported site,
   or live data from the editor in preview.html). No dependencies. */
(function () {
  'use strict';

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
  const pad = (n) => String(n).padStart(2, '0');

  /* "(14.09.2025, SUN)", or "(09.2025)" when only the month is known */
  function zineDate(date, approx) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date || '');
    if (!m) return '';
    if (approx) return `(${m[2]}.${m[1]})`;
    const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    return `(${m[3]}.${m[2]}.${m[1]}, ${DAYS[d.getUTCDay()]})`;
  }
  const keyDate = (k) => `${k.slice(5, 7)}.${k.slice(0, 4)}`;

  function metaHTML(p) {
    const txt = (p.title ? `<p class="t">${esc(p.title)}</p>` : '') + (p.caption ? `<p class="c">${esc(p.caption)}</p>` : '');
    return `<figcaption class="meta"><div class="txt">${txt}</div><span class="date">${p.noDate ? '' : esc(zineDate(p.date, p.approx))}</span></figcaption>`;
  }
  function imgHTML(p, w, extra) {
    const srcset = p.thumb && p.thumb !== p.src ? ` srcset="${esc(p.thumb)} 1000w, ${esc(p.src)} 2400w" sizes="${Math.round(w)}px"` : '';
    return `<img src="${esc(p.src)}"${srcset} width="${p.w}" height="${p.h}" alt="${esc(p.title || p.caption || 'Photograph')}" loading="lazy" decoding="async" data-id="${esc(p.id)}" ${extra || ''}>`;
  }

  /* The background layer: the paper reads like the inside of a book. Lines of very pale typed text, your own
     words, fill the page with margins, justified lines and indented paragraphs, and scroll with the page as if
     printed on it. A few words at a time darken softly and fade back. Text and captions sit on plain paper above
     it. One canvas the size of the screen, redrawn only as you scroll or while a word is fading. Still for
     visitors who turn off motion; hidden from screen readers; paused while a photo is open.
     Website setting: on (default) or off, and the text itself. */
  function backdrop(data, root) {
    let cv = document.querySelector('canvas.bg-book');
    if (cv && cv._stop) cv._stop();
    const paras = String(data.backdropText || '').split(/\n\s*\n|\n/).map((t) => t.replace(/\s+/g, ' ').trim()).filter(Boolean);
    if (data.backdrop === 'off' || !paras.length) { if (cv) cv.remove(); return; }
    if (!cv) {
      cv = document.createElement('canvas'); cv.className = 'bg-book'; cv.setAttribute('aria-hidden', 'true');
      document.body.prepend(cv);
    }
    // A photo's own words are real text in a layer just above the canvas (under the photos), not drawn on it: the
    // browser then sets them exactly as sharply as the rest of the site, on any screen and at any zoom.
    document.querySelectorAll('.bg-words').forEach((e) => e.remove());
    const layer = document.createElement('div'); layer.className = 'bg-words'; layer.setAttribute('aria-hidden', 'true'); cv.after(layer);
    const still = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
    const ctx = cv.getContext('2d');
    const BASE = 0.065, PEAK = 0.24, LIFE = 2400;
    // Your own text on the page: the book lines fade away softly around it, with no edge.
    const TEXT = '.st-copy, .foot .copy, .st-fin p, .st-fin button, .st-end-word, .st-intro p, .st-cap p, .st-cap .date, .st-nav > *, .cover-text p, .chapter-head p, .plate .meta .t, .plate .meta .c, .plate .meta .date, .closing-text p, .foot p, .foot .row > *, .index h2, .index li a, .sample-note, .end-art img';
    let clear = [], measuredH = 0;
    function measure() {
      const sy = window.scrollY || 0;
      measuredH = document.documentElement.scrollHeight; maskKey = '';
      clear = [...root.querySelectorAll(TEXT)].map((e) => {
        if (e.tagName === 'IMG') return null;
        // the words themselves, not the whole box
        const r = document.createRange(); r.selectNodeContents(e); const b = r.getBoundingClientRect();
        return b.width && b.height ? [b.left, b.top + sy, b.width, b.height] : null;
      }).filter(Boolean);
    }
    let stopped = false, raf = 0, W = 0, H = 0, dpr = 1, lh = 0, lines = [], live = new Map(), tick = 0, lastS = -1, font = '';
    // A photo's words highlighted in the page (the stack version): each fades in and out over time.
    // letters start on whole screen pixels: between two pixels they'd look soft
    const snap = (v) => Math.round(v * dpr) / dpr;
    let dprSeen = 0;
    // the soft shapes that fade the page's lines around your text, drawn once and reused until the text moves
    const mask = document.createElement('canvas'), MS = 0.5; let maskKey = '';
    let hls = [], pendingHL = null, margin = 20, hlReady = false;
    cv._highlight = (...a) => highlight(...a);
    // the height the words would take below the pile on a narrow screen (full width), so renderStack can keep room for them
    cv._measure = (text) => {
      if (!text || !lh) return 0;
      ctx.font = font;
      const sp = ctx.measureText(' ').width, cw = ctx.measureText('M').width, width = Math.min(W - 2 * margin, cw * 52);
      let rows = 1, used = 0;
      for (const w of text.split(/\s+/).filter(Boolean)) { const len = ctx.measureText(w).width, add = (used ? sp : 0) + len; if (used && used + add > width) { rows++; used = len; } else used += add; }
      return rows * lh;
    };
    const STOP = new Set(['that', 'this', 'with', 'from', 'have', 'were', 'what', 'when', 'your', 'they', 'them', 'their', 'there', 'then', 'than', 'into', 'onto', 'over', 'just', 'like', 'some', 'very', 'been', 'will', 'would']);
    const norm = (w) => { const t = String(w).toLowerCase().replace(/[^a-z0-9\u00c0-\u024f]+/g, ''); return t.length >= 4 && !STOP.has(t) ? t : ''; };
    const hlAlpha = (h, now) => { if (still.matches) return h.to; const u = Math.min(1, Math.max(0, (now - h.t0) / h.dur)); const e = u * u * (3 - 2 * u); return h.from + (h.to - h.from) * e; };
    /* Set text into the lines of the page, near the pile but clear of it. pile and limits are screen rects
       ({left, top, right, bottom}); key varies the spot. Returns false if it doesn't fit anywhere. */
    function highlight(text, key, pile, limits, delay) {
      if (!hlReady) { pendingHL = [text, key, pile, limits, delay]; return true; }
      const now = performance.now();
      hls.forEach((h) => { if (h.to !== 0) { h.from = hlAlpha(h, now); h.to = 0; h.t0 = now; h.dur = 380; } });
      queue();
      if (!text) return true;
      ctx.font = font;
      const sp = ctx.measureText(' ').width, cw = ctx.measureText('M').width, s = window.scrollY || 0;
      const words = text.split(/\s+/).filter(Boolean).map((w) => ({ w, len: ctx.measureText(w).width }));
      const wrap = (width) => { const rows = []; let row = [], used = 0; for (const w of words) { const add = (row.length ? sp : 0) + w.len; if (row.length && used + add > width) { rows.push(row); row = []; used = 0; } row.push(w); used += (row.length > 1 ? sp : 0) + w.len; } if (row.length) rows.push(row); return rows; };
      const top = Math.max(limits.top, 64), bottom = Math.min(limits.bottom, H - 8);
      const gapX = 30, gapY = 14;
      const R = [];
      const side = (x0, x1, y0, y1, align) => R.push({ x0, x1, y0: Math.max(y0, top), y1: Math.min(y1, bottom), align });
      side(margin, pile.left - gapX, pile.top - lh, pile.bottom + lh, 'right');
      side(pile.right + gapX, W - margin, pile.top - lh, pile.bottom + lh, 'left');
      side(margin, W - margin, top, pile.top - gapY, 'center');
      side(margin, W - margin, pile.bottom + gapY, bottom, 'center');
      let rnd = 2166136261; for (const ch of String(key)) rnd = Math.imul(rnd ^ ch.charCodeAt(0), 16777619);
      const r01 = () => (((rnd = Math.imul(rnd ^ (rnd >>> 15), 2246822507)) >>> 0) / 4294967296);
      const flip = r01() < 0.5;
      // beside the pile on a wide screen; on a narrow one just under it (see steady() in renderStack)
      const order = (W >= 700 ? (flip ? [0, 1, 2, 3] : [1, 0, 3, 2]) : [3, 2]).map((i) => R[i]);
      for (const g of order) {
        const avail = g.x1 - g.x0;
        if (avail < cw * 12) continue;
        const width = Math.min(avail, cw * (W < 700 ? 52 : 30)); // phones: the full width, so longer words still fit above or below the pile
        let rows = wrap(width);
        if (rows.some((row) => row.length === 1 && row[0].len > width)) continue;
        // phones: centred lines of about the same length, so the last one isn't a single leftover word
        if (W < 700) for (let t = width - cw; t > cw * 12; t -= cw) { const r = wrap(t); if (r.length > rows.length || r.some((row) => row.length === 1 && row[0].len > t)) break; rows = r; }
        // lines that sit wholly inside the region
        const fs = lh / 1.85; // font size
        const first = Math.ceil((g.y0 + fs + s + lh * 0.3) / lh - 1), last = Math.floor((g.y1 - fs * 0.35 + s + lh * 0.3) / lh - 1);
        const room = last - first + 1;
        if (room < rows.length) continue;
        // phones: the line right under the pile (or right above it); computers: a varied spot beside it, as before
        const li0 = W < 700 ? (g === R[3] ? first : last - rows.length + 1) : first + Math.floor(r01() * (room - rows.length + 1));
        const wmax = Math.max(...rows.map((row) => row.reduce((t, w, i) => t + w.len + (i ? sp : 0), 0)));
        let x0 = g.align === 'right' ? g.x1 - wmax : g.align === 'left' ? g.x0 : g.x0 + (avail - wmax) * (0.2 + 0.6 * r01());
        x0 = W < 700 ? (W - wmax) / 2 : Math.max(g.x0, Math.min(x0, g.x1 - wmax));
        const placed = rows.map((row) => { let x = W < 700 ? (W - row.reduce((t, w, i) => t + w.len + (i ? sp : 0), 0)) / 2 : x0; return row.map((w) => { const o = { w: w.w, x }; x += w.len + sp; return o; }); });
        const box = document.createElement('div'), fm = ctx.measureText('Mg');
        const up = fm.fontBoundingBoxAscent || fs * 1.025, down = fm.fontBoundingBoxDescent || fs * 0.275, base = (lh - up - down) / 2 + up;
        box.style.opacity = '0'; box.style.font = font; box.style.lineHeight = lh + 'px';
        rows.forEach((row, r) => {
          const p = document.createElement('div'); p.textContent = row.map((w) => w.w).join(' ');
          p.style.left = snap(placed[r][0].x) + 'px'; p.style.top = snap((li0 + r + 1) * lh - lh * 0.3 - base) + 'px'; box.append(p);
        });
        layer.append(box);
        hls.push({ el: box, rows: placed, tokens: new Set(words.map((w) => norm(w.w)).filter(Boolean)), li0, x0, x1: x0 + wmax, sp, from: 0, to: 1, t0: now + (still.matches ? 0 : 160 + (delay || 0)), dur: 520 });
        queue();
        return true;
      }
      return false;
    }

    const ink = (a) => `rgba(42, 40, 37, ${a.toFixed(3)})`;
    // Lay out the book: paragraphs in a varied order (the same every visit), justified to the margins.
    function layout() {
      dpr = Math.min(4, dprSeen = window.devicePixelRatio || 1); // the screen's own resolution (3 on most phones), so the words are sharp
      W = window.innerWidth; H = window.innerHeight;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.style.width = cv.width / dpr + 'px'; cv.style.height = cv.height / dpr + 'px'; maskKey = '';
      const size = W < 600 ? 11 : 13;
      font = `400 ${size}px ${getComputedStyle(root).getPropertyValue('--mono') || 'monospace'}`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.font = font; ctx.textBaseline = 'alphabetic';
      lh = Math.round(size * 1.85);
      // Two columns on a wide screen, like an open book; one on a phone.
      margin = Math.max(20, Math.min(96, W * 0.06)); const ncol = W >= 900 ? 2 : 1, gutter = margin * 1.5;
      const width = (W - 2 * margin - (ncol - 1) * gutter) / ncol, space = ctx.measureText(' ').width, indent = space * 4;
      const need = Math.ceil((document.documentElement.scrollHeight + H) / lh) + 4;
      const column = (x0, seedStart) => {
        let seed = seedStart; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
        const out = [];
        let order = [], k = 0;
        while (out.length < need) {
          if (k >= order.length) { order = paras.map((p, i) => [rnd(), i]).sort((a, b) => a[0] - b[0]).map((x) => x[1]); k = 0; }
          // A book paragraph runs two to four of yours together, so the lines fill out like printed prose.
          let text = paras[order[k++]];
          for (let m = 1 + Math.floor(rnd() * 3); m > 0 && k < order.length; m--) text += ' ' + paras[order[k++]];
          const words = text.split(' ').map((w) => ({ w, len: ctx.measureText(w).width }));
          let i = 0, first = true;
          while (i < words.length) {
            const start = first ? indent : 0; let used = start, j = i;
            while (j < words.length && (j === i || used + space + words[j].len <= width)) { used += (j > i ? space : 0) + words[j].len; j++; }
            const row = words.slice(i, j), last = j >= words.length;
            let gap = !last && row.length > 1 ? (width - start - row.reduce((t, x) => t + x.len, 0)) / (row.length - 1) : space;
            if (gap > space * 2.6) gap = space; // a line that would stretch too far stays ragged, as a typesetter would
            let x = x0 + start;
            out.push(row.map((r) => { const o = { w: r.w, x, len: r.len }; x += r.len + gap; return o; }));
            i = j; first = false;
          }
          if (rnd() < 0.2) out.push([]); // now and then a blank line between paragraphs
        }
        return out;
      };
      const cols = Array.from({ length: ncol }, (_, c) => column(margin + c * (width + gutter), 1972 + c * 7919));
      lines = Array.from({ length: need }, (_, i) => cols.flatMap((col) => col[i] || []));
    }
    function draw(now) {
      raf = 0;
      if (stopped || document.querySelector('.lb.open') || document.hidden) return;
      if ((window.devicePixelRatio || 1) !== dprSeen) { layout(); measure(); } // moved to another screen, or zoomed
      const s = window.scrollY || 0;
      const top = Math.floor(s / lh), n = Math.ceil(H / lh) + 1;
      // start a new word fading now and then, somewhere on the screen
      if (!still.matches && now - tick > 260 && live.size < 7) {
        tick = now;
        const li = top + Math.floor(Math.random() * n), row = lines[li];
        if (row && row.length) { const key = li + ':' + Math.floor(Math.random() * row.length); if (!live.has(key)) live.set(key, now); }
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.font = font; ctx.fillStyle = ink(BASE);
      const hla = hls.map((h) => ({ h, a: hlAlpha(h, now) })).filter((x) => x.a > 0.001 || x.h.to > 0);
      hls = hls.filter((h) => { const gone = h.to === 0 && hlAlpha(h, now) <= 0.001; if (gone) h.el.remove(); return !gone; });
      for (let li = top; li < top + n && li < lines.length; li++) {
        const y = snap((li + 1) * lh - s - lh * 0.3);
        // where a photo's words are set into this line, the page's own words make way for them
        const here = hla.filter((x) => li >= x.h.li0 && li < x.h.li0 + x.h.rows.length);
        for (const o of lines[li]) {
          let k = 1;
          for (const x of here) if (o.x + o.len > x.h.x0 - x.h.sp && o.x < x.h.x1 + x.h.sp) k = Math.min(k, 1 - x.a);
          // the highlighted words appear once: the same words elsewhere in the page step back meanwhile
          if (hla.length) { const t = norm(o.w); if (t) for (const x of hla) if (x.h.tokens.has(t)) k = Math.min(k, 1 - x.a); }
          if (k <= 0.01) continue;
          if (k < 1) { ctx.fillStyle = ink(BASE * k); ctx.fillText(o.w, snap(o.x), y); ctx.fillStyle = ink(BASE); } else ctx.fillText(o.w, snap(o.x), y);
        }
      }
      for (const [key, t0] of live) {
        const u = (now - t0) / LIFE;
        if (u >= 1) { live.delete(key); continue; }
        const [li, wi] = key.split(':').map(Number), o = lines[li] && lines[li][wi];
        if (!o || li < top - 1 || li > top + n) { live.delete(key); continue; }
        // never behind a photo's words: a dark word there would smudge them
        let k = 1; for (const { h, a } of hla) if ((li >= h.li0 && li < h.li0 + h.rows.length && o.x + o.len > h.x0 - h.sp && o.x < h.x1 + h.sp) || h.tokens.has(norm(o.w))) k = Math.min(k, 1 - a);
        if (k <= 0.01) continue;
        ctx.fillStyle = ink((PEAK - BASE) * k * Math.sin(Math.PI * u) ** 2); // on top of the pale word already there
        ctx.fillText(o.w, snap(o.x), snap((li + 1) * lh - s - lh * 0.3));
      }
      // fade the lines out around your text: a soft shadow of each text box, drawn as an eraser
      if (document.documentElement.scrollHeight !== measuredH) measure(); // the page moved (fonts, images)
      if (clear.length) {
        const key = s + '|' + W + '|' + H;
        if (key !== maskKey) {
          maskKey = key; mask.width = Math.ceil(W * MS); mask.height = Math.ceil(H * MS);
          const m = mask.getContext('2d'), OFF = 100000, pad = 14;
          m.shadowColor = 'rgba(0, 0, 0, 0.92)'; m.shadowBlur = 24 * MS; m.shadowOffsetX = OFF; m.fillStyle = '#000';
          for (const [x, y, w, h] of clear) {
            const ty = y - s;
            if (ty + h + 40 < 0 || ty - 40 > H) continue;
            m.fillRect((x - pad) * MS - OFF, (ty - pad) * MS, (w + 2 * pad) * MS, (h + 2 * pad) * MS);
          }
        }
        ctx.save(); ctx.globalCompositeOperation = 'destination-out';
        ctx.drawImage(mask, 0, 0, mask.width / MS, mask.height / MS);
        ctx.restore();
      }
      // the photo's own words, set into the lines in black: they fade in and out with the lines making way
      for (const { h, a } of hla) h.el.style.opacity = a > 0.999 ? '' : a.toFixed(3);
      lastS = s;
      if (live.size || !still.matches || hls.some((h) => hlAlpha(h, now) !== h.to)) queueLater();
    }
    // While words are fading, about 30 frames a second; otherwise only when you scroll.
    let timer = 0;
    const queue = () => { if (!raf) raf = requestAnimationFrame(draw); };
    const queueLater = () => { if (!timer) timer = setTimeout(() => { timer = 0; queue(); }, 33); };
    let rt = 0, lastW = 0;
    const relayout = () => { layout(); measure(); queue(); };
    const onResize = () => { clearTimeout(rt); rt = setTimeout(() => { if (window.innerWidth !== lastW || Math.abs(window.innerHeight - H) > 120) { lastW = window.innerWidth; relayout(); } else queue(); }, 120); };
    // The page grows a little as photos load; add lines if it outgrows the book.
    const grow = () => { if ((window.scrollY + H * 2) / lh > lines.length) relayout(); };
    const onScroll = () => { queue(); grow(); };
    cv._stop = () => { stopped = true; layer.remove(); cancelAnimationFrame(raf); clearTimeout(timer); clearTimeout(rt); window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onResize); document.removeEventListener('visibilitychange', queue); if (still.removeEventListener) still.removeEventListener('change', queue); };
    const start = () => {
      if (stopped) return;
      lastW = window.innerWidth; layout(); measure(); queue();
      // fonts and late images can shift text a little; measure again
      setTimeout(() => { if (!stopped) { measure(); queue(); } }, 1500);
      window.addEventListener('load', () => { if (!stopped) { measure(); queue(); } });
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onResize);
      document.addEventListener('visibilitychange', queue);
      if (still.addEventListener) still.addEventListener('change', queue);
      cv._queue = queue;
      cv._remeasure = () => { measure(); queue(); };
      hlReady = true; if (pendingHL) { const p = pendingHL; pendingHL = null; if (cv._onLate) cv._onLate(highlight(...p)); }
      requestAnimationFrame(() => cv.classList.add('on'));
    };
    // Wait for the typewriter font, then fade in.
    const fam = (getComputedStyle(root).getPropertyValue('--mono') || 'monospace').split(',')[0].trim();
    const ready = document.fonts && document.fonts.load ? document.fonts.load(`13px ${fam}`).catch(() => {}) : Promise.resolve();
    Promise.race([ready, new Promise((r) => setTimeout(r, 1500))]).then(() => setTimeout(start, 300));
  }

  /* The stack version of the website (Story & cover > Website > Website style). At first only your opening
     polaroid and the title. Open it and your photos drop onto it one after another, landing with small tilts
     until they make a real pile. Then the top polaroid slides off to show the next (click, swipe, or the arrow
     keys), with its title and caption underneath. After the last one: the closing photo, About and your tag.
     Polaroids keep their true sizes relative to each other: a wide one is twice as wide as a mini. */
  function renderStack(data, root) {
    const cover = data.cover, closing = data.closing;
    const deck = [];
    data.chapters.forEach((c) => c.photos.forEach((p) => deck.push(p)));
    if (!deck.length && cover) deck.push(cover);
    const still = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
    const DEPTH = 7, DROP = Math.min(9, deck.length), EASE = 'cubic-bezier(.22,.7,.2,1)';
    // the same small tilt and offset for a photo every time
    const pose = (p, k) => {
      let h = 2166136261; for (const ch of String(p.id) + (k || '')) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
      const r = (n) => (((h = Math.imul(h ^ (h >>> 13), 1274126177)) >>> 0) / 4294967296) * 2 - 1;
      return { r: r() * 4.5, x: r() * 14, y: r() * 10 };
    };
    root.innerHTML = `${data.hasSamples ? '<div class="sample-note">Showing sample illustrations. Replace them with your own photos in the editor.</div>' : ''}
      <header class="bar"><a href="#top" class="home st-home">${esc(data.title)}</a><span class="st-right">${window.NYY1_TYPE_SOUND ? '<button class="st-sound" aria-pressed="false">Sound off</button>' : ''}<a href="order.html" class="now">Order</a><a href="#about" class="now st-about">About</a></span></header>
      <main class="st" aria-label="${esc(data.title)}">
        <div class="st-stage" aria-live="polite"></div>
        <div class="st-under">
          <div class="st-intro">${data.subtitle ? `<p class="t">${esc(data.subtitle)}</p>` : ''}${data.intro ? `<p>${esc(data.intro)}</p>` : ''}<p><button class="st-open" aria-label="Open the stack"><span class="on"></span><span class="off"></span></button></p></div>
          <div class="st-cap" hidden></div>
          <div class="st-nav" hidden><button class="st-prev">← Prev</button><span class="count"></span><button class="st-next">Next →</button></div>
        </div>
        <section class="st-end col" hidden aria-label="About">
          <div class="st-end-about">
          ${closing ? `<figure class="st-end-photo"><img src="${esc(closing.src)}" width="${closing.w}" height="${closing.h}" alt="${esc(closing.title || 'Photograph')}" decoding="async"></figure>` : ''}
          ${data.about ? `<div class="closing-text"><p class="t">About</p>${data.about.split(/\n\s*\n/).map((t) => `<p>${esc(t.trim())}</p>`).join('')}</div>` : ''}
          </div>
          <div class="st-end-tag" hidden>
          ${data.endArt && data.endArt.src ? `<div class="end-art"><img src="${esc(data.endArt.src)}" width="${data.endArt.w}" height="${data.endArt.h}" alt="${esc(data.endArt.alt || data.title)}" decoding="async"></div>` : `<p class="st-end-word">${esc(data.title)}</p>`}
          <div class="st-fin"><p>End of year one.</p><a class="st-order" href="order.html">Order the printed zine</a><button class="st-again">Back to the beginning</button></div>
          </div>
        </section>
      </main>${data.copyright ? `<p class="st-copy">${esc(data.copyright)}</p>` : ''}`;
    root.id = root.id || 'top';
    document.title = data.title;
    const stage = root.querySelector('.st-stage'), cap = root.querySelector('.st-cap'), nav = root.querySelector('.st-nav'),
      intro = root.querySelector('.st-intro'), end = root.querySelector('.st-end'), main = root.querySelector('.st');
    const refreshBg = () => { const bg = document.querySelector('canvas.bg-book'); if (bg && bg._remeasure) setTimeout(bg._remeasure, 30); };
    // sizes: the biggest polaroid fills the stage; the rest keep their size relative to it
    let scale = 1;
    const fit = () => {
      const all = deck.concat(cover ? [cover] : []);
      const mw = Math.max(...all.map((p) => p.w || 1)), mh = Math.max(...all.map((p) => p.h || 1));
      const room = stage.clientWidth < 600 ? 0.84 : 0.9; // leave room for the tilt
      // phones keep a little more room under the photo for its words
      scale = Math.min(stage.clientWidth * room / mw, stage.clientHeight * (window.innerWidth < 700 ? 0.8 : 0.88) / mh);
      spot = narrow() ? steady() : null;
    };
    /* Phones: every photo has the same centre and every caption starts on the same line, whether or not a photo has
       words. The room is worked out once, from your longest caption and the furthest any polaroid can reach in the
       pile; if a small screen can't hold both, all the polaroids get a little smaller together. */
    const CAPGAP = 14; // clear space between the pile and its words
    const narrow = () => window.innerWidth < 700;
    const wordsOf = (p) => p.words || [p.title, p.caption].filter(Boolean).join(' / ');
    let spot = null;
    function steady() {
      const txt = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect(); };
      const menu = root.querySelector('.bar .home'), low = nav.querySelector('.st-prev'); if (!menu || !low) return null;
      const hid = nav.hidden; nav.hidden = false; const top = txt(menu).bottom, bottom = txt(low).top, floor = nav.getBoundingClientRect().top - 10; nav.hidden = hid;
      if (!(bottom > top)) return null;
      const bg = document.querySelector('canvas.bg-book'), lh = 20, fs = lh / 1.85, W = window.innerWidth;
      const perLine = Math.floor((W - 2 * Math.max(20, W * 0.06)) / 6.6) - 4; // for a moment, before the page's font is ready
      const words = Math.max(0, ...deck.map((p) => { const t = wordsOf(p); return t ? (bg && bg._measure && bg._measure(t)) || Math.ceil(t.length / perLine) * lh : 0; }));
      for (;;) {
        const e = { x: 0, up: 0, down: 0 };
        const reach = (p, q) => {
          const w = (p.w || 800) * scale, h = (p.h || 1000) * scale, a = Math.abs(q.r) * Math.PI / 180;
          const hw = (w * Math.cos(a) + h * Math.sin(a)) / 2, hh = (w * Math.sin(a) + h * Math.cos(a)) / 2;
          e.x = Math.max(e.x, hw + Math.abs(q.x)); e.up = Math.max(e.up, hh - q.y); e.down = Math.max(e.down, hh + q.y);
        };
        deck.forEach((p) => { reach(p, pose(p)); reach(p, pose(p, 'pile')); const t = pose(p, 'under'); reach(p, { x: t.x * 1.4, y: t.y * 1.3, r: t.r * 1.3 }); });
        if (cover) reach(cover, pose(cover, 'base'));
        const need = e.down + CAPGAP + (words ? words + 8 : 0);
        let cy = Math.min((top + bottom) / 2 - lh / 2, floor - need - lh);
        if (cy - e.up < top + 8 && scale > 0.05) { scale *= 0.98; continue; }
        // the words sit on the page's own lines: move the photos down to the exact gap above the nearest one
        const y0 = cy + e.down + CAPGAP, line = Math.ceil((y0 + fs + lh * 0.3) / lh - 1);
        cy = Math.floor(cy + (line + 1) * lh - fs - lh * 0.3 - y0) - 1; // a hair above, so rounding can't push the words a line down
        return { cy, left: W / 2 - e.x, right: W / 2 + e.x, top: cy - e.up, bottom: cy + e.down + CAPGAP - 14 };
      }
    }
    // Once the pile is out, it sits midway between the menu and Prev / Next, the same space above and below.
    let shift = 0;
    const centre = (on) => {
      shift = 0;
      if (on) {
        const txt = (el) => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect(); };
        const menu = root.querySelector('.bar .home'), sr = stage.getBoundingClientRect();
        if (on === 'intro') {
          // home page: the opening photo and your lines just under it, as one group, midway between the menu and the
          // bottom of the window
          if (menu && base && sr.height) {
            const top = txt(menu).bottom, ph = base.getBoundingClientRect().height, ih = intro.getBoundingClientRect().height, gap = 34;
            const cp = root.querySelector('.st-copy'), floor = cp && !cp.hidden ? cp.getBoundingClientRect().top - 12 : innerHeight;
            const groupTop = top + Math.max(16, (floor - top - (ph + gap + ih)) / 2);
            shift = Math.round(groupTop + ph / 2 - (sr.top + sr.height / 2));
            intro.style.bottom = Math.max(innerHeight - floor + 8, Math.round(innerHeight - (groupTop + ph + gap + ih))) + 'px';
          }
        } else {
          const low = nav.querySelector('.st-prev');
          if (spot && sr.height) shift = Math.round(spot.cy - (sr.top + sr.height / 2));
          else if (menu && low && sr.height) shift = Math.round((txt(menu).bottom + txt(low).top) / 2 - (sr.top + sr.height / 2));
        }
      }
      stage.style.setProperty('--shift', shift + 'px');
    };
    const card = (p, k) => {
      const f = document.createElement('figure'); f.className = 'st-card';
      const q = pose(p, k), w = (p.w || 800) * scale, h = (p.h || 1000) * scale;
      Object.assign(f.style, { width: w + 'px', height: h + 'px' });
      f._base = `translate(-50%, -50%) translate(${q.x.toFixed(1)}px, ${q.y.toFixed(1)}px) rotate(${q.r.toFixed(2)}deg)`;
      f._q = q; f._w = w; f.style.transform = f._base;
      f.innerHTML = `<img src="${esc(p.src)}" alt="${esc(p.title || p.caption || 'Photograph')}" decoding="async" draggable="false">`;
      return f;
    };
    let base = null, cards = [], bulk = [], idx = 0, state = 'intro', running = [];
    const finishAll = () => { running.forEach((a) => { try { a.finish(); } catch (e) { /* gone */ } }); running = []; };
    const anim = (el, frames, opt) => { const a = el.animate(frames, Object.assign({ fill: 'none' }, opt)); running.push(a); a.finished.catch(() => {}).then(() => { running = running.filter((x) => x !== a); }); return a; };
    function caption(delay) {
      const p = deck[idx];
      cap.innerHTML = p ? `<div class="txt">${p.words ? `<p class="t">${esc(p.words)}</p>` : `${p.title ? `<p class="t">${esc(p.title)}</p>` : ''}${p.caption ? `<p class="c">${esc(p.caption)}</p>` : ''}`}</div><span class="date">${p.noDate ? '' : esc(zineDate(p.date, p.approx))}</span>` : '';
      nav.querySelector('.count').textContent = `${pad(idx + 1)} / ${pad(deck.length)}`;
      refreshBg();
      inPage(p ? wordsOf(p) : '', delay);
    }
    /* The photo's words, set into the book-page background in black, near the pile and clear of it.
       The caption under the photo is then only for screen readers; with the background off it shows as usual. */
    function pileRect() {
      if (spot && narrow()) return spot;
      const sr = stage.getBoundingClientRect(), cx = sr.left + sr.width / 2, cy = sr.top + sr.height / 2 + shift;
      const r = { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity };
      cards.concat(base ? [base] : [], bulk, under).forEach((c) => {
        if (!c || !c.isConnected || !c._q) return;
        const w = c._w, h = parseFloat(c.style.height) || w, a = Math.abs(c._q.r) * Math.PI / 180;
        const hw = (w * Math.cos(a) + h * Math.sin(a)) / 2, hh = (w * Math.sin(a) + h * Math.cos(a)) / 2;
        r.left = Math.min(r.left, cx + c._q.x - hw); r.right = Math.max(r.right, cx + c._q.x + hw);
        r.top = Math.min(r.top, cy + c._q.y - hh); r.bottom = Math.max(r.bottom, cy + c._q.y + hh);
      });
      return r;
    }
    function inPage(text, delay) {
      const bg = document.querySelector('canvas.bg-book');
      const words = cap.querySelector('.txt');
      if (!bg || !bg._highlight) { cap.classList.remove('words-in-page'); return; }
      cap.classList.toggle('words-in-page', !!text && !!words); // first, so the nav sits where it will be
      const sr = stage.getBoundingClientRect(), nr = nav.getBoundingClientRect();
      bg._onLate = (ok) => cap.classList.toggle('words-in-page', !!ok && !!text);
      const ok = text && state !== 'intro' ? bg._highlight(text, deck[idx] && deck[idx].id, pileRect(), { top: sr.top, bottom: (nav.hidden ? sr.bottom : nr.top - 10) }, delay || 0) : bg._highlight('', '', null, null);
      cap.classList.toggle('words-in-page', !!ok && !!text && !!words);
    }
    // Keep the top few polaroids of the pile on the page, the current one on top.
    function fill() {
      for (let i = cards.length; i < DEPTH && idx + i < deck.length; i++) {
        const c = card(deck[idx + i]); c.style.zIndex = String(100 - i); c._i = idx + i;
        stage.insertBefore(c, base ? base.nextSibling : stage.firstChild);
        cards.push(c);
        if (!still.matches && state === 'pile') anim(c, [{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
      }
      // Polaroids aren't keyboard stops (Safari outlines anything focusable you click); Next, Prev and the arrow keys do it.
      cards.forEach((c, i) => { if (!c._swinging) c.style.zIndex = String(100 - i); c.removeAttribute('tabindex'); c.removeAttribute('role'); c.removeAttribute('aria-label'); });
    }
    function start() {
      state = 'intro'; idx = 0; tapped = false; finishAll();
      stage.replaceChildren(); cards = []; bulk = []; under = []; base = null;
      end.hidden = true; main.classList.remove('at-end'); cap.hidden = true; nav.hidden = true; intro.hidden = false; nav.querySelector('.st-next').style.display = '';
      fit(); inPage('');
      if (cover) { base = card(cover, 'base'); base.style.zIndex = '60'; base.classList.add('st-base'); stage.append(base); }
      copyEl(false); invite(); centre('intro'); refreshBg(); if (soundBtnEl()) { soundBtnEl().hidden = false; }
    }
    /* The invitation under the opening polaroid: it types itself out like the rest of the site, and the
       polaroid lifts a little now and then, as if the pile under it were about to slide out. */
    let inviteT = [], nudge = null;
    const soundBtnEl = () => root.querySelector('.st-sound');
    const copyEl = (hide) => { const c = root.querySelector('.st-copy'); if (c) c.hidden = hide; };
    let soundLabelFn = null;
    /* Typewriter sound, from the recording you chose (typewriter-sound.js picks one of three versions): single
       strikes, a different one for each letter and a softer, lower one for the space bar; or a stretch of the
       recording that plays while the line types; with the bell and the carriage return at the end in version 3.
       Browsers only allow sound after the visitor has clicked, tapped or pressed a key on the page, so on a first
       visit the line types in silence, and the first tap types it again with the sound (firstTap). */
    const clack = (() => {
      const S = window.NYY1_TYPE_SOUND;
      let ac = null, buf = null, loading = false, last = -1, run = null, heard = false;
      // phones have no Sound off / on button, so a mute saved on a computer doesn't apply there
      let muted = false; try { muted = localStorage.getItem('nyy1-sound') === 'off' && !window.matchMedia('(max-width: 819px)').matches; } catch (e) { /* private mode */ }
      const ctx = () => {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC || !S) return null;
        if (!ac) { try { ac = new AC(); } catch (e) { return null; } }
        if (ac.state !== 'running') ac.resume().catch(() => {});
        if (!buf && !loading) {
          loading = true;
          try {
            const bin = atob(S.src.split(',')[1]), bytes = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
            const done = (b) => { buf = b; }, fail = () => { loading = false; };
            const pr = ac.decodeAudioData(bytes.buffer, done, fail); if (pr && pr.catch) pr.catch(fail);
          } catch (e) { loading = false; }
        }
        return ac;
      };
      ['pointerdown', 'keydown'].forEach((ev) => window.addEventListener(ev, () => { if (ac || state === 'intro') ctx(); }, { passive: true }));
      const ready = () => !muted && ctx() && ac.state === 'running' && buf;
      const play = (at, len, rate, vol, when) => {
        const src = ac.createBufferSource(); src.buffer = buf; src.playbackRate.value = rate;
        const g = ac.createGain(); g.gain.value = vol; src.connect(g).connect(ac.destination);
        src.start(ac.currentTime + (when || 0.003), at, len); return { src, g };
      };
      return {
        // true once sound can actually be heard (the browser allowed it, the sound is decoded and you haven't muted it)
        on: () => !!(!muted && ac && ac.state === 'running' && buf),
        mute(m) { muted = m; try { localStorage.setItem('nyy1-sound', m ? 'off' : 'on'); } catch (e) { /* private mode */ } if (m && run) { try { run.src.stop(); } catch (e) { /* done */ } run = null; } },
        // the first tap still has a sound to play: it hasn't been heard yet and the visitor hasn't turned it off
        waiting: () => !!S && !muted && !heard,
        // stop a stretch of typing that's still playing
        hush() { if (!run) return; const r = run, t = ac.currentTime; run = null; r.g.gain.setValueAtTime(r.g.gain.value, t); r.g.gain.linearRampToValueAtTime(0, t + 0.12); try { r.src.stop(t + 0.15); } catch (e) { /* done */ } },
        // called from a click: lets the browser play sound, then waits until it's ready (at most a second)
        unlock() {
          muted = false; try { localStorage.setItem('nyy1-sound', 'on'); } catch (e) { /* private mode */ }
          if (!ctx()) return Promise.resolve(false);
          const t0 = performance.now();
          return new Promise((res) => { const w = () => { if (ac.state === 'running' && buf) res(true); else if (performance.now() - t0 > 1000) res(false); else setTimeout(w, 30); }; w(); });
        },
        key(space) {
          if (!ready()) return;
          heard = true;
          if (S.continuous) { if (!run) { run = play(0, buf.duration, 1, 0.6); run.src.onended = () => { run = null; }; } return; }
          let n = Math.floor(Math.random() * S.count); if (n === last) n = (n + 1) % S.count; last = n;
          play(n * S.gap, S.len, space ? 0.82 : 0.96 + Math.random() * 0.08, space ? 0.3 : 0.5 + Math.random() * 0.15);
        },
        end() {
          if (!ready()) return;
          if (run) { const t = ac.currentTime; run.g.gain.setValueAtTime(run.g.gain.value, t + 0.15); run.g.gain.linearRampToValueAtTime(0, t + 0.5); try { run.src.stop(t + 0.55); } catch (e) { /* done */ } run = null; }
          if (S.bell) play(S.bell[0], S.bell[1], 1, 0.45, 0.2);
          if (S.ret) play(S.ret[0], S.ret[1], 1, 0.4, 0.75);
        },
      };
    })();
    function stopInvite() { inviteT.forEach(clearTimeout); inviteT = []; if (nudge) { try { nudge.cancel(); } catch (e) { /* gone */ } nudge = null; } }
    function invite(then) {
      stopInvite();
      const btn = root.querySelector('.st-open'), on = btn.querySelector('.on'), off = btn.querySelector('.off');
      const text = 'Reveal 2025';
      btn.classList.remove('typed');
      if (still.matches) { on.textContent = text; off.textContent = ''; btn.classList.add('typed'); return; }
      // Every letter is in place from the start, unseen, so nothing shifts; each one is struck in turn, with a
      // typist's uneven rhythm, a little ink that varies from key to key and a slight wobble on the line.
      on.textContent = ''; off.textContent = '';
      // words stay whole (a line only breaks at a space); each letter is its own key
      const keys = [];
      text.split(' ').forEach((w, wi) => {
        if (wi) { off.append(' '); keys.push(null); }
        const word = document.createElement('span'); word.className = 'word';
        for (const ch of w) { const k = document.createElement('span'); k.className = 'key'; k.textContent = ch; word.append(k); keys.push(k); }
        off.append(word);
      });
      let i = 0;
      const type = () => {
        if (state !== 'intro') return;
        const k = keys[i], ch = text[i];
        if (k) {
          k.style.setProperty('--press', (0.72 + Math.random() * 0.28).toFixed(2));
          k.style.setProperty('--dy', ((Math.random() - 0.5) * 1.2).toFixed(2) + 'px');
          k.style.setProperty('--rot', ((Math.random() - 0.5) * 2.4).toFixed(2) + 'deg');
          k.classList.add('hit');
        }
        clack.key(!k);
        i++;
        if (i < keys.length) {
          const prev = ch, wait = prev === '.' ? 520 + Math.random() * 260 : prev === ' ' ? 90 + Math.random() * 140 : 55 + Math.random() * 75;
          inviteT.push(setTimeout(type, wait));
        } else { btn.classList.add('typed'); refreshBg(); clack.end(); if (soundLabelFn) soundLabelFn(); inviteT.push(then ? setTimeout(then, 320) : setTimeout(lift, 1400)); }
      };
      const lift = () => {
        if (state !== 'intro' || !base || !base.isConnected) return;
        const b = base._base;
        nudge = base.animate([
          { transform: b, boxShadow: '' },
          { transform: b + ' translate(3px, -9px) rotate(1.4deg)', offset: 0.4 },
          { transform: b + ' translate(-1px, -2px) rotate(-.3deg)', offset: 0.75 },
          { transform: b },
        ], { duration: 1100, easing: 'cubic-bezier(.3,.7,.3,1)' });
        inviteT.push(setTimeout(lift, 4200));
      };
      inviteT.push(setTimeout(type, then ? 60 : 900));
    }
    /* The first tap (or click, or key) on the home page is the first moment a browser lets the page make a sound:
       the line types itself once more, now heard, and the stack opens as it finishes, a second or so later.
       Tap again to open at once. If the sound was already heard, or is off, the stack opens straight away. */
    let tapped = false;
    function firstTap() {
      if (state !== 'intro') return;
      if (tapped || still.matches || !clack.waiting()) { open(); return; }
      tapped = true;
      clack.unlock().then((ok) => { if (state !== 'intro' || !tapped) return; if (ok) invite(open); else open(); });
    }
    // Open: the photos drop onto the opening polaroid, slow at first and quicker as the pile grows.
    function open() {
      if (state !== 'intro') return;
      stopInvite(); tapped = false; if (!root.querySelector('.st-open').classList.contains('typed')) clack.hush();
      state = 'dropping'; if (soundBtnEl()) soundBtnEl().hidden = true; copyEl(true);
      intro.hidden = true; cap.hidden = false; nav.hidden = false;
      if (base) { base.removeAttribute('role'); base.tabIndex = -1; base.removeAttribute('aria-label'); if (document.activeElement === base) base.blur(); }
      fit(); centre(true); fill(); caption(still.matches ? 0 : 1500);
      const n = Math.min(DROP, cards.length);
      if (still.matches) { state = 'pile'; root.querySelector('.st-next').focus({ preventScroll: true }); return; }
      // The pile builds from the end of your order backward, so the photo right after the opening one lands
      // last, on top. The far end of the order lands in quick bursts; the last few slowly enough to see.
      const BURST = Math.min(12, Math.max(0, deck.length - n));
      const burst = [];
      for (let j = 0; j < BURST; j++) {
        const p = deck[deck.length - 1 - Math.round(j * (deck.length - n - 1) / Math.max(1, BURST - 1))];
        const c = card(p, 'pile'); c.style.zIndex = String(61 + j); c.classList.add('st-bulk'); c.setAttribute('aria-hidden', 'true');
        stage.insertBefore(c, base ? base.nextSibling : stage.firstChild); burst.push(c);
      }
      bulk = burst;
      const order = burst.concat(cards.slice(0, n).reverse());
      cards.slice(n).forEach((c) => { c.style.opacity = '0'; });
      let t = 100;
      // one even, overlapping flow: each polaroid starts falling a moment after the last, all landing the same way
      const GAP = Math.max(55, Math.min(95, 1900 / order.length)), DUR = 560;
      order.forEach((c, k) => {
        const q = c._q;
        const lift = `translate(-50%, -50%) translate(${(q.x * 2.2).toFixed(1)}px, ${(q.y - 40).toFixed(1)}px) rotate(${(q.r + (k % 2 ? -5 : 5)).toFixed(2)}deg) scale(1.08)`;
        const land = c._base.replace(/rotate\(([-\d.]+)deg\)/, (m, r) => `rotate(${(+r * 1.06).toFixed(2)}deg)`) + ' scale(0.994)';
        c.style.opacity = '0';
        const a = anim(c, [
          { transform: lift, opacity: 0, boxShadow: '0 24px 36px rgba(40,32,20,.15)', offset: 0 },
          { opacity: 1, offset: 0.14 },
          { transform: land, opacity: 1, boxShadow: '0 2px 5px rgba(40,32,20,.16)', offset: 0.8 },
          { transform: c._base, opacity: 1, boxShadow: '0 1px 3px rgba(40,32,20,.14)', offset: 1 },
        ], { duration: DUR, delay: 100 + k * GAP, easing: 'cubic-bezier(.25,.75,.3,1)', fill: 'backwards' });
        a.finished.catch(() => {}).then(() => { c.style.opacity = ''; });
      });
      const done = 100 + (order.length - 1) * GAP + DUR;
      setTimeout(() => { if (state === 'dropping') { cards.concat(bulk).forEach((c) => { c.style.opacity = ''; }); state = 'pile'; } }, done);
    }
    function skipDrop() { if (state === 'dropping') { finishAll(); cards.concat(bulk).forEach((c) => { c.style.opacity = ''; }); state = 'pile'; caption(); } }
    /* Moving on: the top polaroid slides out to the left just far enough to clear the pile, passes behind it
       and tucks in at the bottom with a new tilt, in one curved motion, solid all the way. It changes from in
       front to behind only at the far point of the curve, where it is clear of the pile, so it never pops.
       The next polaroid settles a little as the top one leaves. Prev is the same motion in reverse. */
    let under = [], tuckZ = 49;
    const TUCK = 760, TEASE = 'cubic-bezier(.42,0,.22,1)';
    const tf = (x, y, r, k) => `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${r.toFixed(2)}deg)${k && k !== 1 ? ` scale(${k.toFixed(4)})` : ''}`;
    // the curve from one pose to another, swinging out to the left by "clear" pixels at its middle
    function curve(from, to, clear) {
      const out = [];
      for (let i = 0; i <= 12; i++) {
        const th = Math.PI * i / 12, m = (1 - Math.cos(th)) / 2, sw = Math.sin(th);
        out.push({ transform: tf(from.x + (to.x - from.x) * m - clear * sw, from.y + (to.y - from.y) * m + 14 * sw, from.r + (to.r - from.r) * m - 7 * sw, 1 - 0.02 * sw),
          boxShadow: `0 ${(1 + 9 * sw).toFixed(1)}px ${(3 + 20 * sw).toFixed(1)}px rgba(40,32,20,${(0.14 + 0.05 * sw).toFixed(3)})` });
      }
      return out;
    }
    const clearFor = (c) => {
      // far enough that its edge passes every polaroid in the pile, tilts and offsets included
      const all = [...stage.querySelectorAll('.st-card')].filter((x) => x !== c);
      const reach = Math.max(0, ...all.map((x) => (x._w || 0) / 2 + Math.abs((x._q && x._q.x) || 0) + (parseFloat(x.style.height) || 0) * 0.06));
      return c._w / 2 + reach + 24;
    };
    // run a curve and switch the polaroid's layer at the far point
    function swing(c, from, to, zMid, done) {
      const a = anim(c, curve(from, to, clearFor(c)), { duration: TUCK, easing: TEASE });
      let switched = false; c._swinging = true;
      const sw = () => { if (!switched) { switched = true; c.style.zIndex = String(zMid); c._swinging = false; } };
      const watch = () => { if (switched) return; const pr = a.effect && a.effect.getComputedTiming().progress; if (pr == null || pr >= 0.5) sw(); else requestAnimationFrame(watch); };
      requestAnimationFrame(watch);
      a.finished.catch(() => {}).then(() => { sw(); if (done) done(); });
      return a;
    }
    function settle(c) {
      if (!c || still.matches) return;
      const q = c._q;
      anim(c, [{ transform: tf(q.x, q.y + 3, q.r * 0.85, 0.99) }, { transform: c._base }], { duration: 620, delay: 120, easing: 'cubic-bezier(.3,.6,.3,1)', fill: 'backwards' });
    }
    function tuck(c, fromDx) {
      if (still.matches) { c.remove(); return; }
      const q = c._q, p = deck[c._i] || {};
      const t = pose(p, 'under'); const to = { x: t.x * 1.4, y: t.y * 1.3, r: t.r * 1.3 };
      const from = fromDx != null ? { x: q.x + fromDx, y: q.y, r: q.r + fromDx / c._w * 5 } : { x: q.x, y: q.y, r: q.r };
      c.style.zIndex = '300';
      c._q = to; c._base = tf(to.x, to.y, to.r); c.style.transform = c._base;
      c.tabIndex = -1; c.removeAttribute('role'); c.removeAttribute('aria-label'); c.setAttribute('aria-hidden', 'true');
      under.push(c);
      swing(c, from, to, tuckZ--);
      // only the last few stay underneath
      while (under.length > 4) { const o = under.shift(); anim(o, [{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }).finished.catch(() => {}).then(() => o.remove()); }
    }
    function next() {
      skipDrop(); finishAll();
      if (state === 'end') return showTag();
      if (state !== 'pile' || !cards.length) return;
      const c = cards.shift(); idx++;
      if (idx >= deck.length) { c.remove(); return showEnd(); }
      fill(); caption(); tuck(c); settle(cards[0]); thin();
    }
    // The bulk of the pile underneath thins out as you near the end, so the last photo is on bare paper.
    function thin() { while (bulk.length && deck.length - idx < bulk.length * 3) { const b = bulk.pop(); if (still.matches) b.remove(); else anim(b, [{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' }).finished.catch(() => {}).then(() => b.remove()); } }
    // Previous: the polaroid at the bottom comes out from under the pile, over the top, and lands.
    function prev() {
      skipDrop(); finishAll();
      if (state === 'tag') return showEnd(-1);
      if (state === 'end') { end.hidden = true; main.classList.remove('at-end'); state = 'pile'; cap.hidden = false; nav.hidden = false; nav.querySelector('.st-next').style.display = ''; idx = deck.length; centre(true); }
      if (state !== 'pile' || idx === 0) return;
      idx--;
      let c = under.length && under[under.length - 1]._i === idx ? under.pop() : null;
      const p = deck[idx], top = pose(p);
      if (!c) {
        c = card(p); c._i = idx;
        const t = pose(p, 'under'); c._q = { x: t.x * 1.4, y: t.y * 1.3, r: t.r * 1.3 }; c._base = tf(c._q.x, c._q.y, c._q.r); c.style.transform = c._base;
        c.style.zIndex = String(tuckZ--); stage.append(c);
      }
      const from = c._q;
      c._q = top; c._base = tf(top.x, top.y, top.r); c.style.transform = c._base;
      c.removeAttribute('aria-hidden');
      cards.unshift(c);
      while (cards.length > DEPTH) cards.pop().remove();
      if (still.matches) { c.style.zIndex = '101'; fill(); caption(); return; }
      caption();
      swing(c, from, top, 101, () => fill());
      fill(); c.style.zIndex = c.style.zIndex; // keep it behind until the far point
    }
    // The ending, in two steps: the closing photo with About, then your tag alone, the last page.
    const endAbout = end.querySelector('.st-end-about'), endTag = end.querySelector('.st-end-tag');
    function endNav(label, last) {
      nav.hidden = false; cap.hidden = true;
      nav.querySelector('.count').textContent = label;
      nav.querySelector('.st-next').style.display = last ? 'none' : '';
    }
    function swap(show, hide, dir) {
      if (still.matches) { hide.hidden = true; show.hidden = false; return; }
      hide.hidden = true; show.hidden = false;
      anim(show, [{ opacity: 0, transform: `translateY(${dir > 0 ? 14 : -14}px)` }, { opacity: 1, transform: 'none' }], { duration: 650, easing: EASE });
    }
    function showEnd(dir) {
      const was = state;
      state = 'end'; end.hidden = false; main.classList.add('at-end');
      if (was === 'tag') swap(endAbout, endTag, -1);
      else { endTag.hidden = true; endAbout.hidden = false; if (!still.matches) anim(endAbout, [{ opacity: 0, transform: 'translateY(16px)' }, { opacity: 1, transform: 'none' }], { duration: 650, easing: EASE }); }
      endNav('About', false); inPage('');
      window.scrollTo({ top: 0, behavior: 'auto' });
      refreshBg();
    }
    function showTag() {
      state = 'tag'; swap(endTag, endAbout, 1);
      endNav('The end', true);
      window.scrollTo({ top: 0, behavior: 'auto' });
      refreshBg();
      // "Back to the beginning" floats in a moment later, once the tag has had the page to itself.
      const b = endTag.querySelector('.st-again'); if (!b) return;
      clearTimeout(againT); b.getAnimations().forEach((a) => a.cancel());
      if (still.matches) { b.classList.remove('waiting'); b.focus({ preventScroll: true }); return; }
      b.classList.add('waiting');
      againT = setTimeout(() => {
        if (state !== 'tag') return;
        b.classList.remove('waiting');
        b.animate([{ opacity: 0, transform: 'translateY(14px)', filter: 'blur(2px)' }, { opacity: 1, transform: 'none', filter: 'none' }], { duration: 600, easing: 'cubic-bezier(.2,.7,.2,1)' });
        b.focus({ preventScroll: true });
      }, 900);
    }
    let againT = 0;
    // Swipes and drags: the top polaroid follows your finger to the left; to the right brings the last one back.
    const dragT = (c, dx) => `translate(-50%, -50%) translate(${(c._q.x + dx).toFixed(1)}px, ${c._q.y.toFixed(1)}px) rotate(${(c._q.r + dx / c._w * 5).toFixed(2)}deg)`;
    let drag = null;
    // Phones: the page is fitted to the screen and never scrolls or bounces, so a swipe only ever moves the photos
    // (with touch-action: none in site.css, and this for browsers that still pan).
    const phone = () => window.matchMedia('(max-width: 819px)').matches;
    main.addEventListener('touchmove', (e) => { if (phone() && e.cancelable) e.preventDefault(); }, { passive: false });
    // A swipe anywhere on the page moves through the pile, not only on the photo (under it, beside it, on the words).
    main.addEventListener('pointerdown', (e) => {
      if (state === 'intro' || state === 'end' || state === 'tag' || e.target.closest('.st-end')) return;
      skipDrop();
      const c = cards[0]; if (!c || state !== 'pile' || (e.pointerType === 'mouse' && e.button)) return;
      drag = { c, x: e.clientX, y: e.clientY, t: performance.now(), dx: 0, moved: false };
    });
    window.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!drag.moved && Math.abs(dx) < 8) return;
      // a mostly sideways swipe counts, even if it drifts up or down a fair bit (on phones the page never scrolls)
      if (!drag.moved && Math.abs(dy) > Math.abs(dx) * (phone() ? 1.6 : 1)) { drag = null; return; }
      drag.moved = true; drag.dx = dx;
      if (dx < 0) { finishAll(); drag.c.style.zIndex = '200'; drag.c.style.transform = dragT(drag.c, dx); }
    });
    // a swipe that ends on Prev or Next isn't also a press of it
    let swipedAt = 0;
    main.addEventListener('click', (e) => { if (performance.now() - swipedAt < 400) { e.stopPropagation(); e.preventDefault(); } }, true);
    // The browser took the touch over (a scroll, a long press): put the photo back.
    window.addEventListener('pointercancel', () => {
      const d = drag; drag = null;
      if (d && d.moved) { d.c.style.transform = d.c._base; d.c.style.zIndex = '100'; }
    });
    window.addEventListener('pointerup', (e) => {
      const d = drag; drag = null;
      if (!d) return;
      if (!d.moved) return; // a plain click: handled below
      d.c._dragged = true; setTimeout(() => { d.c._dragged = false; }, 0); swipedAt = performance.now();
      const v = d.dx / Math.max(1, performance.now() - d.t);
      if (d.dx > 50) { prev(); return; }
      if (d.dx < -Math.max(70, 0.22 * d.c._w) || v < -0.5) {
        const c = cards.shift(); idx++;
        if (idx >= deck.length) { c.remove(); showEnd(); return; }
        fill(); caption(); tuck(c, d.dx); settle(cards[0]); thin();
      } else {
        anim(d.c, [{ transform: dragT(d.c, d.dx) }, { transform: d.c._base }], { duration: 320, easing: EASE }).finished.catch(() => {}).then(() => { d.c.style.zIndex = '100'; });
        d.c.style.transform = d.c._base;
      }
    });
    stage.addEventListener('click', (e) => {
      const c = e.target.closest('.st-card'); if (!c || c._dragged) return;
      if (state === 'intro') firstTap(); else if (state === 'dropping') skipDrop(); else if (c === cards[0]) next();
    });
    let es = null;
    end.addEventListener('pointerdown', (e) => { es = { x: e.clientX, y: e.clientY }; });
    end.addEventListener('pointerup', (e) => { if (!es) return; const dx = e.clientX - es.x, dy = e.clientY - es.y; es = null; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) { if (dx < 0) next(); else prev(); } });
    end.addEventListener('click', (e) => { if (state === 'end' && e.target.closest('.st-end-photo')) next(); });
    root.querySelector('.st-open').onclick = firstTap;
    root.querySelector('.st-next').onclick = next;
    root.querySelector('.st-prev').onclick = prev;
    root.querySelector('.st-again').onclick = (e) => { e.preventDefault(); window.scrollTo(0, 0); start(); };
    root.querySelector('.st-home').onclick = (e) => { e.preventDefault(); window.scrollTo(0, 0); start(); };
    // Sound on / off, on the home page: browsers keep a page silent until you click it, so this is the click.
    // Turning it on types the line again, with the sound.
    const soundBtn = root.querySelector('.st-sound');
    const soundLabel = () => { if (!soundBtn) return; const on = clack.on(); soundBtn.textContent = on ? 'Sound on' : 'Sound off'; soundBtn.setAttribute('aria-pressed', String(on)); };
    if (soundBtn) {
      soundBtn.onclick = (e) => {
        e.preventDefault(); e.stopPropagation();
        if (clack.on()) { clack.mute(true); soundLabel(); return; }
        clack.unlock().then((ok) => { soundLabel(); if (ok && state === 'intro' && !still.matches) invite(); });
      };
      soundLabelFn = soundLabel; setTimeout(soundLabel, 600);
    }
    root.querySelector('.st-about').onclick = (e) => { e.preventDefault(); if (soundBtnEl()) soundBtnEl().hidden = true; copyEl(true); if (state === 'intro') { stopInvite(); clack.hush(); intro.hidden = true; fit(); } finishAll(); stage.replaceChildren(); cards = []; bulk = []; under = []; base = null; idx = deck.length; showEnd(); };
    document.addEventListener('keydown', (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test((e.target && e.target.tagName) || '')) return;
      if (state === 'intro' && (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') && (e.target === document.body || e.target === base || e.key === 'ArrowRight')) { e.preventDefault(); firstTap(); return; }
      if (state === 'dropping' && (e.key === 'Escape' || e.key === 'ArrowRight' || e.key === ' ')) { e.preventDefault(); skipDrop(); return; }
      if ((state === 'end' || state === 'tag') && (e.key === 'ArrowLeft' || e.key === 'ArrowRight')) { e.preventDefault(); if (e.key === 'ArrowLeft') prev(); else next(); return; }
      if (state !== 'pile') return;
      if (e.key === 'ArrowRight' || (e.key === ' ' && (e.target === document.body || e.target === cards[0])) || (e.key === 'Enter' && e.target === cards[0])) { e.preventDefault(); next(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
    });
    let rt = 0;
    window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (state === 'end' || state === 'tag') return; finishAll(); const keep = idx, st = state; fit(); stage.replaceChildren(); cards = []; bulk = []; under = []; base = null; if (cover) { base = card(cover, 'base'); base.style.zIndex = '60'; base.classList.add('st-base'); stage.append(base); } if (st === 'intro') { centre('intro'); return; } idx = keep; state = 'pile'; centre(true); fill(); caption(); }, 150); });
    // the next few photos load ahead of time
    const preload = () => { for (let i = idx; i < Math.min(deck.length, idx + DEPTH + 4); i++) new Image().src = deck[i].src; };
    stage.addEventListener('transitionstart', preload);
    start(); preload();
    backdrop(data, root);
  }

  function render(data, opts) {
    opts = opts || {};
    const root = opts.root || document.body;
    // Your font choice (Story & cover > Website), and whether text is set in capitals.
    if (data.font) { root.style.setProperty('--mono', data.font); root.style.fontFamily = data.font; root.classList.toggle('fs-adjust', !/^'IBM Plex Mono'/.test(data.font)); }
    root.classList.toggle('no-caps', data.caps === false);
    root.classList.toggle('stack-site', data.layout === 'stack');
    if (data.layout === 'stack') return renderStack(data, root);
    const flat = !!data.flat;
    const cover = data.cover, closing = data.closing;
    const all = [];
    if (cover) all.push(Object.assign({ where: 'Opening' }, cover));
    data.chapters.forEach((c) => c.photos.forEach((p) => all.push(Object.assign({ where: flat ? '' : `${c.number} / ${c.month} ${c.year}` }, p))));
    if (closing) all.push(Object.assign({ where: 'About' }, closing));
    const indexOf = new Map(all.map((p, i) => [p.id, i]));
    document.title = data.title;
    const sk = data.startKey || (data.chapters[0] && data.chapters[0].key) || '';
    const ek = data.endKey || sk;
    const range = data.showDates === false ? '' : data.dates ? data.dates : /^\d{4}-\d{2}$/.test(sk) ? (sk === ek ? `(${keyDate(sk)})` : `(${keyDate(sk)} - ${keyDate(ek)})`) : '';
    const hasAbout = !!(closing || data.about);

    let html = '';
    if (data.hasSamples) html += '<div class="sample-note">Showing sample illustrations. Replace them with your own photos in the editor.</div>';
    html += `<header class="bar"><a href="#top" class="home">${esc(data.title)}</a>${flat ? (hasAbout ? '<a href="#about" class="now">About</a>' : `<span class="now">${esc(range)}</span>`) : '<a href="#index" class="now">Index</a>'}</header>
      <section class="cover col" aria-label="Cover"><div class="cover-plate"></div>
        <div class="cover-text">
          ${data.subtitle ? `<p class="t">${esc(data.subtitle)}</p>` : ''}
          ${data.author ? `<p>By ${esc(data.author)}</p>` : ''}
          ${data.intro ? `<p>${esc(data.intro)}</p>` : ''}
          <p>${data.total} photographs${flat ? '' : ` / ${data.chapters.length} chapters`}</p>
        </div>
      </section>
      ${flat ? '' : `<nav class="index col" id="index" aria-label="Chapters"><h2>Index</h2><ol>
        ${data.chapters.map((c) => `<li><a href="#${c.id}"><span>${c.number}</span><span>${esc(c.month)} ${c.year}${c.title ? ` <span class="ttl">/ ${esc(c.title)}</span>` : ''}</span><span class="n">${c.photos.length}</span></a></li>`).join('')}
      </ol></nav>`}
      <main>`;
    for (const c of data.chapters) {
      if (flat) {
        html += `<section class="chapter flat${c.title ? ' titled' : ''} col" id="${c.id}" aria-label="${esc(c.title || 'Photographs')}">${c.title ? `<header class="chapter-head"><p class="k">${esc(c.title)}</p></header>` : ''}<div class="plates" data-ch="${c.id}"></div></section>`;
        continue;
      }
      html += `<section class="chapter col" id="${c.id}" data-label="${c.number} / ${esc(c.month)} ${c.year}" aria-label="${esc(c.month)} ${c.year}">
        <header class="chapter-head"><p class="k">${c.number} / ${esc(c.month)} ${c.year}</p>
          ${c.title ? `<p class="ttl">${esc(c.title)}</p>` : ''}${c.intro ? `<p>${esc(c.intro)}</p>` : ''}</header>
        <div class="plates" data-ch="${c.id}"></div></section>`;
    }
    if (hasAbout) {
      html += `<section class="closing col" id="about" aria-label="About"><div class="closing-plate"></div>
        ${data.about ? `<div class="closing-text"><p class="t">About</p>${data.about.split(/\n\s*\n/).map((t) => `<p>${esc(t.trim())}</p>`).join('')}</div>` : ''}</section>`;
    }
    // An image after the last section (your tag, for example), centred on the page.
    if (data.endArt && data.endArt.src) {
      html += `<section class="end-art col" aria-label="Signature"><img src="${esc(data.endArt.src)}" width="${data.endArt.w}" height="${data.endArt.h}" alt="${esc(data.endArt.alt || '')}" loading="lazy" decoding="async"></section>`;
    }
    html += `</main><footer class="foot col"><p>End of year one.</p>
      <div class="row"><span>${esc(data.title)}${data.author ? ' / ' + esc(data.author) : ''}</span><span class="date">${esc(range)}</span><a href="#top">Back to the beginning</a></div>${data.copyright ? `<p class="copy">${esc(data.copyright)}</p>` : ''}</footer>
      <div class="lb" role="dialog" aria-modal="true" aria-label="Photo viewer">
        <div class="lb-top"><span class="lb-where"></span><span class="lb-acts">${opts.onAdjust ? '<button class="lb-adjust">Adjust crop</button>' : ''}<button class="lb-close">Close</button></span></div>
        <div class="lb-stage"><figure class="lb-fig" style="margin:0"><div class="lb-pic"><img alt=""></div><figcaption class="lb-cap"></figcaption></figure></div>
        <div class="lb-nav"><button class="lb-prev">← Prev</button><span class="count"></span><button class="lb-next">Next →</button></div>
      </div>`;
    root.id = root.id || 'top';
    root.innerHTML = html;
    backdrop(data, root);

    /* ---- layout: one photograph at a time, at varied sizes and positions ---- */
    function size(p, frac, W, maxH) {
      const ar = p.w / p.h;
      let w = W * frac;
      if (w / ar > maxH) w = maxH * ar;
      return { w: Math.round(w), h: Math.round(w / ar) };
    }
    function plateHTML(p, s, left) {
      return `<figure class="plate" style="width:${s.w}px;margin-left:${Math.round(left)}px">
        <div class="frame" style="height:${s.h}px">${imgHTML(p, s.w)}</div>${metaHTML(p)}</figure>`;
    }
    // A repeating rhythm: large, small right, medium left, a pair, medium right, small offset.
    const RHYTHM = [
      { f: 1, a: 'center' }, { f: 0.44, a: 'right' }, { f: 0.66, a: 'left' }, { pair: true, a: 'right' },
      { f: 0.66, a: 'right' }, { f: 0.44, a: 'offset' }, { f: 0.8, a: 'center' }, { pair: true, a: 'left' },
    ];
    function layout() {
      const W = root.querySelector('.cover').clientWidth;
      const vh = window.innerHeight;
      const narrow = window.innerWidth < 820; // phones and narrow windows get the one-column layout
      const place = (s, a) => (a === 'right' ? W - s.w : a === 'center' ? (W - s.w) / 2 : a === 'offset' ? Math.min(W * 0.16, W - s.w) : 0);

      // Cover: one photograph, centred, with the date range under its right edge.
      const cp = root.querySelector('.cover-plate');
      if (cover) {
        const s = size(cover, narrow ? 1 : 0.72, W, vh * 0.62);
        const left = (W - s.w) / 2;
        cp.innerHTML = `<figure class="plate" style="width:${s.w}px;margin-left:${Math.round(left)}px"><div class="frame" style="height:${s.h}px">${imgHTML(cover, s.w, 'loading="eager" fetchpriority="high"')}</div>
          <figcaption class="meta"><div class="txt"></div><span class="date">${esc(range || (cover.noDate ? '' : zineDate(cover.date, cover.approx)))}</span></figcaption></figure>`;
        // The title line stays on one line: start it far enough left that it fits.
        const ct = root.querySelector('.cover-text'), tl = ct.querySelector('.t');
        const lineW = tl && !narrow ? tl.scrollWidth : 560;
        ct.style.marginLeft = narrow ? '0' : Math.round(Math.max(0, Math.min(left, W - Math.max(560, lineW)))) + 'px';
      }
      // Closing: the last photograph, a little smaller, with the About text under it.
      const clp = root.querySelector('.closing-plate');
      if (clp && closing) {
        const s = size(closing, narrow ? 1 : 0.6, W, vh * 0.66);
        const left = narrow ? 0 : (W - s.w) / 2;
        clp.innerHTML = plateHTML(closing, s, left);
        const ct = root.querySelector('.closing-text');
        // The About text lines up with the photo above it, at the same width.
        if (ct) { ct.style.marginLeft = narrow ? '0' : Math.round(left) + 'px'; ct.style.maxWidth = narrow ? 'none' : s.w + 'px'; ct.style.width = narrow ? 'auto' : s.w + 'px'; }
      }
      let k = 0;
      root.querySelectorAll('.plates').forEach((box) => {
        const c = data.chapters.find((x) => x.id === box.dataset.ch);
        const out = [];
        const list = c.photos;
        for (let i = 0; i < list.length; i++) {
          const p = list[i];
          // Photos you placed side by side: one row, same height, filling most of the column.
          // Narrow screens: one photo per row, full width, in a single column.
          if (narrow) { const s = size(p, 1, W, vh * 0.9); out.push(plateHTML(p, s, (W - s.w) / 2)); continue; }
          if (data.manual && list[i + 1] && list[i + 1].join) {
            const group = [p];
            while (list[i + 1] && list[i + 1].join) group.push(list[++i]);
            const gap = narrow ? 10 : Math.max(20, W * 0.035);
            const sumAr = group.reduce((a, q) => a + q.w / q.h, 0);
            const span = W * (group.length > 2 || narrow ? 1 : 0.86);
            let h = (span - gap * (group.length - 1)) / sumAr;
            h = Math.min(h, vh * (narrow ? 0.5 : 0.62));
            const sizes = group.map((q) => ({ w: Math.round(h * q.w / q.h), h: Math.round(h) }));
            const total = sizes.reduce((a, z) => a + z.w, 0) + gap * (group.length - 1);
            const left = narrow ? 0 : (k++ % 2 ? W - total : (W - total) / 2);
            out.push(`<div class="pair" style="gap:${Math.round(gap)}px;margin-left:${Math.round(Math.max(0, left))}px">${group.map((q, j) => plateHTML(q, sizes[j], 0)).join('')}</div>`);
            continue;
          }
          const r0 = RHYTHM[k++ % RHYTHM.length];
          const r = data.manual && r0.pair ? { f: 0.6, a: r0.a } : r0;
          if (p.featured) { out.push(plateHTML(p, size(p, 1, W, vh * 0.84), place(size(p, 1, W, vh * 0.84), 'center'))); continue; }
          const q = list[i + 1];
          if (r.pair && q && !q.featured) {
            const gap = Math.max(20, W * 0.045), total = W * 0.74 - gap;
            let h = total / (p.w / p.h + q.w / q.h);
            h = Math.min(h, vh * 0.5);
            const s1 = { w: Math.round(h * p.w / p.h), h: Math.round(h) }, s2 = { w: Math.round(h * q.w / q.h), h: Math.round(h) };
            const span = s1.w + s2.w + gap;
            out.push(`<div class="pair" style="gap:${Math.round(gap)}px;margin-left:${Math.round(r.a === 'right' ? W - span : 0)}px">${plateHTML(p, s1, 0)}${plateHTML(q, s2, 0)}</div>`);
            i++;
            continue;
          }
          const f = r.f || 0.66;
          const s = size(p, f, W, vh * (f >= 0.8 ? 0.8 : f >= 0.6 ? 0.66 : 0.5));
          out.push(plateHTML(p, s, place(s, r.a)));
        }
        box.innerHTML = out.join('');
      });
      root.querySelectorAll('.plate img').forEach((img) => {
        if (img.complete) return;
        img.classList.add('loading');
        const done = () => img.classList.remove('loading');
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', done, { once: true });
      });
    }
    let lastKey = '';
    function relayout() {
      const key = root.querySelector('.cover').clientWidth + 'x' + Math.round(window.innerHeight / 80);
      if (key === lastKey) return;
      lastKey = key;
      layout();
    }
    relayout();
    let rt;
    window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(relayout, 150); });

    /* ---- header shows where you are ---- */
    const now = root.querySelector('.bar .now');
    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((e) => {
          if (!e.isIntersecting) return;
          const label = e.target.dataset.label;
          now.textContent = label || 'Index';
          now.setAttribute('href', label ? '#index' : '#index');
        });
      }, { rootMargin: '-40% 0px -55% 0px' });
      if (!flat) root.querySelectorAll('.chapter, .cover, .index').forEach((s) => io.observe(s));
    }
    root.querySelectorAll('a[href="#top"]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); }));

    /* ---- photo viewer ---- */
    const lb = root.querySelector('.lb');
    const lbImg = lb.querySelector('.lb-fig img');
    const lbCap = lb.querySelector('.lb-cap');
    let cur = -1, lastFocus = null;
    /* Moving between photos is a stack of polaroids. Next: the photo on top slides away to the left with a
       slight tilt and fades, while the next one, waiting underneath a little smaller, grows into place.
       Previous: the earlier photo comes back in from the left and lands on top. On a phone the top photo
       follows your finger and settles back if you let go early. A click during a move finishes it at once.
       With reduced motion turned on it is a plain fade. */
    const stage = lb.querySelector('.lb-stage');
    const lbFig = lb.querySelector('.lb-fig');
    const still = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
    const DUR = 550, TILT = 5, AWAY = 1.3, UNDER = 0.95;
    let moving = null;
    const clamp = (v) => Math.max(0, Math.min(1, v));
    // cubic-bezier(.22,.7,.2,1), as in the demo.
    const ease = (() => {
      const x1 = 0.22, y1 = 0.7, x2 = 0.2, y2 = 1;
      const bx = (t) => 3 * x1 * t * (1 - t) ** 2 + 3 * x2 * t * t * (1 - t) + t ** 3, by = (t) => 3 * y1 * t * (1 - t) ** 2 + 3 * y2 * t * t * (1 - t) + t ** 3;
      return (x) => { let lo = 0, hi = 1, t = x; for (let i = 0; i < 24; i++) { t = (lo + hi) / 2; if (bx(t) < x) lo = t; else hi = t; } return by(t); };
    })();
    // Put photo p on the page; resolves once its image is showing.
    function display(p) {
      return new Promise((res) => {
        const img = new Image();
        img.onload = img.onerror = async () => {
          if (all[cur] !== p) return res(false);
          lbImg.src = p.src; lbImg.alt = p.title || '';
          // Polaroid scans: show just the picture, without the white border.
          const v = p.view, box = lbImg.parentNode;
          box.classList.toggle('crop', !!v);
          if (v) {
            box.style.setProperty('--ar', String(v.ar));
            Object.assign(lbImg.style, { width: (100 / v.w) + '%', transform: `rotate(${v.rot}deg) translate(${-v.cx * 100}%, ${-v.cy * 100}%)` });
          } else Object.assign(lbImg.style, { width: '', transform: '' });
          lbImg.style.opacity = 1;
          if (lbImg.decode) await lbImg.decode().catch(() => {});
          res(true);
        };
        img.src = p.src;
      });
    }
    function setCur(i) {
      cur = (i + all.length) % all.length;
      const p = all[cur];
      lb.querySelector('.lb-where').textContent = p.where || '';
      lb.querySelector('.count').textContent = `${pad(cur + 1)} / ${pad(all.length)}`;
      lbCap.innerHTML = `<div class="txt">${p.title ? `<p>${esc(p.title)}</p>` : ''}${p.caption ? `<p class="c">${esc(p.caption)}</p>` : ''}</div><span class="date">${p.noDate ? '' : esc(zineDate(p.date, p.approx))}</span>`;
      [cur - 1, cur + 1].forEach((j) => { const q = all[(j + all.length) % all.length]; if (q) new Image().src = q.src; });
      if (history.replaceState) history.replaceState(null, '', '#p-' + p.id);
      return display(p);
    }
    // One move between two photos. p goes 0 → 1. The photo that slides ("top") is the old one on Next and
    // the new one on Prev; the other ("under") sits beneath at 95% and grows to full size, or shrinks back.
    function startMove(dir, to) {
      const M = { dir, p: 0, raf: 0, done: false };
      const copy = document.createElement('div');
      copy.className = 'lb-card'; copy.setAttribute('aria-hidden', 'true');
      copy.append(lbFig.cloneNode(true));
      stage.append(copy);
      const width = () => (dir > 0 ? copy.firstChild : lbFig).getBoundingClientRect().width || stage.clientWidth * 0.6;
      // Next: the copy of the old photo is on top and slides away; the real viewer shows the new one beneath.
      // Prev: the copy of the old photo stays beneath; the real viewer brings the earlier one in on top.
      copy.style.zIndex = dir > 0 ? 3 : 1;
      lbFig.style.position = 'relative'; lbFig.style.zIndex = 2;
      const top = dir > 0 ? copy.firstChild : lbFig, under = dir > 0 ? lbFig : copy.firstChild;
      top.classList.add('lb-lifted');
      let w = 0;
      M.frame = (p) => {
        M.p = p;
        if (!w) w = width();
        const s = dir > 0 ? p : 1 - p; // how far the top photo is away from the middle (0 = in place)
        top.style.transform = `translateX(${(-AWAY * w * s).toFixed(1)}px) rotate(${(-TILT * s).toFixed(2)}deg)`;
        top.style.opacity = String(clamp((1 - s) / 0.55)); // solid while it slides, fading only as it leaves
        const g = dir > 0 ? p : 1 - p; // how far the photo underneath has grown (1 = full size)
        under.style.transform = `scale(${(UNDER + (1 - UNDER) * g).toFixed(4)})`;
        // Hidden until the top photo starts to move, so a photo of another shape doesn't peek out around it.
        under.style.opacity = String(clamp(g * 3));
      };
      M.ready = dir > 0 ? setCur(to) : (M.frame(0), setCur(to).then(() => { w = 0; if (!M.done) M.frame(M.p); }));
      M.frame(0);
      M.animTo = (target) => M.ready.then(() => new Promise((res) => {
        if (M.done) return res();
        const from = M.p, ms = Math.max(180, DUR * Math.abs(target - from)), t0 = performance.now();
        M.resolve = res;
        const step = (now) => {
          const u = Math.min(1, (now - t0) / ms);
          M.frame(from + (target - from) * ease(u));
          if (u < 1) M.raf = requestAnimationFrame(step); else { M.raf = 0; res(); }
        };
        M.raf = requestAnimationFrame(step);
      }));
      M.end = () => {
        if (M.done) return; M.done = true; cancelAnimationFrame(M.raf);
        copy.remove(); Object.assign(lbFig.style, { transform: '', opacity: '', position: '', zIndex: '' }); lbFig.classList.remove('lb-lifted');
        if (moving === M) moving = null; if (M.resolve) M.resolve();
      };
      // Let go too early: put the photo back as it was.
      M.revert = (from) => setCur(from).then(() => M.end());
      moving = M;
      return M;
    }
    function show(i, dir) {
      if (moving) moving.end();
      if (!dir || still.matches || !lb.classList.contains('open') || !lbImg.getAttribute('src')) { lbImg.style.opacity = 0; setCur(i); return; }
      const M = startMove(dir, i);
      M.animTo(1).then(M.end);
    }
    function open(id) {
      if (!indexOf.has(id)) return;
      lastFocus = document.activeElement;
      lb.classList.add('open');
      document.documentElement.style.overflow = 'hidden';
      show(indexOf.get(id));
      lb.querySelector('.lb-close').focus({ preventScroll: true });
    }
    function close() {
      { const bg = document.querySelector('canvas.bg-book'); if (bg && bg._queue) setTimeout(bg._queue, 50); }
      lb.classList.remove('open');
      document.documentElement.style.overflow = '';
      if (history.replaceState) history.replaceState(null, '', location.pathname + location.search);
      if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
    }
    root.addEventListener('click', (e) => {
      const img = e.target.closest('.plate img');
      if (img) open(img.dataset.id);
    });
    lb.querySelector('.lb-close').onclick = close;
    // Preview only: fix the polaroid crop of the photo on screen (see viewcrop.js).
    const adj = lb.querySelector('.lb-adjust');
    if (adj) adj.onclick = async () => {
      const p = all[cur];
      const v = await opts.onAdjust(p.id);
      if (v !== undefined) { p.view = v; show(cur); }
    };
    lb.querySelector('.lb-prev').onclick = () => show(cur - 1, -1);
    lb.querySelector('.lb-next').onclick = () => show(cur + 1, 1);
    lb.querySelector('.lb-stage').addEventListener('click', (e) => { if (e.target.classList.contains('lb-stage')) close(); });
    document.addEventListener('keydown', (e) => {
      if (!lb.classList.contains('open')) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') show(cur - 1, -1);
      else if (e.key === 'ArrowRight') show(cur + 1, 1);
      else if (e.key === 'Tab') {
        const f = Array.from(lb.querySelectorAll('button'));
        const i = f.indexOf(document.activeElement);
        e.preventDefault();
        f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
      }
    });
    // Swipes: the top photo follows your finger, and goes (or settles back) when you let go.
    let sx = null, sy = null, st = 0, drag = null;
    lb.addEventListener('touchstart', (e) => { if (e.touches.length !== 1) { sx = null; return; } sx = e.touches[0].clientX; sy = e.touches[0].clientY; st = performance.now(); drag = null; }, { passive: true });
    lb.addEventListener('touchmove', (e) => {
      if (sx == null) return;
      const dx = e.touches[0].clientX - sx, dy = e.touches[0].clientY - sy;
      if (!drag) {
        if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
        if (still.matches || !lbImg.getAttribute('src')) return;
        if (moving) moving.end();
        const dir = dx < 0 ? 1 : -1;
        drag = { dir, from: cur, M: startMove(dir, cur + dir), w: lbFig.getBoundingClientRect().width || stage.clientWidth };
      }
      drag.M.frame(clamp((drag.dir > 0 ? -dx : dx) / (AWAY * drag.w)));
    }, { passive: true });
    lb.addEventListener('touchend', (e) => {
      if (sx == null) return;
      const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy, v = dx / Math.max(1, performance.now() - st);
      sx = null;
      if (drag) {
        const D = drag; drag = null;
        if (D.M.p > 0.25 || -D.dir * v > 0.35) D.M.animTo(1).then(D.M.end);
        else D.M.animTo(0).then(() => D.M.revert(D.from));
        return;
      }
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) show(cur + (dx < 0 ? 1 : -1), dx < 0 ? 1 : -1);
      else if (dy > 90) close();
    });
    const m = /^#p-(.+)$/.exec(location.hash);
    if (m) open(decodeURIComponent(m[1]));
    return { open, close };
  }

  window.NYY1Site = { render, zineDate };
  if (window.NYY1_SITE) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => render(window.NYY1_SITE));
    else render(window.NYY1_SITE);
  }
})();
