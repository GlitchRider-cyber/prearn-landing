let s;
try {
  s = localStorage.theme;
} catch (e) {}
document.documentElement.dataset.theme =
  s || (matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
