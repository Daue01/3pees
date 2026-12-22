"use strict";
const $ = (s) => document.querySelector(s);
const homeHeroVideo = $(".video-hero-media");
if (homeHeroVideo) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const syncHeroMotion = () => {
    if (reducedMotion.matches || document.visibilityState === "hidden") {
      homeHeroVideo.pause();
      return;
    }
    if (homeHeroVideo.paused)
      homeHeroVideo.play().catch((error) => {
        console.warn("Homepage hero video could not autoplay.", error);
      });
  };
  reducedMotion.addEventListener?.("change", syncHeroMotion);
  document.addEventListener("visibilitychange", syncHeroMotion);
  syncHeroMotion();
}
const money = (n) => "₦" + n.toLocaleString("en-NG");
const esc = (s) =>
  String(s).replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
// Verified business WhatsApp number in international digits only.
const WHATSAPP_BUSINESS_NUMBER = "2349029796717";
const whatsappTarget = /^\d{8,15}$/.test(WHATSAPP_BUSINESS_NUMBER)
  ? WHATSAPP_BUSINESS_NUMBER
  : "";
const whatsappHref = (message) =>
  esc(`https://wa.me/${whatsappTarget}?text=${encodeURIComponent(message)}`);
function buildWhatsAppLink(message, phone = "2349029796717") {
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}
const categories = [
  "Rice & Staples",
  "Flour & Oats",
  "Sauces & Tomatoes",
  "Cooking Oil",
  "Chips & Snacks",
  "Nuts & Dates",
  "Drinks & Zobo",
];
let products = Array.isArray(globalThis.STORE_PRODUCTS)
  ? globalThis.STORE_PRODUCTS
  : [];
const frozenPastryProducts = () => products.filter((p) => p.category === 7);
const purchasable = (p) => !p.catalogueOnly && p.price > 0 && p.stock > 0;
const imageSrc = (p) =>
  p.image
    ? esc(
        p.image.startsWith("/media/") || /^images\//.test(p.image)
          ? p.image
          : /^assets\//.test(p.image)
            ? "images/" + p.id + ".webp"
            : "images/" + p.image + ".jpg",
      )
    : "images/product-placeholder.svg";
const builtInRecipeData = [
  {
    id: "jollof",
    title: "Nigerian Party Jollof Rice",
    image: "images/recipe-party-jollof.webp",
    imageAlt: "Party jollof rice topped with chicken alongside 3Pees rice and crushed tomatoes",
    meta: "60–70 mins Serves 4–5",
    intro: "The rice that always has a place at the table. Here's how to make a pot of jollof for your next family lunch.",
    ingredients: [
      "2 cups 3Pees Parboiled Rice",
      "1 cup 3Pees Crushed Tomatoes",
      "2 red bell peppers, 1 scotch bonnet and 1 onion",
      "2 tbsp tomato paste and ⅓ cup cooking oil",
      "2½–3 cups chicken stock or water",
      "1 tsp curry powder, ½ tsp thyme, 2 bay leaves and salt to taste"
    ],
    steps: [
      "Blend the bell peppers, scotch bonnet and half the onion. Heat the oil and fry the remaining chopped onion.",
      "Add tomato paste, blended peppers and crushed tomatoes. Cook for 15–20 minutes, stirring, until the sauce thickens.",
      "Stir in the curry, thyme, bay leaves and stock. Add washed rice and bring to a gentle simmer.",
      "Cover tightly and cook over low heat for 25–35 minutes, checking occasionally and adding a little water if needed, until the rice is tender."
    ],
    productIds: [
      "parboiled-rice-2kg",
      "crushed-tomatoes-450g",
      "groundnuts-oil-1l"
    ],
    reference: {
      name: "All Nigerian Recipes",
      url: "https://www.allnigerianrecipes.com/rice/nigerian-jollof-rice/"
    }
  },
  {
    id: "asun-rice",
    title: "Asun Rice",
    image: "images/recipe-asun-rice.webp",
    imageAlt: "Asun rice with pieces of goat meat and 3Pees rice, crushed tomatoes and groundnut oil",
    meta: "90 mins Serves 4",
    intro: "Love asun? Bring that smoky, spicy goat-meat flavour into a pot of rice. A weekend recipe worth trying.",
    ingredients: [
      "2 cups 3Pees Parboiled Rice",
      "400g boneless goat meat",
      "½ cup 3Pees Crushed Tomatoes",
      "2 red bell peppers, 1–2 scotch bonnets and 1 onion",
      "3 tbsp cooking oil",
      "2½–3 cups stock or water",
      "1 tsp curry powder, ½ tsp thyme, garlic, ginger, salt and suya spice to taste"
    ],
    steps: [
      "Season the goat meat with onion, ginger, garlic and salt. Simmer until tender, then grill or roast until lightly charred. Cut into small pieces.",
      "Blend the peppers and half the onion. Fry the remaining onion in oil, then add the pepper blend and crushed tomatoes. Cook until thick.",
      "Add seasonings, rice and stock. Cover and cook over low heat until the rice is tender.",
      "Stir the grilled goat meat through the rice, cover for another 5 minutes and serve."
    ],
    productIds: [
      "parboiled-rice-2kg",
      "crushed-tomatoes-450g",
      "groundnuts-oil-1l"
    ]
  },
  {
    id: "moi-moi",
    title: "Nigerian Moi Moi",
    image: "images/recipe-moi-moi.webp",
    imageAlt: "Moi moi served on a platter with 3Pees brown beans",
    meta: "75–90 mins Makes 5–6 portions",
    intro: "Nothing quite like soft, well-seasoned moi moi alongside rice—or with pap on a Saturday morning.",
    ingredients: [
      "1½ cups 3Pees Brown Beans",
      "1 red bell pepper, 1 scotch bonnet and 1 onion",
      "¼ cup vegetable oil",
      "1 tbsp ground crayfish (optional)",
      "1 seasoning cube and salt to taste",
      "Approximately 1 cup water, added gradually",
      "Optional: boiled eggs or cooked fish"
    ],
    steps: [
      "Soak the beans until their skins loosen. Rub and rinse repeatedly to remove the skins.",
      "Blend the peeled beans with peppers and onion until smooth, adding water gradually.",
      "Stir in oil, crayfish, seasoning and salt. The mixture should be pourable but not watery.",
      "Pour into lightly oiled, heatproof bowls. Add egg or fish if desired, and cover securely.",
      "Steam in a covered pot for 45–60 minutes, replenishing the steaming water as necessary, until set throughout."
    ],
    productIds: [
      "brown-beans-2kg"
    ]
  },
  {
    id: "puff-puff",
    title: "Soft Nigerian Puff-Puff",
    image: "images/recipe-puff-puff.webp",
    imageAlt: "Golden puff-puff with 3Pees white flour and groundnut oil",
    meta: "75–90 mins Makes about 16–20 small pieces",
    intro: "Warm puff-puff straight from the frying pan? That's a snack nobody needs convincing to try.",
    ingredients: [
      "2 cups 3Pees White Flour",
      "¼ cup sugar",
      "2 tsp instant yeast",
      "1¼ cups lukewarm water, approximately",
      "¼ tsp ground nutmeg",
      "A pinch of salt",
      "Oil for frying"
    ],
    steps: [
      "Combine flour, sugar, yeast, nutmeg and salt in a mixing bowl.",
      "Gradually stir in lukewarm water to form a thick, sticky batter.",
      "Cover and leave in a warm place for 45–60 minutes until the batter has risen and looks airy.",
      "Heat oil over medium heat. Carefully drop small portions of batter into the oil.",
      "Fry until golden brown and cooked through, turning as needed. Drain and serve warm."
    ],
    productIds: [
      "white-flour-1kg"
    ],
    reference: {
      name: "Chef Lola’s Kitchen",
      url: "https://cheflolaskitchen.com/african-puff-puff/"
    }
  },
  {
    id: "banana-oat-pancakes",
    title: "Fluffy Banana Oat Pancakes",
    image: "images/recipe-banana-oat-pancakes.webp",
    imageAlt: "Banana oat pancakes with sliced banana and a pack of 3Pees oat flour",
    meta: "20 mins · Makes 6 small pancakes",
    intro: "Got a ripe banana and some oat flour? Breakfast is practically sorted.",
    ingredients: [
      "1 cup 3Pees Oat Flour",
      "1 ripe banana, mashed",
      "1 egg",
      "⅔ cup milk",
      "1 tsp baking powder",
      "¼ tsp cinnamon (optional)",
      "Oil or butter for cooking"
    ],
    steps: [
      "Whisk the banana, egg and milk together.",
      "Add oat flour, baking powder and cinnamon. Stir until combined and rest for 5 minutes.",
      "Heat a lightly greased non-stick pan over medium-low heat.",
      "Cook small spoonfuls of batter for 2–3 minutes on the first side, then carefully flip and cook until set.",
      "Serve with sliced bananas, yoghurt or a little honey."
    ],
    productIds: [
      "oat-flour-500g"
    ]
  },
  {
    id: "gizdodo",
    title: "Gizdodo with Pepper Relish",
    image: "images/recipe-gizdodo.webp",
    imageAlt: "Gizdodo with golden plantain cubes, gizzards and diced peppers",
    meta: "50–65 mins · Serves 3–4",
    intro: "Gizzard, fried plantain and pepper sauce. If you're making small chops for a gathering, this one deserves a place on the menu.",
    ingredients: [
      "300g chicken gizzards",
      "2 ripe plantains",
      "2–3 tbsp 3Pees Pepper Relish",
      "⅓ cup 3Pees Crushed Tomatoes",
      "1 red bell pepper, diced",
      "1 small onion, chopped",
      "1 tbsp cooking oil, plus oil for frying",
      "Garlic, ginger, salt and seasoning to taste"
    ],
    steps: [
      "Clean and season the gizzards with onion, garlic, ginger and salt. Simmer until completely cooked and tender, about 30–45 minutes depending on size.",
      "Cut the plantains into cubes and fry until golden. Set aside.",
      "Heat 1 tbsp oil in a pan and sauté the onion and bell pepper.",
      "Add crushed tomatoes and cook for 5–8 minutes until reduced.",
      "Stir in the cooked gizzards, followed by the pepper relish.",
      "Add the fried plantain and toss gently to coat everything in the sauce.",
      "Serve as small chops or alongside rice."
    ],
    productIds: [
      "pepper-relish-450g",
      "crushed-tomatoes-450g",
      "groundnuts-oil-1l"
    ]
  },
  {
    id: "oat-swallow",
    title: "Nigerian Oat Swallow",
    image: "images/recipe-oat-swallow.webp",
    imageAlt: "Oat swallow served with soup alongside a pack of 3Pees oat flour",
    meta: "10–15 mins · Serves 2",
    intro: "Who says swallow has to be made from garri or semolina? Here's another way to enjoy your favourite soup.",
    ingredients: [
      "1 cup 3Pees Oat Flour",
      "Approximately 1½ cups water, adjusted for texture"
    ],
    steps: [
      "Bring 1½ cups of water to a gentle boil in a saucepan.",
      "Reduce the heat and gradually add the oat flour, stirring continuously with a wooden spatula to prevent lumps.",
      "Keep turning and pressing the mixture until it forms a smooth, firm dough.",
      "Add a splash of hot water if too stiff, or a little more flour if too soft. Cook while stirring for another 2–3 minutes.",
      "Shape and serve warm with egusi, efo riro or okra soup."
    ],
    productIds: [
      "oat-flour-500g"
    ]
  }
];
let recipeData = [...builtInRecipeData];

// Keep earlier recipe links working for visitors who saved them.
const previousRecipes = [
  {
    id: "snack",
    productIds: ["ripe-plantain-chips-200g", "cashew-nuts"],
    title: "Your new favourite snack bowl.",
    image: "images/chips.jpg",
    imageAlt: "Crisp ripe plantain chips",
    meta: "Little moments · 5 min",
    intro:
      "A crunchy bowl for movie nights, guests or a well-earned afternoon break.",
    ingredients: [
      "Ripe plantain chips",
      "A handful of cashew nuts",
      "Your favourite dip, served separately",
    ],
    steps: [
      "Tip plantain chips into a serving bowl.",
      "Add cashews, keeping them separate if serving anyone with a nut allergy.",
      "Serve immediately with a dip of your choice.",
    ],
  },
  {
    id: "tomato",
    productIds: ["crushed-tomatoes-450g", "groundnuts-oil-1l"],
    title: "One good sauce. So many meals.",
    image: "images/tomatoes.jpg",
    imageAlt: "Tomatoes and ingredients for a tomato sauce",
    meta: "Kitchen basics · 30 min",
    intro:
      "A simple tomato sauce to spoon over rice, stir through pasta or serve with your favourite protein.",
    ingredients: [
      "500 g crushed tomatoes",
      "1 onion, finely chopped",
      "2 tablespoons cooking oil",
      "Garlic, herbs and seasoning to taste",
    ],
    steps: [
      "Soften the chopped onion in oil over medium heat.",
      "Add tomatoes and seasonings, then simmer gently for 20–25 minutes.",
      "Taste, adjust seasoning and serve. Refrigerate leftovers promptly in a covered container.",
    ],
  },
];
let cart = {};
try {
  const raw = JSON.parse(localStorage.getItem("3pees-cart") || "{}");
  cart = Object.fromEntries(Object.entries(raw).filter(([, quantity]) =>
    Number.isInteger(quantity) && quantity > 0 && quantity <= 20));
} catch {}
function reconcileCart() {
  if (!globalThis.STORE_READY || globalThis.STORE_LOAD_ERROR) return;
  const stock = new Map(products.filter(purchasable).map(p => [p.id, p.stock]));
  let changed = false;
  for (const [id, quantity] of Object.entries(cart)) {
    const available = stock.get(id) || 0;
    if (quantity <= available) continue;
    if (available) cart[id] = available;
    else delete cart[id];
    changed = true;
  }
  if (changed) saveCart();
}
function inventoryNotice() {
  return globalThis.STORE_LOAD_ERROR
    ? "Stock is unavailable right now. Refresh to try again."
    : "Checking stock…";
}
function basketNotice() {
  return cartCount() && globalThis.STORE_USING_FALLBACK
    ? `<p class="full" role="status">${inventoryNotice()}</p>` : "";
}
function saveCart() {
  try {
    sessionStorage.removeItem("3pees-checkout-key");
    sessionStorage.removeItem("3pees-tracking-token");
  } catch {}
  try {
    localStorage.setItem("3pees-cart", JSON.stringify(cart));
  } catch {}
  updateCount();
  updateFloatingCart();
}
const cartCount = () => Object.values(cart).reduce((a, b) => a + b, 0);
const subtotal = () =>
  products.reduce((s, p) => s + p.price * (cart[p.id] || 0), 0);
function updateCount() {
  document
    .querySelectorAll(".count")
    .forEach((e) => {
      e.textContent = cartCount();
      e.setAttribute("aria-label", `${cartCount()} items in basket`);
    });
  updateFloatingCart();
}
function updateFloatingCart() {
  const link = document.querySelector(".cart-float");
  if (!link) return;
  const count = cartCount();
  link.hidden = count === 0;
  link.setAttribute("aria-label", `Open basket with ${count} ${count === 1 ? "item" : "items"}`);
  link.querySelector(".cart-float-count").textContent = count;
}
function toast(msg) {
  $(".toast")?.remove();
  const el = document.createElement("div");
  el.className = "toast";
  el.setAttribute("role", "status");
  el.textContent = msg;
  document.body.append(el);
  setTimeout(() => el.remove(), 3300);
}
function add(id, n = 1) {
  const p = products.find((p) => p.id === id);
  if (!p) return;
  if (!purchasable(p)) {
    toast("This product is not currently available online.");
    return;
  }
  const previousQuantity = cart[id] || 0;
  const limit = Math.min(20, p.stock);
  if (previousQuantity >= limit) {
    toast(`Your basket already contains the maximum available quantity of ${p.name}.`);
    return;
  }
  cart[id] = Math.min(limit, previousQuantity + n);
  saveCart();
  toast(p.name + " added to your basket");
  if (cart[id] > previousQuantity)
    document.dispatchEvent(new Event("store:basket-add"));
}
const icon = {
  basket: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m3 10 2 10h14l2-10H3Zm4 0 4-7m6 7-4-7M9 13v4m6-4v4"/></svg>',
  bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M5 8h14l1 13H4L5 8Z"/><path d="M8 9V6a4 4 0 0 1 8 0v3"/></svg>',
  search:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 6h18M3 12h18M3 18h18"/></svg>',
  phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.72c.12.96.36 1.9.7 2.8a2 2 0 0 1-.45 2.11L8.08 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.9.34 1.84.58 2.8.7A2 2 0 0 1 22 16.92Z"/></svg>',
  whatsapp: '<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M16.03 3A12.96 12.96 0 0 0 5.1 22.65L3 29l6.52-1.97A13 13 0 1 0 16.03 3Zm0 23.7a10.7 10.7 0 0 1-5.45-1.49l-.39-.23-3.87 1.17 1.26-3.77-.25-.39A10.7 10.7 0 1 1 16.03 26.7Zm5.88-8.03c-.32-.16-1.9-.94-2.19-1.05-.29-.1-.51-.16-.72.16-.22.32-.83 1.05-1.02 1.27-.18.21-.37.24-.69.08-.32-.16-1.35-.5-2.57-1.59-.95-.85-1.59-1.9-1.77-2.22-.19-.32-.02-.49.14-.65.14-.14.32-.37.48-.55.16-.18.21-.32.32-.53.11-.21.05-.4-.03-.55-.08-.16-.72-1.74-.99-2.38-.26-.63-.53-.54-.72-.55h-.62c-.21 0-.55.08-.84.4-.29.32-1.1 1.07-1.1 2.61s1.12 3.03 1.28 3.24c.16.21 2.21 3.38 5.36 4.74.75.32 1.34.51 1.79.66.75.24 1.44.21 1.98.13.61-.09 1.9-.78 2.17-1.53.27-.75.27-1.39.19-1.53-.08-.13-.29-.21-.61-.37Z"/></svg>',
  pin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></svg>',
  mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
};
const brand =
  '<img class="brand-logo" src="images/threepees-logo.png?v=approved-2" alt="" width="216" height="98">';
const businessContact = {
  location: "Canoe, Lagos, Nigeria",
  phone: "0902 979 6717",
  telephone: "+2349029796717",
  email: "info@3peesfoods.com.ng",
  website: "https://3peesfoods.com.ng",
};
const phoneIconLink = (className = "phone-icon-link") =>
  `<a class="${className}" href="tel:${businessContact.telephone}" aria-label="Call 3Pees Foods">${icon.phone}</a>`;
const page = (location.pathname.split("/").pop() || "index.html").replace(
  ".html",
  "",
);
if (page === "index") document.body.classList.add("page-home");
const navigation = [
  ["For Businesses", "business.html", ["business"]],
  ["Where to Buy", "where-to-buy.html", ["where-to-buy"]],
  ["Recipes", "recipes.html", ["recipes", "recipe"]],
  ["About Us", "about.html", ["about"]],
  ["Contact Us", "contact.html", ["contact"]],
];
const nav = navigation
  .map(([label, href, pages]) => {
    return `<a href="${href}"${pages.includes(page) ? ' class="active" aria-current="page"' : ""}>${label}</a>`;
  })
  .join("");
const glovoUrl = "https://glovoapp.com/ng/en/lagos/";
const announcements = [
  ["Glovo", "Your pantry favourites, without the grocery run.", "Shop on Glovo", glovoUrl],
  ["Mall Availability", "On your next grocery run, look out for 3Pees.", "Find a Store", page === "index" ? "#find-in-stores" : "index.html#find-in-stores"],
  ["B2B Orders", "You run the kitchen. We’ll handle the pastries.", "WhatsApp us", buildWhatsAppLink("Hello 3Pees, I’d like to discuss frozen pastry supply for my business.")],
];
$("header").innerHTML = `
  <div class="announcement-bar" role="region" aria-label="Store announcements" hidden>
    <div class="announcement-track" id="announcement-slides">
      ${announcements.map(([label, copy, action, href]) => `
        <a class="announcement-slide" href="${href}"${href.startsWith("https://wa.me/") ? ' target="_blank" rel="noopener"' : ""}>
          <span class="announcement-topic">${label}</span>
          <span class="announcement-copy">${copy}</span>
          <span class="announcement-link">${action}</span>
        </a>`).join("")}
    </div>
  </div>
  <div class="wrap header ${page === "product" ? "product-header" : ""}">
    <a href="index.html" class="brand" aria-label="3Pees home">${brand}</a>
    <nav class="nav" aria-label="Main navigation">${nav}</nav>
    <div class="header-actions">
      <a class="iconbtn basket-pill" href="cart.html" aria-label="Open basket with ${cartCount()} items">${icon.basket}<span class="count" aria-live="polite">${cartCount()}</span></a>
      <a class="btn green header-shop" href="shop.html">Start Shopping</a>
      <button class="iconbtn menu" aria-label="Open navigation" aria-expanded="false">${icon.menu}</button>
    </div>
  </div>
  <nav class="mobile-nav" aria-label="Mobile navigation">${nav}<div class="mobile-nav-actions"><a class="btn green" href="shop.html">Start Shopping</a></div></nav>`;
const announcementBar = $(".announcement-bar");
const announcementTrack = $("#announcement-slides");
globalThis.STORE_SETTINGS_PROMISE = fetch("/api/storefront-settings", {
  credentials: "same-origin",
  signal: AbortSignal.timeout(4000),
})
  .then((response) => response.ok ? response.json() : null)
  .then((settings) => {
    if (settings) {
      globalThis.STORE_SETTINGS = settings;
      if (Array.isArray(settings.announcements) && settings.announcements.length) {
        announcementTrack.innerHTML = settings.announcements.map(({ label, copy, action, href }) =>
          `<a class="announcement-slide" href="${esc(href)}"><span class="announcement-topic">${esc(label)}</span><span class="announcement-copy">${esc(copy)}</span><span class="announcement-link">${esc(action)}</span></a>`
        ).join("");
      }
      announcementBar.hidden = !settings.announcementsEnabled;
    }
    return settings;
  })
  .catch(() => null);
const reducedAnnouncementMotion = matchMedia("(prefers-reduced-motion: reduce)");
const announcementInterval = 6000;
let announcementsPaused = reducedAnnouncementMotion.matches;
let lastAnnouncementScroll = -Infinity;

function moveAnnouncement(direction) {
  const width = announcementTrack.clientWidth;
  if (!width) return;
  const current = Math.round(announcementTrack.scrollLeft / width);
  const next = (current + direction + announcementTrack.children.length) % announcementTrack.children.length;
  announcementTrack.scrollTo({
    left: next * width,
    behavior: Math.abs(next - current) > 1 ? "instant" : "auto",
  });
}
reducedAnnouncementMotion.addEventListener("change", (event) => {
  announcementsPaused = event.matches;
});
announcementTrack.addEventListener("scroll", () => {
  lastAnnouncementScroll = performance.now();
}, { passive: true });
setInterval(() => {
  if (
    !announcementsPaused &&
    !document.hidden &&
    !announcementBar.matches(":hover, :focus-within") &&
    performance.now() - lastAnnouncementScroll > 1000
  ) moveAnnouncement(1);
}, announcementInterval);
$("footer").innerHTML = `<div class="footer"><div class="wrap">
  <div class="footer-grid">
    <div><a href="index.html" class="brand">${brand}</a><div class="footer-contact">
      <p class="footer-contact-row">${icon.pin}<span>${businessContact.location}</span></p>
      <a class="footer-contact-row" href="tel:${businessContact.telephone}" aria-label="Call 3Pees Foods: ${businessContact.phone}">${icon.phone}<span>${businessContact.phone}</span></a>
      <a class="footer-contact-row" href="mailto:${businessContact.email}">${icon.mail}<span>${businessContact.email}</span></a>
      <a class="footer-contact-row footer-instagram" href="https://instagram.com/3peesfoods" target="_blank" rel="noopener" aria-label="Visit 3Pees Foods on Instagram"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8" fill="currentColor" stroke="none"/></svg><span>@3peesfoods</span></a>
    </div></div>
    <div><h4>Shop the range</h4><div class="footer-links"><a href="shop.html">All products</a><a href="shop.html?category=0">Rice & staples</a><a href="shop.html?category=4">Chips & snacks</a><a href="business.html">Business supply</a></div></div>
    <div><h4>3Pees</h4><div class="footer-links"><a href="about.html">Our story</a><a href="our-products.html">Explore our products</a><a href="where-to-buy.html">Where to buy</a><a href="recipes.html">Recipes & inspiration</a><a href="gallery.html">Our gallery</a><a href="contact.html">Get in touch</a></div></div>
    <div><h4>Help with your order</h4><div class="footer-links" data-admin-links><a href="track.html">Track your order</a><a href="delivery.html">Delivery & returns</a><a href="privacy.html">Privacy policy</a><a href="terms.html">Terms of use</a></div></div>
  </div>
  <div class="footer-bottom"><span>© ${new Date().getFullYear()} 3Pees</span><span>Lagos, Nigeria · NGN ₦</span></div>
</div></div>`;
$(".menu").addEventListener("click", (e) => {
  const open = $(".mobile-nav").classList.toggle("open");
  e.currentTarget.setAttribute("aria-expanded", String(open));
});
const packDetails = (p) =>
  p.casePack ? `${p.casePack} pieces · ${esc(p.size)} each` : esc(p.size);
const categoryName = (category) => categories[category] || "Frozen Pastry Supply";
const productFamilyKeys = new Map();
const familyKey = (p) => productFamilyKeys.get(p.id) || p.family || p.id;
const productFamilies = new Map();
function productNameForGrouping(p) {
  const normalize = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
  let name = normalize(p.name);
  const size = normalize(p.size).replace(/(\d) (kg|g|ml|l)\b/g, "$1$2");
  name = name.replace(/(\d) (kg|g|ml|l)\b/g, "$1$2");
  if (size && name.endsWith(" " + size)) name = name.slice(0, -size.length).trim();
  return name;
}
function indexProductFamilies() {
  productFamilies.clear();
  productFamilyKeys.clear();
  const names = new Map();
  for (const p of products) {
    const name = productNameForGrouping(p);
    const key = String(p.category) + ":" + name;
    if (!name) continue;
    if (!names.has(key)) names.set(key, []);
    names.get(key).push(p);
  }
  for (const group of names.values()) {
    const sizes = new Set(group.map((p) => String(p.size || "").trim().toLowerCase()));
    const explicit = new Set(group.map((p) => p.family).filter((family) => family && !group.some((p) => p.id === family)));
    const key = explicit.size === 1 ? [...explicit][0] : group[0].family || group[0].id;
    if (sizes.size > 1 && explicit.size <= 1) {
      for (const p of group) productFamilyKeys.set(p.id, key);
    }
  }
  for (const p of products) {
    const key = familyKey(p);
    if (!productFamilies.has(key)) productFamilies.set(key, []);
    productFamilies.get(key).push(p);
  }
}
indexProductFamilies();
const variantsFor = (p) => productFamilies.get(familyKey(p)) || [p];
const productUrl = (p) => `product.html?id=${encodeURIComponent(p.id)}`;
const pictureFor = (p) => p.image ? p : variantsFor(p).find((variant) => variant.image) || p;
function card(p) {
  const variants = variantsFor(p);
  const first = variants.find(purchasable) || p;
  const picture = pictureFor(p);
  const available = variants.some(purchasable);
  const prices = variants
    .filter((variant) => available ? purchasable(variant) : variant.price > 0)
    .map((variant) => variant.price);
  const price = prices.length ? Math.min(...prices) : 0;
  const href = productUrl(first);
  return `<article class="card retail-card brief-card" data-pack-category="${p.category}">
    <a class="product-image" href="${href}" aria-label="View ${esc(p.name)}">
      <span class="card-category-tag">${esc(categoryName(p.category))}</span>
      <img src="${imageSrc(picture)}" alt="${picture.image ? esc(picture.name + ' packaging') : ''}" loading="lazy" decoding="async">
    </a>
    <button type="button" class="card-quick-add" ${available ? `data-add="${esc(first.id)}"` : "disabled"} aria-label="${available ? `Add ${esc(p.name)} to basket` : `${esc(p.name)} is unavailable`}" title="${available ? "Add to basket" : "Unavailable"}"><span aria-hidden="true">+</span></button>
    <div class="card-body">
      <h3><a href="${href}">${esc(p.name)}</a></h3>
      <p class="card-description">${esc(p.lead || p.desc || "")}</p>
      <div class="size-row">${p.casePack ? packDetails(p) : variants.map((variant) => esc(variant.size)).join(" · ")}</div>
      <div class="card-purchase-row">
        <div class="card-price"><span>${price > 0 ? variants.length > 1 ? "From" : p.casePack ? "Per full pack" : "Price" : "Price"}</span><b>${price > 0 ? money(price) : "Enquire for price"}</b></div>
        <a class="btn small card-cta" href="${href}" aria-label="View ${esc(p.name)} details"><span class="card-cta-full">View product</span><span class="card-cta-short" aria-hidden="true">View</span></a>
      </div>
      ${!available ? '<span class="card-availability">Currently unavailable online</span>' : ""}
    </div>
  </article>`;
};
function productShelf(items, label, gridClass = "products", renderItem = card) {
  const pairs = [];
  for (let i = 0; i < items.length; i += 2) {
    pairs.push(`<div class="product-pair">${items.slice(i, i + 2).map(renderItem).join("")}</div>`);
  }
  const controls = pairs.length > 1 ? `<div class="product-pager" role="group" aria-label="${esc(label)} pages">
    <span role="status">1–2 of ${items.length}</span>
    <button type="button" data-step="-1" aria-label="Previous products in ${esc(label)}" aria-disabled="true"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button>
    <button type="button" data-step="1" aria-label="Next products in ${esc(label)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button>
  </div>` : "";
  return `${controls}<div class="${gridClass} product-track" data-item-count="${items.length}">${pairs.join("")}</div>`;
}

// Each snap point is a full pair, including the final page when it has just one product.
function productPageIndex(track) {
  const stride = track.children[1].offsetLeft - track.children[0].offsetLeft;
  return stride ? Math.max(0, Math.min(track.children.length - 1, Math.round(track.scrollLeft / stride))) : 0;
}
function syncProductPager(track) {
  const pager = track.previousElementSibling;
  if (!pager?.classList.contains("product-pager")) return;
  const index = productPageIndex(track);
  const first = index * 2 + 1;
  const total = Number(track.dataset.itemCount);
  const range = first === total ? first : `${first}–${first + 1}`;
  const status = pager.querySelector('[role="status"]');
  const message = `${range} of ${total}`;
  if (status.textContent === message) return;
  status.textContent = message;
  pager.querySelector('[data-step="-1"]').setAttribute("aria-disabled", String(index === 0));
  pager.querySelector('[data-step="1"]').setAttribute("aria-disabled", String(index === track.children.length - 1));
}
$("#main").addEventListener("scroll", (event) => {
  if (event.target.classList.contains("product-track")) syncProductPager(event.target);
}, true);
$("#main").addEventListener("click", (event) => {
  const button = event.target.closest(".product-pager button");
  if (!button || button.getAttribute("aria-disabled") === "true") return;
  const track = button.parentElement.nextElementSibling;
  const pair = track.children[productPageIndex(track) + Number(button.dataset.step)];
  if (pair) track.scrollTo({ left: pair.offsetLeft });
});

const stockistLogos = [
  ["Sinomart", "stockist-sinomart-transparent.png"],
  ["Jendol Superstores", "stockist-jendol-transparent.png"],
  ["Glovo", "stockist-glovo.png"],
  ["Food4Less", "stockist-food4less.png"],
  ["Pick n Pay", "stockist-pick-n-pay-transparent.png"],
  ["Shoprite", "stockist-shoprite-transparent.png"],
];
const stockistPlaybackIcon = (paused) => paused
  ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 10 6-10 6z"/></svg>'
  : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6v12M15 6v12"/></svg>';
const stockistCarousel = () => `<section class="stockist-carousel" id="find-in-stores" data-stockist-carousel aria-label="Places to buy 3Pees">
  <div class="stockist-carousel-head"><div><span class="eyebrow">Where to buy</span><h2>Find 3Pees near you.</h2></div>
    <div class="stockist-carousel-controls"><button type="button" data-stockist-prev aria-label="Show previous retailer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button><button type="button" class="stockist-pause" data-stockist-pause aria-label="Pause retailer carousel" title="Pause carousel">${stockistPlaybackIcon(false)}</button><button type="button" data-stockist-next aria-label="Show next retailer"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button></div>
  </div>
  <div class="stockist-track" data-stockist-track role="group" aria-label="Retailer logos">
    ${stockistLogos.map(([name, file]) => `<figure class="stockist-slide" data-retailer="${esc(name)}"><img src="images/${file}" alt="${esc(name)}" loading="lazy" decoding="async"></figure>`).join("")}
  </div>
</section>`;
const buyingOptions = () => `<div class="buying-options" aria-label="Ways to buy 3Pees">
  <article class="buying-option"><span class="buying-option-number">01</span><div class="eyebrow">Shop online</div><h3>Get it on Glovo.</h3><p>Your pantry favourites, delivered to your door.</p><a class="text-link" href="${glovoUrl}" target="_blank" rel="noopener">Shop on Glovo <span aria-hidden="true">↗</span></a></article>
  <article class="buying-option"><span class="buying-option-number">02</span><div class="eyebrow">Find a retailer</div><h3>Shop in store.</h3><p>Find 3Pees at supermarkets and local retailers near you.</p><a class="text-link" href="#find-in-stores">Find a Store <span aria-hidden="true">↓</span></a></article>
  <article class="buying-option"><span class="buying-option-number">03</span><div class="eyebrow">For your kitchen</div><h3>Order for business.</h3><p>Frozen pies, samosas and spring rolls for busy kitchens.</p><a class="text-link" href="${buildWhatsAppLink("Hello 3Pees, I’d like to discuss frozen pastry supply for my business.")}" target="_blank" rel="noopener">WhatsApp for business supply <span aria-hidden="true">↗</span></a></article>
</div>`;
const recipeCard = (recipe) => {
  const href = `recipe.html?id=${encodeURIComponent(recipe.id)}`;
  return `<article class="card retail-card recipe-card">
    <a class="product-image" href="${href}" aria-label="View ${esc(recipe.title)}">
      <img src="${esc(recipe.image)}" alt="${esc(recipe.imageAlt)}" loading="lazy" decoding="async">
    </a>
    <div class="card-body recipe-body">
      <span class="recipe-meta">${esc(recipe.meta)}</span>
      <h3><a href="${href}">${esc(recipe.title)}</a></h3>
      <p class="card-description">${recipe.productIds.map(id => products.find(p => p.id === id)).filter(Boolean).map(p => `<a href="${productUrl(p)}">${esc(p.name)}</a>`).join(", ")}</p>

      <div class="card-purchase-row recipe-card-purchase">
        <a href="${href}" class="btn small card-cta" aria-label="View recipe for ${esc(recipe.title)}"><span class="card-cta-full">View recipe</span><span class="card-cta-short" aria-hidden="true">View</span></a>
      </div>
    </div>
  </article>`;
};
const homeRecipeIds = ["jollof", "puff-puff", "gizdodo"];
const homeRecipes = () => {
  const featured = homeRecipeIds
    .map((id) => recipeData.find((recipe) => recipe.id === id))
    .filter(Boolean);
  return [
    ...featured,
    ...recipeData.filter((recipe) => !homeRecipeIds.includes(recipe.id)),
  ].slice(0, 3);
};
const homeRecipeCard = (recipe) => {
  const href = `recipe.html?id=${encodeURIComponent(recipe.id)}`;
  const meta = String(recipe.meta || "").replace(
    /\s*(?:·)?\s*(Serves|Makes)\b/i,
    " · $1",
  );
  const productTags = recipe.productIds
    .slice(0, 2)
    .map((id) => {
      const product = products.find((item) => item.id === id);
      const label =
        product?.name ||
        id
          .replace(/-\d+(?:kg|g|l|ml)$/i, "")
          .split("-")
          .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
          .join(" ");
      return product
        ? `<a href="${productUrl(product)}">${esc(label)}</a>`
        : `<span>${esc(label)}</span>`;
    })
    .join("");
  return `<article class="card retail-card recipe-card home-recipe-card">
    <a class="product-image" href="${href}" aria-label="Read ${esc(recipe.title)}">
      <img src="${esc(recipe.image)}" alt="${esc(recipe.imageAlt)}" loading="lazy" decoding="async">
    </a>
    <div class="card-body recipe-body">
      <span class="recipe-meta">${esc(meta)}</span>
      <h3><a href="${href}">${esc(recipe.title)}</a></h3>
      <p class="card-description">${esc(recipe.intro)}</p>
    </div>
    <div class="home-recipe-footer"><div class="home-recipe-products" aria-label="Featured ingredients">${productTags}</div>
      <a class="home-recipe-link" href="${href}">Read recipe <span aria-hidden="true">→</span></a>
    </div>
  </article>`;
};
const homePastryHighlights = () => {
  const pastries = frozenPastryProducts();
  const preferredIds = ["frozen-meat-pie-150g", "frozen-beef-samosa-40g"];
  const selected = [
    ...preferredIds.map((id) => pastries.find((product) => product.id === id)),
    ...pastries.filter((product) => !preferredIds.includes(product.id)),
  ]
    .filter(Boolean)
    .slice(0, 2);
  if (!selected.length) {
    return [
      ["Frozen meat pies", "Commercial pack · Ask us about pricing"],
      ["Samosas & spring rolls", "Commercial pack · Ask us about pricing"],
    ]
      .map(
        ([name, details]) => `<a class="home-pastry-pack" href="business.html#frozen-range">
          <strong>${name}</strong><span>${details}</span>
        </a>`,
      )
      .join("");
  }
  return selected
    .map((product) => {
      const details = product.casePack
        ? `${product.casePack} pieces · ${product.size} each`
        : product.size || "Commercial pack";
      const price =
        product.price > 0
          ? `${money(product.price)} per pack`
          : "Enquire for pack pricing";
      return `<a class="home-pastry-pack" href="product.html?id=${encodeURIComponent(product.id)}">
        <strong>${esc(product.name)}</strong><span>${esc(details)}</span><b>${price}</b>
      </a>`;
    })
    .join("");
};
const galleryUrls = new Set();
let galleryImages = page === "gallery" ? [
  ...(globalThis.STORE_MEDIA ?? []).map((m) => ({
    url: m.url,
    title: m.alt || "A little goodness from 3Pees",
    label: "From our image library",
    type: "food",
  })),
  ...products
    .filter((p) => p.image)
    .map((p) => ({
      url: imageSrc(p),
      title: p.name,
      label: categories[p.category] || "Frozen pastries",
      type:
        p.category === 7
          ? "kitchen"
          : [0, 1, 4, 5].includes(p.category)
            ? "pantry"
            : "food",
    })),
].filter(({ url }) => {
  if (galleryUrls.has(url)) return false;
  galleryUrls.add(url);
  return true;
}) : [];
const gallerySrc = (g) => g.url || "images/" + g.image + ".jpg";

const galleryTile = (g, i) =>
  `<article class="gallery-tile"><button class="gallery-open" data-gallery="${i}" aria-label="Enlarge image: ${esc(g.title)}"><img src="${esc(gallerySrc(g))}" alt="${esc(g.title)}" loading="lazy"></button><div class="gallery-caption"><span>${esc(g.label)}</span><h3>${esc(g.title)}</h3></div></article>`;
let homeCategory = "all";
const homeCategoryOptions = [
  ["all", "All", '<circle cx="5" cy="5" r="1.5"/><circle cx="12" cy="5" r="1.5"/><circle cx="19" cy="5" r="1.5"/><circle cx="5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="19" cy="12" r="1.5"/><circle cx="5" cy="19" r="1.5"/><circle cx="12" cy="19" r="1.5"/><circle cx="19" cy="19" r="1.5"/>'],
  [0, categories[0], '<path d="M3 12h18c-1 6-4 9-9 9s-8-3-9-9ZM6 10c0-4 3-7 6-7s6 3 6 7M8 17h8"/>'],
  [1, categories[1], '<path d="M12 21V4m0 6C7 10 5 7 5 4c4 0 7 2 7 6Zm0 5c-5 0-7-3-7-6 4 0 7 2 7 6Zm0-5c5 0 7-3 7-6-4 0-7 2-7 6Zm0 5c5 0 7-3 7-6-4 0-7 2-7 6Z"/>'],
  [2, categories[2], '<path d="M12 7c-6-3-10 2-9 7 1 5 5 7 9 7s8-2 9-7c1-5-3-10-9-7Zm0 0-4-3m4 3 4-3m-4 3V3"/>'],
  [7, "Frozen Pastries", '<path d="M3 11h18l-2 8H5l-2-8Zm-1-3h20M7 8c1-3 3-5 5-5s4 2 5 5"/>'],
  [4, categories[4], '<path d="M20 11a8 8 0 1 1-8-8c0 3 2 5 5 5 0 2 1 3 3 3Z"/><circle cx="8" cy="10" r="1"/><circle cx="11" cy="16" r="1"/><circle cx="16" cy="13" r="1"/>'],
  [6, categories[6], '<path d="M5 6h14l-2 15H7L5 6Zm0 5h14M12 6l2-4h5"/>'],
  [3, categories[3], '<path d="M9 3h6v4l3 5v8H6v-8l3-5V3Zm0 3h6M6 14h12"/>'],
  [5, categories[5], '<path d="M7 5c5-3 12 2 13 8s-4 9-9 7-8-7-4-15Z"/><path d="M9 7c-2 5 1 9 6 11"/>'],
];
const homeCategoryTile = ([value, label, drawing]) => `<button type="button" data-home-filter="${value}" aria-pressed="${value === "all"}" aria-controls="home-product-list" class="${value === "all" ? "is-active" : ""}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${drawing}</svg><span>${esc(label)}</span></button>`;
const featuredProducts = () => {
  const matching = [...productFamilies.values()]
    .filter((variants) => variants[0].category <= categories.length)
    .reverse()
    .map((variants) => variants
      .filter((p) => p.created_at)
      .sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)))[0] || variants[0])
    .sort((a, b) => String(b.created_at || "").localeCompare(String(a.created_at || "")));
  return homeCategory === "all"
    ? matching.slice(0, 8)
    : matching.filter((product) => product.category === Number(homeCategory));
};
function skeletonLines() {
  return `<div class="skeleton-lines" aria-hidden="true"><span class="skeleton skeleton-line short"></span><span class="skeleton skeleton-line"></span><span class="skeleton skeleton-line medium"></span></div>`;
}
function productSkeletons(count = 4) {
  return `<div class="skeleton-grid" aria-busy="true" aria-label="Loading products">${Array.from({ length: count }, () =>
    `<div class="skeleton-card" aria-hidden="true"><div class="skeleton skeleton-photo"></div>${skeletonLines()}<span class="skeleton skeleton-button"></span></div>`
  ).join("")}</div>`;
}
function checkoutSkeleton() {
  return `<div class="skeleton-checkout full" aria-busy="true" aria-label="Loading order details"><div class="skeleton-card">${skeletonLines()}<span class="skeleton skeleton-field"></span><span class="skeleton skeleton-field"></span></div><div class="skeleton-card">${skeletonLines()}</div></div>`;
}
function renderHomeProducts() {
  const grid = $("#home-product-list");
  if (!grid) return;
  const matching = featuredProducts();
  grid.innerHTML = matching.length
    ? productShelf(matching, "Featured Products")
    : !globalThis.STORE_READY
      ? productSkeletons()
      : globalThis.STORE_LOAD_ERROR
        ? '<p class="empty">We could not load the catalogue right now. Please refresh in a moment.</p>'
        : '<p class="empty">No products in this category yet.</p>';
  $("#home-filter-description").textContent = homeCategory === "all"
    ? "Latest products from our range"
    : `${homeCategoryOptions.find(([value]) => String(value) === homeCategory)?.[1] || "Category"} products`;
  $("#home-filter-count").textContent = `${matching.length} ${matching.length === 1 ? "product" : "products"}`;
  $("#home-view-all").href = homeCategory === "all" ? "shop.html" : homeCategory === "7" ? "business.html#frozen-range" : `shop.html?category=${homeCategory}`;
  document.querySelectorAll("[data-home-filter]").forEach((button) => {
    const active = button.dataset.homeFilter === homeCategory;
    button.setAttribute("aria-pressed", String(active));
    button.classList.toggle("is-active", active);
  });
}

function home() {
  const featured = featuredProducts();
  return `<section class="wrap section home-shop-panel" id="products" aria-labelledby="category-heading">
    <div class="home-category-heading"><div><div class="eyebrow">Shop by category</div><h2 id="category-heading">What’s on your list?</h2></div>
    <p class="home-shop-intro">Select a category to explore the 3Pees catalogue.</p></div>
    <div class="home-category-filters" role="group" aria-label="Filter featured products by category">
      ${homeCategoryOptions.map(homeCategoryTile).join("")}
    </div>
    <div class="home-filter-meta" role="status"><span id="home-filter-description">Latest products from our range</span><span id="home-filter-count">${featured.length} ${featured.length === 1 ? "product" : "products"}</span></div>
    <div class="home-featured" id="featured-products" aria-labelledby="featured-heading">
      <div class="section-head"><h3 id="featured-heading">Featured Products</h3><a class="text-link" id="home-view-all" href="shop.html">View All Products</a></div>
      ${catalogueStatusNote()}
      <div id="home-product-list">${featured.length ? productShelf(featured, "Featured Products") : !globalThis.STORE_READY ? productSkeletons() : '<p class="empty">No products in this category yet.</p>'}</div>
    </div>
  </section>

  <section class="home-b2b-feature" id="business" aria-labelledby="business-heading">
    <div class="wrap home-b2b-layout">
      <div class="home-b2b-copy">
        <div class="eyebrow">For bakeries, restaurants &amp; caterers</div>
        <h2 id="business-heading">Less prep. More serving.</h2>
        <p>Frozen meat pies, chicken pies, fish pies, beef samosas and vegetable spring rolls, prepared and stocked in commercial packs.</p>
        <div class="home-b2b-packs" id="home-b2b-packs" aria-label="Featured frozen pastry packs">${homePastryHighlights()}</div>
        <div class="home-b2b-image">
          <img src="images/home-frozen-foods.jpeg" alt="Frozen pies, samosas and spring rolls on a wooden tray" loading="lazy" decoding="async">
        </div>
      </div>
      <aside class="home-b2b-contact" aria-label="Business enquiries">
        <div class="eyebrow">Business supply</div>
        <h3>Order Frozen Pastries on WhatsApp</h3>
        <p>Message our team to confirm pack quantities, delivery slots and regular supply.</p>
        <div class="home-b2b-contact-facts"><div><small>Cold-chain delivery</small><strong>Confirm your slot</strong></div><div><small>Direct hotline</small><a href="tel:${businessContact.telephone}">${businessContact.phone}</a></div></div>
        <div class="home-b2b-actions"><a class="home-b2b-whatsapp" href="${buildWhatsAppLink("Hello 3Pees, I’d like to discuss frozen pastry supply for my business.")}" target="_blank" rel="noopener">${icon.whatsapp}<span>Order on WhatsApp</span></a>
        <a class="home-b2b-range-link" href="business.html#frozen-range">Browse packs</a></div>
      </aside>
    </div>
  </section>

  <section class="wrap section home-recipes" id="recipes" aria-labelledby="home-recipes-heading">
    <div class="home-recipes-heading">
      <div><div class="eyebrow">From our kitchen</div><h2 id="home-recipes-heading">Nigerian Recipes Made Easy</h2><p>Simple, flavour-packed ideas for the meals and moments you love.</p></div>
      <a href="recipes.html" class="text-link">All recipes <span aria-hidden="true">→</span></a>
    </div>
    <div class="recipes home-recipe-grid">${homeRecipes().map(homeRecipeCard).join("")}</div>
  </section>

  <section class="home-channels" id="where-to-buy" aria-labelledby="channels-heading"><div class="wrap section">
    <div class="section-head"><div><div class="eyebrow">Three easy ways to shop</div><h2 id="channels-heading">Where to Buy</h2></div></div>
    ${buyingOptions()}
    ${stockistCarousel()}
  </div></section>
  <section class="wrap section" id="about"><div class="story-strip"><img src="images/home-about.jpeg" alt="A chef with 3Pees foods and freshly prepared dishes" loading="lazy" decoding="async"><div><h2>Our Story</h2><p>We’re a Nigerian food-processing company bringing everyday pantry essentials, cooking ingredients, snacks and drinks to households, while supplying frozen pastries to businesses that need to keep their kitchens moving.</p><a href="about.html" class="btn">Meet 3Pees</a></div></div></section>`;
}

function gallery() {
  return (
    intro(
      "The 3Pees gallery",
      "A world of good food.",
      "Explore the ingredients, everyday favourites and kitchen moments that inspire our range.",
    ) +
    `<section class="wrap section no-margin"><div class="gallery-toolbar"><div class="chips" role="group" aria-label="Filter gallery"><button class="chip active" data-gallery-filter="all" aria-pressed="true">All images</button><button class="chip" data-gallery-filter="pantry" aria-pressed="false">Pantry favourites</button><button class="chip" data-gallery-filter="food" aria-pressed="false">Food & inspiration</button><button class="chip" data-gallery-filter="kitchen" aria-pressed="false">Kitchen & pastries</button></div><span id="gallery-count" aria-live="polite">${galleryImages.length} images</span></div><div class="gallery-grid" id="gallery-grid">${galleryImages.length ? galleryImages.map(galleryTile).join("") : '<div class="empty"><h3>A little inspiration is on its way.</h3><p>Published product and library images will appear here.</p></div>'}</div><p class="preview-caption">Images published by the store. Refer to product information for exact pack and ingredient details.</p></section>`
  );
}

function pageHeroArt() {
  const artByPage = {
    shop: ["parboiled-rice-2kg.webp", "crushed-tomatoes-450g.webp", "ripe-plantain-chips-200g.webp"],
    "our-products": ["white-flour-2kg.webp", "pepper-relish-450g.webp", "whole-dates-250g.webp"],
    gallery: ["hero-still-life.webp", "recipe-party-jollof.webp", "frozen-meat-pie-150g.webp"],
    recipes: ["recipe-party-jollof.webp", "recipe-gizdodo.webp", "recipe-banana-oat-pancakes.webp"],
    recipe: ["recipe-party-jollof.webp", "oat-flour-500g.webp", "crushed-tomatoes-450g.webp"],
    about: ["chef.webp", "parboiled-rice-2kg.webp", "frozen-meat-pie-150g.webp"],
    "where-to-buy": ["ripe-plantain-chips-200g.webp", "zobo-drink-500ml.webp", "groundnuts-oil-1l.webp"],
    contact: ["hero-still-life.webp", "zobo-drink-500ml.webp", "frozen-meat-pie-150g.webp"],
    cart: ["parboiled-rice-2kg.webp", "crushed-tomatoes-450g.webp", "oat-flour-500g.webp"],
    checkout: ["parboiled-rice-2kg.webp", "groundnuts-oil-1l.webp", "frozen-meat-pie-150g.webp"],
  };
  const chosen = artByPage[page] || ["parboiled-rice-2kg.webp", "crushed-tomatoes-450g.webp", "frozen-meat-pie-150g.webp"];
  if (page === "recipe") {
    const recipeId = new URLSearchParams(location.search).get("id");
    const current = recipeData.find((item) => item.id === recipeId);
    if (current) chosen[0] = current.image.replace(/^images\//, "");
  }
  return `<div class="page-hero-art" aria-hidden="true"><span class="page-hero-orb"></span>${chosen.map((image, index) => `<span class="page-hero-pack page-hero-pack--${index}"><img src="images/${esc(image)}" alt="" decoding="async"></span>`).join("")}</div>`;
}
const pageHeroVideos = {
  shop: "shop-five-products-hero.mp4",
  recipes: "recipe-page-custom.mp4",
  "where-to-buy": "where-to-buy-hero.mp4",
  about: "about-hero.mp4",
};
function pageHeroFilm(video) {
  return `<video class="page-hero-video" data-page-hero-video autoplay muted loop playsinline preload="metadata" aria-hidden="true"><source src="images/${video}" type="video/mp4"></video>`;
}
function intro(kicker, title, desc = "", actions = "") {
  const copy = `<div class="page-intro"><div class="breadcrumbs"><a href="index.html">Home</a><span aria-hidden="true">/</span>${esc(title)}</div><div class="eyebrow">${esc(kicker)}</div><h1 id="page-heading">${esc(title)}</h1>${desc ? `<p>${esc(desc)}</p>` : ""}${actions}</div>`;
  const film = pageHeroVideos[page];
  if (film) return `<section class="page-hero shared-hero page-hero--video" aria-labelledby="page-heading">
    ${pageHeroFilm(film)}
    <div class="page-hero-shade" aria-hidden="true"></div>
    <div class="wrap page-hero-inner">${copy}</div>
  </section>`;
  return `<section class="page-hero shared-hero${page === "contact" ? " page-hero--contact" : ""}" aria-labelledby="page-heading"><div class="wrap page-hero-inner">${copy}${pageHeroArt()}</div></section>`;
}
function catalogueStatusNote() {
  return "";
}
function shop() {
  const initialCategory = new URLSearchParams(location.search).get("category");
  const categoryIndex = categories.findIndex((_, i) => String(i) === initialCategory);
  return `<div class="shop-catalogue">
    ${intro(
      "For bakeries, restaurants & caterers",
      "Less prep. More serving.",
      "Frozen meat pies, chicken pies, fish pies, beef samosas and vegetable spring rolls, prepared and stocked in commercial packs.",
      `<div class="hero-buttons"><a class="btn" href="https://wa.me/2349029796717?text=Hello%203Pees%2C%20I%E2%80%99d%20like%20to%20discuss%20frozen%20pastry%20supply%20for%20my%20business." target="_blank" rel="noopener">${icon.whatsapp} Order on WhatsApp</a><a class="btn outline" href="business.html#frozen-range">Browse packs</a></div>`,
    )}
    <section class="wrap section no-margin" aria-labelledby="catalogue-heading">
      <div class="shop-catalogue-heading">
        <h2 id="catalogue-heading">What’s on our list?</h2>
        <div class="shop-search"><span aria-hidden="true">${icon.search}</span><input id="search" type="search" aria-label="Search products" placeholder="Search products…" maxlength="100"></div>
      </div>
      ${catalogueStatusNote()}
      <div class="shop-filters">
        <div class="shop-categories" role="radiogroup" aria-label="Filter by category">
          ${["All Products", ...categories].map((name, i) => `<label class="shop-category"><input type="radio" name="shop-category" value="${i === 0 ? "all" : i - 1}"${i === categoryIndex + 1 ? " checked" : ""}><span>${esc(name)}</span></label>`).join("")}
        </div>
        <label class="shop-sort">Sort <select id="sort" aria-label="Sort products"><option value="featured">Featured</option><option value="low">Price: Low–High</option><option value="high">Price: High–Low</option><option value="name">Name: A–Z</option></select></label>
      </div>
      <div id="catalogue"></div>
      <aside class="catalogue-business"><div><h2>Less prep. More serving.</h2><p>Stock your kitchen with frozen pies, samosas and spring rolls by the pack.</p></div><a class="btn" href="business.html">Shop Frozen Pastries</a></aside>
    </section>
  </div>`;
}
function renderProducts() {
  const selectedCategory = $('input[name="shop-category"]:checked').value;
  const q = $("#search").value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  const searchableText = (product) =>
    [
      product.id,
      product.name,
      categoryName(product.category),
      product.description,
      product.desc,
      product.lead,
      ...(Array.isArray(product.about) ? product.about : []),
      ...variantsFor(product).map((variant) => variant.size),
    ]
      .filter(Boolean)
      .join(" ")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase();
  const list = [...productFamilies.values()].map((family) => family[0]).filter(
    (p) =>
      p.category < categories.length &&
      (selectedCategory === "all" || p.category === Number(selectedCategory)) &&
      q.every((term) => searchableText(p).includes(term)),
  );
  const sort = $("#sort").value;
  const lowestPrice = (p) => {
    const prices = variantsFor(p)
      .map((variant) => Number(variant.price))
      .filter((price) => Number.isFinite(price) && price > 0);
    return prices.length ? Math.min(...prices) : Number.POSITIVE_INFINITY;
  };
  if (sort === "low" || sort === "high" || sort === "name") {
    list.sort((a, b) => {
      if (sort === "name")
        return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" });
      const aPrice = lowestPrice(a);
      const bPrice = lowestPrice(b);
      if (!Number.isFinite(aPrice)) return Number.isFinite(bPrice) ? 1 : a.name.localeCompare(b.name);
      if (!Number.isFinite(bPrice)) return -1;
      const difference = sort === "low" ? aPrice - bPrice : bPrice - aPrice;
      return difference || a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: "base" });
    });
  }
  $("#catalogue").innerHTML = !products.length
    ? !globalThis.STORE_READY ? productSkeletons(8)
      : `<div class="empty"><h3>${globalThis.STORE_LOAD_ERROR ? "Our shop is taking a moment." : "Something good is on its way."}</h3><p>${globalThis.STORE_LOAD_ERROR ? "We could not load the catalogue. Please refresh in a moment." : "The store is preparing its products. Please check back soon."}</p></div>`
    : list.length
      ? sort === "featured" || selectedCategory !== "all"
        ? categories.map((name, category) => {
            const matches = list.filter((p) => p.category === category);
            return matches.length ? `<section class="catalogue-group" aria-labelledby="cat-${category}"><h2 id="cat-${category}">${name}</h2>${productShelf(matches, name)}</section>` : "";
          }).join("")
        : productShelf(list, "Search results")
      : '<div class="empty"><h3>No products found.</h3><p>Try another search or explore all products.</p><button class="btn outline" id="reset-search">Clear filters</button></div>';
}
const oldProductLinks = {
  "white-flour": "white-flour-1kg",
  "white-garri": "white-garri-1kg",
  dates: "whole-dates-250g",
  "zobo-leaves": "zobo-leaves-150g",
  tigernuts: "tigernut-seeds-250g",
  "popcorn-kernels": "popcorn-kernels-300g",
  "ofada-rice": "ofada-brown-rice-1kg",
  "oat-flour": "oat-flour-500g",
  "crushed-tomatoes": "crushed-tomatoes-450g",
  "pepper-relish": "pepper-relish-450g",
  "groundnut-oil": "groundnuts-oil-1l",
  "palm-oil": "palm-oil-1l",
  "plantain-chips": "ripe-plantain-chips-200g",
  "plantain-chips-large": "ripe-plantain-chips-200g",
  "zobo-drink": "zobo-drink-500ml",
  "frozen-meat-pie": "frozen-meat-pie-150g",
  "frozen-spring-rolls": "frozen-vegetable-spring-roll-50g",
};
function currentProduct() {
  const params = new URLSearchParams(location.search);
  const id = params.get("id");
  const base = products.find((p) => p.id === id) ||
    products.find((p) => p.id === oldProductLinks[id]);
  if (!base) return undefined;
  return variantsFor(base).find((p) => p.id === params.get("size")) || base;
}
function product() {
  const p = currentProduct();
  if (!p)
    return !globalThis.STORE_READY
      ? '<section class="wrap detail retail-detail brief-detail product-page" aria-busy="true" aria-label="Loading product details"><div class="product-gallery"><div class="product-photo-stage skeleton"></div></div><div class="product-summary skeleton-product-summary"><div class="skeleton-lines"><span class="skeleton skeleton-line short"></span><span class="skeleton skeleton-line"></span><span class="skeleton skeleton-line medium"></span></div><span class="skeleton skeleton-field"></span></div></section>'
      : (
          '<section class="wrap section"><h1>Product not found.</h1><a class="btn" href="shop.html">Back to shop</a></section>'
        );
  document.title = p.name + " | 3 Pees Foods";
  const canPurchase = purchasable(p);
  const variants = variantsFor(p);
  const picture = pictureFor(p);
  const frozen = p.category === 7;
  const categoryHref = frozen ? "business.html" : `shop.html?category=${p.category}`;
  const related = (p.related || []).map((id) => products.find((item) => item.id === id)).filter(Boolean);
  const familyIds = new Set(variants.map((variant) => variant.id));
  const recipes = recipeData.filter((r) => r.productIds?.some((id) => familyIds.has(id)));
  if (!related.length) {
    const paired = new Set(recipes.flatMap(recipe => recipe.productIds));
    for (const id of paired) {
      const match = products.find(item => item.id === id);
      if (match && !familyIds.has(id)) related.push(match);
    }
  }
  const relatedFamilies = new Set(familyIds.size ? [familyKey(p)] : []);
  const suggestions = [...related, ...products.filter(item => item.category === p.category), ...products];
  related.length = 0;
  for (const item of suggestions) {
    const key = familyKey(item);
    if (relatedFamilies.has(key)) continue;
    relatedFamilies.add(key);
    related.push(item);
    if (related.length === 4) break;
  }
  const sizeOptions =
    variants.length > 1
      ? `<div class="product-size-picker"><span>Available size &amp; price</span><div>${variants
          .map(
            (x) =>
              `<button type="button" class="size-option ${x.id === p.id ? "active" : ""}" data-size-id="${esc(x.id)}" aria-pressed="${x.id === p.id}"><b>${esc(x.size)}</b> <span>${money(x.price)}</span></button>`,
          )
          .join("")}</div></div>`
      : "";
  const retailOffer = frozen
    ? `<div class="product-price product-price-panel"><div><small>Price per full pack</small><strong>${p.price > 0 ? money(p.price) : "Enquire for price"}</strong></div></div>${sizeOptions || `<div class="product-pack"><span>Pack size</span><strong>${packDetails(p)}</strong></div>`}`
    : sizeOptions || `<div class="product-pack"><span>Available size &amp; price</span><strong>${packDetails(p)}${p.price > 0 ? ` · ${money(p.price)}` : ""}</strong></div>`;
  const quantityLabel = frozen ? "How many packs?" : "Quantity";
  const availability = p.catalogueOnly
    ? "This pack is not currently available to order online."
    : "This pack is currently out of stock.";
  const relatedIntro = p.category === 4
    ? "Something else for snack time?"
    : p.category === 6
      ? "Something else to enjoy?"
      : "A few more good things for your kitchen.";
  const outletOptions = frozen
    ? `<a href="delivery.html" class="product-route-link"><span class="outlet-icon" aria-hidden="true">↗</span><span>Delivery &amp; returns</span><span aria-hidden="true">↗</span></a>
        <a href="contact.html?topic=business" class="product-route-link"><span class="outlet-icon" aria-hidden="true">✉</span><span>Contact our team</span><span aria-hidden="true">↗</span></a>`
    : `<a href="${glovoUrl}" target="_blank" rel="noopener" class="product-route-link"><img src="images/stockist-glovo.png" alt="" loading="lazy" decoding="async"><span>Shop on Glovo</span><span aria-hidden="true">↗</span></a>
        <a href="where-to-buy.html#find-in-stores" class="product-route-link"><span class="outlet-icon" aria-hidden="true">⌖</span><span>Find in Stores</span><span aria-hidden="true">↗</span></a>`;
  return `<div class="wrap product-breadcrumb"><div class="breadcrumbs"><a href="shop.html">Shop Products</a> / <a href="${categoryHref}">${categoryName(p.category)}</a> / ${esc(p.name)}</div></div>
    <section class="wrap detail retail-detail brief-detail product-page" aria-labelledby="product-title">
      <div class="product-gallery">
        <div class="product-photo-stage"><span class="product-photo-tag">${esc(categoryName(p.category))}</span><img class="detail-photo" width="800" height="800" src="${imageSrc(picture)}" alt="${picture.image ? esc(picture.name + ' packaging') : esc(p.name)}" fetchpriority="high"></div>
        ${picture.id !== p.id ? `<p class="pack-photo-caption">Photo shows the ${esc(picture.size)} pack.</p>` : !picture.image ? '<p class="pack-photo-caption">Product photograph unavailable.</p>' : ""}
      </div>
      <div class="product-summary">
        <div class="eyebrow">3 Pees Foods <span aria-hidden="true">/</span> ${esc(categoryName(p.category))}</div>
        <h1 id="product-title">3 Pees ${esc(p.name)}</h1>
        <p class="product-lead">${esc(p.lead || p.desc || "")}</p>
        ${retailOffer}
        ${frozen ? '<p class="product-order-note">Sold in full packs.</p>' : ""}
        <div class="purchase ${canPurchase ? "" : "pending-purchase"}">
          ${`<div class="quantity-picker"><span class="quantity-label">${quantityLabel}</span><div class="quantity"><button type="button" data-detail-qty="-1" aria-label="Decrease quantity"${canPurchase ? "" : " disabled"}>−</button><span id="detail-quantity" data-max="${Math.min(20, p.stock)}">1</span><button type="button" data-detail-qty="1" aria-label="Increase quantity"${canPurchase ? "" : " disabled"}>+</button></div></div>`}
          <button class="btn add-to-basket" type="button" id="detail-add" data-id="${esc(p.id)}"${canPurchase ? "" : " disabled"}>${icon.bag} Add to Basket</button>
          <p class="${canPurchase ? 'secure-payment-note' : 'pending-note'}">${canPurchase ? frozen ? "Sold per full pack. Choose payment at checkout." : "Payment options are shown at checkout." : availability}</p>
        </div>
        <div class="detail-outlets">
          <span>${frozen ? "For business orders" : "Prefer another way to shop?"}</span>
          <div class="product-route-links">${outletOptions}</div>
        </div>
      </div>
    </section>
    <section class="wrap section brief-product-info" aria-label="Product information">
      <div>
        <details open><summary>About This Product</summary>
          ${(p.about?.length ? p.about : [p.description || p.desc || ""]).map((paragraph) => `<p>${esc(paragraph)}</p>`).join("")}
        </details>
        <details><summary>Storage &amp; Product Information</summary><dl class="product-facts">
          <dt>Product</dt><dd>${esc(p.name)}</dd>
          <dt>${frozen ? "Full pack" : "Available sizes"}</dt><dd>${frozen ? packDetails(p) : variants.map((variant) => esc(variant.size)).join(" · ")}</dd>
          ${p.origin ? `<dt>Country of origin</dt><dd>${esc(p.origin)}</dd>` : ""}
          ${p.storage ? `<dt>Storage</dt><dd>${esc(p.storage)}</dd>` : ""}
          ${p.preparation ? `<dt>Preparation</dt><dd>${esc(p.preparation)}</dd>` : ""}
          <dt>Ingredients &amp; allergens</dt><dd>${esc(p.ingredients || "Follow the information on the product label.")}</dd>
        </dl></details>
        ${p.directions?.length ? `<details><summary>How to Prepare</summary><ol>${p.directions.map((step) => `<li>${esc(step)}</li>`).join("")}</ol></details>` : ""}
      </div>
      ${p.uses?.length || recipes.length ? `<aside class="brief-uses"><span class="eyebrow">Ideas &amp; inspiration</span><h2>${esc(p.usesTitle || "From the recipe book")}</h2>
        ${p.uses?.length ? `<ul>${p.uses.map((use) => `<li>${esc(use)}</li>`).join("")}</ul>` : ""}
      ${recipes.map((r) => `<a class="text-link" href="recipe.html?id=${encodeURIComponent(r.id)}">${esc(r.title)}</a>`).join("")}
      ${!recipes.length ? '<a class="text-link" href="recipes.html">Explore Recipes</a>' : ""}
      </aside>` : ""}
    </section>
    ${related.length ? `<section class="wrap section brief-related"><div class="section-head"><div><span class="eyebrow">You may also like</span><h2>Related Products</h2><p>${esc(relatedIntro)}</p></div><a class="text-link" href="shop.html">Explore More Products <span aria-hidden="true">→</span></a></div><div class="related-product-grid">${related.map(card).join("")}</div></section>` : ""}`;
}
function basket() {
  return `<section class="wrap section cart-page-heading"><div class="eyebrow">Your basket</div><h1>A little basket of goodness.</h1><p>Review your products before checkout.</p></section><section class="wrap cart-layout" id="cart-content"></section>`;
}
function renderCart() {
  if (!cartCount()) {
    $("#cart-content").innerHTML =
      '<div class="empty full"><h2>Your pantry adventure starts here.</h2><p>Your basket is empty. Let’s find you something good.</p><a href="shop.html" class="btn">Explore the shop</a></div>';
    return;
  }
  if (globalThis.STORE_LOAD_ERROR) {
    $("#cart-content").innerHTML =
      `<div class="empty full" role="status"><h2>Your basket is saved.</h2><p>We couldn’t verify live prices or stock just now. Your ${cartCount()} ${cartCount() === 1 ? "item is" : "items are"} still saved; retry before checking out.</p><a href="cart.html" class="btn">Retry basket</a></div>`;
    return;
  }
  if (!globalThis.STORE_READY && !products.length) {
    $("#cart-content").innerHTML =
      checkoutSkeleton();
    return;
  }
  $("#cart-content").innerHTML = `<div>${products
    .filter((p) => cart[p.id])
    .map(
      (p) =>
        `<article class="cart-item"><a href="product.html?id=${encodeURIComponent(p.id)}"><img src="${imageSrc(p)}" alt="${esc(p.name)}"></a><div><h3><a href="product.html?id=${encodeURIComponent(p.id)}">${esc(p.name)}</a></h3>${variantsFor(p).length > 1 ? `<label class="cart-size-label">Available size<select data-cart-size="${esc(p.id)}" aria-label="Choose size for ${esc(p.name)}">${variantsFor(p).map((variant) => `<option value="${esc(variant.id)}" ${variant.id === p.id ? "selected" : ""} ${!purchasable(variant) && variant.id !== p.id ? "disabled" : ""}>${esc(variant.size)} · ${money(variant.price)}${purchasable(variant) ? "" : " · unavailable"}</option>`).join("")}</select></label>` : `<p>${esc(p.size)} · ${money(p.price)}</p>`}<button class="remove" data-remove="${esc(p.id)}">Remove</button></div><div class="item-end"><div class="quantity"><button type="button" data-qty="${esc(p.id)}" data-delta="-1" aria-label="Decrease ${esc(p.name)} quantity">−</button><span>${cart[p.id]}</span><button type="button" data-qty="${esc(p.id)}" data-delta="1" aria-label="Increase ${esc(p.name)} quantity">+</button></div><p>${money(p.price * cart[p.id])}</p></div></article>`,
    )
    .join(
      "",
    )}<div style="margin-top:25px"><a href="shop.html" class="text-link">Keep exploring</a></div></div><aside class="summary-box"><h3>Your order subtotal</h3><div class="summary-row"><span>Subtotal (${cartCount()} items)</span><span>${money(subtotal())}</span></div><div class="summary-row"><span>Delivery</span><span>To be confirmed</span></div><div class="summary-row total"><span>Subtotal</span><span>${money(subtotal())}</span></div><a class="btn" href="checkout.html">Checkout · ${money(subtotal())}</a><p style="font-size:.875rem;margin-top:20px">An order request reserves available stock. Delivery charges are confirmed by the store. Choose your payment method at checkout.</p></aside>`;
}
function copyIconButton(label, value) {
  return `<button type="button" class="copy-icon-button" data-copy-label="${esc(label)}" data-copy-value="${esc(value)}" aria-label="Copy ${esc(label)}" title="Copy ${esc(label)}"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h3"/></svg></button>`;
}
function bankTransferDialog(order, trackingHref) {
  // Use the server's remaining time to avoid differences in device clocks.
  const remaining = Number.isFinite(order.transfer_report_seconds_remaining)
    ? Math.max(0, order.transfer_report_seconds_remaining) : 1800;
  const expires = Date.now() + remaining * 1000;
  return `<dialog class="transfer-dialog" id="transfer-dialog" aria-labelledby="transfer-heading" data-expires="${expires}" data-order="${esc(order.id)}" data-token="${esc(order.token)}">
    <div class="transfer-dialog-head"><div><div class="invoice-kicker">Order ${esc(order.id)}</div><h2 id="transfer-heading">Pay by bank transfer</h2></div><button type="button" class="transfer-close" data-close-transfer aria-label="Close transfer details">×</button></div>
    <p class="transfer-amount-label">Exact amount to transfer</p><strong class="transfer-amount">${money(order.subtotal + Number(order.delivery || 0))}</strong>
    <dl class="transfer-account"><div><dt>Bank</dt><dd>GTBank</dd></div><div><dt>Account name</dt><dd>Three Pees Foods ${copyIconButton("account name", "Three Pees Foods")}</dd></div><div><dt>Account number</dt><dd><strong>0614077088</strong> ${copyIconButton("account number", "0614077088")}</dd></div><div><dt>Exact amount</dt><dd>${money(order.subtotal + Number(order.delivery || 0))} ${copyIconButton("amount", String(order.subtotal + Number(order.delivery || 0)))}</dd></div><div><dt>Transfer reference</dt><dd>${esc(order.id)} ${copyIconButton("reference", order.id)}</dd></div></dl>
    <p class="transfer-deadline">Send your transfer within <strong data-transfer-countdown>30:00</strong>. The reporting window closes after 30 minutes.</p>
    <p class="transfer-report-note">After transferring, tap “I’ve paid”. We’ll check the bank credit and email you when payment is confirmed.</p>
    <div class="transfer-dialog-actions"><button type="button" class="btn" data-report-transfer>I've paid</button><a class="btn outline" href="${esc(trackingHref)}">Track order</a></div><p class="transfer-dialog-status" role="status" aria-live="polite"></p>
  </dialog>`;
}
let transferClock;
function updateTransferClock() {
  const dialog = $("#transfer-dialog");
  if (!dialog) return;
  const left = Math.max(0, Number(dialog.dataset.expires) - Date.now());
  const seconds = Math.ceil(left / 1000);
  const label = dialog.querySelector("[data-transfer-countdown]");
  if (label) label.textContent = `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
  if (!left) {
    if (label) label.textContent = "Window closed";
    const status = dialog.querySelector(".transfer-dialog-status");
    if (status && !status.textContent) status.textContent = "The reporting window has ended. Contact the store if you already transferred.";
  }
}
function openTransferDialog() {
  const dialog = $("#transfer-dialog");
  if (!dialog) return;
  dialog.addEventListener("close", () => clearInterval(transferClock), { once: true });
  dialog.showModal();
  updateTransferClock();
  clearInterval(transferClock);
  transferClock = setInterval(updateTransferClock, 1000);
}
function paymentOptions() {
  return `<label class="full">Payment method<select name="payment_provider" required>
    ${globalThis.STORE_ONLINE_PAYMENT ? '<option value="paystack">Pay online with Paystack</option>' : ""}
    <option value="bank_transfer">Bank transfer</option>
  </select></label>`;
}
function checkout() {
  const waitingForCatalogue = cartCount() && !globalThis.STORE_READY && !products.length;
  const items = products.filter((product) => cart[product.id]);
  const lines = items.map((product) =>
    `<div class="summary-row"><span><b>${esc(product.name)} · ${esc(product.size)}</b><small>${cart[product.id]} ${cart[product.id] === 1 ? "item" : "items"}</small></span><strong>${money(product.price * cart[product.id])}</strong></div>`,
  ).join("");
  const disabled = !globalThis.STORE_READY || globalThis.STORE_LOAD_ERROR || !items.length ? "disabled" : "";
  return (
    `<section class="wrap cart-layout checkout-layout">${
      waitingForCatalogue
        ? checkoutSkeleton()
        : cartCount()
        ? (globalThis.STORE_LOAD_ERROR
          ? '<div class="empty full" role="status"><h2>Your basket is saved.</h2><p>We couldn’t verify live prices or stock, so ordering is paused. Your basket hasn’t been changed.</p><a class="btn" href="checkout.html">Retry checkout</a> <a class="text-link" href="cart.html">Review basket</a></div>'
          : `<div class="invoice-checkout"><form class="form-card invoice-form" id="checkout-form" novalidate>
            <h1>Checkout details</h1>
            <p class="invoice-intro">Enter your details and Lagos delivery address to continue.</p>
            <div class="form-grid">
              <label>Full name or business name<input name="name" required maxlength="100" autocomplete="name" placeholder="Your name, bakery, or restaurant"></label>
              <label>Phone number (WhatsApp)<input name="phone" type="tel" required maxlength="20" autocomplete="tel" inputmode="tel" placeholder="0902 979 6717" title="Use a Nigerian mobile number, for example 08012345678 or +2348012345678"></label>
              <label class="full" data-delivery-field>Delivery address<input name="address" required maxlength="250" autocomplete="street-address" placeholder="Street and area in Lagos"></label>
              <label data-delivery-field>Delivery area in Lagos<input name="area" required maxlength="80" autocomplete="address-level2" placeholder="e.g. Ikeja"></label>
              <label class="full">Email address<input type="email" name="email" required maxlength="254" autocomplete="email" placeholder="you@example.com"></label>
            </div>
            <fieldset class="full customer-kind checkout-customer-kind"><legend>Ordering for</legend><label><input type="radio" name="customer_type" value="personal" checked> Individual</label><label><input type="radio" name="customer_type" value="business"> Business</label></fieldset>
            <p class="invoice-delivery-preview" data-customer-delivery-note>Delivery is paid directly to your dispatch rider and is excluded from goods prices.</p>
            <details class="checkout-more-details">
              <summary>More order details</summary>
              <div class="form-grid">
                <fieldset class="full fulfillment-choice"><legend>Order fulfilment</legend><label><input type="radio" name="fulfillment_mode" value="delivery" checked> Delivery</label><label><input type="radio" name="fulfillment_mode" value="pickup"> Store pickup</label></fieldset>
                <label>Supply frequency<select name="supply_frequency"><option>One-time order</option><option>Weekly</option><option>Twice a week</option><option>Monthly</option><option>Ongoing supply</option></select></label>
                <label data-delivery-field>Nearest landmark<input name="landmark" maxlength="160" autocomplete="address-line2" placeholder="A nearby landmark (optional)"></label>
                <label class="full">Order instructions (optional)<textarea name="notes" maxlength="500" placeholder="Anything the store should know"></textarea></label>
              </div>
            </details>
            <div class="form-grid checkout-payment-method">${paymentOptions()}</div>
            <label class="order-consent"><input type="checkbox" name="privacy_consent" required><span>I agree to the <a href="privacy.html" class="text-link">privacy policy</a>.</span></label>
            <div id="checkout-status" role="status">${globalThis.STORE_USING_FALLBACK ? inventoryNotice() : ""}</div>
          </form>
          <aside class="summary-box invoice-summary" aria-labelledby="checkout-summary-heading">
            <div class="invoice-kicker">Order summary</div><h2 id="checkout-summary-heading">Order Summary</h2>
            <div class="invoice-lines">${lines}</div>
            <div class="summary-row invoice-subtotal"><span>Products total</span><strong>${money(subtotal())}</strong></div>
            <div class="summary-row invoice-summary-delivery"><span>Delivery</span><strong data-invoice-delivery-fee>Paid separately</strong></div>
            <p class="invoice-delivery-preview" data-invoice-delivery role="status" aria-live="polite">The delivery rider sets the fee, which you pay directly to the rider.</p>
            <div class="invoice-total"><span>Total due</span><strong data-invoice-total>${money(subtotal())}</strong></div>
            <button class="btn invoice-pay-button" id="confirm-pay-button" type="submit" form="checkout-form" ${disabled}>Confirm &amp; Pay</button>
            <button class="btn invoice-whatsapp-button" type="submit" form="checkout-form" data-whatsapp-checkout ${disabled}>${icon.whatsapp} Continue with WhatsApp</button>
            <p class="invoice-whatsapp-note" id="checkout-whatsapp-status" role="status" aria-live="polite"></p>
            <a href="cart.html" class="text-link invoice-edit-basket">Edit basket</a>
          </aside></div>`)
        : '<div class="empty full"><h2>Your basket is empty.</h2><p>Add your favourites to place an order request.</p><a class="btn" href="shop.html">Shop products</a></div>'
    }</section>`
  );
}

function remainingPastryPacks(product) {
  return product && purchasable(product)
    ? Math.max(0, Math.min(20, product.stock - (cart[product.id] || 0)))
    : 0;
}
function syncPastryCard(card, product) {
  const price = product?.price > 0 ? product.price : Number(card.dataset.pastryPrice);
  if (price > 0) card.dataset.pastryPrice = String(price);
  const priceElement = card.querySelector(".pastry-range-price strong");
  if (priceElement && price > 0) priceElement.textContent = money(price);

  const maxPacks = remainingPastryPacks(product);
  card.dataset.pastryMax = String(maxPacks);
  const countElement = card.querySelector("[data-pastry-count]");
  const rawCount = Number(countElement?.dataset.pastryCount || 1);
  const count = maxPacks
    ? Math.max(1, Math.min(maxPacks, Math.floor(Number.isFinite(rawCount) ? rawCount : 1)))
    : 1;
  if (countElement) {
    countElement.dataset.pastryCount = String(count);
    countElement.textContent = `${count} ${count === 1 ? "pack" : "packs"}`;
  }
  const minus = card.querySelector('[data-pastry-qty="-1"]');
  const plus = card.querySelector('[data-pastry-qty="1"]');
  if (minus) minus.disabled = maxPacks === 0 || count <= 1;
  if (plus) plus.disabled = maxPacks === 0 || count >= maxPacks;

  const addButton = card.querySelector("[data-add]");
  if (addButton) {
    addButton.disabled = maxPacks === 0;
    addButton.dataset.quantity = String(count);
  }
  const total = card.querySelector("[data-pastry-total]");
  if (total && price > 0) total.textContent = money(price * count);
  const availability = card.querySelector(".pastry-availability");
  if (availability) {
    availability.hidden = maxPacks > 0;
    availability.textContent =
      product && purchasable(product)
        ? "Your basket has the maximum available packs."
        : "Currently unavailable online.";
  }
}
function contactDetails() {
  const { location, email, website } = businessContact;
  return `<div class="contact-options">
    <div><h3>Location</h3><p>${location}</p></div>
    <div><h3>Phone</h3><p>${phoneIconLink()}</p></div>
    <div><h3>Email</h3><p><a class="text-link" href="mailto:${email}">${email}</a></p></div>
    <div><h3>Website</h3><p><a class="text-link" href="${website}">3peesfoods.com.ng</a></p></div>
  </div>`;
}

function renderBusinessPastries() {
  const host = $("#business-pastry-list");
  if (!host) return;
  if (!globalThis.STORE_READY) {
    host.setAttribute("aria-busy", "true");
    return;
  }
  host.removeAttribute("aria-busy");
  const pastries = frozenPastryProducts();
  if (!pastries.length) {
    host.innerHTML = `<div class="empty"><h3>${globalThis.STORE_LOAD_ERROR ? "We could not load frozen pastries right now." : "No frozen pastries are currently published."}</h3><p>${globalThis.STORE_LOAD_ERROR ? "Please refresh in a moment or contact our team." : "Please check back soon or contact our team."}</p></div>`;
    return;
  }
  const pastryCard = (p) => {
    const price = p.price;
    const maxPacks = remainingPastryPacks(p);
    const available = maxPacks > 0;
    const productHref = `product.html?id=${encodeURIComponent(p.id)}`;
    const packFact = p.casePack ? `${p.casePack} pieces per pack · ${p.size} each` : p.size;
    return `<article class="pastry-range-card" data-pastry-id="${esc(p.id)}" data-pastry-price="${price}" data-pastry-max="${maxPacks}">
      <a class="pastry-range-photo" href="${productHref}" aria-label="View ${esc(p.name)} details"><img src="${imageSrc(p)}" alt="${esc(p.name)} packaging" loading="lazy" decoding="async"></a>
      <div class="pastry-range-copy"><div class="eyebrow">Frozen pastry supply</div><h3><a href="${productHref}">${esc(p.name)} · ${esc(String(p.size || "").replace(/\s+/g, ""))}</a></h3><p>${esc(p.lead || p.desc || "")}</p>
        <ul class="pastry-pack-facts"><li>${esc(packFact)}</li></ul>
        <div class="pastry-range-price"><strong>${price > 0 ? money(price) : "Enquire for price"}</strong><span>${price > 0 ? "per pack" : ""}</span></div>
        <div class="pastry-quantity-row"><span class="pastry-quantity-label">Packs</span><div class="pastry-quantity-stepper" role="group" aria-label="${esc(p.name)} pack quantity">
          <button type="button" data-pastry-qty="-1" aria-label="Remove one pack" disabled>−</button>
          <output data-pastry-count="1" aria-live="polite">1 pack</output>
          <button type="button" data-pastry-qty="1" aria-label="Add one pack"${!available || maxPacks <= 1 ? " disabled" : ""}>+</button>
        </div></div>
        <div class="pastry-range-total"><span>Total</span><strong data-pastry-total>${price > 0 ? money(price) : "—"}</strong></div>
        <div class="pastry-card-actions"><a class="btn outline" href="${productHref}">View Product</a><button class="btn small" type="button" data-add="${esc(p.id)}" data-quantity="1"${!available ? " disabled" : ""}>Add to Basket</button></div>
        <p class="pastry-availability"${available ? " hidden" : ""}>${purchasable(p) ? "Your basket has the maximum available packs." : "Currently unavailable online."}</p>
      </div>
    </article>`;
  };
  host.innerHTML = productShelf(pastries, "Frozen Pastry Supply", "pastry-range-grid", pastryCard);
}

function business() {
  return `<section class="page-hero shared-hero page-hero--video business-video-hero" aria-labelledby="pastry-heading">
    <video class="page-hero-video" data-page-hero-video autoplay muted loop playsinline preload="metadata" poster="images/frozen-pastry-hero.webp" aria-hidden="true"><source src="images/frozen-pastry-hero.mp4" type="video/mp4"></video>
    <div class="page-hero-shade" aria-hidden="true"></div>
    <div class="wrap page-hero-inner"><div class="page-intro">
      <div class="breadcrumbs"><a href="index.html">Home</a><span aria-hidden="true">/</span>Pantry favourites. Frozen pastries.</div>
      <div class="eyebrow">For home and business</div>
      <h1 id="pastry-heading">Pantry favourites. Frozen pastries.</h1>
      <p>Shop trusted cooking essentials, snacks and drinks for home, plus ready-to-cook pies, samosas and spring rolls for busy kitchens. Quality products that save prep time and make good food easier.</p>
    </div></div>
  </section>
  <section class="wrap section pastry-range-section" id="frozen-range" aria-labelledby="frozen-range-heading">
    <div class="section-head"><div><div class="eyebrow">A little less prep</div><h2 id="frozen-range-heading">Your pastry line-up.</h2><p>Choose full packs for your bakery, restaurant, catering team or event kitchen.</p></div><a class="text-link" href="contact.html?topic=business">Contact us</a></div>
    <div id="business-pastry-list" aria-busy="true"></div>
    <p class="pastry-range-note">Keep frozen until ready to prepare. Cook thoroughly and follow the storage and preparation directions on each pack. Order full packs online; delivery and payment details are confirmed at checkout.</p>
  </section>
  <section class="wrap section business-contact" aria-labelledby="business-contact-heading">
    <h2 id="business-contact-heading">Talk to our team about supply.</h2>
    <p>For product questions, delivery areas or regular supply, get in touch with us.</p>
    <div class="business-contact-actions"><a class="btn" href="contact.html?topic=business">Contact us</a>${phoneIconLink()}</div>
  </section>`;
}
function contact() {
  const topic = new URLSearchParams(location.search).get("topic");
  return (
    intro(
      "3Pees",
      "Get in Touch",
      "Whether you’re shopping for your home, ordering frozen pastries for your business or simply want to learn more about our products, we’re here to help.",
    ) +
    `<section class="wrap content-grid">
      <div><h2>Contact details</h2><p>Reach the 3Pees team directly for product, order or business enquiries.</p>
      <div class="contact-quick-actions">
        <a class="btn green" href="${buildWhatsAppLink("Hello 3Pees, I’d like to get in touch.")}" target="_blank" rel="noopener">${icon.whatsapp} Chat on WhatsApp</a>
        <a class="btn header-contact" href="mailto:${businessContact.email}">${icon.mail} Email us</a>
      </div>${contactDetails()}</div>
      <form class="form-card" id="contact-form">
        <h3>${topic === "review" ? "Share your experience" : "What can we help with?"}</h3>
        <div class="form-grid">
          <label>Your name<input name="name" required maxlength="100" autocomplete="name"></label>
          <label>Email address<input name="email" type="email" required maxlength="254" autocomplete="email"></label>
          <label class="full">Topic<select name="topic">
            <option>Product question</option>
            <option${topic === "stockists" ? " selected" : ""}>Find a stockist</option>
            <option${topic === "business" ? " selected" : ""}>Business supply</option>
            <option${topic === "review" ? " selected" : ""}>Customer review</option>
            <option>Something else</option>
          </select></label>
          <label class="full">Your message<textarea name="message" required maxlength="2000"></textarea></label>
        </div>
        <p class="form-note"></p>
        <button class="btn" type="submit">Send enquiry</button>
        <div id="contact-status" role="status"></div>
      </form>
    </section>`
  );
}
function about() {
  return (
    intro(
      "About 3Pees",
      "Good food should be the easy part.",
      "For the meals you make. For the customers you serve.",
    ) +
    `<section class="wrap section no-margin" aria-labelledby="our-story"><div class="story-strip">
      <img class="story-product-image" src="images/brand-story.webp" alt="3Pees pantry ingredients and pastries in a kitchen" loading="lazy" decoding="async">
      <div>
        <h2 id="our-story">Our Story</h2>
        <p>Every kitchen has its own demands. At home, there’s the question of what to cook, what ingredients to buy and how to get a good meal on the table. For a bakery or restaurant, there’s another challenge: keeping up with orders while making sure customers get the quality they expect. Either way, the food you buy should make things easier, not harder. That’s where 3Pees comes in.</p>
        <p>We’re a Nigerian food-processing company bringing everyday pantry essentials, cooking ingredients, snacks and drinks to households, while supplying frozen pastries to businesses that need to keep their kitchens moving.</p>
        <p>From the rice you cook for Sunday lunch to the meat pies a bakery serves its customers, we understand that the little things matter. The quality of your ingredients. The consistency of what you’re serving. And knowing you can get what you need without unnecessary stress. That’s what we’re committed to delivering. Because good food isn’t just about what ends up on the plate. It’s also about making everything that comes before it a little easier.</p>
      </div>
    </div></section>
    <section class="wrap section about-image-row" aria-label="3Pees foods and ingredients">
      <img src="images/about-puff-puff.png" alt="Fresh puff puff made with 3Pees white flour and groundnut oil" loading="lazy" decoding="async">
      <img src="images/about-brown-beans.png" alt="2 kilogram pack of 3Pees Brown Beans" loading="lazy" decoding="async">
      <img src="images/about-plantain-chips.png" alt="Jar of 3Pees ripe plantain chips" loading="lazy" decoding="async">
    </section>
    <section class="values-section"><div class="wrap content-grid">
      <div><h2>Our Mission</h2><p>At 3Pees, Our mission is to deliver exceptional food processing and pastry solutions that prioritize quality, innovation, and sustainability. We aim to delight customers with products that combine culinary excellence and eco-conscious practices, enhancing lives and protecting the environment.</p></div>
      <div><h2>Our Vision</h2><p>Is to be a global leader in food processing and pastries, known for innovation, quality, and sustainability.</p></div>
    </div></section>
    <section class="wrap section" aria-labelledby="our-values">
      <div class="section-head"><h2 id="our-values">What Matters to Us</h2></div>
      <div class="buy-grid">
        <div class="buy-card"><h3>Good food starts with good ingredients.</h3><p>We believe what goes into your food matters just as much as what comes out of your kitchen. That’s why quality is central to everything we do, from the ingredients we source to the products we prepare.</p></div>
<div class="buy-card"><h3>Consistency builds trust.</h3><p>Whether you’re cooking for your family or serving paying customers, you want to know what to expect from the food you buy. We care about creating products you can confidently choose again.</p></div>
<div class="buy-card"><h3>Your time matters.</h3><p>Not everything has to be made from scratch. Sometimes, a little less preparation makes a big difference. We want our products to help you spend less time worrying about food preparation and more time enjoying the meal or serving your customers.</p></div>
<div class="buy-card"><h3>There’s always a better way.</h3><p>We believe in improving how food is processed, prepared and delivered. Innovation, to us, should make a real difference to the people using our products.</p></div>
<div class="buy-card"><h3>Our responsibility goes beyond food.</h3><p>The choices we make as a food company matter. We’re committed to quality and sustainability as we work towards building a business that serves people while being mindful of the environment.</p></div>
      </div>
    </section>
    <section class="values-section" aria-labelledby="what-we-make"><div class="wrap">
      <div class="section-head"><h2 id="what-we-make">What We Make</h2></div>
      <div class="content-grid">
        <div>
          <h3>For the meals you make at home.</h3><p>From Sunday jollof to weekday breakfast, we bring you the pantry essentials and cooking ingredients that make everyday meals possible.</p>
<p>Explore our rice, beans, garri, flour, oats, cooking oils, crushed tomatoes, pepper relish, plantain chips, dates, zobo and more.</p>
<p>Whether you’re cooking a family favourite, trying something new or simply stocking your kitchen, there’s something for you.</p><a class="text-link" href="shop.html">Shop Products</a>
        </div>
        <div>
          <h3>For the customers you serve.</h3><p>Running a food business comes with enough work already.</p>
<p>That’s why we supply frozen meat pies, chicken pies, fish pies, beef samosas and vegetable spring rolls in bulk to bakeries, restaurants, caterers and fast-food businesses.</p>
<p>Our pastries are prepared and stocked frozen, helping you spend less time on preparation and more time getting orders ready for your customers.</p><a class="text-link" href="business.html">Shop Frozen Pastries</a>
        </div>
      </div>
    </div></section>
    <section class="wrap section" aria-labelledby="stay-connected">
      <h2 id="stay-connected">Let’s Stay Connected</h2>
      <p>Have a question? We’d love to hear from you.</p>
<p>Whether you’re shopping for your home, ordering frozen pastries for your business or simply want to learn more about our products, we’re here to help.</p>
      ${contactDetails()}
      <a class="btn" href="contact.html">Get in Touch</a>
    </section>`
  );
}
const policies = {
  delivery: [
    "Delivery & returns",
    "Before a real order is placed.",
    "Delivery is within Lagos. The customer coordinates delivery with the dispatch rider and pays the rider directly. Delivery fees are excluded from goods prices. Business orders above ₦200,000 qualify for free delivery. Paystack handles online payments when available. We check bank transfers manually. An unpaid order request reserves available stock while the store confirms payment and delivery.",
    "Perishable and frozen products",
    "Storage instructions, cold-chain requirements, use-by dates and handling guidance must be confirmed by the business before purchase.",
    "Returns & support",
    `If an item arrives damaged or incorrect, contact 3Pees with your order reference before returning it by phone ${phoneIconLink()} or email ${businessContact.email}.`,
  ],
  privacy: [
    "Privacy policy",
    "Your order and your privacy.",
    "Your basket stores product IDs and quantities in your browser. When you place an order, the store securely stores your name, email, phone, delivery address, items and order history to manage fulfilment. For online payment, Paystack receives your email, order amount and payment reference. Bank transfers are made through your banking app. The store records a payment reference after checking receipt of funds; this website does not collect card or bank login details. Contact messages open in WhatsApp and are sent only when you choose to send them.",
    "Images & fonts",
    "Google Fonts loads the website typography. Food photographs are served with the site; the original imagery comes from the supplied reference and Unsplash. No analytics or advertising trackers have been added.",
    "Order tracking and retention",
    "The private tracking link shows status, totals and courier references without exposing your address, phone or email. Keep that link private. Store-managed customer records are retained for fulfilment and record-keeping; contact the business about access or correction requests. Business contact details and a formal retention schedule require confirmation.",
  ],
  terms: [
    "Terms of use",
    "Order requests.",
    "Published products are managed by the store. Placing an order creates an order record and reserves available stock. Pay by bank transfer to Three Pees Foods at GTBank or online via Paystack when available. We confirm bank transfers manually. Delivery fees are excluded from goods prices and are set by the dispatch rider and paid directly by the customer. Business orders with a goods subtotal above ₦200,000 qualify for free delivery. This website does not collect or store card details.",
    "Product information",
    "Read the actual product packaging and obtain verified ingredient and allergen information before consuming any product. Illustrative photographs may differ from final packaging.",
    "Order enquiries",
    "Contact 3Pees with your order reference for updates on stock, delivery and payment.",
  ],
};
function policy(k) {
  const p = policies[k];
  return (
    intro("Here to help", p[0]) +
    `<article class="wrap policy">${[1, 3, 5].map((i) => `<h2>${p[i]}</h2><p>${p[i + 1]}</p>`).join("")}</article>`
  );
}
function recipe() {
  const id = new URLSearchParams(location.search).get("id");
  const r = recipeData.find((recipe) => recipe.id === id)
    ?? previousRecipes.find((recipe) => recipe.id === id);
  if (!r)
    return (
      intro("Recipe book", "Recipe not found.") +
      '<section class="wrap section"><a class="btn" href="recipes.html">Browse recipes</a></section>'
    );
  document.title = `${r.title} | 3Pees`;
  const recipeProducts = r.productIds
    .map((productId) => products.find((p) => p.id === productId))
    .filter(Boolean);
  const recipeCategory = recipeProducts.length
    ? categories[recipeProducts[0].category] || "Recipe inspiration"
    : "Recipe inspiration";
  const time = r.meta.match(/(?:\d+\s*[–-]\s*)?\d+\s*(?:mins?|minutes?)/i)?.[0] ?? r.meta;
  const yieldLabel = r.meta.match(/(?:Serves|Makes)\s+[^·]+/i)?.[0];
  const reference = r.reference
    ? `<p class="recipe-source"><a href="${esc(r.reference.url)}">${esc(r.reference.name)}</a></p>`
    : "";
  const recipeProductCard = (p) => {
    const href = productUrl(p);
    const available = purchasable(p);
    return `<article class="recipe-product-card">
      <a class="recipe-product-image" href="${href}" aria-label="View ${esc(p.name)}">
        <img src="${imageSrc(p)}" alt="${esc(p.name)}" loading="lazy" decoding="async">
      </a>
      <h3><a href="${href}">${esc(p.name)}</a></h3>
      <div class="recipe-product-actions">
        <a class="btn outline" href="${href}">View product</a>
        <button class="btn recipe-product-add" type="button" data-add="${esc(p.id)}"${available ? "" : " disabled"} aria-label="Add ${esc(p.name)} to basket">Add to basket</button>
      </div>
      ${available ? "" : '<p class="recipe-product-availability">Currently unavailable online</p>'}
    </article>`;
  };
  const recipeProductCards = recipeProducts.length
    ? productShelf(recipeProducts, "Recipe ingredients", "products", recipeProductCard)
    : "";
  return `<article class="recipe-page">
    <section class="recipe-hero" aria-labelledby="recipe-heading">
      <div class="wrap recipe-hero-grid">
        <div class="recipe-hero-copy">
          <p class="recipe-eyebrow"><span>${esc(recipeCategory)}</span><span aria-hidden="true">·</span><span>From the 3Pees kitchen</span></p>
          <h1 id="recipe-heading">${esc(r.title)}</h1>
          <p class="recipe-intro">${esc(r.intro)}</p>
          <div class="recipe-facts" aria-label="Recipe details">
            <div class="recipe-fact"><strong>${esc(time)}</strong><span>Total time</span></div>
            <div class="recipe-fact"><strong>${esc(yieldLabel || `${r.ingredients.length} items`)}</strong><span>${yieldLabel ? "Yield" : "Ingredients"}</span></div>
            <div class="recipe-fact"><strong>${r.steps.length}</strong><span>Steps</span></div>
          </div>
          <a class="btn recipe-shop-cta" href="${recipeProducts.length ? "#recipe-products" : "shop.html"}">Shop this recipe</a>
        </div>
        <figure class="recipe-hero-image">
          <img src="${esc(r.image)}" alt="${esc(r.imageAlt)}" fetchpriority="high">
        </figure>
      </div>
    </section>
    <div class="wrap recipe-content">
      <div class="recipe-layout">
        <section class="recipe-ingredients" id="ingredients" aria-labelledby="ingredients-heading">
          <header class="recipe-section-heading">
            <div><span class="recipe-kicker">Gather what you need</span><h2 id="ingredients-heading">Ingredients</h2></div>
            <span class="recipe-count">${r.ingredients.length} items</span>
          </header>
          <ul>${r.ingredients.map((ingredient) => `<li>${esc(ingredient)}</li>`).join("")}</ul>
        </section>
        <section class="recipe-method" aria-labelledby="method-heading">
          <header class="recipe-section-heading">
            <div><span class="recipe-kicker">Let’s get cooking</span><h2 id="method-heading">Method</h2></div>
            <span class="recipe-count">${r.steps.length} steps</span>
          </header>
          <ol class="recipe-steps">${r.steps.map((step, index) => `<li class="recipe-step"><span class="recipe-step-number" aria-hidden="true">${index + 1}</span><div><h3>Step ${index + 1}</h3><p>${esc(step)}</p></div></li>`).join("")}</ol>
        </section>
      </div>
      ${recipeProducts.length ? `<section class="recipe-products" id="recipe-products" aria-labelledby="recipe-products-heading">
        <span class="recipe-kicker">From our pantry</span><h2 id="recipe-products-heading">Shop the ingredients</h2>
        ${recipeProductCards}
      </section>` : ""}
      <aside class="recipe-note">
        <strong>Before you begin</strong>
        <p>Check ingredient labels for allergens and follow safe food handling guidance.</p>
      </aside>
      ${reference}
      <a class="recipe-back-link" href="recipes.html">← Browse all recipes</a>
    </div>
  </article>`;
}
function openWhatsApp(message) {
  window.open(
    `https://wa.me/${whatsappTarget}?text=${encodeURIComponent(message)}`,
    "_blank",
    "noopener,noreferrer",
  );
}
function bindWhatsAppForm(formId, statusId, makeMessage, buttonLabel = "Continue in WhatsApp") {
  const form = $(formId);
  if (!form) return;
  const note = form.querySelector(".form-note"),
    button = form.querySelector('[type="submit"]');
  if (note)
    note.textContent = whatsappTarget
      ? "Your message opens in WhatsApp addressed to 3Pees. Review it and tap Send."
      : "Your message opens in WhatsApp. Select your saved 3Pees contact to send it.";
  if (button) button.textContent = buttonLabel;
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const status = $(statusId);
    if (status) status.textContent = "Opening your prepared WhatsApp message…";
    openWhatsApp(makeMessage(form));
  });
}
function loadPublishedRecipes() {
  fetch("/api/recipes", { headers: { Accept: "application/json" } })
    .then((response) => response.ok ? response.json() : null)
    .then((data) => {
      if (!Array.isArray(data?.recipes)) return;
      const managed = data.recipes;
      const ids = new Set(managed.map((item) => item.id));
      recipeData = [...managed, ...builtInRecipeData.filter((item) => !ids.has(item.id))];
      if (page === "index") {
        const list = $("#recipes .recipes");
        if (list) list.innerHTML = homeRecipes().map(homeRecipeCard).join("");
      } else if (page === "recipes") {
        const list = $("#main .recipes");
        if (list) list.innerHTML = recipeData.map(recipeCard).join("");
      } else if (page === "recipe") {
        $("#main").innerHTML = recipe();
      }
    })
    .catch(() => {});
}

const views = {
  index: home,
  "our-products": shop,
  "learn-product": product,
  gallery,
  shop,
  product,
  cart: basket,
  checkout,
  business,
  contact,
  about,
  "where-to-buy": () =>
    intro("Where to Buy", "Your Favourites. Your Way.", "Your pantry favourites, without the grocery run.") +
    `<section class="wrap section no-margin">
      ${buyingOptions()}
      ${stockistCarousel()}
      <section class="store-locator" aria-labelledby="stockists-heading">
        <h2 id="stockists-heading">Find in Stores</h2>
        <p>Tell us your neighbourhood and the product you’re looking for. We can help you find a stockist and check availability before you make the trip.</p>
        <a class="btn" href="contact.html?topic=stockists">Ask about a stockist</a>
        ${phoneIconLink()}
      </section>
    </section>`,
  recipes: () =>
    intro(
      "From our pantry to your table",
      "Recipes & Food Inspiration",
      "Simple ideas, familiar flavours and good reasons to gather around the table.",
    ) +
    `<section class="wrap section no-margin"><div class="recipes">${recipeData.map(recipeCard).join("")}</div></section>`,
  recipe,
  delivery: () => policy("delivery"),
  privacy: () => policy("privacy"),
  terms: () => policy("terms"),
};
$("#main").insertAdjacentHTML("beforeend", (views[page] || home)());
loadPublishedRecipes();
const waFloat = document.createElement("a");
waFloat.className = "wa-float";
waFloat.href = buildWhatsAppLink("Hello 3 Pees Foods! I have a question about your products.");
waFloat.target = "_blank";
waFloat.rel = "noopener";
waFloat.setAttribute("aria-label", "Chat with 3 Pees Foods on WhatsApp");
waFloat.innerHTML = icon.whatsapp;
document.body.append(waFloat);
const cartFloat = document.createElement("a");
cartFloat.className = "cart-float";
cartFloat.href = "cart.html";
cartFloat.setAttribute("aria-label", "Open basket");
cartFloat.innerHTML = `${icon.bag}<span class="cart-float-count" aria-hidden="true">0</span>`;
document.body.append(cartFloat);
updateFloatingCart();
document.querySelectorAll("[data-stockist-carousel]").forEach((carousel) => {
  const track = carousel.querySelector("[data-stockist-track]");
  const slides = [...track.querySelectorAll(".stockist-slide")];
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
  let index = 0, timer, visible = false, paused = reducedMotion.matches, busy = false;
  const count = () => innerWidth <= 700 ? 2 : 4;
  const render = () => {
    slides.forEach((slide, i) => {
      const position = (i - index + slides.length) % slides.length;
      slide.hidden = position >= count();
      slide.style.order = position;
    });
  };
  const move = (direction) => {
    if (busy || slides.length <= count()) return;
    const next = (index + direction + slides.length) % slides.length;
    const current = slides.filter((slide) => !slide.hidden);
    const gsap = globalThis.gsap;
    if (!gsap || reducedMotion.matches || !visible) {
      index = next;
      render();
      return;
    }
    busy = true;
    gsap.killTweensOf(slides);
    gsap.to(current, {
      opacity: 0, y: -8, scale: .97, duration: .18, stagger: .025, ease: "power2.in",
      onComplete: () => {
        gsap.set(slides, { clearProps: "transform,opacity" });
        index = next;
        render();
        const incoming = slides.filter((slide) => !slide.hidden);
        gsap.fromTo(incoming, { opacity: 0, y: 12, scale: .97 }, {
          opacity: 1, y: 0, scale: 1, duration: .35, stagger: .04, ease: "back.out(1.4)",
          clearProps: "transform,opacity", onComplete: () => { busy = false; }
        });
      }
    });
  };
  const stop = () => { clearInterval(timer); timer = undefined; };
  const start = () => {
    stop();
    if (visible && !paused && !document.hidden && !carousel.matches(":hover") && !carousel.contains(document.activeElement))
      timer = setInterval(() => move(1), 5000);
  };
  carousel.querySelector("[data-stockist-prev]").addEventListener("click", () => move(-1));
  carousel.querySelector("[data-stockist-next]").addEventListener("click", () => move(1));
  const pauseButton = carousel.querySelector("[data-stockist-pause]");
  const updatePlaybackButton = () => {
    const label = paused ? "Play retailer carousel" : "Pause retailer carousel";
    pauseButton.innerHTML = stockistPlaybackIcon(paused);
    pauseButton.setAttribute("aria-label", label);
    pauseButton.title = label;
  };
  updatePlaybackButton();
  pauseButton.addEventListener("click", () => {
    paused = !paused;
    updatePlaybackButton();
    start();
  });
  carousel.addEventListener("pointerenter", stop);
  carousel.addEventListener("pointerleave", start);
  carousel.addEventListener("focusin", stop);
  carousel.addEventListener("focusout", () => setTimeout(start, 0));
  reducedMotion.addEventListener?.("change", () => {
    if (reducedMotion.matches) paused = true;
    updatePlaybackButton();
    start();
  });
  document.addEventListener("visibilitychange", start);
  window.addEventListener("resize", render);
  render();
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start(); else stop();
    }, { threshold: .25 }).observe(carousel);
  } else {
    visible = true;
    start();
  }
});
document.querySelectorAll("[data-page-hero-video]").forEach((video) => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const syncMotion = (visible = true) => {
    if (reducedMotion.matches || !visible || document.visibilityState === "hidden") video.pause();
    else video.play().catch(() => {});
  };
  reducedMotion.addEventListener?.("change", () => syncMotion(video.getBoundingClientRect().top < innerHeight && video.getBoundingClientRect().bottom > 0));
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => syncMotion(entry.isIntersecting), { threshold: .05 }).observe(video);
  } else syncMotion(video.getBoundingClientRect().top < innerHeight && video.getBoundingClientRect().bottom > 0);
  document.addEventListener("visibilitychange", () => syncMotion(video.getBoundingClientRect().top < innerHeight && video.getBoundingClientRect().bottom > 0));
});
if (page === "contact") {
  $("#contact-form")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget, button = form.querySelector('[type="submit"]'), status = $("#contact-status");
    button.disabled = true;
    status.textContent = "Sending your enquiry…";
    try {
      const response = await fetch("/api/contact", {
        method: "POST", headers: { "Content-Type": "application/json", "X-3pees-Request": "1" },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      const result = await response.json();
      if (!response.ok) throw Error(result.error || "Your enquiry could not be sent.");
      status.textContent = "Your enquiry has been sent. Thank you.";
      form.reset();
    } catch (error) { status.textContent = error.message; }
    finally { button.disabled = false; }
  });
}
if (["#products", "#featured-products", "#where-to-buy", "#find-in-stores", "#business", "#frozen-range", "#recipes", "#about"].includes(location.hash)) {
  document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
}
if (page === "shop" || page === "our-products") {
  const categoryStrip = $(".shop-categories");
  const checkedPill = categoryStrip.querySelector("input:checked").closest("label");
  if (checkedPill.offsetLeft + checkedPill.offsetWidth > categoryStrip.clientWidth) {
    categoryStrip.scrollLeft = checkedPill.offsetLeft;
  }
  categoryStrip.addEventListener("change", renderProducts);
  renderProducts();
  let searchDelay;
  $("#search").addEventListener("input", () => {
    clearTimeout(searchDelay);
    searchDelay = setTimeout(renderProducts, 120);
  });
  $("#sort").addEventListener("change", renderProducts);
  if (location.search.includes("search=1")) $("#search").focus();
}
if (page === "cart") renderCart();
if (page === "business") renderBusinessPastries();
document.addEventListener("click", (e) => {
  const sizeButton = e.target.closest("[data-size-id]");
  if (sizeButton) {
    const current = currentProduct();
    const selected = current && variantsFor(current).find((item) => item.id === sizeButton.dataset.sizeId);
    if (!selected || selected.id === current.id) return;
    const quantity = Number($("#detail-quantity")?.textContent) || 1;
    const openDetails = Array.from(document.querySelectorAll(".brief-product-info details")).map((el) => el.open);
    const url = new URL(location.href);
    url.searchParams.set("size", selected.id);
    history.replaceState(null, "", url);
    $("#main").innerHTML = product();
    const quantityElement = $("#detail-quantity");
    if (quantityElement) quantityElement.textContent = String(Math.min(quantity, Math.max(1, Number(quantityElement.dataset.max) || 1)));
    document.querySelectorAll(".brief-product-info details").forEach((el, index) => {
      if (index < openDetails.length) el.open = openDetails[index];
    });
    Array.from(document.querySelectorAll("[data-size-id]")).find((el) => el.dataset.sizeId === selected.id)?.focus({ preventScroll: true });
    return;
  }
  const pastryStep = e.target.closest("[data-pastry-qty]");
  if (pastryStep) {
    const card = pastryStep.closest("[data-pastry-id]");
    const countElement = card?.querySelector("[data-pastry-count]");
    const maxPacks = Number(card?.dataset.pastryMax || 0);
    if (card && countElement && maxPacks > 0) {
      const current = Number(countElement.dataset.pastryCount || 1);
      countElement.dataset.pastryCount = String(
        Math.max(1, Math.min(maxPacks, current + Number(pastryStep.dataset.pastryQty))),
      );
      syncPastryCard(card, products.find((product) => product.id === card.dataset.pastryId));
    }
  }
  const addBtn = e.target.closest("[data-add]");
  if (addBtn) {
    add(addBtn.dataset.add, Number(addBtn.dataset.quantity) || 1);
    const card = addBtn.closest("[data-pastry-id]");
    if (card)
      syncPastryCard(card, products.find((product) => product.id === card.dataset.pastryId));
  }
  if (e.target.closest("#reset-search")) {
    $("#search").value = "";
    $("#sort").value = "featured";
    $('input[name="shop-category"][value="all"]').checked = true;
    $(".shop-categories").scrollLeft = 0;
    $("#search").focus();
    renderProducts();
  }
  const rm = e.target.closest("[data-remove]");
  if (rm) {
    delete cart[rm.dataset.remove];
    saveCart();
    renderCart();
  }
  const qty = e.target.closest("[data-qty]");
  if (qty) {
    const id = qty.dataset.qty;
    const product = products.find((p) => p.id === id);
    if (!product) return;
    cart[id] = Math.min(20, product.stock, (cart[id] || 0) + Number(qty.dataset.delta));
    if (cart[id] <= 0) delete cart[id];
    saveCart();
    renderCart();
  }
  const dqty = e.target.closest("[data-detail-qty]");
  if (dqty) {
    const el = $("#detail-quantity");
    el.textContent = Math.max(
      1,
      Math.min(Number(el.dataset.max), Number(el.textContent) + Number(dqty.dataset.detailQty)),
    );
  }
  const detailAdd = e.target.closest("#detail-add");
  if (detailAdd && !detailAdd.disabled)
    add(detailAdd.dataset.id, Number($("#detail-quantity").textContent));
  if (e.target.closest("[data-open-transfer]")) openTransferDialog();
  if (e.target.closest("[data-close-transfer]")) {
    $("#transfer-dialog")?.close();
    clearInterval(transferClock);
  }
});
document.addEventListener("change", (e) => {
  if (e.target.matches("[data-cart-size]")) {
    const oldId = e.target.dataset.cartSize, next = products.find((item) => item.id === e.target.value);
    const quantity = cart[oldId] || 1;
    if (!purchasable(next)) { e.target.value = oldId; return; }
    delete cart[oldId];
    cart[next.id] = Math.min(quantity, next.stock, 20);
    saveCart();
    renderCart();
    return;
  }
  if (["customer_type", "fulfillment_mode", "area"].includes(e.target.name)) refreshCheckoutSummary();
});
function refreshCheckoutSummary() {
  const form = $("#checkout-form");
  if (!form) return;
  const formData = new FormData(form);
  const mode = formData.get("fulfillment_mode") || "delivery";
  const business = formData.get("customer_type") === "business";
  const eligible = business && subtotal() > 200000;
  const note = $("[data-customer-delivery-note]");
  if (note) note.textContent = business
    ? "Business orders above ₦200,000 qualify for free delivery. For other orders, delivery is paid directly to your dispatch rider and is excluded from goods prices."
    : "Delivery is paid directly to your dispatch rider and is excluded from goods prices.";
  const pickupInstructions = globalThis.STORE_SETTINGS?.pickupInstructions;
  const estimate = mode === "pickup"
    ? pickupInstructions || "Collect your order from the store."
     : eligible ? "Your business order qualifies for free delivery." : "The delivery rider sets the fee, which you pay directly to the rider.";
  document.querySelectorAll("[data-delivery-field]").forEach((field) => {
    field.hidden = mode === "pickup";
    const input = field.querySelector("input,select");
    if (input) input.required = mode === "delivery" && input.name !== "landmark";
  });
  const amount = $("[data-invoice-delivery-fee]"), summary = $("[data-invoice-delivery]"), total = $("[data-invoice-total]");
  if (amount) amount.textContent = mode === "pickup" ? "Store pickup" : eligible ? "Free delivery" : "Paid separately";
  if (summary) summary.textContent = estimate;
  if (total) total.textContent = money(subtotal());
}
function checkoutWhatsAppMessage(form) {
  const fields = new FormData(form);
  const mode = fields.get("fulfillment_mode") || "delivery";
  const business = fields.get("customer_type") === "business";
  const area = fields.get("area") || "Please confirm delivery area";
  const items = products.filter((product) => cart[product.id]);
  const lines = items.map((product) =>
    `• ${product.name} · ${product.size} × ${cart[product.id]} = ${money(product.price * cart[product.id])}`,
  );
  const total = subtotal();
  return [
    "Hello 3Pees Foods, I would like to continue this order.",
    `Name: ${fields.get("name") || ""}`,
    `Phone / WhatsApp: ${fields.get("phone") || ""}`,
    `Email: ${fields.get("email") || "Not provided"}`,
    `Order type: ${business ? "Business" : "Personal"}`,
    `Fulfilment: ${mode === "pickup" ? "Store pickup" : "Delivery"}`,
    ...(mode === "delivery" ? [`Area: ${area}`, `Address: ${fields.get("address") || ""}`, `Nearest landmark: ${fields.get("landmark") || ""}`] : []),
    ...(business ? [`Supply frequency: ${fields.get("supply_frequency") || "One-time order"}`] : []),
    ...(fields.get("notes") ? [`Instructions: ${fields.get("notes")}`] : []),
    "",
    "Items",
    ...lines,
    `Products total: ${money(subtotal())}`,
    `Delivery: ${mode === "pickup" ? "Pickup" : business && subtotal() > 200000 ? "Free business delivery" : "Fee paid directly to rider"}`,
    `Products total due: ${money(total)}`,
  ].join("\n");
}
function isNigerianPhone(value) {
  return /^(?:0\d{10}|234\d{10})$/.test(String(value || "").replace(/\D/g, ""));
}
document.addEventListener("input", (event) => {
  if (event.target.form?.id !== "checkout-form") return;
  event.target.setCustomValidity("");
  event.target.removeAttribute("aria-invalid");
  const status = $("#checkout-status");
  if (status) status.textContent = "";
});
function validateCheckoutForm(form) {
  for (const [name, label] of [["name", "name"], ["address", "delivery address"], ["area", "delivery area in Lagos"]]) {
    const field = form.elements[name];
    if (!field) continue;
    field.setCustomValidity("");
    if (field.required && !field.value.trim()) field.setCustomValidity(`Please enter your ${label}.`);
  }
  const phone = form.elements.phone;
  phone.setCustomValidity("");
  if (phone.value.trim() && !isNigerianPhone(phone.value))
    phone.setCustomValidity("Enter a Nigerian mobile number, for example 08012345678.");
  const fields = Array.from(form.elements).filter(field => field.willValidate);
  fields.forEach(field => field.removeAttribute("aria-invalid"));
  const invalid = fields.find(field => !field.validity.valid);
  if (!invalid) return true;
  const details = invalid.closest(".checkout-more-details");
  if (details) details.open = true;
  invalid.setAttribute("aria-invalid", "true");
  const status = $("#checkout-status");
  if (status) {
    status.className = "form-error";
    status.textContent = invalid.name === "privacy_consent"
      ? "Please agree to the privacy policy to continue."
      : invalid.validationMessage;
  }
  invalid.focus();
  invalid.reportValidity();
  return false;
}
let checkoutActionInProgress = false;
function updateCheckoutActionButtons() {
  const unavailable = !globalThis.STORE_READY || globalThis.STORE_LOAD_ERROR || !cartCount();
  document.querySelectorAll("#confirm-pay-button, [data-whatsapp-checkout]")
    .forEach((button) => { button.disabled = checkoutActionInProgress || unavailable; });
}
document.addEventListener("submit", async (e) => {
  const form = e.target.closest("#checkout-form");
  if (!form) return;
  e.preventDefault();
  if (!validateCheckoutForm(form)) return;
  const whatsappOrder = e.submitter?.matches("[data-whatsapp-checkout]");
  if (whatsappOrder && !whatsappTarget) {
    $("#checkout-status").textContent = "WhatsApp ordering is unavailable. Please use Confirm & Pay.";
    return;
  }
  const button = document.querySelector("#confirm-pay-button") || form.querySelector('[type="submit"]'),
    status = $("#checkout-status");
  if (!button || !status) return;
  if (checkoutActionInProgress) return;
  if (!globalThis.STORE_READY || globalThis.STORE_LOAD_ERROR ||
      !cartCount() || !products.some((product) => cart[product.id])) {
    status.className = "form-error";
    status.textContent = "We couldn’t verify your basket against live stock. Please refresh before placing the order.";
    updateCheckoutActionButtons();
    return;
  }
  const whatsappWindow = whatsappOrder ? window.open("about:blank", "_blank") : null;
  if (whatsappWindow) whatsappWindow.opener = null;
  checkoutActionInProgress = true;
  updateCheckoutActionButtons();
  status.textContent = "Sending your order request…";
  try {
    const whatsappMessage = whatsappOrder ? checkoutWhatsAppMessage(form) : "";
    const data = Object.fromEntries(new FormData(form));
    data.customer_type = new FormData(form).get("customer_type") || "personal";
    if (data.customer_type === "business" && data.supply_frequency)
      data.notes = [data.notes, "Supply frequency: " + data.supply_frequency].filter(Boolean).join("\n").slice(0, 500);
    let key, trackingToken;
    try {
      key = sessionStorage.getItem("3pees-checkout-key");
      trackingToken = sessionStorage.getItem("3pees-tracking-token");
      if (!key || !trackingToken) {
        key = crypto.randomUUID();
        trackingToken = [...crypto.getRandomValues(new Uint8Array(32))]
          .map((value) => value.toString(16).padStart(2, "0")).join("");
        sessionStorage.setItem("3pees-checkout-key", key);
        sessionStorage.setItem("3pees-tracking-token", trackingToken);
      }
    } catch {
      key = crypto.randomUUID();
      trackingToken = [...crypto.getRandomValues(new Uint8Array(32))]
        .map((value) => value.toString(16).padStart(2, "0")).join("");
    }
    data.request_id = key;
    data.tracking_token = trackingToken;
    data.items = products
      .filter((p) => cart[p.id])
      .map((p) => ({ id: p.id, quantity: cart[p.id], price: p.price }));
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-3pees-Request": "1",
        "Idempotency-Key": key,
      },
      body: JSON.stringify(data),
    });
    const result = await res.json();
    if (!res.ok) {
      const message = result.error || "We could not submit your order. Please try again.";
      throw Error(message === "Please fill in the required fields." && !result.checkout_revision
        ? "Checkout is using an older server version. Please try again after the store updates checkout."
        : message);
    }
    if (result.duplicate && !result.token)
      throw Error("This order was already placed, but this browser no longer has its private tracking link. Contact the store with your order number " + result.id + ". Your basket has been kept.");
    const whatsappLink = whatsappOrder ? `https://wa.me/${whatsappTarget}?text=${encodeURIComponent(whatsappMessage + "\nOrder reference: " + result.id)}` : "";
    cart = {};
    saveCart();
    const href = result.token
      ? "track.html#" +
        new URLSearchParams({ id: result.id, key: result.token }).toString()
      : "track.html?order=" + encodeURIComponent(result.id);
    const total = result.subtotal + Number(result.delivery || 0);
    const nextStep = result.onlinePayment
      ? `<p>Complete payment for the full order total.</p>
         <button class="btn green" type="button" data-pay-order="${esc(result.id)}">Pay ${money(total)} with Paystack</button>
         <p role="status"></p>`
      : `<button class="btn" type="button" data-open-transfer>Pay ${money(total)} by bank transfer</button>${bankTransferDialog(result, href)}`;
    const whatsappAction = whatsappLink
      ? `<a class="btn invoice-whatsapp-button" href="${esc(whatsappLink)}" target="_blank" rel="noopener noreferrer">Send order on WhatsApp</a>`
      : "";
    if (whatsappWindow && whatsappLink) whatsappWindow.location.href = whatsappLink;
    try {
      sessionStorage.setItem("3pees-payment-report", JSON.stringify({ id: result.id, token: result.token, expires: Date.parse(result.created_at) + 30 * 60 * 1000 }));
    } catch {}
    form.innerHTML = `<div class="order-confirmation invoice-receipt">
      <div class="invoice-kicker">Order received</div><h3>Thank you. We have your order.</h3>
      <p>Invoice reference <b>${esc(result.id)}</b></p><div class="receipt-lines"><div><span>Products subtotal</span><b>${money(result.subtotal)}</b></div><div><span>Delivery</span><b>${result.fulfillment_mode === "pickup" ? "Pickup" : data.customer_type === "business" && result.subtotal > 200000 ? "Free delivery" : result.delivery ? money(result.delivery) : "Paid separately to rider"}</b></div><div class="receipt-grand-total"><span>Amount due</span><b>${money(total)}</b></div></div>${whatsappOrder ? whatsappAction : nextStep}
      <a class="btn outline" href="${esc(href)}">Track your order</a>
      <p class="form-note">Keep your private tracking link for payment and order updates.</p></div>`;
    document.querySelectorAll("#confirm-pay-button, [data-whatsapp-checkout], #checkout-whatsapp-status, .invoice-edit-basket")
      .forEach((element) => { element.hidden = true; });
    form.scrollIntoView({ block: "start" });
    if (!whatsappOrder && !result.onlinePayment) openTransferDialog();
  } catch (error) {
    whatsappWindow?.close();
    status.className = "form-error";
    status.textContent = error.message;
    checkoutActionInProgress = false;
    updateCheckoutActionButtons();
  }
});

function downloadableForm(formId, statusId, title) {
  $(formId)?.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const content =
      title +
      "\n\n" +
      Array.from(fd.entries())
        .map(([k, v]) => k + ": " + v)
        .join("\n") +
      "\n\nPrepared from the 3Pees demo website. Not submitted.";
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const status = $(statusId);
    status.replaceChildren();
    status.className = "success";
    const p = document.createElement("p");
    p.textContent = "Your draft is ready. Nothing has been sent.";
    const a = document.createElement("a");
    a.href = url;
    a.download = title.toLowerCase().replaceAll(" ", "-") + ".txt";
    a.className = "text-link";
    a.textContent = "Download your draft";
    status.append(p, a);
    a.addEventListener(
      "click",
      () => setTimeout(() => URL.revokeObjectURL(url), 5000),
      { once: true },
    );
  });
}
let activeGalleryIndex = 0,
  galleryOpener = null;
function openGallery(index) {
  activeGalleryIndex = index;
  const g = galleryImages[index];
  if (!g) return;
  let dialog = $("#image-dialog");
  if (!dialog) {
    dialog = document.createElement("dialog");
    dialog.id = "image-dialog";
    dialog.className = "image-dialog";
    dialog.setAttribute("aria-label", "Image gallery");
    dialog.innerHTML =
      '<button class="lightbox-close" aria-label="Close enlarged image">×</button><div class="lightbox-stage"><button class="lightbox-prev" aria-label="Previous image"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 18-6-6 6-6"/></svg></button><img id="lightbox-photo" alt=""><button class="lightbox-next" aria-label="Next image"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 18 6-6-6-6"/></svg></button></div><div class="lightbox-caption"><div><span id="lightbox-label"></span><h3 id="lightbox-title"></h3></div><span id="lightbox-count" aria-live="polite"></span></div><p class="lightbox-note">Store image library · Refer to each product for exact details.</p>';
    document.body.append(dialog);
    dialog
      .querySelector(".lightbox-close")
      .addEventListener("click", () => dialog.close());
    dialog
      .querySelector(".lightbox-prev")
      .addEventListener("click", () =>
        openGallery(
          (activeGalleryIndex - 1 + galleryImages.length) %
            galleryImages.length,
        ),
      );
    dialog
      .querySelector(".lightbox-next")
      .addEventListener("click", () =>
        openGallery((activeGalleryIndex + 1) % galleryImages.length),
      );
    dialog.addEventListener("click", (e) => {
      if (e.target === dialog) dialog.close();
    });
    dialog.addEventListener("keydown", (e) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        openGallery(
          (activeGalleryIndex - 1 + galleryImages.length) %
            galleryImages.length,
        );
      }
      if (e.key === "ArrowRight") {
        e.preventDefault();
        openGallery((activeGalleryIndex + 1) % galleryImages.length);
      }
    });
    dialog.addEventListener("close", () => {
      document.body.classList.remove("dialog-open");
      galleryOpener?.focus();
    });
  }
  $("#lightbox-photo").src = gallerySrc(g);
  $("#lightbox-photo").alt = g.title;
  $("#lightbox-label").textContent = g.label;
  $("#lightbox-title").textContent = g.title;
  $("#lightbox-count").textContent = index + 1 + " / " + galleryImages.length;
  if (!dialog.open) {
    galleryOpener = document.activeElement;
    dialog.showModal();
    document.body.classList.add("dialog-open");
  }
}
document.addEventListener("click", (e) => {
  const homeFilter = e.target.closest("[data-home-filter]");
  if (homeFilter) {
    homeCategory = homeFilter.dataset.homeFilter;
    renderHomeProducts();
  }
  const galleryButton = e.target.closest("[data-gallery]");
  if (galleryButton) openGallery(Number(galleryButton.dataset.gallery));
  const filter = e.target.closest("[data-gallery-filter]");
  if (filter) {
    const type = filter.dataset.galleryFilter;
    const imgs = galleryImages
      .map((g, i) => ({ g, i }))
      .filter(({ g }) => type === "all" || g.type === type);
    $("#gallery-grid").innerHTML = imgs
      .map(({ g, i }) => galleryTile(g, i))
      .join("");
    $("#gallery-count").textContent = imgs.length + " images";
    document.querySelectorAll("[data-gallery-filter]").forEach((b) => {
      const active = b === filter;
      b.classList.toggle("active", active);
      b.setAttribute("aria-pressed", String(active));
    });
  }
});

globalThis.addEventListener("store-data-ready", () => {
  const liveProducts = globalThis.STORE_PRODUCTS;
  products = Array.isArray(liveProducts) ? liveProducts : [];
  reconcileCart();
  indexProductFamilies();
  updateCount();

  if (page === "shop" || page === "our-products") {
    renderProducts();
  } else if (page === "index") {
    renderHomeProducts();
    $("#featured-products .catalogue-preview-note")?.remove();
    const pastryHighlights = $("#home-b2b-packs");
    if (pastryHighlights) pastryHighlights.innerHTML = homePastryHighlights();
    const homeRecipeList = $("#recipes .recipes");
    if (homeRecipeList) homeRecipeList.innerHTML = homeRecipes().map(homeRecipeCard).join("");
  } else if (page === "recipes") {
    const list = $("#main .recipes");
    if (list) list.innerHTML = recipeData.map(recipeCard).join("");
  } else if (page === "recipe") {
    $("#main").innerHTML = recipe();
  } else if (page === "product" || page === "learn-product") {
    const quantity = Number($("#detail-quantity")?.textContent || 1);
    $("#main").innerHTML = product();
    const quantityLabel = $("#detail-quantity");
    if (quantityLabel)
      quantityLabel.textContent = Math.min(quantity, Number(quantityLabel.dataset.max));
  } else if (page === "cart") {
    renderCart();
  } else if (page === "checkout") {
    $("#main").innerHTML = checkout();
    refreshCheckoutSummary();
    if (globalThis.STORE_LOAD_ERROR && $("#checkout-status"))
      $("#checkout-status").textContent = "Checkout is unavailable. Please refresh to try again.";
  } else if (page === "business") {
    renderBusinessPastries();
  }

  if (page === "gallery") {
    const mediaImages = (globalThis.STORE_MEDIA ?? []).map((media) => ({
      url: media.url,
      title: media.alt || "A little goodness from 3Pees",
      label: "From our image library",
      type: "food",
    }));
    const productImages = products
      .filter((p) => p.image)
      .map((p) => ({
        url: imageSrc(p),
        title: p.name,
        label: categories[p.category] || "Frozen pastries",
        type:
          p.category === 7
            ? "kitchen"
            : [0, 1, 4, 5].includes(p.category)
              ? "pantry"
              : "food",
      }));
    const seen = new Set();
    galleryImages = [...mediaImages, ...productImages].filter((item) => {
      if (!item.url || seen.has(item.url)) return false;
      seen.add(item.url);
      return true;
    });
    const selectedFilter = $("#main [data-gallery-filter].active")?.dataset.galleryFilter || "all";
    $("#main").innerHTML = gallery();
    if (selectedFilter !== "all")
      $("#main [data-gallery-filter=" + selectedFilter + "]")?.click();
  }
});



document.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-copy-value]");
  if (!button) return;
  const status = button.closest(".transfer-dialog")?.querySelector(".transfer-dialog-status");
  try {
    await navigator.clipboard.writeText(button.dataset.copyValue);
    if (status) status.textContent = `${button.dataset.copyLabel || "Value"} copied.`;
  } catch {
    if (status) status.textContent = `Copy this value: ${button.dataset.copyValue}`;
  }
});
document.addEventListener("click", async (event) => {
  const button = event.target.closest("[data-report-transfer]");
  if (!button) return;
  const dialog = button.closest("dialog"), status = dialog.querySelector(".transfer-dialog-status");
  button.disabled = true;
  status.textContent = "Sending your transfer report…";
  try {
    const response = await fetch("/api/payment-reports", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-3pees-Request": "1" },
      body: JSON.stringify({ id: dialog.dataset.order, token: dialog.dataset.token }),
    });
    if (response.status === 404) {
      status.textContent = "Payment reporting is currently unavailable. Please contact the store on WhatsApp with your order reference " + dialog.dataset.order + ".";
      button.disabled = false;
      return;
    }
    const result = await response.json();
    if (!response.ok) throw Error(result.error || "We could not send the report.");
    status.textContent = "Thanks. We’ll email you after the store confirms the bank credit.";
    button.textContent = "Payment reported";
    const actions = dialog.querySelector(".transfer-dialog-actions");
    const trackingLink = actions.querySelector("a").getAttribute("href");
    actions.innerHTML = `<p>Copy your tracking ID for your records.</p>
      <div class="tracking-id"><strong>${esc(dialog.dataset.order)}</strong>
      ${copyIconButton("tracking ID", dialog.dataset.order)}</div>
      <a class="btn" href="${esc(trackingLink)}">Begin order tracking</a>`;
  } catch (error) {
    status.textContent = error.message;
    button.disabled = false;
  }
});

// Open product details when the card background is selected. Controls retain their own actions.
document.addEventListener("click", (event) => {
  const card = event.target.closest(".brief-card, .recipe-product-card, .pastry-range-card");
  if (!card || event.target.closest("a, button, input, select, textarea, label, [role=group]")) return;
  if (window.getSelection()?.toString()) return;
  const link = card.querySelector("h3 a[href]");
  if (link) link.click();
});
