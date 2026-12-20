"use strict";

(async () => {
  const page = location.pathname.split("/").pop().replace(/\.html$/, "") || "index";
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

  async function get(path, timeout) {
    try {
      const response = await fetch(path, { signal: AbortSignal.timeout(timeout) });
      return response.ok ? await response.json() : null;
    } catch {
      return null;
    }
  }

  function loadEnhancements() {
    const start = () => {
      if (reducedMotion) return;

      const motionCss = document.createElement("link");
      motionCss.rel = "stylesheet";
      motionCss.href = "css/motion.css";
      document.head.append(motionCss);

      const gsap = document.createElement("script");
      gsap.src = "js/vendor/gsap.min.js";
      gsap.onload = () => {
        const motion = document.createElement("script");
        motion.src = "js/motion.js";
        document.body.append(motion);
      };
      document.head.append(gsap);
    };
    if ("requestIdleCallback" in window) window.requestIdleCallback(start, { timeout: 2500 });
    else window.setTimeout(start, 1200);
  }

  function publishStoreData(catalogue, media, settings) {
    const liveProducts = Array.isArray(catalogue?.products) ? catalogue.products : [];
    globalThis.STORE_READY = true;
    globalThis.STORE_LOAD_ERROR = !catalogue || !Array.isArray(catalogue.products);
    globalThis.STORE_USING_FALLBACK = globalThis.STORE_LOAD_ERROR;
    globalThis.STORE_PRODUCTS = liveProducts;
    globalThis.STORE_ONLINE_PAYMENT = catalogue?.onlinePayment === true;
    globalThis.STORE_SETTINGS = settings || { deliveryAreas: [], openingHours: [] };
    if (media) globalThis.STORE_MEDIA = media.media;
    globalThis.dispatchEvent(new CustomEvent("store-data-ready"));
  }

  loadEnhancements();
  if (document.querySelector("[data-admin-links]")) {
    const adminLink = document.createElement("a");
    adminLink.href = "/admin.html";
    adminLink.textContent = "Store administration";
    document.querySelector("[data-admin-links]")?.append(adminLink);
  }

  const needsCatalogue = [
    "index", "shop", "our-products", "product", "learn-product",
    "cart", "checkout", "business", "gallery",
  ].includes(page);
  const [catalogue, media, settings] = await Promise.all([
    needsCatalogue ? get("/api/products", 8000) : Promise.resolve(null),
    page === "gallery" ? get("/api/media", 4000) : Promise.resolve(null),
    globalThis.STORE_SETTINGS_PROMISE || get("/api/storefront-settings", 4000),
  ]);
  publishStoreData(catalogue, media, settings);
})();
