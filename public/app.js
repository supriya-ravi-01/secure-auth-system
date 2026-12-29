const msg = document.getElementById('msg');
const views = [...document.querySelectorAll('section')];
const next = { register: 'verify', forgot: 'reset', verify: 'login', reset: 'login' };

function show() {
  const id = location.hash.slice(1) || 'login';
  views.forEach(v => (v.hidden = v.id !== id));
}
addEventListener('hashchange', show);
show();

document.querySelectorAll('form').forEach(form => form.addEventListener('submit', async e => {
  e.preventDefault();
  const step = form.dataset.api;
  const data = Object.fromEntries(new FormData(form));
  const button = form.querySelector('button');
  button.disabled = true;
  msg.textContent = 'Please wait…';
  try {
    const res = await fetch('/api/' + step, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data)
    });
    const body = await res.json().catch(() => ({ message: 'Too many requests. Try later' }));
    msg.textContent = body.message;
    if (res.ok && step === 'login') return location.assign('dashboard.html');
    const target = body.verify ? 'verify' : res.ok && next[step];
    if (target) {
      // carry email (and password for verification) to the next form
      for (const input of document.querySelectorAll(`#${target} input`))
        if (input.name === 'email' || (target === 'verify' && input.name === 'password'))
          input.value = data[input.name];
      location.hash = target;
    }
  } catch {
    msg.textContent = 'Cannot reach the server';
  } finally {
    button.disabled = false;
  }
}));
