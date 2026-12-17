document.getElementById('loginForm').addEventListener('submit', async function (event) {
  event.preventDefault();
  const form = event.currentTarget, button = form.querySelector('button');
  button.disabled = true;
  try {
    const response = await fetch('/api/login', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form)))
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    sessionStorage.removeItem('kounter-cart');
    location.assign('/register');
  } catch (error) {
    document.getElementById('loginError').textContent = error.message || 'Could not sign in.';
    button.disabled = false;
  }
});
