"use strict";
// Load web fonts after the first paint so their remote stylesheet cannot delay page content.
(() => {
  const loadFonts = () => {
    const fonts = document.createElement("link");
    fonts.rel = "stylesheet";
    fonts.href = "https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,600;12..96,700;12..96,800&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700&display=swap";
    document.head.append(fonts);
  };
  if ("requestIdleCallback" in window) window.requestIdleCallback(loadFonts, { timeout: 2500 });
  else window.setTimeout(loadFonts, 1200);
})();
// Keep the compact navigation usable with keyboard and touch input.
(() => {
  const closeMenu = () => {
    const button = document.querySelector(".menu"),
      nav = document.querySelector(".mobile-nav");
    if (!button || !nav) return;
    nav.classList.remove("open");
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-label", "Open navigation");
  };
  document.addEventListener("click", (event) => {
    const button = event.target.closest(".menu");
    if (button) {
      const nav = document.querySelector(".mobile-nav");
      if (!nav) return;
      nav.id = "mobile-navigation";
      button.setAttribute("aria-controls", nav.id);
      const open = nav.classList.contains("open");
      button.setAttribute(
        "aria-label",
        open ? "Close navigation" : "Open navigation",
      );
      if (open) nav.querySelector("a")?.focus();
    }
    if (event.target.closest(".mobile-nav a")) closeMenu();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && document.querySelector(".mobile-nav.open")) {
      closeMenu();
      document.querySelector(".menu")?.focus();
    }
  });
  matchMedia("(min-width: 961px)").addEventListener("change", (event) => {
    if (event.matches) closeMenu();
  });
})();
