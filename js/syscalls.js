(function () {
  "use strict";

  var searchInput = document.querySelector("[data-syscall-search]");
  var tableBody = document.querySelector("[data-syscall-body]");
  if (!searchInput || !tableBody) return;

  var rows = Array.prototype.slice.call(tableBody.querySelectorAll("[data-syscall]")).map(function (el) {
    return {
      el: el,
      cat: el.getAttribute("data-cat") || "",
      text: normalize(el.getAttribute("data-search") || "")
    };
  });
  var chips = Array.prototype.slice.call(document.querySelectorAll("[data-syscall-cat]"));
  var statusEl = document.querySelector("[data-syscall-status]");
  var emptyEl = document.querySelector("[data-syscall-empty]");
  var tableWrap = tableBody.closest ? tableBody.closest(".table-wrap") : null;
  var statusSuffix = statusEl
    ? statusEl.textContent.replace(/^\s*[\d.,]+\s*/, "").trim()
    : "";
  var activeCat = "all";

  function normalize(value) {
    return String(value || "")
      .toLowerCase()
      .replace(/[\u064B-\u0652\u0670\u0640]/g, "")
      .replace(/[\u0623\u0625\u0622\u0671]/g, "\u0627")
      .replace(/\u0649/g, "\u064A")
      .replace(/\u0629/g, "\u0647")
      .replace(/[\u0660-\u0669]/g, function (digit) {
        return String(digit.charCodeAt(0) - 0x0660);
      })
      .replace(/[\u06F0-\u06F9]/g, function (digit) {
        return String(digit.charCodeAt(0) - 0x06F0);
      });
  }

  function apply() {
    var tokens = normalize(searchInput.value).trim().split(/\s+/).filter(Boolean);
    var shown = 0;

    rows.forEach(function (row) {
      var matchesCat = activeCat === "all" || row.cat === activeCat;
      var matchesText = true;
      if (matchesCat && tokens.length) {
        for (var i = 0; i < tokens.length; i += 1) {
          if (row.text.indexOf(tokens[i]) === -1) {
            matchesText = false;
            break;
          }
        }
      }
      var visible = matchesCat && matchesText;
      row.el.hidden = !visible;
      if (visible) shown += 1;
    });

    if (statusEl) statusEl.textContent = shown + " " + statusSuffix;
    if (emptyEl) emptyEl.hidden = shown !== 0;
    if (tableWrap) tableWrap.hidden = shown === 0;
  }

  chips.forEach(function (chip) {
    chip.addEventListener("click", function () {
      activeCat = chip.getAttribute("data-syscall-cat") || "all";
      chips.forEach(function (other) {
        var active = other === chip;
        other.classList.toggle("is-active", active);
        other.setAttribute("aria-pressed", active ? "true" : "false");
      });
      apply();
    });
  });

  searchInput.addEventListener("input", apply);
  searchInput.addEventListener("search", apply);
  searchInput.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && searchInput.value) {
      event.preventDefault();
      searchInput.value = "";
      apply();
    }
  });
})();
