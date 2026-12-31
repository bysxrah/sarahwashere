/* The order page: checks the form, sends the order through Web3Forms (which emails it on), and only says
   "received" once the service has confirmed it. If sending fails, everything typed stays on the page. */
(function () {
  const form = document.querySelector('.order-form'), done = document.querySelector('.order-done');
  const msg = form.querySelector('.order-msg'), btn = form.querySelector('button');
  const field = (n) => form.elements[n], val = (n) => field(n).value.trim();
  const rules = [
    ['name', () => val('name'), 'Please add your name.'],
    ['email', () => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val('email')), 'Please check your email address.'],
    ['copies', () => /^\d+$/.test(val('copies')) && +val('copies') >= 1 && +val('copies') <= 50, 'Copies should be a number from 1 to 50.'],
  ];
  form.addEventListener('input', (e) => { e.target.removeAttribute('aria-invalid'); msg.textContent = ''; });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (btn.disabled) return;
    msg.textContent = '';
    const bad = rules.filter(([n, ok]) => { const no = !ok(); if (no) field(n).setAttribute('aria-invalid', 'true'); return no; });
    if (bad.length) { msg.textContent = bad[0][2]; field(bad[0][0]).focus(); return; }
    if (!form.dataset.key) { msg.textContent = 'Orders aren’t open yet. Please come back soon.'; return; }
    if (val('zz_leave_empty')) { msg.textContent = 'That didn’t send. Please reload the page and try again.'; return; }
    const n = +val('copies'), copies = n === 1 ? '1 copy' : n + ' copies';
    btn.disabled = true; btn.textContent = 'Sending…';
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 20000);
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST', signal: stop.signal,
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: form.dataset.key, from_name: 'Sarah Was Here', subject: `Zine order: ${val('name')}, ${copies}`,
          name: val('name'), email: val('email'), copies: n, address: val('address') || 'Pick up in person', note: val('note') || '-',
        }),
      });
      const out = await res.json();
      if (!res.ok || out.success === false) throw new Error(out.message || res.status);
      done.querySelector('.order-sum').textContent = `${copies}. I’ll be in touch by email. Thank you.`;
      form.hidden = true; done.hidden = false; done.focus(); window.scrollTo(0, 0);
    } catch (err) {
      msg.textContent = 'That didn’t send. Everything you typed is still here, so please try again.';
    } finally { clearTimeout(timer); btn.disabled = false; btn.textContent = 'Send order'; }
  });
})();
