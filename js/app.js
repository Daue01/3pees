"use strict";
const $ = (s) => document.querySelector(s);
const homeHeroVideo = $(".video-hero-media");
if (homeHeroVideo) {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const syncHeroMotion = () => {
    if (reducedMotion.matches) homeHeroVideo.pause();
    else homeHeroVideo.play().catch(() => {});
  };
  reducedMotion.addEventListener?.("change", syncHeroMotion);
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
// Set the verified business WhatsApp number in international digits only.
// An empty value opens WhatsApp's recipient picker with the message prefilled.
const WHATSAPP_BUSINESS_NUMBER = "";
const whatsappTarget = /^\d{8,15}$/.test(WHATSAPP_BUSINESS_NUMBER)
  ? WHATSAPP_BUSINESS_NUMBER
  : "";
const whatsappHref = (message) =>
  esc(`https://wa.me/${whatsappTarget}?text=${encodeURIComponent(message)}`);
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
const bundledPackshots = new Map(
  (globalThis.STATIC_CATALOGUE_FALLBACK ?? []).map((product) => [product.id, product.image]),
);
let onlinePayment = globalThis.STORE_ONLINE_PAYMENT === true;
const purchasable = (p) => !p.catalogueOnly && p.price > 0 && p.stock > 0;
const imageSrc = (p) =>
  p.image
    ? esc(
        p.image.startsWith("/media/")
          ? p.image
          : bundledPackshots.get(p.id) ||
              (/^images\//.test(p.image)
                ? p.image
                : /^assets\//.test(p.image)
                  ? "images/" + p.id + ".webp"
                  : "images/" + p.image + ".jpg"),
      )
    : "images/product-placeholder.svg";
const recipeData = [
  {
    id: "jollof",
    title: "Nigerian Party Jollof Rice",
    image: "images/recipe-party-jollof.webp",
    imageAlt: "Party jollof rice topped with chicken alongside 3PeEs rice and crushed tomatoes",
    meta: "60–70 mins Serves 4–5",
    intro: "The rice that always has a place at the table. Here's how to make a pot of jollof for your next family lunch.",
    ingredients: [
      "2 cups 3 Pees Parboiled Rice",
      "1 cup 3 Pees Crushed Tomatoes",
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
    imageAlt: "Asun rice with pieces of goat meat and 3PeEs rice, crushed tomatoes and groundnut oil",
    meta: "90 mins Serves 4",
    intro: "Love asun? Bring that smoky, spicy goat-meat flavour into a pot of rice. A weekend recipe worth trying.",
    ingredients: [
      "2 cups 3 Pees Parboiled Rice",
      "400g boneless goat meat",
      "½ cup 3 Pees Crushed Tomatoes",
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
    ],
    reference: {
      name: "BellaNaija",
      url: "https://www.bellanaija.com/2025/05/asun-rice-recipe-raphiats-lifestyle/"
    }
  },
  {
    id: "moi-moi",
    title: "Nigerian Moi Moi",
    image: "images/recipe-moi-moi.webp",
    imageAlt: "Moi moi served on a platter with 3PeEs brown beans",
    meta: "75–90 mins Makes 5–6 portions",
    intro: "Nothing quite like soft, well-seasoned moi moi alongside rice—or with pap on a Saturday morning.",
    ingredients: [
      "1½ cups 3 Pees Brown Beans",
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
    imageAlt: "Golden puff-puff with 3PeEs white flour and groundnut oil",
    meta: "75–90 mins Makes about 16–20 small pieces",
    intro: "Warm puff-puff straight from the frying pan? That's a snack nobody needs convincing to try.",
    ingredients: [
      "2 cups 3 Pees White Flour",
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
    imageAlt: "Banana oat pancakes with sliced banana and a pack of 3PeEs oat flour",
    meta: "20 mins · Makes 6 small pancakes",
    intro: "Got a ripe banana and some oat flour? Breakfast is practically sorted.",
    ingredients: [
      "1 cup 3 Pees Oat Flour",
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
      "2–3 tbsp 3 Pees Pepper Relish",
      "⅓ cup 3 Pees Crushed Tomatoes",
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
    imageAlt: "Oat swallow served with soup alongside a pack of 3PeEs oat flour",
    meta: "10–15 mins · Serves 2",
    intro: "Who says swallow has to be made from garri or semolina? Here's another way to enjoy your favourite soup.",
    ingredients: [
      "1 cup 3 Pees Oat Flour",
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
  for (const p of products)
    if (purchasable(p) && Number.isInteger(raw[p.id]) && raw[p.id] > 0 && raw[p.id] <= 20)
      cart[p.id] = Math.min(p.stock, raw[p.id]);
} catch {}
function saveCart() {
  try {
    sessionStorage.removeItem("3pees-checkout-key");
  } catch {}
  try {
    localStorage.setItem("3pees-cart", JSON.stringify(cart));
  } catch {}
  updateCount();
}
const cartCount = () => Object.values(cart).reduce((a, b) => a + b, 0);
const subtotal = () =>
  products.reduce((s, p) => s + p.price * (cart[p.id] || 0), 0);
function basketQuoteMessage() {
  const lines = products
    .filter((p) => cart[p.id])
    .map((p) => `• ${p.name} (${p.size}) — ${cart[p.id]} pack(s)`);
  return [
    "Hello 3PeEs Foods, please confirm availability and send me a quote for:",
    ...lines,
    `Current listed subtotal: ${money(subtotal())}`,
    "Please confirm delivery charges and the final amount.",
  ].join("\n");
}
function updateCount() {
  document
    .querySelectorAll(".count")
    .forEach((e) => {
      e.textContent = cartCount();
      e.setAttribute("aria-label", `${cartCount()} items in basket`);
    });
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
    toast("Please contact 3 Pees Foods for availability.");
    return;
  }
  const previousQuantity = cart[id] || 0;
  cart[id] = Math.min(20, p.stock ?? 20, previousQuantity + n);
  saveCart();
  toast(p.name + " added to your basket");
  if (cart[id] > previousQuantity)
    document.dispatchEvent(new Event("store:basket-add"));
}
const icon = {
  bag: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4"><path d="M5 8h14l1 13H4L5 8Z"/><path d="M8 9V6a4 4 0 0 1 8 0v3"/></svg>',
  search:
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M3 6h18M3 12h18M3 18h18"/></svg>',
};
const brand =
  '<img class="brand-logo" src="images/threepees-logo.png" alt="3PEES — Three Pees Foods" width="1774" height="887">';
const businessContact = {
  location: "Canoe, Lagos, Nigeria",
  phone: "0902 979 6717",
  telephone: "+2349029796717",
  email: "info@3peesfoods.com.ng",
  website: "https://3peesfoods.com.ng",
};
const page = (location.pathname.split("/").pop() || "index.html").replace(
  ".html",
  "",
);
const navigation = [
  ["Shop Products", "shop.html", ["shop", "product"]],
  ["For Businesses", "business.html", ["business"]],
  ["Where to Buy", "where-to-buy.html", ["where-to-buy"]],
  ["Recipes", "recipes.html", ["recipes", "recipe"]],
  ["About Us", "about.html", ["about"]],
];
const homeAnchors = ["shop.html", "business.html", "where-to-buy.html", "#recipes", "#about"];
const nav = navigation
  .map(([label, href, pages], index) => {
    return `<a href="${page === "index" ? homeAnchors[index] : href}"${pages.includes(page) ? ' class="active" aria-current="page"' : ""}>${label}</a>`;
  })
  .join("");
const glovoUrl = "https://glovoapp.com/ng/en/lagos/";
const announcements = [
  ["Glovo", "Your pantry favourites, without the grocery run.", "Shop on Glovo", glovoUrl],
  ["Mall Availability", "On your next grocery run, look out for 3 Pees.", "Find a Store", "where-to-buy.html#find-in-stores"],
  ["B2B Orders", "You run the kitchen. We’ll handle the pastries.", "Request a Quote", "business.html#quote-form"],
];
$("header").innerHTML = `
  <div class="announcement-bar" role="region" aria-label="Store announcements">
    <button type="button" class="announcement-rotation" aria-controls="announcement-slides" aria-label="Pause announcements">
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path class="announcement-pause-icon" d="M6 3v10m4-10v10"/>
        <path class="announcement-play-icon" d="m6 3 7 5-7 5z"/>
      </svg>
    </button>
    <button type="button" class="announcement-previous" aria-controls="announcement-slides" aria-label="Previous announcement">
      Prev
    </button>
    <div class="announcement-track" id="announcement-slides">
      ${announcements.map(([label, copy, action, href]) => `
        <a class="announcement-slide" href="${href}">
          <span class="announcement-topic">${label}</span>
          <span class="announcement-copy">${copy}</span>
          <span class="announcement-link">${action}</span>
        </a>`).join("")}
    </div>
    <button type="button" class="announcement-next" aria-controls="announcement-slides" aria-label="Next announcement">
      Next
    </button>
  </div>
  <div class="wrap header ${page === "product" ? "product-header" : ""}">
    <a href="index.html" class="brand" aria-label="3PeEs Foods home">${brand}</a>
    <nav class="nav" aria-label="Main navigation">${nav}</nav>
    <div class="header-actions">
      <a class="iconbtn" href="shop.html?search=1" aria-label="Search products">${icon.search}</a>
      <a class="iconbtn basket-pill" href="cart.html" aria-label="View basket"><span class="basket-label">Basket</span><span class="count" aria-label="${cartCount()} items in basket" aria-live="polite">${cartCount()}</span></a>
      <a class="btn green" href="shop.html">Start shopping</a>
      <button class="iconbtn menu" aria-label="Open navigation" aria-expanded="false">${icon.menu}</button>
    </div>
  </div>
  <nav class="mobile-nav" aria-label="Mobile navigation">${nav}</nav>`;
const announcementBar = $(".announcement-bar");
const announcementTrack = $("#announcement-slides");
const announcementRotation = $(".announcement-rotation");
const reducedAnnouncementMotion = matchMedia("(prefers-reduced-motion: reduce)");
const announcementInterval = 6000;
let announcementsPaused = reducedAnnouncementMotion.matches;
let lastAnnouncementScroll = -Infinity;

function moveAnnouncement(direction) {
  const width = announcementTrack.clientWidth;
  if (!width) return;
  const current = Math.round(announcementTrack.scrollLeft / width);
  const next = (current + direction + announcements.length) % announcements.length;
  announcementTrack.scrollTo({
    left: next * width,
    behavior: Math.abs(next - current) > 1 ? "instant" : "auto",
  });
}
function updateAnnouncementRotation() {
  const label = announcementsPaused ? "Play announcements" : "Pause announcements";
  announcementRotation.setAttribute("aria-label", label);
  announcementRotation.title = label;
  announcementRotation.classList.toggle("is-paused", announcementsPaused);
}
$(".announcement-previous").addEventListener("click", () => moveAnnouncement(-1));
$(".announcement-next").addEventListener("click", () => moveAnnouncement(1));
announcementRotation.addEventListener("click", () => {
  announcementsPaused = !announcementsPaused;
  updateAnnouncementRotation();
});
reducedAnnouncementMotion.addEventListener("change", (event) => {
  announcementsPaused = event.matches;
  updateAnnouncementRotation();
});
announcementTrack.addEventListener("scroll", () => {
  lastAnnouncementScroll = performance.now();
}, { passive: true });
updateAnnouncementRotation();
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
    <div><a href="index.html" class="brand">${brand}</a><p>${businessContact.location}</p><p><a href="tel:${businessContact.telephone}">${businessContact.phone}</a><br><a href="mailto:${businessContact.email}">${businessContact.email}</a></p></div>
    <div><h4>Shop the range</h4><div class="footer-links"><a href="shop.html">All products</a><a href="shop.html?category=0">Rice & staples</a><a href="shop.html?category=4">Chips & snacks</a><a href="business.html">Business supply</a></div></div>
    <div><h4>3PeEs Foods</h4><div class="footer-links"><a href="about.html">Our story</a><a href="our-products.html">Explore our products</a><a href="where-to-buy.html">Where to buy</a><a href="recipes.html">Recipes & inspiration</a><a href="gallery.html">Our gallery</a><a href="contact.html">Get in touch</a></div></div>
    <div><h4>Help with your order</h4><div class="footer-links" data-admin-links><a href="track.html">Track your order</a><a href="delivery.html">Delivery & returns</a><a href="privacy.html">Privacy policy</a><a href="terms.html">Terms of use</a></div></div>
  </div>
  <div class="footer-bottom"><span>© ${new Date().getFullYear()} 3PeEs Foods</span><span>Lagos, Nigeria · NGN ₦</span></div>
</div></div>`;
$(".menu").addEventListener("click", (e) => {
  const open = $(".mobile-nav").classList.toggle("open");
  e.currentTarget.setAttribute("aria-expanded", String(open));
});
const packDetails = (p) =>
  p.casePack ? `${p.casePack} pieces · ${esc(p.size)} each` : esc(p.size);
const categoryName = (category) => categories[category] || "Frozen Pastry Supply";
const familyKey = (p) => p.family || p.id;
const productFamilies = new Map();
function indexProductFamilies() {
  productFamilies.clear();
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
const buySection = () =>
  `<div class="buy-grid">
    <article class="buy-card"><h3>Frozen Pastry Supply</h3><p>You run the kitchen. We’ll handle the pastries.</p><a href="business.html#quote-form" class="text-link">Request a Quote</a></article>
    <article class="buy-card"><h3>Glovo</h3><p>Check what’s available for delivery in your part of Lagos.</p><a href="${glovoUrl}" class="text-link">Browse Glovo in Lagos</a></article>
    <article class="buy-card"><h3>Find in Stores</h3><p>Find out where to look for 3PeEs on your next grocery run.</p><a href="${page === "where-to-buy" ? "#find-in-stores" : "where-to-buy.html#find-in-stores"}" class="text-link">Find a stockist</a></article>
  </div>`;
const recipeCard = (recipe) => {
  const href = `recipe.html?id=${encodeURIComponent(recipe.id)}`;
  return `<article class="recipe-card">
    <a href="${href}"><img src="${esc(recipe.image)}" alt="${esc(recipe.imageAlt)}" loading="lazy" decoding="async"></a>
    <div class="recipe-body">
      <span class="recipe-meta">${esc(recipe.meta)}</span>
      <h3><a href="${href}">${esc(recipe.title)}</a></h3>
      <p>${recipe.productIds.map(id => globalThis.STATIC_CATALOGUE_FALLBACK?.find(p => p.id === id)).filter(Boolean).map(p => `<a href="${productUrl(p)}">${esc(p.name)}</a>`).join(", ")}</p>
      <a href="${href}" class="text-link" aria-label="View recipe for ${esc(recipe.title)}">View recipe</a>
    </div>
  </article>`;
};
const galleryUrls = new Set();
let galleryImages = page === "gallery" ? [
  ...(globalThis.STORE_MEDIA ?? []).map((m) => ({
    url: m.url,
    title: m.alt || "A little goodness from 3PeEs",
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
const categoryPacks = [
  { images: ["parboiled-rice-2kg.png", "brown-beans-2kg.png", "white-garri-1kg.png"], note: "Jollof starts here" },
  { images: ["white-flour-2kg.webp", "white-flour-1kg.webp"], note: "Bake a little joy" },
  { images: ["crushed-tomatoes-450g.png", "pepper-relish-450g.png"], note: "Give stew a head start" },
  { images: ["groundnut-oil-1l.png", "palm-oil-500ml.png"], note: "From pan to plate" },
  { images: ["ripe-plantain-chips-200g.png"], note: "Bring the crunch" },
  { images: ["whole-dates-250g.png"], note: "Naturally sweet bites" },
  { images: ["zobo-drink-500ml.png"], note: "Sip something cool" },
];
const categoryImageSrc = (image, full = false) =>
  "images/" + (image.endsWith(".png") ? image.replace(".png", full ? ".webp" : "-tile.webp") : image);
const categoryTile = ({ images }, index) => `
  <a href="#featured-products" data-home-category="${index}" aria-label="Explore ${esc(categories[index])} products and details">
    <span class="category-shot">
      ${images.map((image) => `<img class="category-pack" src="${categoryImageSrc(image)}" alt="" loading="lazy" decoding="async">`).join("")}
    </span>
  </a>`;
const categoryFeatureIds = [
  "parboiled-rice-2kg", "white-flour-2kg", "crushed-tomatoes-450g",
  "groundnuts-oil-1l", "ripe-plantain-chips-200g", "whole-dates-250g",
  "zobo-drink-500ml",
];
function openCategoryDialog(index) {
  const p = products.find((item) => item.id === categoryFeatureIds[index])
    || products.find((item) => item.category === index);
  if (!p) return;
  let dialog = $("#category-dialog");
  if (!dialog) {
    dialog = document.createElement("dialog");
    dialog.id = "category-dialog";
    dialog.className = "category-dialog";
    dialog.addEventListener("click", (event) => {
      if (event.target === dialog) dialog.close();
    });
    document.body.append(dialog);
  }
  const variants = variantsFor(p);
  const images = (index === 1 ? categoryPacks[index].images : categoryPacks[index].images.slice(0, 1))
    .map((image) => categoryImageSrc(image, true));
  dialog.innerHTML = `<div class="category-dialog-layout">
    <div class="category-dialog-visual">${images.map((src, i) => `<img src="${src}" alt="${esc(index === 1 ? `3 Pees White Flour ${i === 0 ? "2 kg" : "1 kg"} pack` : `${categories[index]} product pack`)}" loading="eager">`).join("")}</div>
    <div class="category-dialog-copy">
      <button type="button" class="category-dialog-close" aria-label="Close product details">×</button>
      <div class="eyebrow">${esc(categories[index])} · Featured product</div>
      <h2 id="category-dialog-title">${esc(p.name)}</h2>
      <p>${esc(p.lead || p.desc || "Explore this part of the 3 Pees range.")}</p>
      <dl class="category-dialog-facts">
        <div><dt>Available pack sizes</dt><dd>${variants.map((item) => esc(item.size)).join(" · ")}</dd></div>
        <div><dt>Storage</dt><dd>${esc(p.storage || "Follow the storage guidance on the pack.")}</dd></div>
        <div><dt>Nutritional value</dt><dd>Verified per-serving and per-100g values are not available here yet. Check the nutrition panel on the pack or contact us for confirmed information.</dd></div>
      </dl>
      <div class="category-dialog-actions"><a class="btn" href="${productUrl(p)}">View product</a><a class="btn outline" href="shop.html?category=${index}">Shop ${esc(categories[index])}</a></div>
    </div>
  </div>`;
  dialog.setAttribute("aria-labelledby", "category-dialog-title");
  dialog.querySelector(".category-dialog-close").addEventListener("click", () => dialog.close());
  dialog.showModal();
}
const featuredProducts = () => {
  return [...productFamilies.values()]
    .filter((variants) => variants[0].category < categories.length)
    .reverse()
    .map((variants) => variants
      .filter((p) => p.created_at && !p.catalogueOnly)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))[0] || variants[0])
    .sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""))
    .slice(0, 4);
};

function home() {
  const featured = featuredProducts();
  return `<section class="wrap section category-section packshot-section" id="products" aria-labelledby="category-heading">
    <div class="eyebrow">Shop by Category</div>
    <h2 id="category-heading">What’s on your list?</h2>
    <div class="category-grid category-grid--packshots">${categoryPacks.map(categoryTile).join("")}</div>
  </section>
  <section class="featured-section" id="featured-products" aria-labelledby="featured-heading"><div class="wrap section">
    <div class="section-head"><h2 id="featured-heading">Featured Products</h2><a class="text-link" href="shop.html">View All Products</a></div>
    ${catalogueStatusNote()}
    <div class="products">${featured.map(card).join("")}</div>
  </div></section>

  <section class="store-business" id="business" aria-labelledby="business-heading"><div class="wrap section">
    <div class="store-business-grid">
      <img src="images/frozen-pastry-hero.webp" alt="Frozen meat pies, samosas and spring rolls ready for a busy kitchen" loading="lazy">
      <div class="store-business-copy">
        <div class="eyebrow">Frozen Pastry Supply</div>
        <h2 id="business-heading">Less prep. More serving.</h2>
        <p>Frozen pies, samosas and spring rolls for bakeries, restaurants and more.</p>
        <ul>${frozenPastryRange.map(p => `<li><a href="product.html?id=${p.id}">${esc(p.name)}</a> · ${p.weight} · ${p.pack} · ${money(p.price)} per full pack</li>`).join("")}</ul>
        <a href="business.html#quote-form" class="btn">Request a Quote</a>
      </div>
    </div>
  </div></section>

  <section class="home-channels" id="where-to-buy" aria-labelledby="channels-heading"><div class="wrap section">
    <div class="section-head"><h2 id="channels-heading">Where to Buy</h2></div>
    ${buySection()}
  </div></section>
  <section class="wrap section" id="recipes"><div class="section-head"><h2>Recipes &amp; Food Inspiration</h2><a href="recipes.html" class="text-link">All recipes</a></div><div class="recipes">${recipeData.map(recipeCard).join("")}</div></section>
  <section class="wrap section" id="about"><div class="story-strip"><img src="images/chef.jpg" alt="Preparing everyday ingredients in the kitchen" loading="lazy"><div><h2>Our Story</h2><p>We’re a Nigerian food-processing company bringing everyday pantry essentials, cooking ingredients, snacks and drinks to households, while supplying frozen pastries to businesses that need to keep their kitchens moving.</p><a href="about.html" class="text-link">Meet 3PeEs</a></div></div></section>`;
}

function gallery() {
  return (
    intro(
      "The 3PeEs gallery",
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
  shop: ["shop-hero.mp4", "parboiled-rice-2kg.webp"],
  recipes: ["recipes-hero.mp4?v=2", "recipe-party-jollof.webp"],
  "where-to-buy": ["where-to-buy-hero.mp4", "ripe-plantain-chips-200g.webp"],
  about: ["about-hero.mp4", "about-asun-rice.png"],
};
function intro(kicker, title, desc = "") {
  const copy = `<div class="page-intro"><div class="breadcrumbs"><a href="index.html">Home</a><span aria-hidden="true">/</span>${esc(title)}</div><div class="eyebrow">${esc(kicker)}</div><h1 id="page-heading">${esc(title)}</h1>${desc ? `<p>${esc(desc)}</p>` : ""}</div>`;
  const film = pageHeroVideos[page];
  if (film) return `<section class="page-hero page-hero--video" aria-labelledby="page-heading">
    <img class="page-hero-poster" src="images/${film[1]}" alt="" aria-hidden="true" fetchpriority="high">
    <video class="page-hero-video" data-page-hero-video autoplay muted loop playsinline preload="metadata" poster="images/${film[1]}" aria-hidden="true"><source src="images/${film[0]}" type="video/mp4"></video>
    <div class="page-hero-shade" aria-hidden="true"></div>
    <div class="wrap page-hero-inner">${copy}</div>
  </section>`;
  return `<section class="page-hero${page === "contact" ? " page-hero--contact" : ""}" aria-labelledby="page-heading"><div class="wrap page-hero-inner">${copy}${pageHeroArt()}</div></section>`;
}
function catalogueStatusNote() {
  return "";
}
function setupPastryVideo() {
  const video = document.querySelector("[data-pastry-video]");
  const toggle = document.querySelector("[data-video-toggle]");
  if (!video) return;
  const visual = video.closest(".pastry-hero-visual");
  const source = video.querySelector("source[data-src]");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  const update = () => {
    const playing = !video.paused && !video.ended;
    visual?.classList.toggle("is-playing", playing);
    if (toggle) {
      toggle.textContent = playing ? "Pause animation" : "Play animation";
      toggle.setAttribute("aria-label", playing ? "Pause pastry animation" : "Play pastry animation");
      toggle.setAttribute("aria-pressed", String(playing));
    }
  };
  const play = () => {
    if (reducedMotion.matches) return update();
    if (source && !source.src) {
      source.src = source.dataset.src;
      video.load();
    }
    const attempt = video.play();
    attempt?.catch?.(update);
    update();
  };
  toggle?.addEventListener("click", () => {
    if (video.paused) play();
    else {
      video.pause();
    }
    update();
  });
  ["play", "playing", "pause", "ended", "error"].forEach((eventName) =>
    video.addEventListener(eventName, update),
  );
  reducedMotion.addEventListener?.("change", (event) => {
    if (event.matches) video.pause();
    else play();
  });
  update();
  play();
}
function shop() {
  return `<div class="shop-catalogue">
    ${intro("Shop 3PeEs", "What’s on your list?", "Browse our pantry staples, cooking ingredients, snacks and drinks.")}
    <section class="wrap section no-margin" aria-label="Retail catalogue">
      ${catalogueStatusNote()}
      <div class="catalogue-tools">
        <input id="search" type="search" aria-label="Search products" placeholder="Search products…" maxlength="100">
        <select id="sort" aria-label="Sort products"><option value="featured">Sort: Featured</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option><option value="name">Name: A–Z</option></select>
      </div>
      <div class="chips" role="group" aria-label="Filter by category">
        <button type="button" class="chip" data-category="all">All Products</button>
        ${categories.map((c, i) => `<button type="button" class="chip" data-category="${i}">${c}</button>`).join("")}
      </div>
      <div id="results-count" class="results-line" role="status"></div>
      <div id="catalogue"></div>
      <aside class="catalogue-business"><div><h2>Less prep. More serving.</h2><p>Stock your kitchen with frozen pies, samosas and spring rolls by the pack.</p></div><a class="btn" href="business.html">Shop Frozen Pastries</a></aside>
    </section>
  </div>`;
}
let selectedCategory =
  new URLSearchParams(location.search).get("category") || "all";
function renderProducts() {
  const q = $("#search").value.toLowerCase().trim();
  const list = [...productFamilies.values()].map((family) => family[0]).filter(
    (p) =>
      p.category < categories.length &&
      (selectedCategory === "all" || p.category === Number(selectedCategory)) &&
      `${p.name} ${categoryName(p.category)} ${variantsFor(p).map((v) => v.size).join(" ")}`
        .toLowerCase()
        .includes(q),
  );
  const sort = $("#sort").value;
  const lowestPrice = (p) => Math.min(...variantsFor(p).map((v) => v.price));
  if (sort === "low") list.sort((a, b) => lowestPrice(a) - lowestPrice(b));
  if (sort === "high") list.sort((a, b) => lowestPrice(b) - lowestPrice(a));
  if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name));
  $("#results-count").textContent =
    `${list.length} product${list.length === 1 ? "" : "s"} · Prices in NGN`;
  $("#catalogue").innerHTML = !products.length
    ? '<div class="empty"><h3>' +
      (globalThis.STORE_LOAD_ERROR
        ? "Our shop is taking a moment."
        : "Something good is on its way.") +
      "</h3><p>" +
      (globalThis.STORE_LOAD_ERROR
        ? "We could not load the catalogue. Please refresh in a moment."
        : "The store is preparing its products. Please check back soon.") +
      "</p></div>"
    : list.length
      ? sort === "featured" || selectedCategory !== "all"
        ? categories.map((name, category) => {
            const matches = list.filter((p) => p.category === category);
            return matches.length ? `<section class="catalogue-group" aria-labelledby="cat-${category}"><h2 id="cat-${category}">${name}</h2><div class="products">${matches.map(card).join("")}</div></section>` : "";
          }).join("")
        : `<div class="products">${list.map(card).join("")}</div>`
      : '<div class="empty"><h3>No products found.</h3><p>Try another search or explore all products.</p><button class="btn outline" id="reset-search">Clear filters</button></div>';
  document.querySelectorAll("[data-category]").forEach((b) => {
    b.classList.toggle("active", b.dataset.category === selectedCategory);
    b.setAttribute(
      "aria-pressed",
      String(b.dataset.category === selectedCategory),
    );
  });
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
  const id = new URLSearchParams(location.search).get("id");
  return products.find((p) => p.id === id) ||
    products.find((p) => p.id === oldProductLinks[id]);
}
function product() {
  const p = currentProduct();
  if (!p)
    return (
      intro("Our pantry", "Product not found.") +
      '<div class="wrap section"><a class="btn" href="shop.html">Back to shop</a></div>'
    );
  document.title = p.name + " | 3PeEs Foods";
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
  const sizeOptions =
    variants.length > 1
      ? `<div class="product-size-picker"><span>Choose your size</span><div>${variants
          .map(
            (x) =>
              `<a class="size-option ${x.id === p.id ? "active" : ""}" href="${productUrl(x)}"${x.id === p.id ? ' aria-current="page"' : ""}><b>${esc(x.size)}</b> <span>${money(x.price)}</span></a>`,
          )
          .join("")}</div></div>`
      : "";
  const quantityLabel = frozen ? "How many packs?" : "Quantity";
  const availability = p.catalogueOnly
    ? "Contact us to check when this pack can be ordered online."
    : "This pack is currently out of stock.";
  return `<div class="wrap product-breadcrumb"><div class="breadcrumbs"><a href="shop.html">Shop Products</a> / <a href="${categoryHref}">${categoryName(p.category)}</a> / ${esc(p.name)}</div></div>
    <section class="wrap detail retail-detail brief-detail">
      <div class="product-gallery">
        <div class="product-photo-stage"><img class="detail-photo" src="${imageSrc(picture)}" alt="${picture.image ? esc(picture.name + ' packaging') : ''}" fetchpriority="high"></div>
        ${picture.id !== p.id ? `<p class="pack-photo-caption">Photo shows the ${esc(picture.size)} pack.</p>` : !picture.image ? '<p class="pack-photo-caption">Product photograph unavailable.</p>' : ""}
      </div>
      <div>
        <div class="eyebrow">${categoryName(p.category)}</div>
        <h1>3 Pees ${esc(p.name)}</h1>
        <p>${esc(p.lead || p.desc || "")}</p>
        <div class="product-price"><div><small>${frozen ? "Price per full pack" : "Price"}</small><strong>${p.price > 0 ? money(p.price) : "Enquire for price"}</strong></div></div>
        ${sizeOptions || `<div class="product-pack"><span>Pack size</span><strong>${packDetails(p)}</strong></div>`}
        ${frozen ? '<p class="product-order-note">Sold in full packs.</p>' : ""}
        <div class="purchase ${canPurchase ? "" : "pending-purchase"}">
          ${`<div class="quantity-picker"><span class="quantity-label">${quantityLabel}</span><div class="quantity"><button type="button" data-detail-qty="-1" aria-label="Decrease quantity"${canPurchase ? "" : " disabled"}>−</button><span id="detail-quantity" data-max="${Math.min(20, p.stock)}">1</span><button type="button" data-detail-qty="1" aria-label="Increase quantity"${canPurchase ? "" : " disabled"}>+</button></div></div>`}
          <button class="btn add-to-basket" type="button" id="detail-add" data-id="${esc(p.id)}"${canPurchase ? "" : " disabled"}>${icon.bag} Add to Basket</button>
          <p class="${canPurchase ? 'secure-payment-note' : 'pending-note'}">${canPurchase ? (onlinePayment ? "Pay securely with Paystack at checkout." : "Send your order request from the basket.") : availability}</p>
        </div>
        <div class="detail-outlets"><span>Other ways to shop</span>
          ${frozen ? '<a href="business.html#quote-form" class="text-link">Request a Quote</a>' : `<a href="${glovoUrl}" class="text-link">Shop on Glovo</a><a href="where-to-buy.html#find-in-stores" class="text-link">Find in Stores</a>`}
          <a href="contact.html?topic=product" class="text-link">Ask about this product</a>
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
      ${p.uses?.length || recipes.length ? `<aside class="brief-uses"><h2>${esc(p.usesTitle || "From the recipe book")}</h2>
        ${p.uses?.length ? `<ul>${p.uses.map((use) => `<li>${esc(use)}</li>`).join("")}</ul>` : ""}
      ${recipes.map((r) => `<a class="text-link" href="recipe.html?id=${encodeURIComponent(r.id)}">${esc(r.title)}</a>`).join("")}
      ${!recipes.length ? '<a class="text-link" href="recipes.html">Explore Recipes</a>' : ""}
      </aside>` : ""}
    </section>
    ${related.length ? `<section class="wrap section brief-related"><div class="section-head"><h2>Complete your shopping list</h2><a class="text-link" href="shop.html">Explore More Products</a></div><div class="products">${related.map(card).join("")}</div></section>` : ""}`;
}
function basket() {
  return (
    intro(
      "Your basket",
      "A little basket of goodness.",
      "Review your products and add delivery details at checkout.",
    ) + `<section class="wrap cart-layout" id="cart-content"></section>`
  );
}
function renderCart() {
  if (!cartCount()) {
    $("#cart-content").innerHTML =
      '<div class="empty full"><h2>Your pantry adventure starts here.</h2><p>Your basket is empty. Let’s find you something good.</p><a href="shop.html" class="btn">Explore the shop</a></div>';
    return;
  }
  $("#cart-content").innerHTML = `<div>${products
    .filter((p) => cart[p.id])
    .map(
      (p) =>
        `<article class="cart-item"><a href="product.html?id=${p.id}"><img src="${imageSrc(p)}" alt="${esc(p.name)}"></a><div><h3><a href="product.html?id=${p.id}">${esc(p.name)}</a></h3><p>${esc(p.size)} · ${money(p.price)}</p><button class="remove" data-remove="${p.id}">Remove</button></div><div class="item-end"><div class="quantity"><button data-qty="${p.id}" data-delta="-1" aria-label="Decrease ${esc(p.name)} quantity">−</button><span>${cart[p.id]}</span><button data-qty="${p.id}" data-delta="1" aria-label="Increase ${esc(p.name)} quantity">+</button></div><p>${money(p.price * cart[p.id])}</p></div></article>`,
    )
    .join(
      "",
    )}<div style="margin-top:25px"><a href="shop.html" class="text-link">Keep exploring</a></div></div><aside class="summary-box"><h3>Your order subtotal</h3><div class="summary-row"><span>Subtotal (${cartCount()} items)</span><span>${money(subtotal())}</span></div><div class="summary-row"><span>Delivery</span><span>To be confirmed</span></div><div class="summary-row total"><span>Subtotal</span><span>${money(subtotal())}</span></div><a class="btn" href="checkout.html">Review checkout</a><p style="font-size:.875rem;margin-top:20px">An order request reserves available stock. Delivery charges are confirmed by the store. No online payment is taken.</p></aside>`;
}
function readPendingPaymentOrder() {
  try {
    return JSON.parse(sessionStorage.getItem("3pees-pending-paystack-order") || "null");
  } catch {
    return null;
  }
}
async function startPaystack(orderId) {
  const response = await fetch("/api/payments/paystack/initialize", {
    method: "POST",
    credentials: "same-origin",
    headers: {
      "Content-Type": "application/json",
      "X-3pees-Request": "1",
    },
    body: JSON.stringify({ id: orderId }),
  });
  const result = await response.json();
  if (!response.ok)
    throw Error(result.error || "Paystack could not start the payment.");
  if (result.paid) return result;
  if (!window.PaystackPop) throw Error("The payment window could not load. Refresh checkout to retry your saved order.");
  const verify = () => location.assign("checkout.html?" + new URLSearchParams({payment: "paystack", reference: result.reference}));
  new window.PaystackPop().newTransaction({
      key: result.public_key, email: result.email, amount: result.amount,
      currency: result.currency, reference: result.reference,
      onSuccess: verify,
      onCancel: verify,
      onError: verify,
    });
  return { popupOpened: true };
}
function completePaystackPurchase(orderId, status) {
  const pending = readPendingPaymentOrder();
  cart = {};
  saveCart();
  try {
    sessionStorage.removeItem("3pees-pending-paystack-order");
  } catch {}
  const trackingHref =
    pending?.id === orderId && pending.token
      ? "track.html#" +
        new URLSearchParams({ id: pending.id, key: pending.token }).toString()
      : "track.html?order=" + encodeURIComponent(orderId);
  status.innerHTML =
    '<div class="eyebrow">Payment confirmed</div><h3>Thank you. Your purchase is complete.</h3><p>Order reference: <b>' +
    esc(orderId) +
    '</b></p><a class="btn" href="' +
    esc(trackingHref) +
    '">Track your order</a>';
}
async function verifyPaystackReturn() {
  const status = $("#payment-result"),
    params = new URLSearchParams(location.search),
    reference = params.get("reference") || params.get("trxref");
  if (!status) return;
  if (!reference) {
    const pending = readPendingPaymentOrder();
    status.innerHTML =
      '<div class="eyebrow">Payment not confirmed</div><p>No payment reference was returned.</p>' +
      (pending?.id
        ? '<button class="btn" type="button" data-retry-paystack="' +
          esc(pending.id) +
          '">Retry payment</button>'
        : '<a class="btn" href="cart.html">Return to basket</a>');
    return;
  }
  status.textContent = "Checking your payment with Paystack…";
  try {
    const response = await fetch(
      "/api/payments/paystack/verify?" +
        new URLSearchParams({ reference }).toString(),
      { credentials: "same-origin" },
    );
    const result = await response.json();
    if (!response.ok)
      throw Error(result.error || "We could not verify the payment yet.");
    if (!result.paid) {
      status.innerHTML =
        '<div class="eyebrow">Payment not completed</div><h3>Your order is still saved.</h3><p>Retry Paystack checkout or return to your basket.</p><button class="btn" type="button" data-retry-paystack="' +
        esc(result.order_id) +
        '">Retry payment</button> <a class="text-link" href="cart.html">View basket</a>';
      return;
    }
    const pending = readPendingPaymentOrder();
    cart = {};
    saveCart();
    try {
      sessionStorage.removeItem("3pees-pending-paystack-order");
    } catch {}
    const trackingHref =
      pending?.id === result.order_id && pending.token
        ? "track.html#" +
          new URLSearchParams({
            id: pending.id,
            key: pending.token,
          }).toString()
        : "track.html?order=" + encodeURIComponent(result.order_id);
    status.innerHTML =
      '<div class="eyebrow">Payment confirmed</div><h3>Thank you. Your purchase is complete.</h3><p>Order reference: <b>' +
      esc(result.order_id) +
      '</b></p><a class="btn" href="' +
      esc(trackingHref) +
      '">Track your order</a>';
  } catch (error) {
    const pending = readPendingPaymentOrder();
    status.innerHTML =
      '<div class="eyebrow">Payment check</div><h3>We could not confirm the payment yet.</h3><p>' +
      esc(error.message) +
      '</p><button class="btn" type="button" data-verify-paystack="' +
      esc(reference) +
      '">Retry verification</button>' +
      (pending?.id
        ? ' <button class="btn outline" type="button" data-retry-paystack="' +
          esc(pending.id) +
          '">Retry payment</button>'
        : "");
  }
}
function checkout() {
  if (new URLSearchParams(location.search).get("payment") === "paystack")
    return (
      intro(
        "Secure checkout",
        "Checking your payment.",
        "Paystack is confirming the payment status for your order.",
      ) +
      '<section class="wrap section"><div id="payment-result" class="form-card" role="status">Checking your payment…</div></section>'
    );
  return (
    intro(
      "Secure checkout",
      "Nearly at your table.",
      onlinePayment
        ? "Pay your product subtotal securely with Paystack. Delivery charges are confirmed separately."
        : "Send your order request. The store will confirm payment and delivery.",
    ) +
    `<section class="wrap cart-layout">${
      cartCount()
        ? `<form class="form-card" id="checkout-form"><h3>Delivery details</h3><div class="form-grid"><label>Full name<input name="name" required maxlength="100" autocomplete="name"></label><label>Email address<input type="email" name="email" required maxlength="254" autocomplete="email"></label><label>Phone number<input type="tel" name="phone" required pattern="[+0-9 ()-]{7,20}" maxlength="20" autocomplete="tel"></label><label>Delivery area<select name="area" required><option value="">Select a Lagos area</option><option>Ikeja</option><option>Lekki</option><option>Victoria Island</option><option>Yaba</option><option>Surulere</option><option>Other Lagos area</option></select></label><label class="full">Street address<input name="address" required maxlength="250" autocomplete="street-address"></label><label class="full">Delivery notes (optional)<textarea name="notes" maxlength="500"></textarea></label></div><label class="order-consent"><input type="checkbox" required><span>I understand this is an unpaid order request. Delivery charges and fulfilment arrangements will be confirmed by the store. I agree to the <a href="privacy.html" class="text-link">privacy policy</a>.</span></label><p class="form-note">Your details are sent securely to the store to manage this order. Do not enter card details.</p><button class="btn" type="submit">Submit order request</button><div id="checkout-status" role="status"></div></form><aside class="summary-box"><h3>Your basket</h3>${products
            .filter((p) => cart[p.id])
            .map(
              (p) =>
                `<div class="summary-row"><span>${esc(p.name)} × ${cart[p.id]}</span><span>${money(p.price * cart[p.id])}</span></div>`,
            )
            .join(
              "",
            )}<div class="summary-row total"><span>Subtotal</span><span>${money(subtotal())}</span></div><p style="font-size:.875rem">The store will confirm delivery charges and any other applicable charges before payment.</p><a href="cart.html" class="text-link" style="display:inline-block;margin-top:25px">Edit basket</a></aside>`
        : '<div class="empty full"><h2>Your basket is empty.</h2><p>Add your favourites to place an order request.</p><a class="btn" href="shop.html">Shop products</a></div>'
    }</section>`
  );
}

const pastryOptions = [
  "Frozen Meat Pie",
  "Frozen Chicken Pie",
  "Frozen Fish Pie",
  "Frozen Beef Samosa",
  "Frozen Vegetable Spring Roll",
];
const frozenPastryRange = [
  { id: "frozen-meat-pie-150g", name: "Frozen Meat Pie", weight: "150 g", pack: "40 pieces per pack", price: 21500, image: "images/frozen-meat-pie-150g.webp", desc: "A familiar bakery favourite, ready for your kitchen." },
  { id: "frozen-chicken-pie-150g", name: "Frozen Chicken Pie", weight: "150 g", pack: "40 pieces per pack", price: 21500, image: "images/frozen-chicken-pie-150g.webp", desc: "A savoury chicken pie that helps keep service moving." },
  { id: "frozen-fish-pie-150g", name: "Frozen Fish Pie", weight: "150 g", pack: "40 pieces per pack", price: 21500, image: "images/frozen-fish-pie-150g.webp", desc: "A fish pie option for cafés, caterers and busy kitchens." },
  { id: "frozen-beef-samosa-40g", name: "Frozen Beef Samosa", weight: "40 g", pack: "100 pieces per pack", price: 26875, image: "images/frozen-beef-samosa-40g.webp", desc: "Crisp, savoury small bites without the folding prep." },
  { id: "frozen-vegetable-spring-roll-50g", name: "Frozen Vegetable Spring Roll", weight: "50 g", pack: "100 pieces per pack", price: 26875, image: "images/frozen-vegetable-spring-roll-50g.webp", desc: "A convenient vegetable option for menus and events." },
];
const quoteRow = () => `<div class="quote-row"><label>Choose a product<select name="Product">${pastryOptions.map((name) => `<option>${name}</option>`).join("")}</select></label><label>Quantity (packs)<input name="Quantity" type="number" min="1" max="100000" value="1" required></label></div>`;

function contactDetails() {
  const { location, phone, telephone, email, website } = businessContact;
  return `<div class="contact-options">
    <div><h3>Location</h3><p>${location}</p></div>
    <div><h3>Phone</h3><p><a class="text-link" href="tel:${telephone}">${phone}</a></p></div>
    <div><h3>Email</h3><p><a class="text-link" href="mailto:${email}">${email}</a></p></div>
    <div><h3>Website</h3><p><a class="text-link" href="${website}">3peesfoods.com.ng</a></p></div>
  </div>`;
}

function quoteForm() {
  return `<form class="form-card" id="quote-form">
    <h3>Request a Quote</h3><p>Choose the products and number of packs your business needs.</p>
    <div id="quote-products">${quoteRow()}</div><button type="button" class="btn outline quote-add" id="quote-add">＋ Add Product</button>
    <div class="form-grid">
      <label>Business name<input name="Business name" required maxlength="120" autocomplete="organization"></label>
      <label>Delivery location<input name="Delivery location" required maxlength="120" placeholder="e.g. Ikeja, Lagos"></label>
      <fieldset class="full quote-frequency"><legend>Supply frequency</legend><label><input type="radio" name="Supply frequency" value="One-time" checked> One-time supply</label><label><input type="radio" name="Supply frequency" value="Weekly"> Weekly supply</label><label><input type="radio" name="Supply frequency" value="Other"> Other</label></fieldset>
      <label>Contact name<input name="Contact name" required maxlength="100" autocomplete="name"></label>
      <label>Email<input name="Email" type="email" required maxlength="254" autocomplete="email"></label>
      <label>Phone<input name="Phone" type="tel" required maxlength="20" autocomplete="tel"></label>
      <label class="full">Notes<textarea name="Notes" maxlength="1500"></textarea></label>
    </div>
    <p class="form-note"></p>
    <button class="btn" type="submit">Continue in WhatsApp</button><div id="quote-status" role="status"></div>
    <p><a class="text-link" href="mailto:${businessContact.email}?subject=Frozen%20pastry%20quote">Email us for a quote</a></p>
  </form>`;
}
function business() {
  const pastryCard = (pastry) => {
    const liveProduct = products.find((product) => product.id === pastry.id);
    const price = liveProduct?.price > 0 ? liveProduct.price : pastry.price;
    return `<article class="pastry-range-card" data-pastry-id="${esc(pastry.id)}">
      <a class="pastry-range-photo" href="#quote-form" data-quote-product="${esc(pastry.name)}" aria-label="Request ${esc(pastry.name)} in a quote"><img src="${esc(pastry.image)}" alt="${esc(pastry.name)} packaging" loading="lazy" decoding="async"></a>
      <div class="pastry-range-copy"><div class="eyebrow">Frozen pastry supply</div><h3>${esc(pastry.name)}</h3><p>${esc(pastry.desc)}</p>
        <ul class="pastry-pack-facts"><li>${esc(pastry.weight)} per piece</li><li>${esc(pastry.pack)}</li></ul>
        <div class="pastry-range-price"><strong>${money(price)}</strong><span>per full pack</span></div>
        <a class="text-link" href="#quote-form" data-quote-product="${esc(pastry.name)}">Add to a quote</a>
      </div>
    </article>`;
  };
  return `<section class="pastry-hero pastry-hero--wide" aria-labelledby="pastry-heading">
    <div class="pastry-hero-copy"><div class="eyebrow">Frozen Pastry Supply</div>
      <h1 id="pastry-heading">Less prep.<br><em>More serving.</em></h1>
      <p>Frozen pies, samosas and spring rolls for bakeries, restaurants, caterers and busy kitchens.</p>
      <div class="hero-buttons"><a class="btn" href="#frozen-range">Explore the range</a><a class="btn outline" href="#quote-form">Request a quote</a></div>
      <p class="pastry-hero-note">Prepared and stocked frozen. Order by the full pack.</p>
    </div>
    <div class="pastry-hero-visual">
      <img class="pastry-hero-poster" src="images/frozen-pastry-hero.webp" alt="" aria-hidden="true" fetchpriority="high">
      <video class="pastry-hero-video" data-pastry-video muted loop playsinline preload="none" poster="images/frozen-pastry-hero.webp" aria-hidden="true"><source data-src="images/frozen-pastry-hero.mp4" type="video/mp4"></video>
      <button type="button" class="pastry-video-toggle" data-video-toggle aria-pressed="false" aria-label="Play pastry animation">Play animation</button>
      <span class="pastry-video-caption">Meat pies · samosas · spring rolls</span>
    </div>
  </section>
  <section class="wrap section pastry-range-section" id="frozen-range" aria-labelledby="frozen-range-heading">
    <div class="section-head"><div><div class="eyebrow">A little less prep</div><h2 id="frozen-range-heading">Your pastry line-up.</h2><p>Choose full packs for your bakery, restaurant, catering team or event kitchen.</p></div><a class="text-link" href="#quote-form">Build a quote</a></div>
    <div class="pastry-range-grid">${frozenPastryRange.map(pastryCard).join("")}</div>
    <p class="pastry-range-note">Keep frozen until ready to prepare. Cook thoroughly and follow the storage and preparation directions on each pack. Delivery and supply schedule are confirmed with your quote.</p>
  </section>
  <section class="pastry-quote-section section" aria-label="Request a frozen pastry supply quote"><div class="wrap pastry-quote-grid">
    <div class="pastry-quote-copy"><div class="eyebrow">For the customers you serve</div><h2>Tell us what your kitchen needs.</h2><p>Share your preferred products, pack counts, location and supply schedule. We’ll help put together a quote for your business.</p><div class="pastry-quote-points"><span>One-time orders</span><span>Weekly supply</span><span>Mixed pastry packs</span></div><p class="pastry-contact-line"><a href="tel:${businessContact.telephone}">${businessContact.phone}</a><span>·</span><a href="mailto:${businessContact.email}">${businessContact.email}</a></p></div>
    ${quoteForm()}
  </div></section>`;
}
function contact() {
  const topic = new URLSearchParams(location.search).get("topic");
  return (
    intro(
      "3 Pees Foods",
      "Get in Touch",
      "Whether you’re shopping for your home, ordering frozen pastries for your business or simply want to learn more about our products, we’re here to help.",
    ) +
    `<section class="wrap content-grid">
      <div><h2>Contact details</h2>${contactDetails()}</div>
      <form class="form-card" id="contact-form">
        <h3>${topic === "review" ? "Share your experience" : "What can we help with?"}</h3>
        <div class="form-grid">
          <label>Your name<input name="name" required maxlength="100" autocomplete="name"></label>
          <label>Email address<input name="email" type="email" required maxlength="254" autocomplete="email"></label>
          <label class="full">Topic<select name="topic">
            <option>Product question</option>
            <option${topic === "stockists" ? " selected" : ""}>Find a stockist</option>
            <option>Business supply</option>
            <option${topic === "review" ? " selected" : ""}>Customer review</option>
            <option>Something else</option>
          </select></label>
          <label class="full">Your message<textarea name="message" required maxlength="2000"></textarea></label>
        </div>
        <p class="form-note"></p>
        <button class="btn" type="submit">Continue in WhatsApp</button>
        <div id="contact-status" role="status"></div>
      </form>
    </section>`
  );
}
function about() {
  return (
    intro(
      "About 3 Pees Foods",
      "Good food should be the easy part.",
      "For the meals you make. For the customers you serve.",
    ) +
    `<section class="wrap section no-margin" aria-labelledby="our-story"><div class="story-strip">
      <img src="images/about-asun-rice.png" alt="Asun rice served with 3 Pees rice, crushed tomatoes and groundnut oil">
      <div>
        <h2 id="our-story">Our Story</h2>
        <p>Every kitchen has its own demands.</p>
<p>At home, there’s the question of what to cook, what ingredients to buy and how to get a good meal on the table.</p>
<p>For a bakery or restaurant, there’s another challenge: keeping up with orders while making sure customers get the quality they expect.</p>
<p>Either way, the food you buy should make things easier, not harder.</p>
<p>That’s where 3 Pees Foods comes in.</p>
<p>We’re a Nigerian food-processing company bringing everyday pantry essentials, cooking ingredients, snacks and drinks to households, while supplying frozen pastries to businesses that need to keep their kitchens moving.</p>
<p>From the rice you cook for Sunday lunch to the meat pies a bakery serves its customers, we understand that the little things matter.</p>
<p>The quality of your ingredients. The consistency of what you’re serving. And knowing you can get what you need without unnecessary stress.</p>
<p>That’s what we’re committed to delivering.</p>
<p>Because good food isn’t just about what ends up on the plate. It’s also about making everything that comes before it a little easier.</p>
      </div>
    </div></section>
    <section class="wrap section about-image-row" aria-label="3 Pees foods and ingredients">
      <img src="images/about-puff-puff.png" alt="Fresh puff puff made with 3 Pees white flour and groundnut oil" loading="lazy" decoding="async">
      <img src="images/about-brown-beans.png" alt="2 kilogram pack of 3 Pees Brown Beans" loading="lazy" decoding="async">
      <img src="images/about-plantain-chips.png" alt="Jar of 3 Pees ripe plantain chips" loading="lazy" decoding="async">
    </section>
    <section class="values-section"><div class="wrap content-grid">
      <div><h2>Our Mission</h2><p>At 3 Pees Foods, Our mission is to deliver exceptional food processing and pastry solutions that prioritize quality, innovation, and sustainability. We aim to delight customers with products that combine culinary excellence and eco-conscious practices, enhancing lives and protecting the environment.</p></div>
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
    "The store confirms delivery coverage and charges separately. When online payment is available, Paystack handles payment for the product subtotal. An unpaid order request reserves available stock while the store confirms payment and delivery.",
    "Perishable and frozen products",
    "Storage instructions, cold-chain requirements, use-by dates and handling guidance must be confirmed by the business before purchase.",
    "Returns & support",
    "If an item arrives damaged or incorrect, contact 3 Pees Foods on 0902 979 6717 or info@3peesfoods.com.ng with your order reference before returning it.",
  ],
  privacy: [
    "Privacy policy",
    "Your order and your privacy.",
    "Your basket stores product IDs and quantities in your browser. When you place an order, the store securely stores your name, email, phone, delivery address, items and order history to manage fulfilment. Paystack processes payment details; this website does not store them. Quote and contact messages open in WhatsApp and are sent only when you choose to send them.",
    "Images & fonts",
    "Google Fonts loads the website typography. Food photographs are served with the site; the original imagery comes from the supplied reference and Unsplash. No analytics or advertising trackers have been added.",
    "Order tracking and retention",
    "The private tracking link shows status, totals and courier references without exposing your address, phone or email. Keep that link private. Store-managed customer records are retained for fulfilment and record-keeping; contact the business about access or correction requests. Business contact details and a formal retention schedule require confirmation.",
  ],
  terms: [
    "Terms of use",
    "Order requests.",
    "Published products are managed by the store. Placing an order creates an order record and reserves available stock. Paystack processes payment for the product subtotal; delivery charges and fulfilment are confirmed separately by the store. This website does not collect or store card details.",
    "Product information",
    "Read the actual product packaging and obtain verified ingredient and allergen information before consuming any product. Illustrative photographs may differ from final packaging.",
    "Order enquiries",
    "Contact 3 Pees Foods with your order reference for updates on stock, delivery and payment.",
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
  document.title = `${r.title} | 3PeEs Foods`;
  const recipeProducts = r.productIds
    .map((productId) => products.find((p) => p.id === productId))
    .filter(Boolean);
  const reference = r.reference
    ? `<p>Recipe reference: <a class="text-link" href="${esc(r.reference.url)}">${esc(r.reference.name)}</a></p>`
    : "";
  return (
    intro(r.meta, r.title, r.intro) +
    `<article class="wrap article">
      <img src="${esc(r.image)}" alt="${esc(r.imageAlt)}" fetchpriority="high">
      <h2>Ingredients</h2><ul>${r.ingredients.map((ingredient) => `<li>${esc(ingredient)}</li>`).join("")}</ul>
      <h2>How to make it</h2><ol>${r.steps.map((step) => `<li>${esc(step)}</li>`).join("")}</ol>
      <p>Check ingredient labels for allergens and follow safe food handling guidance.</p>
      ${recipeProducts.length ? `<h2>3PeEs products for this recipe</h2><ul>${recipeProducts.map((p) => `<li><a class="text-link" href="product.html?id=${encodeURIComponent(p.id)}">${esc(p.name)}</a></li>`).join("")}</ul>` : ""}
      ${reference}
      <p><a class="text-link" href="recipes.html">Browse all recipes</a></p>
    </article>`
  );
}
function openWhatsApp(message) {
  window.open(
    `https://wa.me/${whatsappTarget}?text=${encodeURIComponent(message)}`,
    "_blank",
    "noopener,noreferrer",
  );
}
function bindWhatsAppForm(formId, statusId, makeMessage) {
  const form = $(formId);
  if (!form) return;
  const note = form.querySelector(".form-note"),
    button = form.querySelector('[type="submit"]');
  if (note)
    note.textContent = whatsappTarget
      ? "Your message opens in WhatsApp addressed to 3PeEs Foods. Review it and tap Send."
      : "Your message opens in WhatsApp. Select your saved 3PeEs Foods contact to send it.";
  if (button) button.textContent = "Continue in WhatsApp";
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const status = $(statusId);
    if (status) status.textContent = "Opening your prepared WhatsApp message…";
    openWhatsApp(makeMessage(form));
  });
}
function renderWhatsAppQuoteAction() {
  if (page === "product" || page === "learn-product") {
    const p = currentProduct();
    const outlets = $(".detail-outlets");
    if (p && outlets && !outlets.querySelector("[data-whatsapp-product]")) {
      const link = document.createElement("a");
      link.href = whatsappHref(
        `Hello 3PeEs Foods, please confirm the price and availability of ${p.name} (${packDetails(p)}).`,
      );
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.className = "text-link";
      link.dataset.whatsappProduct = "true";
      link.textContent = "Request a quote on WhatsApp";
      outlets.prepend(link);
    }
  }
  if (page === "cart" && cartCount()) {
    const summary = $("#cart-content .summary-box");
    const note = summary?.querySelector("p");
    if (note)
      note.textContent = onlinePayment
        ? "Pay the product subtotal with Paystack or request a basket quote through WhatsApp. Delivery charges are confirmed separately."
        : "Send an order request or request a quote through WhatsApp. The store will confirm payment and delivery.";
    if (summary && !summary.querySelector("[data-whatsapp-basket]")) {
      const link = document.createElement("a");
      link.href = whatsappHref(basketQuoteMessage());
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.className = "btn outline";
      link.dataset.whatsappBasket = "true";
      link.textContent = "Request basket quote on WhatsApp";
      summary.append(link);
    }
  }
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
      ${buySection()}
      <section class="store-locator" id="find-in-stores" aria-labelledby="stockists-heading">
        <h2 id="stockists-heading">Find in Stores</h2>
        <p>Tell us your neighbourhood and the product you’re looking for. We can help you find a stockist and check availability before you make the trip.</p>
        <a class="btn" href="contact.html?topic=stockists">Ask about a stockist</a>
        <a class="btn outline" href="tel:${businessContact.telephone}">Call ${businessContact.phone}</a>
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
document.querySelectorAll("[data-page-hero-video]").forEach((video) => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const syncMotion = () => {
    if (reducedMotion.matches) video.pause();
    else video.play().catch(() => {});
  };
  reducedMotion.addEventListener?.("change", syncMotion);
  syncMotion();
});
setupPastryVideo();
if (page === "product" || page === "learn-product") renderWhatsAppQuoteAction();
if (page === "checkout" && $("#checkout-form")) {
  const consent = $("#checkout-form .order-consent span");
  if (consent && onlinePayment)
    consent.innerHTML =
      'I understand the product subtotal is paid securely with Paystack. Delivery charges and fulfilment are confirmed separately. I agree to the <a href="privacy.html" class="text-link">privacy policy</a>.';
  const note = $("#checkout-form .form-note");
  if (note && onlinePayment)
    note.textContent =
      "Paystack handles payment securely. This site does not store your card details.";
  const submit = $("#checkout-form [type=submit]");
  if (submit && onlinePayment) submit.textContent = "Continue to Paystack";
  const summaryNote = $("#main .summary-box > p");
  if (summaryNote && onlinePayment)
    summaryNote.textContent =
      "Pay the product subtotal with Paystack. The store confirms delivery charges separately.";
  const summaryBox = $("#main .summary-box");
  if (summaryBox) {
    const quoteLink = document.createElement("a");
    quoteLink.href = whatsappHref(basketQuoteMessage());
    quoteLink.target = "_blank";
    quoteLink.rel = "noopener noreferrer";
    quoteLink.className = "btn outline";
    quoteLink.textContent = "Request this basket quote via WhatsApp";
    summaryBox.append(quoteLink);
  }
}
if (page === "checkout" && new URLSearchParams(location.search).get("payment") === "paystack")
  verifyPaystackReturn();
if ($("#quote-form")) {
  document.querySelectorAll("[data-quote-product]").forEach((link) => {
    link.addEventListener("click", () => {
      const select = document.querySelector('#quote-form select[name="Product"]');
      if (select) select.value = link.dataset.quoteProduct;
    });
  });
  bindWhatsAppForm("#quote-form", "#quote-status", (form) => {
    const rows = [...form.querySelectorAll(".quote-row")].map((row) => {
      const product = row.querySelector('[name="Product"]')?.value || "Product";
      const quantity = row.querySelector('[name="Quantity"]')?.value || "1";
      return `• ${product}: ${quantity} pack(s)`;
    });
    const fields = new FormData(form);
    return [
      "Hello 3PeEs Foods, please send a business supply quote.",
      ...rows,
      `Business: ${fields.get("Business name")}`,
      `Delivery location: ${fields.get("Delivery location")}`,
      `Supply frequency: ${fields.get("Supply frequency")}`,
      `Contact name: ${fields.get("Contact name")}`,
      `Email: ${fields.get("Email")}`,
      `Phone: ${fields.get("Phone")}`,
      fields.get("Notes") ? `Notes: ${fields.get("Notes")}` : "",
    ]
      .filter(Boolean)
      .join("\n");
  });
}
if (page === "contact")
  bindWhatsAppForm("#contact-form", "#contact-status", (form) => {
    const fields = new FormData(form);
    return [
      "Hello 3PeEs Foods, I have an enquiry.",
      `Name: ${fields.get("name")}`,
      `Email: ${fields.get("email")}`,
      `Topic: ${fields.get("topic")}`,
      `Message: ${fields.get("message")}`,
    ].join("\n");
  });
if (["#products", "#featured-products", "#quote-form", "#where-to-buy", "#find-in-stores", "#business", "#recipes", "#about"].includes(location.hash)) {
  document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: "instant" });
}
if (page === "shop" || page === "our-products") {
  if (
    !["all", "0", "1", "2", "3", "4", "5", "6"].includes(selectedCategory)
  )
    selectedCategory = "all";
  renderProducts();
  let searchDelay;
  $("#search").addEventListener("input", () => {
    clearTimeout(searchDelay);
    searchDelay = setTimeout(renderProducts, 120);
  });
  $("#sort").addEventListener("change", renderProducts);
  if (location.search.includes("search=1")) $("#search").focus();
}
if (page === "cart") {
  renderCart();
  renderWhatsAppQuoteAction();
}
document.addEventListener("click", async (event) => {
  const verify = event.target.closest("[data-verify-paystack]");
  if (verify) {
    location.reload();
    return;
  }
  const retry = event.target.closest("[data-retry-paystack]");
  if (!retry) return;
  retry.disabled = true;
  retry.textContent = "Opening Paystack…";
  try {
    const result = await startPaystack(retry.dataset.retryPaystack);
    if (result.paid)
      completePaystackPurchase(
        result.order_id,
        $("#payment-result") || $("#checkout-status"),
      );
  } catch (error) {
    retry.disabled = false;
    retry.textContent = "Retry Paystack";
    const message = document.createElement("p");
    message.className = "form-error";
    message.textContent = error.message;
    retry.before(message);
  }
});
document.addEventListener("click", (e) => {
  const addBtn = e.target.closest("[data-add]");
  if (addBtn) add(addBtn.dataset.add);
  const category = e.target.closest("[data-category]");
  if (category) {
    selectedCategory = category.dataset.category;
    renderProducts();
  }
  if (e.target.closest("#reset-search")) {
    $("#search").value = "";
    selectedCategory = "all";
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
  if (page === "cart") renderWhatsAppQuoteAction();
});
document.addEventListener("submit", async (e) => {
  const form = e.target.closest("#checkout-form");
  if (!form) return;
  e.preventDefault();
  const button = form.querySelector('[type="submit"]'),
    status = $("#checkout-status");
  button.disabled = true;
  status.textContent = onlinePayment ? "Starting secure checkout…" : "Sending your order request…";
  try {
    let key;
    try {
      key = sessionStorage.getItem("3pees-checkout-key");
      if (!key) {
        key = crypto.randomUUID();
        sessionStorage.setItem("3pees-checkout-key", key);
      }
    } catch {
      key = crypto.randomUUID();
    }
    const data = Object.fromEntries(new FormData(form));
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
    if (!res.ok)
      throw Error(
        result.error || "We could not submit your order. Please try again.",
      );
    const pendingOrder = readPendingPaymentOrder();
    try {
      sessionStorage.setItem(
        "3pees-pending-paystack-order",
        JSON.stringify({
          id: result.id,
          token:
            result.token ||
            (pendingOrder?.id === result.id ? pendingOrder.token : ""),
        }),
      );
    } catch {}
    if (result.onlinePayment) {
      const payment = await startPaystack(result.id);
      if (payment.popupOpened) return;
      if (payment.paid) {
        completePaystackPurchase(result.id, status);
        return;
      }
    }
    cart = {};
    saveCart();
    const href = result.token
      ? "track.html#" +
        new URLSearchParams({ id: result.id, key: result.token }).toString()
      : "track.html?order=" + encodeURIComponent(result.id);
    form.innerHTML =
      '<div class="order-confirmation"><div class="eyebrow">Order request received</div><h3>Thank you. We have your order.</h3><p>Reference: <b>' +
      esc(result.id) +
      '</b></p><p>Your request is unpaid. The store will confirm payment and delivery arrangements.</p><a class="btn green" href="' +
      esc(href) +
      '">Track your order</a><p class="form-note">Save your tracking link. Its private key gives access to your order’s status.</p></div>';
  } catch (error) {
    status.className = "form-error";
    status.textContent = error.message;
    button.disabled = false;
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
      "\n\nPrepared from the 3PeEs demo website. Not submitted.";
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
$("#quote-add")?.addEventListener("click", () => {
  $("#quote-products").insertAdjacentHTML("beforeend", quoteRow());
  const row = $("#quote-products").lastElementChild;
  row.insertAdjacentHTML("beforeend", '<button class="text-link quote-remove" type="button">Remove product</button>');
  row.querySelector("select").focus();
});
$("#quote-products")?.addEventListener("click", (event) => {
  const remove = event.target.closest(".quote-remove");
  if (!remove) return;
  remove.closest(".quote-row").remove();
  $("#quote-add").focus();
});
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
      '<button class="lightbox-close" aria-label="Close enlarged image">×</button><div class="lightbox-stage"><button class="lightbox-prev" aria-label="Previous image">Prev</button><img id="lightbox-photo" alt=""><button class="lightbox-next" aria-label="Next image">Next</button></div><div class="lightbox-caption"><div><span id="lightbox-label"></span><h3 id="lightbox-title"></h3></div><span id="lightbox-count" aria-live="polite"></span></div><p class="lightbox-note">Store image library · Refer to each product for exact details.</p>';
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
  const category = e.target.closest("[data-home-category]");
  if (category) {
    e.preventDefault();
    openCategoryDialog(Number(category.dataset.homeCategory));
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
  if (!globalThis.STORE_USING_FALLBACK && Array.isArray(liveProducts) && liveProducts.length) {
    products = liveProducts;
    onlinePayment = globalThis.STORE_ONLINE_PAYMENT === true;
    indexProductFamilies();
    updateCount();

    if (page === "shop" || page === "our-products") {
      renderProducts();
    } else if (page === "index") {
      const featuredGrid = $("#featured-products .products");
      if (featuredGrid) featuredGrid.innerHTML = featuredProducts().map(card).join("");
      $("#featured-products .catalogue-preview-note")?.remove();
    } else if (page === "product" || page === "learn-product") {
      const quantity = Number($("#detail-quantity")?.textContent || 1);
      $("#main").innerHTML = product();
      const quantityLabel = $("#detail-quantity");
      if (quantityLabel)
        quantityLabel.textContent = Math.min(quantity, Number(quantityLabel.dataset.max));
      renderWhatsAppQuoteAction();
    } else if (page === "cart") {
      renderCart();
      renderWhatsAppQuoteAction();
    } else if (page === "checkout") {
      const introCopy = $("#main .page-intro > p");
      if (introCopy)
        introCopy.textContent = onlinePayment
          ? "Pay your product subtotal securely with Paystack. Delivery charges are confirmed separately."
          : "Send your order request. The store will confirm payment and delivery.";
      const oldSummary = $("#main .summary-box");
      if (oldSummary) {
        const freshCheckout = document.createElement("div");
        freshCheckout.innerHTML = checkout();
        const freshSummary = freshCheckout.querySelector(".summary-box");
        if (freshSummary) oldSummary.replaceWith(freshSummary);
      }
      const summaryBox = $("#main .summary-box");
      const consent = $("#checkout-form .order-consent span");
      const note = $("#checkout-form .form-note");
      const submit = $("#checkout-form [type=submit]");
      const summaryNote = summaryBox?.querySelector("p");
      if (consent && onlinePayment)
        consent.innerHTML = 'I understand the product subtotal is paid securely with Paystack. Delivery charges and fulfilment are confirmed separately. I agree to the <a href="privacy.html" class="text-link">privacy policy</a>.';
      if (note && onlinePayment)
        note.textContent = "Paystack handles payment securely. This site does not store your card details.";
      if (submit && onlinePayment) submit.textContent = "Continue to Paystack";
      if (summaryNote && onlinePayment)
        summaryNote.textContent = "Pay the product subtotal with Paystack. Delivery charges are confirmed separately.";
      if (summaryBox && onlinePayment && !summaryBox.querySelector("[data-whatsapp-basket]")) {
        const link = document.createElement("a");
        link.href = whatsappHref(basketQuoteMessage());
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.className = "btn outline";
        link.dataset.whatsappBasket = "true";
        link.textContent = "Request this basket quote via WhatsApp";
        summaryBox.append(link);
      }
    } else if (page === "business") {
      document.querySelectorAll("[data-pastry-id]").forEach((card) => {
        const product = products.find((item) => item.id === card.dataset.pastryId);
        const price = card.querySelector(".pastry-range-price strong");
        if (product?.price > 0 && price) price.textContent = money(product.price);
      });
    }
  }

  if (page === "gallery" && Array.isArray(globalThis.STORE_MEDIA)) {
    const productImages = galleryImages.filter((item) => item.label !== "From our image library");
    const mediaImages = globalThis.STORE_MEDIA.map((media) => ({
      url: media.url,
      title: media.alt || "A little goodness from 3PeEs",
      label: "From our image library",
      type: "food",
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


