window.kounterUser = fetch('/api/me').then(r => r.json()).then(user => {
  if (!user) {
    location.replace('/login');
    return null;
  }
  const link = document.getElementById('adminLink');
  if (link) link.hidden = user.role !== 'manager';
  return user;
}).catch(() => null);
document.getElementById('logout').addEventListener('click', async event => {
  const button = event.currentTarget;
  button.disabled = true;
  try {
    const response = await fetch('/api/logout', { method: 'POST' });
    if (!response.ok) throw new Error();
    sessionStorage.removeItem('kounter-cart');
    location.replace('/login');
  } catch {
    button.disabled = false;
    button.textContent = 'Retry log out';
  }
});
