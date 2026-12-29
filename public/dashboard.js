const $ = id => document.getElementById(id);
const list = (id, rows) => $(id).replaceChildren(...rows.map(t => {
  const li = document.createElement('li');
  li.textContent = t; // textContent prevents XSS
  return li;
}));

(async () => {
  const res = await fetch('/api/me');
  if (!res.ok) return location.replace('/');
  const me = await res.json();
  $('hello').textContent = 'Welcome, ' + me.name;
  $('info').textContent = `${me.email} (role: ${me.role})`;
  list('sessions', me.sessions.map(s => `${new Date(s.createdAt).toLocaleString()}: ${s.device}`));
  if (me.role === 'admin') {
    const users = await (await fetch('/api/admin/users')).json();
    list('users', users.map(u => `${u.name}, ${u.email}, ${u.role}`));
    $('admin').hidden = false;
  }
})();

for (const [id, path] of [['logout', 'logout'], ['logoutAll', 'logout-all']])
  $(id).onclick = async () => {
    await fetch('/api/' + path, { method: 'POST' });
    location.replace('/');
  };
