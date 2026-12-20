/* Deliberately parser-blocking. Set the scheme before the first paint/stylesheet. */
(() => {
  let choice;
  try { choice = localStorage.getItem('startup.theme'); } catch { /* Private storage may be unavailable. */ }
  const chosen = choice === 'light' || choice === 'dark';
  const system = window.matchMedia('(prefers-color-scheme: light)');
  document.documentElement.dataset.theme = chosen ? choice : system.matches ? 'light' : 'dark';
})();
