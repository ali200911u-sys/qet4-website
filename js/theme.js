(function () {
  var root = document.documentElement;
  root.classList.add("js");
  var theme = "dark";
  try {
    var stored = window.localStorage.getItem("qet4-theme");
    if (stored === "light" || stored === "dark") theme = stored;
  } catch (e) {}
  root.setAttribute("data-theme", theme);
  if (theme === "light") {
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", "#f5f1ea");
  }
})();
