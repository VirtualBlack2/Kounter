document.getElementById('cashierForm').addEventListener('submit', async event => {
  event.preventDefault();
  const form = event.currentTarget, button = form.querySelector('button');
  const status = document.getElementById('adminStatus');
  button.disabled = true;
  status.textContent = '';
  try {
    const response = await fetch('/api/admin/cashiers', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form)))
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    form.reset();
    status.textContent = 'Cashier created: ' + data.username;
  } catch (error) { status.textContent = error.message; }
  finally { button.disabled = false; }
});
