import * as THREE from "./vendor/three.module.js";

const rows = [6, 6, 7, 6];
const shelfTop = [1.55, 0.2, -1.15, -2.5];
const shelfDepth = [-1.55, -1.05, -0.55, -0.05];

function makeShelf(scene, count, top, depth) {
  const width = Math.max(5.8, count * 1.25 + 1.1);
  const height = 0.32;
  const side = new THREE.MeshStandardMaterial({ color: "#e7f1f0", roughness: 0.62 });
  const topMaterial = new THREE.MeshStandardMaterial({ color: "#fffefd", roughness: 0.5 });
  const shelf = new THREE.Mesh(
    new THREE.BoxGeometry(width, height, 1.85),
    [side, side, topMaterial, side, side, side],
  );
  shelf.position.set(0, top - height / 2, depth);
  shelf.castShadow = false;
  shelf.receiveShadow = false;
  scene.add(shelf);

  const front = new THREE.Mesh(
    new THREE.BoxGeometry(width - 0.06, 0.055, 0.035),
    new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.35 }),
  );
  front.position.set(0, top - height + 0.01, depth + 0.94);
  scene.add(front);
}

export function mountProductStage(host, products) {
  if (!host || !Array.isArray(products) || !products.length) return;

  const canvas = host.querySelector("canvas");
  if (!canvas) return;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: "low-power",
    });
  } catch {
    host.classList.add("is-fallback");
    return;
  }

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  camera.position.set(0, 0.9, 13);
  camera.lookAt(0, -0.25, 0);

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
  renderer.setClearColor(0x000000, 0);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x8bb9b7, 2.1));
  const keyLight = new THREE.DirectionalLight(0xffffff, 2.6);
  keyLight.position.set(-3, 7, 10);
  scene.add(keyLight);

  const display = new THREE.Group();
  scene.add(display);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(3.8, 0.035, 8, 96),
    new THREE.MeshBasicMaterial({ color: "#f3b84a", transparent: true, opacity: 0.48 }),
  );
  ring.scale.set(1.2, 0.64, 1);
  ring.position.set(0, -0.22, -2.25);
  ring.rotation.z = -0.16;
  display.add(ring);

  const secondRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.7, 0.022, 8, 80),
    new THREE.MeshBasicMaterial({ color: "#f28d80", transparent: true, opacity: 0.37 }),
  );
  secondRing.scale.set(1.16, 0.68, 1);
  secondRing.position.set(0.15, 0.08, -2.55);
  secondRing.rotation.z = 0.18;
  display.add(secondRing);

  const sparkles = [];
  [
    [-4.45, 2.55, "#f0b63c"],
    [4.48, 2.05, "#f28d80"],
    [-4.72, -1.58, "#ef8b7c"],
    [4.48, -2.35, "#e7ad36"],
  ].forEach(([x, y, color], index) => {
    const sparkle = new THREE.Mesh(
      new THREE.IcosahedronGeometry(index % 2 ? 0.16 : 0.12, 0),
      new THREE.MeshStandardMaterial({ color, roughness: 0.45, metalness: 0.05 }),
    );
    sparkle.position.set(x, y, -0.45);
    sparkle.rotation.set(index * 0.3, index * 0.45, index * 0.2);
    display.add(sparkle);
    sparkles.push(sparkle);
  });

  const offsets = [];
  let productStart = 0;
  rows.forEach((count, row) => {
    makeShelf(display, count, shelfTop[row], shelfDepth[row]);
    for (let column = 0; column < count && productStart < products.length; column += 1) {
      offsets.push({
        product: products[productStart],
        row,
        column,
        count,
        x: (column - (count - 1) / 2) * 1.25,
      });
      productStart += 1;
    }
  });

  // Any products beyond the display's normal 25 slots continue on a fifth row.
  for (; productStart < products.length; productStart += 1) {
    const index = productStart - 25;
    offsets.push({
      product: products[productStart],
      row: 3,
      column: index,
      count: products.length - 25,
      x: (index - (products.length - 26) / 2) * 1.05,
    });
  }

  const loaders = new THREE.TextureLoader();
  const productGroups = [];
  let settled = 0;
  let loadedTextures = 0;
  const settle = (loaded = false) => {
    settled += 1;
    if (loaded) loadedTextures += 1;
    if (settled >= offsets.length) {
      host.classList.add(loadedTextures ? "is-ready" : "is-fallback");
    }
  };

  offsets.forEach(({ product, row, x }, index) => {
    const group = new THREE.Group();
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(0.46, 24),
      new THREE.MeshBasicMaterial({ color: "#236164", transparent: true, opacity: 0.12, depthWrite: false }),
    );
    ground.scale.set(1.12, 0.22, 1);
    ground.position.set(x, shelfTop[row] + 0.045, shelfDepth[row] + 0.45);
    display.add(ground);
    group.position.set(x, shelfTop[row] + 0.68, shelfDepth[row] + 0.63);
    group.rotation.y = ((index % 5) - 2) * 0.045;
    group.rotation.z = ((index % 4) - 1.5) * 0.018;
    display.add(group);

    productGroups.push({ group, baseY: group.position.y, phase: index * 0.62 });
    loaders.load(
      product.image,
      (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
        const material = new THREE.MeshBasicMaterial({
          map: texture,
          transparent: true,
          alphaTest: 0.015,
          depthWrite: false,
          side: THREE.DoubleSide,
          toneMapped: false,
        });
        const pack = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.38), material);
        pack.renderOrder = row * 10 + columnOrder(index, row);
        pack.userData.label = product.name;
        group.add(pack);
        settle(true);
      },
      undefined,
      () => settle(),
    );
  });

  const resize = () => {
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    camera.aspect = width / height;
    camera.fov = width < 460 ? 36 : 32;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    renderer.render(scene, camera);
  };

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  let visible = true;
  let animation = 0;
  let pointerX = 0;
  let pointerY = 0;
  let lastTime = 0;

  const render = (time = 0) => {
    if (!visible || document.hidden) return;
    const delta = Math.min((time - lastTime) / 1000, 0.05);
    lastTime = time;
    if (!reduced.matches) {
      display.rotation.y += (pointerX * 0.055 - display.rotation.y) * 0.035;
      display.rotation.x += (pointerY * 0.035 - display.rotation.x) * 0.035;
      productGroups.forEach(({ group, baseY, phase }) => {
        const t = time / 1000 + phase;
        group.position.y = baseY + Math.sin(t * 0.8) * 0.045;
        group.rotation.y += (Math.sin(t * 0.52) * 0.065 - group.rotation.y) * Math.max(delta, 0.01) * 1.7;
      });
      ring.rotation.z = -0.16 + Math.sin(time / 10000) * 0.035;
      secondRing.rotation.z = 0.18 - Math.sin(time / 12000) * 0.03;
      sparkles.forEach((sparkle, index) => {
        sparkle.rotation.x += 0.003 + index * 0.0003;
        sparkle.rotation.y += 0.004 + index * 0.0002;
        sparkle.position.y = [2.55, 2.05, -1.58, -2.35][index] + Math.sin(time / 1000 + index) * 0.055;
      });
    }
    renderer.render(scene, camera);
    if (!reduced.matches) animation = requestAnimationFrame(render);
  };

  const start = () => {
    cancelAnimationFrame(animation);
    if (!visible || document.hidden) return;
    if (reduced.matches) {
      renderer.render(scene, camera);
      return;
    }
    lastTime = 0;
    animation = requestAnimationFrame(render);
  };

  const observer = "IntersectionObserver" in window
    ? new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) start();
        else cancelAnimationFrame(animation);
      }, { threshold: 0.05 })
    : null;
  observer?.observe(host);
  const resizeObserver = "ResizeObserver" in window ? new ResizeObserver(resize) : null;
  resizeObserver?.observe(host);
  if (!resizeObserver) window.addEventListener("resize", resize, { passive: true });
  document.addEventListener("visibilitychange", start);
  reduced.addEventListener?.("change", start);
  host.addEventListener("pointermove", (event) => {
    const bounds = host.getBoundingClientRect();
    pointerX = (event.clientX - bounds.left) / bounds.width - 0.5;
    pointerY = (event.clientY - bounds.top) / bounds.height - 0.5;
  }, { passive: true });
  host.addEventListener("pointerleave", () => {
    pointerX = 0;
    pointerY = 0;
  }, { passive: true });
  window.addEventListener("pagehide", () => {
    cancelAnimationFrame(animation);
    observer?.disconnect();
    resizeObserver?.disconnect();
    renderer.dispose();
  }, { once: true });

  resize();
  start();
}

function columnOrder(index, row) {
  return row * 10 + index;
}
