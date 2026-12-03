(() => {
  try {
    const theme = localStorage.getItem('lyfind-theme') === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
    const textSize = localStorage.getItem('lyfind-text-size');
    if (['small', 'standard', 'large', 'extra-large', 'largest'].includes(textSize)) document.documentElement.dataset.textSize = textSize;
    if (localStorage.getItem('lyfind-motion') === 'reduce') document.documentElement.dataset.motion = 'reduce';
    document.documentElement.dataset.shortcuts = localStorage.getItem('lyfind-shortcuts') === 'off' ? 'off' : 'on';
    if (localStorage.getItem('lyfind-focus-ring') === 'strong') document.documentElement.dataset.focusRing = 'strong';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = theme === 'dark' ? '#141414' : '#f5f5f5';
  } catch { /* The default theme still applies when local storage is disabled. */ }
})();
