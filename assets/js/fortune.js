/* The 🍀 page. Each visitor's fortune is drawn once, on their first visit: one line from FIRST, one from THEN and six
   lucky numbers. That makes tens of billions of combinations, so two visitors matching is next to impossible (there's no
   server comparing them). It's kept in their browser, so coming back shows the same one. Nothing is sent anywhere.
   To add or change fortunes, edit the two lists: any line in FIRST must read well before any line in THEN. */
(function () {
  const FIRST = [
    'Someone is about to say your name in a very good room.',
    'A stranger will give you excellent directions.',
    'The right door will be unlocked.',
    'You will be early for something that matters.',
    'An old friend is drafting a text to you.',
    'Good news is looking for parking.',
    'You will find a seat by the window.',
    'Something you lost is enjoying its time away. It returns soon.',
    'Your next great story begins with a delay.',
    'A small yes will become a large one.',
    'The thing you made will find its person.',
    'You will soon be somebody’s favorite coincidence.',
    'A song you forgot will find you in a shop.',
    'The elevator will be waiting.',
    'You are three conversations away from it.',
    'An ordinary Tuesday will surprise you.',
    'You will laugh at the wrong moment and be right.',
    'Someone kept the photo of you that you like.',
    'The weather will change its mind for you.',
    'A table for two will open up.',
    'You will be asked back.',
    'The long way home will be worth it.',
    'Someone admires your handwriting and hasn’t said so.',
    'A wrong turn will introduce you properly.',
    'Your luck is running on time, for once.',
    'The answer arrives while you are washing a cup.',
    'You will wear it and they will ask where you got it.',
    'A plan you abandoned is still fond of you.',
    'You will meet someone who also hates small talk.',
    'The next page is a good one.',
    'You will recognize the moment while you are in it.',
    'A very good dinner is in your near future.',
    'Your name is on a list. The good kind.',
    'You will be forgiven faster than you think.',
    'Something with a stamp on it is coming your way.',
    'The city has noticed you.',
    'You will outgrow a worry by spring.',
    'A light will turn green, and then another, and then another.',
    'You will find money in a coat and meaning in a receipt.',
    'Someone is saving you the last bite.',
    'A quiet week will turn out to be the important one.',
    'You will be the reason someone stays longer.',
    'The view improves from here.',
    'An unexpected invitation will suit you.',
    'You will say the brave thing in an ordinary voice.',
    'Love is nearby, pretending to read a menu.',
    'A door you closed has become a lovely wall.',
    'You will be missed at a party, in the flattering way.',
    'What you are waiting for is also nervous.',
    'Your second guess will be wrong. The first was perfect.',
    'You will soon need a bigger table.',
    'A compliment is on its way, delayed but sincere.',
    'The best photo of the year hasn’t been taken yet.',
    'You will arrive exactly as the music gets good.',
    'Something is blooming that you forgot you planted.',
    'You will change your mind and it will look good on you.',
    'A perfect stranger will remain perfect.',
    'You will know it by the light.',
    'The year has one more trick, and you will like it.',
    'You will be lucky twice before the month is out.',
  ];
  const THEN = [
    'Leave the good shoes by the door.',
    'Order dessert first.',
    'Say less. Smile more.',
    'Bring a pen.',
    'Keep the receipt.',
    'Wear the coat.',
    'Call the friend you keep meaning to.',
    'Don’t rehearse.',
    'Look up at the next corner.',
    'Take the picture.',
    'Act surprised.',
    'Stay for one more song.',
    'Tell no one until Thursday.',
    'Buy the flowers yourself.',
    'Let it ring twice.',
    'Trust the person with the umbrella.',
    'Tip well.',
    'Write it down before it gets shy.',
    'Pretend you knew all along.',
    'Save a little room.',
    'Walk, if you can.',
    'Wear something with pockets.',
    'Answer honestly, then change the subject.',
    'Be nice to the next dog you see.',
    'Clear a shelf.',
    'Skip the small umbrella.',
    'Use the good glasses.',
    'Be a little mysterious about it.',
    'Keep Sunday free.',
    'Sit on the sunny side.',
    'Don’t check the time.',
    'Send the message.',
    'Borrow a book and return it.',
    'Turn left when you would turn right.',
    'Dress for the second location.',
    'Leave before the lights come on.',
    'Let someone else pick the wine.',
    'Put your phone face down.',
    'Accept the mint.',
    'Learn the neighbor’s name.',
    'Hum if you must.',
    'Make the bed, just in case.',
    'Practice your signature.',
    'Carry cash.',
    'Avoid anyone who says “circle back.”',
    'Blame the moon.',
    'Ask the second question.',
    'Keep the ticket stub.',
    'Say yes before you’re ready.',
    'Don’t iron anything.',
    'Linger.',
    'Wave back, even if it wasn’t for you.',
    'Eat the peach.',
    'Open a window.',
    'Take the seat next to the talker.',
    'Nap first.',
    'Laugh loudly.',
    'Light the nice candle.',
    'Forget the list.',
    'You’ll want a witness.',
  ];
  const KEY = 'nyy1-fortune';
  const below = (n) => { // an even draw from 0 to n - 1
    const a = new Uint32Array(1), top = Math.floor(2 ** 32 / n) * n;
    do crypto.getRandomValues(a); while (a[0] >= top);
    return a[0] % n;
  };
  const draw = () => {
    const lucky = new Set();
    while (lucky.size < 6) lucky.add(1 + below(49));
    return { lines: [FIRST[below(FIRST.length)], THEN[below(THEN.length)]], lucky: [...lucky].sort((a, b) => a - b) };
  };
  let mine = null;
  try { mine = JSON.parse(localStorage.getItem(KEY)); } catch (e) { /* storage is off: a new one each visit */ }
  if (!mine || !Array.isArray(mine.lines) || !Array.isArray(mine.lucky)) {
    mine = draw();
    try { localStorage.setItem(KEY, JSON.stringify(mine)); } catch (e) { /* as above */ }
  }
  document.querySelector('.fortune h1').append(...mine.lines.flatMap((t, i) => {
    const s = document.createElement('span'); s.textContent = t; return i ? [' ', s] : [s];
  }));
  document.querySelector('.fortune .lucky').textContent = `Lucky numbers ${mine.lucky.join(' ')}`;
})();
