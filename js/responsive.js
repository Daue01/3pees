"use strict";
// Brand fonts are preloaded in the document head and served locally.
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
