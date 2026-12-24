(function () {
  "use strict";

  var root = document.documentElement;
  var STORAGE_KEY = "qet4-theme";
  var THEME_COLORS = { dark: "#08070a", light: "#f5f1ea" };
  var themeMeta = document.querySelector('meta[name="theme-color"]');
  var themeButtons = Array.prototype.slice.call(document.querySelectorAll("[data-theme-toggle]"));

  function currentTheme() {
    return root.getAttribute("data-theme") === "light" ? "light" : "dark";
  }

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    if (themeMeta) themeMeta.setAttribute("content", THEME_COLORS[theme]);
    themeButtons.forEach(function (btn) {
      btn.setAttribute("aria-pressed", theme === "light" ? "true" : "false");
    });
  }

  themeButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var next = currentTheme() === "light" ? "dark" : "light";
      applyTheme(next);
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch (e) {}
    });
  });

  applyTheme(currentTheme());

  var header = document.querySelector("[data-header]");
  var navToggle = header ? header.querySelector("[data-nav-toggle]") : null;
  var mobileNav = window.matchMedia("(max-width: 1020px)");
  var langSwitcher = document.querySelector("[data-lang-switcher]");
  var langToggle = langSwitcher ? langSwitcher.querySelector("[data-lang-toggle]") : null;
  var langMenu = langSwitcher ? langSwitcher.querySelector("#lang-menu") : null;
  var langItems = langMenu ? Array.prototype.slice.call(langMenu.querySelectorAll(".lang-item")) : [];

  function langIsOpen() {
    return !!(langMenu && !langMenu.hidden);
  }

  function setLangMenu(open, focusFirst) {
    if (!langSwitcher || !langToggle || !langMenu) return;
    if (open) setNav(false);
    langMenu.hidden = !open;
    langToggle.setAttribute("aria-expanded", open ? "true" : "false");
    if (open && focusFirst && langItems.length) langItems[0].focus();
  }

  function setNav(open) {
    if (!header || !navToggle) return;
    if (open) setLangMenu(false);
    header.setAttribute("data-nav-open", open ? "true" : "false");
    navToggle.setAttribute("aria-expanded", open ? "true" : "false");
    var label = open
      ? navToggle.getAttribute("data-close-label")
      : navToggle.getAttribute("data-open-label");
    if (label) navToggle.setAttribute("aria-label", label);
  }

  function navIsOpen() {
    return header && header.getAttribute("data-nav-open") === "true";
  }

  if (header && navToggle) {
    setNav(false);
    navToggle.addEventListener("click", function () {
      setNav(!navIsOpen());
    });
    header.addEventListener("click", function (event) {
      var link = event.target.closest ? event.target.closest(".primary-nav a") : null;
      if (link && mobileNav.matches) setNav(false);
    });
    var onBreakpoint = function () {
      if (!mobileNav.matches) setNav(false);
    };
    if (mobileNav.addEventListener) mobileNav.addEventListener("change", onBreakpoint);
    else if (mobileNav.addListener) mobileNav.addListener(onBreakpoint);
  }

  if (langSwitcher && langToggle && langMenu) {
    setLangMenu(false);
    langToggle.addEventListener("click", function () {
      var opening = !langIsOpen();
      setLangMenu(opening, opening);
    });
    langToggle.addEventListener("keydown", function (event) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        setLangMenu(true, false);
        if (langItems.length) {
          (event.key === "ArrowUp" ? langItems[langItems.length - 1] : langItems[0]).focus();
        }
      } else if (event.key === "Escape" && langIsOpen()) {
        event.preventDefault();
        setLangMenu(false);
        langToggle.focus();
      }
    });
    langMenu.addEventListener("keydown", function (event) {
      var index = langItems.indexOf(document.activeElement);
      if (event.key === "Escape") {
        event.preventDefault();
        setLangMenu(false);
        langToggle.focus();
      } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        if (!langItems.length) return;
        var step = event.key === "ArrowDown" ? 1 : -1;
        var next = index === -1 ? (step === 1 ? 0 : langItems.length - 1) : (index + step + langItems.length) % langItems.length;
        langItems[next].focus();
      } else if (event.key === "Home") {
        event.preventDefault();
        if (langItems.length) langItems[0].focus();
      } else if (event.key === "End") {
        event.preventDefault();
        if (langItems.length) langItems[langItems.length - 1].focus();
      }
    });
    langSwitcher.addEventListener("focusout", function (event) {
      if (langIsOpen() && event.relatedTarget && !langSwitcher.contains(event.relatedTarget)) {
        setLangMenu(false);
      }
    });
  }

  document.addEventListener("click", function (event) {
    if (navIsOpen() && header && !header.contains(event.target)) setNav(false);
    if (langIsOpen() && langSwitcher && !langSwitcher.contains(event.target)) setLangMenu(false);
  });

  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") return;
    if (langIsOpen()) {
      setLangMenu(false);
      if (langToggle) langToggle.focus();
    } else if (navIsOpen()) {
      setNav(false);
      if (navToggle) navToggle.focus();
    }
  });

  function onScroll() {
    if (header) header.classList.toggle("is-scrolled", window.scrollY > 8);
  }

  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  var notFoundTemplate = document.getElementById("notfound-messages");
  if (notFoundTemplate) {
    try {
      var notFoundMessages = JSON.parse(notFoundTemplate.content ? notFoundTemplate.content.textContent : notFoundTemplate.textContent);
      var supported = Object.keys(notFoundMessages);
      var chosen = null;
      var pathMatch = window.location.pathname.match(/^\/([a-z]{2})(?:\/|$)/);
      if (pathMatch && notFoundMessages[pathMatch[1]]) chosen = pathMatch[1];
      if (!chosen) {
        var candidates = navigator.languages && navigator.languages.length
          ? navigator.languages
          : [navigator.language || "en"];
        for (var i = 0; i < candidates.length && !chosen; i += 1) {
          var base = String(candidates[i] || "").toLowerCase().split("-")[0];
          if (notFoundMessages[base]) chosen = base;
        }
      }
      if (!chosen) chosen = notFoundMessages.en ? "en" : supported[0];
      var message = notFoundMessages[chosen];
      if (message) {
        root.setAttribute("lang", chosen);
        root.setAttribute("dir", message.dir || "ltr");
        var titleEl = document.querySelector("[data-404-title]");
        var descEl = document.querySelector("[data-404-desc]");
        var homeLink = document.querySelector("[data-404-home]");
        var docsLink = document.querySelector("[data-404-docs]");
        if (titleEl) titleEl.textContent = message.title;
        if (descEl) descEl.textContent = message.desc;
        if (homeLink) {
          homeLink.setAttribute("href", message.homeHref);
          homeLink.textContent = message.home;
        }
        if (docsLink) {
          docsLink.setAttribute("href", message.docsHref);
          docsLink.textContent = message.docs;
        }
      }
    } catch (e) {}
  }

  var milestoneList = document.querySelector("[data-milestone-list]");
  if (milestoneList) {
    var chips = Array.prototype.slice.call(document.querySelectorAll("[data-milestone-tag]"));
    var items = Array.prototype.slice.call(milestoneList.querySelectorAll("[data-milestone]"));
    var statusEl = document.querySelector("[data-milestone-status]");
    var emptyEl = document.querySelector("[data-milestone-empty]");
    var statusSuffix = statusEl
      ? statusEl.textContent.replace(/^\s*[\d.,]+\s*/, "").trim()
      : "";

    var applyMilestones = function (tag) {
      var shown = 0;
      items.forEach(function (item) {
        var visible = tag === "all" || item.getAttribute("data-tag") === tag;
        item.hidden = !visible;
        if (visible) shown += 1;
      });
      chips.forEach(function (chip) {
        var active = chip.getAttribute("data-milestone-tag") === tag;
        chip.classList.toggle("is-active", active);
        chip.setAttribute("aria-pressed", active ? "true" : "false");
      });
      if (statusEl) statusEl.textContent = shown + " " + statusSuffix;
      if (emptyEl) emptyEl.hidden = shown !== 0;
    };

    chips.forEach(function (chip) {
      chip.addEventListener("click", function () {
        applyMilestones(chip.getAttribute("data-milestone-tag") || "all");
      });
    });
  }
})();
