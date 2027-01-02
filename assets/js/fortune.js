/* The 🍀 page. Each visitor gets one fortune from the list and six lucky numbers, drawn once on their first visit. The
   numbers make the slip one of a kind (billions of combinations; there's no server comparing visitors). It's kept in
   their browser, so coming back shows the same one. Nothing is sent anywhere.
   To add or change fortunes, edit the list. The first seven are Sarah's own. */
(function () {
  const FORTUNES = [
    'Chance favors those in motion',
    'In a gentle way, you can change the world',
    'Your dreams are closer than you think; anticipate them',
    'A good opportunity for a romantic encounter is around the corner',
    'The happiest years are ahead of you',
    'The wheel of good fortune is finally turning in your direction!',
    'Luck will visit you on the new moon',
    'Something wonderful is making its way to you',
    'Your kindness will return to you in an unexpected form',
    'A new chapter begins sooner than you expect',
    'What is meant for you already knows your name',
    'The stars are quietly rearranging in your favor',
    'Love will arrive without an appointment',
    'You will soon be exactly where you once wished to be',
    'A chance meeting will open a beautiful door',
    'Your patience is about to be rewarded',
    'Good things are gathering around you',
    'Joy will find you in an ordinary hour',
    'Your intuition is your most elegant guide',
    'The best is not behind you; it is getting dressed',
    'A long-held wish will soon be granted',
    'Someone is thinking of you with great affection',
    'Fortune smiles on an open heart',
    'Your light reaches further than you know',
    'A journey will bring you closer to yourself',
    'Soon you will have reason to celebrate',
    'The path ahead is softer than it looks',
    'Your next adventure begins with a simple yes',
    'You are someone’s answered wish',
    'Beauty follows wherever you pay attention',
    'A letter, a call, a knock: good news has many manners',
    'Your courage will soon be matched by your luck',
    'The season is changing in your favor',
    'Trust the timing of your life',
    'An old dream will return with better timing',
    'You will be loved in the way you hoped for',
    'Great happiness will come from a small decision',
    'Your heart already knows the way',
    'Abundance is closer than it appears',
    'What you give with grace returns in gold',
    'The moon has taken your side',
    'A quiet confidence will open every door',
    'You are entering a golden season',
    'Your future is brighter than your favorite memory',
    'Someone new will feel like someone you have always known',
    'The world makes room for those who bloom',
    'A happy surprise will arrive before the week is over',
    'You will find beauty where you least expect it',
    'Your laughter will bring someone closer',
    'Every ending is saving you a better seat',
    'The answer you seek will arrive in a calm moment',
    'You will soon fall in love with your life',
    'Your presence is a gift to every room',
    'Luck loves a well-rested heart',
    'An evening to remember is on its way',
    'What you plant today will flower by spring',
    'You are more ready than you feel',
    'A dream shared is a dream set in motion',
    'The next full moon will bring clarity',
    'Your warmth will be remembered long after the evening ends',
    'Romance is on its way, and it is dressed beautifully',
    'A wish made tonight will travel far',
    'You will be celebrated for simply being yourself',
    'New friendships will bring old joys',
    'Life is about to surprise you, tenderly',
    'The sun will find you, even in winter',
    'Your name will be spoken with admiration',
    'An open window brings an open future',
    'Happiness is already on your street',
    'Good fortune has accepted your invitation',
    'You will soon receive something money cannot buy',
    'Your gentleness is your greatest strength',
    'The right people will recognize you at once',
    'A bold heart is never late',
    'Your creativity is about to bear fruit',
    'Peace will come to you, and it will stay',
    'Something you love will love you back',
    'The tide is turning, and it is lovely',
    'Your best ideas are about to find their moment',
    'A memorable journey is in your near future',
    'You will inspire someone without knowing it',
    'Follow what delights you; it leads somewhere good',
    'Tomorrow has something beautiful in mind',
    'Your heart will soon be lighter',
    'A graceful change is coming',
    'You have been lucky all along; soon you will see it',
    'The one you seek is also seeking you',
    'Delight is a compass; follow it',
    'Your wishes have been heard',
    'Great love begins with a small hello',
    'An unexpected invitation will change your year',
    'You will dance before the month is over',
    'The view is beautiful from where you are going',
    'Your hard work is about to become your good luck',
    'Serendipity has your address',
    'A door will open at the touch of your hand',
    'You are about to meet your moment',
    'Today’s quiet is tomorrow’s applause',
    'Your soul will soon feel at home',
    'A little faith will take you a long way',
    'The flowers you are waiting for are already growing',
    'Your charm will carry you somewhere marvelous',
    'A tender new beginning awaits you',
    'Fate has excellent taste, and it has chosen you',
    'You will be swept off your feet, gently',
    'Something golden is on the horizon',
    'The love you give is finding its way back to you',
    'Your smile will begin a beautiful story',
    'A promise made to yourself will soon be kept',
    'Soon the pieces will fall gracefully into place',
    'The future is fond of you',
    'Your generosity will be returned threefold',
    'A lucky star has been following you home',
    'The night sky is keeping a secret in your favor',
    'You will find what you stopped looking for',
    'Wonder will return to your days',
    'An admirer will soon reveal themselves',
    'Your voice is needed, and it will be heard',
    'Success will suit you beautifully',
    'A sweet reunion is on the horizon',
    'Every step you take is being met halfway',
    'Your life is becoming what you once imagined',
    'The morning will bring good news',
    'A dear friendship will deepen this season',
    'You will travel somewhere that changes you for the better',
    'The universe is saving you a dance',
    'What feels like waiting is really becoming',
    'Your dearest hope has wings',
    'Grace will meet you at every turn',
    'A spark will soon become a flame',
    'Prosperity is learning the way to your door',
    'You are loved by more people than you know',
    'The most beautiful part is just beginning',
    'Your curiosity will lead you to treasure',
    'A stranger’s kindness will make your day',
    'You will soon have a story worth telling twice',
    'Let your heart wander; it knows the way home',
    'An unforgettable summer lies ahead',
    'Your luck is in full bloom',
    'Happiness will arrive early and stay late',
    'Something you create will outlive the season',
    'A new love of something will change your days',
    'The brave choice will also be the beautiful one',
    'You will soon be toasted by those you love',
    'The winds are kind to those who set sail',
    'Your quiet wish is louder than you think',
    'A perfect evening is closer than it seems',
    'Good fortune is drawn to your laughter',
    'You carry your own good weather',
    'A beautiful coincidence is about to find you',
    'Your next beginning will feel like spring',
    'All that glitters this year will be yours',
    'The long road is leading you somewhere lovely',
    'You will be given a second chance at something sweet',
    'Hope looks beautiful on you',
    'Someone will soon tell you what you have longed to hear',
    'Your days will grow longer and sweeter',
    'The dream you almost let go of is holding on to you',
    'A little mystery will bring you great joy',
    'Your talents will soon open a hidden door',
    'You will wake one morning and find it has come true',
    'An act of love will return to you by evening',
    'Fortune favors your next idea',
    'The room will brighten when you arrive',
    'Your heart has room for one more great love',
    'A celebration is being planned by fate',
    'You are on the threshold of something extraordinary',
    'What begins as a whim will become a joy',
    'The coming year will treat you tenderly',
    'Your instincts will lead you to good company',
    'A glance across the room will mean everything',
    'You will soon understand why it took so long, and be glad',
    'The good life is found in good company, and yours is coming',
    'Pleasure and purpose will meet at your table',
    'Your sincerity will win what strategy could not',
    'An opportunity in disguise will soon remove its hat',
    'You will be admired for your calm',
    'The stars rarely agree, but they agree on you',
    'A season of ease is approaching',
    'Your next great love may be a place',
    'Soft hearts make strong futures',
    'A treasured memory is about to be made',
    'Your wildest plan is your wisest one',
    'Luck arrives lightly; leave the door ajar',
    'Someone will fall in love with the way you see the world',
    'You will find your rhythm, and others will follow it',
    'The distance between you and your dream is shrinking',
    'Your inner glow will not go unnoticed',
    'Blessings are arriving, one by one',
    'A fresh start will fit you perfectly',
    'An honest conversation will bring you closer to love',
    'You will make a wish and need no other',
    'The best seat in the house has your name on it',
    'Your story is about to take a marvelous turn',
    'Ease is coming, and it is bringing friends',
    'Where you go next, happiness will follow',
    'The world is better acquainted with joy because of you',
    'Magic is fond of people like you',
    'You will receive more than you asked for',
    'This is the year your garden blooms',
  ];
  const KEY = 'nyy1-fortune-2'; // change the number to give everyone a new fortune
  const below = (n) => { // an even draw from 0 to n - 1
    const a = new Uint32Array(1), top = Math.floor(2 ** 32 / n) * n;
    do crypto.getRandomValues(a); while (a[0] >= top);
    return a[0] % n;
  };
  const draw = () => {
    const lucky = new Set();
    while (lucky.size < 6) lucky.add(1 + below(49));
    return { line: FORTUNES[below(FORTUNES.length)], lucky: [...lucky].sort((a, b) => a - b) };
  };
  let mine = null;
  try { mine = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* storage is off: a new one each visit */ }
  if (!mine || typeof mine.line !== 'string' || !Array.isArray(mine.lucky)) {
    mine = draw();
    try { localStorage.setItem(KEY, JSON.stringify(mine)); } catch (e) { /* as above */ }
  }
  document.querySelector('.fortune h1').textContent = /[.!?]$/.test(mine.line) ? mine.line : mine.line + '.';
  document.querySelector('.fortune .lucky').textContent = `Lucky numbers ${mine.lucky.join(' ')}`;
  document.querySelector('.slip').hidden = false;

  /* "Feeling Lucky?": the same slip on the same red and nothing else, as a phone background. It's drawn here from the
     shapes in fortune.html. On a phone it's made to that phone's own screen; elsewhere to the iPhone Pro Max's
     1320 x 2868, and every recent iPhone has that shape. The slip sits below the lock screen's clock and above its buttons. */
  const RED = '#5E1224', btn = document.querySelector('.fortune-save'), slip = document.querySelector('.slip');
  const touch = matchMedia('(pointer: coarse)').matches;
  const size = () => {
    const a = Math.min(screen.width, screen.height), b = Math.max(screen.width, screen.height);
    if (!touch || a > 500) return [1320, 2868];
    const k = Math.max(window.devicePixelRatio || 1, 1080 / a);
    return [Math.round(a * k), Math.round(b * k)];
  };
  // the fortune's lines, broken where the page breaks them (a new line starts further left than the word before it)
  const linesOf = (el) => {
    const t = el.firstChild, out = []; let last = Infinity;
    for (const m of t.data.matchAll(/\S+/g)) {
      const r = document.createRange(); r.setStart(t, m.index); r.setEnd(t, m.index + m[0].length);
      const x = r.getBoundingClientRect().left;
      if (x <= last && out.length) out.push(m[0]); else if (out.length) out[out.length - 1] += ' ' + m[0]; else out.push(m[0]);
      last = x;
    }
    return out;
  };
  const paint = () => {
    const [W, H] = size(), cv = document.createElement('canvas'), c = cv.getContext('2d');
    cv.width = W; cv.height = H;
    c.fillStyle = RED; c.fillRect(0, 0, W, H);
    const k = W * 0.84 / 450, q = (s) => slip.querySelector(s), all = (s) => [...slip.querySelectorAll(s)];
    c.translate(W / 2, H * 0.55); c.rotate(1.3 * Math.PI / 180); c.scale(k, k); c.translate(-225, -66);
    const cut = new Path2D(q('#cut').getAttribute('d')), paper = q('use[fill]').getAttribute('fill');
    c.fillStyle = paper;
    [[0, 1.4, 1.4, .45], [2.6, 6.5, 18, .35]].forEach(([x, y, blur, a]) => {
      c.shadowColor = `rgba(20, 0, 6, ${a})`; c.shadowOffsetX = x * k; c.shadowOffsetY = y * k; c.shadowBlur = blur * k; c.fill(cut);
    });
    c.shadowColor = 'transparent';
    c.save(); c.clip(cut);
    const g = c.createLinearGradient(0, 0, 450, 24);
    all('#light stop').forEach((s) => g.addColorStop(+s.getAttribute('offset'), `rgba(107, 90, 80, ${s.getAttribute('stop-opacity')})`));
    c.fillStyle = g; c.fillRect(0, 0, 450, 132);
    // paper grain
    const n = document.createElement('canvas'); n.width = 450; n.height = 132;
    const nc = n.getContext('2d'), d = nc.createImageData(450, 132);
    for (let i = 0; i < d.data.length; i += 4) { d.data[i] = 90; d.data[i + 1] = 76; d.data[i + 2] = 70; d.data[i + 3] = Math.random() * 16; }
    nc.putImageData(d, 0, 0); c.drawImage(n, 0, 0);
    // creases: a few faint strokes on top of each other make a soft one
    all('.creases path').forEach((p) => [5, 3.4, 2, 1].forEach((w) => {
      c.strokeStyle = `rgba(107, 90, 80, ${p.getAttribute('stroke-opacity') * 0.3})`; c.lineWidth = w; c.stroke(new Path2D(p.getAttribute('d')));
    }));
    c.fillStyle = q('.marks').getAttribute('fill'); c.fill(new Path2D(q('.marks path').getAttribute('d')));
    c.restore();
    const h1 = q('h1'), fam = getComputedStyle(h1).fontFamily, lines = linesOf(h1);
    c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = getComputedStyle(slip).color;
    c.save(); c.translate(225, 132 * 0.45); c.scale(0.9, 1); c.font = `400 ${450 * 0.049}px ${fam}`;
    lines.forEach((t, i) => c.fillText(t, 0, (i - (lines.length - 1) / 2) * 450 * 0.049 * 1.22)); c.restore();
    c.globalAlpha = 0.8; c.font = `400 ${450 * 0.025}px ${fam}`; c.fillText(q('.lucky').textContent, 225, 132 * 0.915 - 450 * 0.015);
    return cv;
  };
  const hold = (cv) => {
    const box = document.createElement('dialog'), img = new Image(), p = document.createElement('p'), x = document.createElement('button');
    box.className = 'fortune-hold'; p.textContent = 'Press and hold to save'; x.textContent = 'Close';
    img.alt = 'Your fortune as a phone background'; img.src = cv.toDataURL('image/png');
    x.onclick = () => box.close(); box.onclose = () => box.remove();
    box.append(p, img, x); document.body.append(box); box.showModal();
  };
  // Drawn ahead of the tap: phones only open the share sheet straight from one.
  let cv = null, file = null;
  const ready = () => { cv = paint(); cv.toBlob((b) => { if (b) file = new File([b], 'fortune.png', { type: 'image/png' }); btn.hidden = false; }, 'image/png'); };
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(() => requestAnimationFrame(ready));
  btn.addEventListener('click', async () => {
    if (touch) {
      if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
        try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError' || e.name === 'InvalidStateError') return; }
      }
      hold(cv); return;
    }
    const a = document.createElement('a'), url = URL.createObjectURL(file);
    a.href = url; a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 10000);
  });
})();
