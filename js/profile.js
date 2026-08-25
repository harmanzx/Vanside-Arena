function profile() {
  const u = getUser() || { name: 'Guest Player', email: 'Sign in to save your profile', coins: 0, rank: 'Silver II', wins: 12, matches: 38 };
  document.querySelectorAll('[data-name]').forEach(e => e.textContent = u.name);
  document.querySelectorAll('[data-email]').forEach(e => e.textContent = u.email);
  document.querySelectorAll('[data-rank]').forEach(e => e.textContent = u.rank);
  document.querySelectorAll('[data-wins]').forEach(e => e.textContent = u.wins);
  document.querySelectorAll('[data-matches]').forEach(e => e.textContent = u.matches);
}
