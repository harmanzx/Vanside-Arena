function auth() {
  const form = document.getElementById('authForm'); if (!form) return;
  const loginBtn = document.getElementById('loginMode'), signupBtn = document.getElementById('signupMode');
  const title = document.getElementById('authTitle'), action = document.getElementById('authAction');
  let mode = 'login';
  function setMode(m) {
    mode = m; loginBtn.classList.toggle('active', m === 'login'); signupBtn.classList.toggle('active', m === 'signup');
    title.textContent = m === 'login' ? 'Welcome back' : 'Create your account';
    action.textContent = m === 'login' ? 'Login' : 'Sign up';
    document.getElementById('nameGroup').style.display = m === 'signup' ? 'block' : 'none';
  }
  loginBtn?.addEventListener('click', () => setMode('login'));
  signupBtn?.addEventListener('click', () => setMode('signup'));
  form.addEventListener('submit', e => {
    e.preventDefault();
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const nameField = document.getElementById('name');
    const name = nameField ? nameField.value.trim() || email.split('@')[0] : email.split('@')[0];
    if (mode === 'login' && email === 'admin@local' && password === 'admin') {
      setUser({ name: 'Admin', email, coins: 0, rank: 'Admin', wins: 0, matches: 0, isAdmin: true });
      registerUser(getUser());
      toast('Admin logged in successfully');
      setTimeout(() => location.href = 'admin.html', 500);
      return;
    }
    // if a user already exists in localStorage and matches this email, keep it (don't overwrite coins)
    const existing = getUser();
    if (existing && existing.email === email) {
      setUser(existing);
    } else {
      // give a 1000 coins starter grant for new accounts
      setUser({ name, email, coins: 1000, rank: 'Silver II', wins: 12, matches: 38 });
    }
    registerUser(getUser());
    toast(mode === 'login' ? 'Logged in successfully' : 'Account created — welcome to Vanside');
    setTimeout(() => location.href = 'index.html', 500);
  });
}
function buyCoins(amount, price) {
  const u = getUser();
  if (!u) {
    toast('Please sign in to buy coins');
    setTimeout(() => { location.href = 'login.html'; }, 400);
    return;
  }
  u.coins = (u.coins || 0) + amount; setUser(u); updateCoins(); toast(`${amount} coins added for ₹${price} (demo)`);
}
function initCoinButtons() {
  document.querySelectorAll('[data-buy]').forEach(b => b.addEventListener('click', () => buyCoins(+b.dataset.buy, +b.dataset.price)));
}
