// Adds the existing Clans page to the existing More/slidebar navigation.
// It does not replace navigation.js.
document.addEventListener('DOMContentLoaded', () => {
  const addClanLink = () => {
    document.querySelectorAll('.slidebar .menu').forEach(menu => {
      if (menu.querySelector('a[href="clans.html"]')) return;
      const leaderboard = menu.querySelector('a[href="leaderboard.html"]');
      const link = document.createElement('a');
      link.href = 'clans.html';
      link.textContent = 'Clans & Clan Wars';
      if (leaderboard) leaderboard.insertAdjacentElement('afterend', link);
      else menu.appendChild(link);
    });
  };

  // app.js creates the slidebar during its DOMContentLoaded handler.
  setTimeout(addClanLink, 0);
  setTimeout(addClanLink, 250);
});
