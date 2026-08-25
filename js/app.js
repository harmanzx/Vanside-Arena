/*
  Vanside Arena - JavaScript entry point
  app.js loads the focused JavaScript modules in dependency-safe order.
*/

(function () {
  const appScript = document.currentScript;
  const baseUrl = appScript ? new URL('.', appScript.src) : new URL('./', location.href);

  const files = [
    'core.js',
    'navigation.js',
    'games.js',
    'auth.js',
    'profile.js',
    'matches.js',
    'tournaments.js',
    'banner.js',
    'init.js'
  ];

  function loadScript(file) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = new URL(file, baseUrl).href;
      script.onload = resolve;
      script.onerror = () => reject(new Error(`Failed to load ${file}`));
      document.head.appendChild(script);
    });
  }

  async function start() {
    try {
      for (const file of files) {
        await loadScript(file);
      }
      if (typeof window.initApp === 'function') {
        window.initApp();
      }
    } catch (error) {
      console.error('Vanside Arena failed to load:', error);
    }
  }

  start();
})();
