"use strict";

(async () => {
  const main = document.querySelector("#main");
  const page = location.pathname.split("/").pop().replace(/\.html$/, "") || "index";
  const appUrl = "js/app.js?v=site-4";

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

  link("stylesheet", "css/motion.css");
  link("preload", appUrl, "script");
  await new Promise((resolve) => {
    const fallback = script("js/catalogue-fallback.js?v=site-3", resolve);
    fallback.addEventListener("error", resolve, { once: true });
    document.head.append(fallback);
  });
  if (main)
    main.innerHTML =
      '<div class="wrap section"><p role="status">Finding a little goodness for you…</p></div>';

  const [catalogue, media] = await Promise.all([
    get("/api/products", 8000),
    page === "gallery" ? get("/api/media", 4000) : null,
  ]);
  const liveProducts = Array.isArray(catalogue?.products) ? catalogue.products : [];
  globalThis.STORE_USING_FALLBACK = liveProducts.length === 0;
  globalThis.STORE_PRODUCTS = liveProducts.length
    ? liveProducts
    : (globalThis.STATIC_CATALOGUE_FALLBACK ?? []);
  globalThis.STORE_ONLINE_PAYMENT = catalogue?.onlinePayment === true;
  globalThis.STORE_LOAD_ERROR = !catalogue;
  if (media) globalThis.STORE_MEDIA = media.media;

  let appStarted = false;
  const loadApp = () => {
    if (appStarted) return;
    appStarted = true;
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
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
        document.head.append(script("js/motion.js"));
    });
    app.addEventListener("error", () => {
      if (main) main.textContent =
        "The shop could not be loaded. Please refresh this page.";
    }, { once: true });
    document.body.append(app);
  };

  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    loadApp();
  } else {
    const gsapScript = script("js/vendor/gsap.min.js", loadApp);
    gsapScript.addEventListener("error", loadApp, { once: true });
    document.head.append(gsapScript);
  }
})();
