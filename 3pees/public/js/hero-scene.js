import * as THREE from "./vendor/three.module.js";

const AUTOPLAY_DELAY = 7600;
const SWIPE_THRESHOLD = 48;

export function mountProductStage(host, frames) {
  if (!host || !Array.isArray(frames) || frames.length !== 3) return;
  if (frames.some((frame) => !Array.isArray(frame.products) || frame.products.length !== 3)) return;

  const gsap = globalThis.gsap;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const canvas = host.querySelector("canvas");
  const cardLayer = host.querySelector("[data-showcase-products]");
  const cards = cardLayer ? [...cardLayer.querySelectorAll("[data-stage-pack]")] : [];
  const controls = host.parentElement?.querySelector(".hero-showcase-controls");
  const status = controls?.querySelector("[data-showcase-status]");
  const dots = controls ? [...controls.querySelectorAll("[data-showcase-frame]")] : [];
  const toggle = controls?.querySelector("[data-showcase-toggle]");
  const toggleLabel = toggle?.querySelector("[data-showcase-toggle-label]");
  if (!canvas || cards.length !== 3 || dots.length !== frames.length) return;

  let renderer = null;
  let scene = null;
  let camera = null;
  let stage = null;
  let visible = true;
  let disposed = false;
  let active = 0;
  let transition = null;
  let autoTimer = null;
  let fallbackTransitionTimer = null;
  let cardFloats = [];
  let parallaxX = null;
  let parallaxY = null;
  let swipeStart = null;
  let suppressClick = false;
  let userPaused = false;

  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: "low-power",
    });
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(34, 1, 0.1, 50);
    camera.position.set(0, 0.08, 8.2);
    camera.lookAt(0, -0.2, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setClearColor(0x000000, 0);

    scene.add(new THREE.HemisphereLight(0xfffdf5, 0x8c9a82, 1.8));
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.1);
    keyLight.position.set(-2.5, 4, 6);
    scene.add(keyLight);

    stage = new THREE.Group();
    scene.add(stage);
    [-4.2, 0, 4.2].forEach((x, index) => {
      const platform = new THREE.Mesh(
        new THREE.CylinderGeometry(0.9, 0.98, 0.13, 56),
        new THREE.MeshStandardMaterial({
          color: index === 1 ? "#eee4d1" : "#e9e1d2",
          roughness: 0.82,
          metalness: 0,
        }),
      );
      platform.position.set(x, -1.57, -0.42);
      stage.add(platform);
    });
  } catch {
    host.classList.add("is-2d");
    renderer = null;
  }

  const render = () => {
    if (!disposed && renderer && scene && camera && visible && !document.hidden) {
      renderer.render(scene, camera);
    }
  };

  const clearAutoAdvance = () => {
    window.clearTimeout(autoTimer);
    autoTimer = null;
  };

  const hasPointerInteraction = () => host.matches(":hover") || Boolean(controls?.matches(":hover"));
  const hasKeyboardFocus = () => host.matches(":focus-within") || Boolean(controls?.matches(":focus-within"));
  const canAutoAdvance = () => !disposed
    && !userPaused
    && !reducedMotion.matches
    && visible
    && !document.hidden
    && !hasPointerInteraction()
    && !hasKeyboardFocus();

  const updateControls = () => {
    dots.forEach((dot, index) => {
      const selected = index === active;
      dot.setAttribute("aria-pressed", String(selected));
      if (selected) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
      dot.setAttribute("aria-label", `Show scene ${index + 1}: ${frames[index].title}`);
    });
    if (status) status.textContent = `${String(active + 1).padStart(2, "0")} / ${String(frames.length).padStart(2, "0")} · ${frames[active].title}`;
  };

  const updateToggle = () => {
    if (!toggle) return;
    const reduced = reducedMotion.matches;
    toggle.disabled = reduced;
    toggle.setAttribute("aria-pressed", String(userPaused || reduced));
    toggle.setAttribute(
      "aria-label",
      reduced
        ? "Automatic carousel rotation is off because reduced motion is enabled"
        : userPaused
          ? "Resume automatic carousel rotation"
          : "Pause automatic carousel rotation",
    );
    if (toggleLabel) toggleLabel.textContent = userPaused || reduced ? "Play" : "Pause";
  };

  const updateRotationState = () => {
    const running = canAutoAdvance();
    controls?.setAttribute("data-rotation", running ? "running" : "paused");
    dots.forEach((dot, index) => dot.classList.toggle("is-running", running && index === active));
    updateToggle();
  };

  const scheduleAdvance = () => {
    clearAutoAdvance();
    updateRotationState();
    if (!canAutoAdvance()) return;
    autoTimer = window.setTimeout(() => {
      autoTimer = null;
      switchFrame(active + 1);
    }, AUTOPLAY_DELAY);
  };

  const applyFrame = (index) => {
    frames[index].products.forEach((product, slot) => {
      const card = cards[slot];
      const image = card.querySelector("img");
      const role = card.querySelector(".showcase-pack-role");
      const name = card.querySelector(".showcase-pack-name");
      card.href = `product.html?id=${encodeURIComponent(product.id)}`;
      card.setAttribute("aria-label", `Explore ${product.name}`);
      card.dataset.productId = product.id;
      if (image) {
        image.src = product.image;
        image.alt = "";
        image.decoding = "async";
      }
      if (role) role.textContent = product.role;
      if (name) name.textContent = product.name;
    });
    active = index;
    updateControls();
    render();
  };

  const stopCardFloats = () => {
    cardFloats.forEach((tween) => tween.kill());
    cardFloats = [];
  };

  const startCardFloats = () => {
    stopCardFloats();
    if (!gsap || reducedMotion.matches || !visible || document.hidden || hasPointerInteraction() || hasKeyboardFocus()) return;
    cards.forEach((card, index) => {
      cardFloats.push(gsap.to(card, {
        y: index === 1 ? -2.8 : -1.6,
        duration: 5.4 + index * 0.35,
        delay: index * 0.12,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
      }));
    });
  };

  function switchFrame(index) {
    const next = (index + frames.length) % frames.length;
    clearAutoAdvance();
    updateRotationState();
    transition?.kill();
    window.clearTimeout(fallbackTransitionTimer);
    fallbackTransitionTimer = null;
    stopCardFloats();
    if (gsap) gsap.set(cards, { clearProps: "opacity" });

    if (next === active || disposed) {
      startCardFloats();
      scheduleAdvance();
      return;
    }

    if (gsap && !reducedMotion.matches) {
      transition = gsap.timeline({
        onComplete: () => {
          startCardFloats();
          scheduleAdvance();
        },
      });
      transition.to(cards, {
        opacity: 0,
        duration: 0.34,
        stagger: 0.035,
        ease: "sine.inOut",
      }, 0);
      transition.call(() => applyFrame(next), null, 0.36);
      transition.fromTo(
        cards,
        { opacity: 0 },
        { opacity: 1, duration: 0.52, stagger: 0.045, ease: "sine.inOut" },
        0.37,
      );
      return;
    }

    if (reducedMotion.matches) {
      applyFrame(next);
      scheduleAdvance();
      return;
    }

    cardLayer.classList.add("is-fading");
    fallbackTransitionTimer = window.setTimeout(() => {
      applyFrame(next);
      window.requestAnimationFrame(() => cardLayer.classList.remove("is-fading"));
      scheduleAdvance();
    }, 300);
  }

  const resize = () => {
    if (!renderer || !camera) return;
    const width = Math.max(1, host.clientWidth);
    const height = Math.max(1, host.clientHeight);
    camera.aspect = width / height;
    camera.fov = width < 520 ? 39 : 34;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    render();
  };

  const onPointerMove = (event) => {
    if (!gsap || !stage || reducedMotion.matches || event.pointerType !== "mouse") return;
    const bounds = host.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    parallaxX ||= gsap.quickTo(stage.rotation, "y", { duration: 0.7, ease: "power2.out" });
    parallaxY ||= gsap.quickTo(stage.rotation, "x", { duration: 0.7, ease: "power2.out" });
    parallaxX(x * 0.035);
    parallaxY(-y * 0.025);
  };

  const onStagePointerEnter = () => {
    clearAutoAdvance();
    stopCardFloats();
    updateRotationState();
  };

  const onStagePointerLeave = () => {
    parallaxX?.(0);
    parallaxY?.(0);
    startCardFloats();
    scheduleAdvance();
  };

  const onFocusIn = () => {
    clearAutoAdvance();
    stopCardFloats();
    updateRotationState();
  };

  const onFocusOut = () => {
    window.setTimeout(() => {
      if (hasKeyboardFocus()) return;
      startCardFloats();
      scheduleAdvance();
    }, 0);
  };

  cards.forEach((card) => {
    card.addEventListener("pointerenter", () => {
      if (gsap && !reducedMotion.matches) {
        gsap.to(card, { y: -5, scale: 1.02, duration: 0.28, ease: "power2.out", overwrite: true });
      }
    });
    card.addEventListener("pointerleave", () => {
      if (gsap && !reducedMotion.matches) {
        gsap.to(card, { y: 0, scale: 1, duration: 0.3, ease: "power2.out", overwrite: true });
      }
    });
  });

  controls?.querySelector("[data-showcase-prev]")?.addEventListener("click", () => switchFrame(active - 1));
  controls?.querySelector("[data-showcase-next]")?.addEventListener("click", () => switchFrame(active + 1));
  dots.forEach((dot) => dot.addEventListener("click", () => switchFrame(Number(dot.dataset.showcaseFrame))));
  toggle?.addEventListener("click", () => {
    userPaused = !userPaused;
    updateToggle();
    if (userPaused) {
      clearAutoAdvance();
      stopCardFloats();
      transition?.pause();
    } else {
      transition?.resume();
      startCardFloats();
      scheduleAdvance();
    }
    updateRotationState();
  });
  controls?.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") { event.preventDefault(); switchFrame(active - 1); }
    if (event.key === "ArrowRight") { event.preventDefault(); switchFrame(active + 1); }
  });

  host.addEventListener("pointerenter", onStagePointerEnter, { passive: true });
  host.addEventListener("pointerleave", onStagePointerLeave, { passive: true });
  host.addEventListener("pointermove", onPointerMove, { passive: true });
  controls?.addEventListener("pointerenter", onStagePointerEnter, { passive: true });
  controls?.addEventListener("pointerleave", onStagePointerLeave, { passive: true });
  host.addEventListener("focusin", onFocusIn);
  host.addEventListener("focusout", onFocusOut);
  controls?.addEventListener("focusin", onFocusIn);
  controls?.addEventListener("focusout", onFocusOut);

  host.addEventListener("pointerdown", (event) => {
    swipeStart = event.clientX;
  }, { passive: true });
  host.addEventListener("pointerup", (event) => {
    if (swipeStart === null) return;
    const distance = event.clientX - swipeStart;
    swipeStart = null;
    if (Math.abs(distance) <= SWIPE_THRESHOLD) return;
    suppressClick = true;
    window.setTimeout(() => { suppressClick = false; }, 0);
    switchFrame(active + (distance < 0 ? 1 : -1));
  }, { passive: true });
  host.addEventListener("pointercancel", () => { swipeStart = null; }, { passive: true });
  host.addEventListener("click", (event) => {
    if (!suppressClick) return;
    event.preventDefault();
    event.stopPropagation();
    suppressClick = false;
  }, true);

  const observer = "IntersectionObserver" in window
    ? new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) {
          render();
          startCardFloats();
          scheduleAdvance();
        } else {
          clearAutoAdvance();
          stopCardFloats();
          updateRotationState();
        }
      }, { threshold: 0.12 })
    : null;
  observer?.observe(host);
  const resizeObserver = "ResizeObserver" in window ? new ResizeObserver(resize) : null;
  resizeObserver?.observe(host);
  if (!resizeObserver) window.addEventListener("resize", resize, { passive: true });

  const onVisibility = () => {
    if (document.hidden) {
      clearAutoAdvance();
      stopCardFloats();
      updateRotationState();
    } else {
      render();
      startCardFloats();
      scheduleAdvance();
    }
  };
  const onMotionPreference = (event) => {
    if (event.matches) {
      clearAutoAdvance();
      transition?.kill();
      transition = null;
      window.clearTimeout(fallbackTransitionTimer);
      fallbackTransitionTimer = null;
      cardLayer.classList.remove("is-fading");
      stopCardFloats();
      if (gsap) gsap.set(cards, { clearProps: "all" });
      stage?.rotation.set(0, 0, 0);
    } else {
      startCardFloats();
      scheduleAdvance();
    }
    updateRotationState();
  };
  document.addEventListener("visibilitychange", onVisibility);
  reducedMotion.addEventListener?.("change", onMotionPreference);

  const cleanup = () => {
    disposed = true;
    clearAutoAdvance();
    transition?.kill();
    window.clearTimeout(fallbackTransitionTimer);
    stopCardFloats();
    observer?.disconnect();
    resizeObserver?.disconnect();
    window.removeEventListener("resize", resize);
    document.removeEventListener("visibilitychange", onVisibility);
    reducedMotion.removeEventListener?.("change", onMotionPreference);
    if (renderer) {
      scene?.traverse((object) => {
        object.geometry?.dispose();
        if (Array.isArray(object.material)) object.material.forEach((material) => material.dispose());
        else object.material?.dispose();
      });
      renderer.dispose();
    }
  };
  window.addEventListener("pagehide", cleanup, { once: true });

  applyFrame(0);
  updateToggle();
  resize();
  startCardFloats();
  scheduleAdvance();
  if (gsap && renderer) gsap.ticker.add(render);
}
