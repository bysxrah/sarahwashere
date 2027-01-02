/* The printed zine page: visitors leave their email to show interest (nothing is sold here). It goes through
   Web3Forms, which emails it on, and the page only says "on the list" once the service has confirmed it. */
(function () {
  const form = document.querySelector('.order-form'), done = document.querySelector('.order-done');
  const msg = form.querySelector('.order-msg'), btn = form.querySelector('button');
  const field = (n) => form.elements[n], val = (n) => field(n).value.trim();
  form.addEventListener('input', (e) => { e.target.removeAttribute('aria-invalid'); msg.textContent = ''; });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (btn.disabled) return;
    msg.textContent = '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val('email'))) { field('email').setAttribute('aria-invalid', 'true'); msg.textContent = 'Please check your email address.'; field('email').focus(); return; }
    if (!form.dataset.key) { msg.textContent = 'This isn’t open yet. Please come back soon.'; return; }
    if (val('zz_leave_empty')) { msg.textContent = 'That didn’t send. Please reload the page and try again.'; return; }
    btn.disabled = true; btn.textContent = 'Sending…';
    const stop = new AbortController(), timer = setTimeout(() => stop.abort(), 20000);
    try {
      const res = await fetch('https://api.web3forms.com/submit', {
        method: 'POST', signal: stop.signal,
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: form.dataset.key, from_name: 'Sarah Was Here', subject: 'Interested in the printed zine', email: val('email'),
        }),
      });
      const out = await res.json();
      if (!res.ok || out.success === false) throw new Error(out.message || res.status);
      form.hidden = true; done.hidden = false; done.focus(); window.scrollTo(0, 0);
    } catch (err) {
      msg.textContent = 'That didn’t send. Your email is still here, so please try again.';
    } finally { clearTimeout(timer); btn.disabled = false; btn.textContent = 'I’m interested'; }
  });
})();
