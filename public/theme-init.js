(function () {
  try {
    var t = localStorage.getItem('cacho_theme_v1');
    var dark =
      t === 'dark' ||
      (!t && window.matchMedia('(prefers-color-scheme: dark)').matches);
    if (dark) {
      document.documentElement.classList.add('dark');
      var meta = document.querySelector('meta[name="theme-color"]');
      if (meta) meta.setAttribute('content', '#0f172a');
    }
  } catch (e) {
    // Ignore storage access errors
  }
})();
