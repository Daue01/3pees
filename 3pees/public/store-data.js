"use strict";

(async () => {
  const main = document.querySelector("#main");
  const page = location.pathname.split("/").pop().replace(/\.html$/, "") || "index";
  const appUrl = "/app.js";

  function link(rel, href, as) {
    const element = document.createElement("link");
    element.rel = rel;
    element.href = href;
    if (as) element.as = as;
    document.head.append(element);
  }

  function script(src, onload) {
    const element = document.createElement("script");
    element.src = src;
    if (onload) element.addEventListener("load", onload, { once: true });
    return element;
  }

  async function get(path, timeout) {
    try {
      const response = await fetch(path, { signal: AbortSignal.timeout(timeout) });
      return response.ok ? await response.json() : null;
    } catch {
      return null;
    }
  }

  link("stylesheet", "/motion.css");
  link("preload", appUrl, "script");
  if (main)
    main.innerHTML =
      '<div class="wrap section"><p role="status">Finding a little goodness for you…</p></div>';

  const [catalogue, range, media] = await Promise.all([
    get("/api/products", 8000),
    ["index", "our-products", "learn-product"].includes(page)
      ? get("/api/range-images", 4000)
      : null,
    page === "gallery" ? get("/api/media", 4000) : null,
  ]);
  globalThis.STORE_PRODUCTS = catalogue?.products ?? [];
  globalThis.STORE_LOAD_ERROR = !catalogue;
  if (range) globalThis.STORE_RANGE_IMAGES = range.images;
  if (media) globalThis.STORE_MEDIA = media.media;

  const app = script(appUrl, () => {
    const adminLinks = document.querySelector("[data-admin-links]");
    if (adminLinks) {
      get("/api/session", 4000).then((session) => {
        if (!session?.admin) return;
        const adminLink = document.createElement("a");
        adminLink.href = "admin.html";
        adminLink.textContent = "Store administration";
        adminLinks.append(adminLink);
      });
    }
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const motion = () => {
      document.head.append(script("/vendor/gsap.min.js", () => {
        document.head.append(script("/motion.js"));
      }));
    };
    if ("requestIdleCallback" in window) requestIdleCallback(motion, { timeout: 800 });
    else setTimeout(motion, 200);
  });
  app.addEventListener("error", () => {
    if (main) main.textContent =
      "The shop could not be loaded. Please refresh this page.";
  }, { once: true });
  document.body.append(app);
})();
