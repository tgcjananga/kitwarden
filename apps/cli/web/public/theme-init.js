// Applies the saved theme before the app renders, to avoid a flash of the wrong theme.
(function () {
  try {
    var pref = localStorage.getItem('kitwarden.theme') || 'system';
    var dark =
      pref === 'dark' ||
      (pref === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.classList.toggle('dark', dark);
  } catch {
    /* storage unavailable: fall back to light */
  }
})();
