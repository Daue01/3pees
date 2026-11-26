const AUTOPLAY_DELAY = 6200;
const SWIPE_THRESHOLD = 48;
const FLOATS = [
  { x: -4, y: -10, rotation: -8 },
  { x: 4, y: -13, rotation: 4 },
  { x: 5, y: -9, rotation: 9 },
  { x: -5, y: -12, rotation: 6 },
  { x: 4, y: -10, rotation: -4 },
  { x: 5, y: -12, rotation: 7 },
];

export function mountProductStage(host, frames) {
  if (!host || !Array.isArray(frames) || frames.length < 2) return;

  const cardLayer = host.querySelector("[data-showcase-products]");
  const cards = cardLayer ? [...cardLayer.querySelectorAll("[data-stage-pack]")] : [];
  const controls = host.parentElement?.querySelector(".hero-showcase-controls");
  const dots = controls ? [...controls.querySelectorAll("[data-showcase-frame]")] : [];
  const status = controls?.querySelector("[data-showcase-status]");
  const toggle = controls?.querySelector("[data-showcase-toggle]");
  const toggleLabel = toggle?.querySelector("[data-showcase-toggle-label]");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const gsap = globalThis.gsap;

  if (!cardLayer || cards.length === 0 || dots.length !== frames.length) return;
  if (frames.some((frame) => !Array.isArray(frame.products) || frame.products.length !== cards.length)) return;

  const removers = [];
  let active = 0;
  let visible = !document.hidden;
  let userPaused = false;
  let disposed = false;
  let autoTimer = null;
  let fallbackTimer = null;
  let transition = null;
  let floats = [];
  let swipeStart = null;
  let suppressClick = false;

  const listen = (target, type, handler, options) => {
    if (!target) return;
    target.addEventListener(type, handler, options);
    removers.push(() => target.removeEventListener(type, handler, options));
  };

  const clearAutoAdvance = () => {
    window.clearTimeout(autoTimer);
    autoTimer = null;
  };

  const hasKeyboardFocus = () => host.matches(":focus-within") || Boolean(controls?.matches(":focus-within"));
  const canAutoAdvance = () => !disposed
    && !userPaused
    && !reducedMotion.matches
    && visible
    && !document.hidden
    && !hasKeyboardFocus();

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

  const updateControls = () => {
    dots.forEach((dot, index) => {
      const selected = index === active;
      dot.setAttribute("aria-pressed", String(selected));
      if (selected) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
      dot.setAttribute("aria-label", `Show scene ${index + 1}: ${frames[index].title}`);
    });
    if (status) {
      status.textContent = `${String(active + 1).padStart(2, "0")} / ${String(frames.length).padStart(2, "0")} - ${frames[active].title}`;
    }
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
    autoTimer = window.setTimeout(() => switchFrame(active + 1), AUTOPLAY_DELAY);
  };

  const applyFrame = (index) => {
    frames[index].products.forEach((product, slot) => {
      const card = cards[slot];
      const image = card.querySelector("img");
      const name = card.querySelector(".showcase-pack-name");
      card.href = `product.html?id=${encodeURIComponent(product.id)}`;
      card.setAttribute("aria-label", `Explore ${product.name}`);
      card.dataset.productId = product.id;
      if (image) {
        image.src = product.image;
        image.alt = "";
        image.decoding = "async";
      }
      if (name) name.textContent = product.name;
    });
    active = index;
    updateControls();
  };

  const stopFloats = () => {
    floats.forEach((tween) => tween.kill());
    floats = [];
  };

  const startFloats = () => {
    stopFloats();
    if (!gsap || reducedMotion.matches || !visible || document.hidden || userPaused || hasKeyboardFocus() || disposed) return;
    cards.forEach((card, index) => {
      const motion = FLOATS[index % FLOATS.length];
      gsap.set(card, {
        x: 0,
        y: 0,
        rotation: motion.rotation,
        scale: 1,
        autoAlpha: 1,
        force3D: true,
      });
      floats.push(gsap.to(card, {
        x: motion.x,
        y: motion.y,
        rotation: motion.rotation + (index % 2 ? -2 : 2),
        duration: 3.8 + (index % 3) * 0.55,
        delay: index * 0.12,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        overwrite: "auto",
      }));
    });
  };

  function switchFrame(index) {
    const next = (index + frames.length) % frames.length;
    clearAutoAdvance();
    transition?.kill();
    transition = null;
    window.clearTimeout(fallbackTimer);
    fallbackTimer = null;
    stopFloats();

    if (next === active || disposed) {
      startFloats();
      scheduleAdvance();
      return;
    }

    if (gsap && !reducedMotion.matches) {
      transition = gsap.timeline({
        onComplete: () => {
          transition = null;
          startFloats();
          scheduleAdvance();
        },
      });
      transition.to(cards, {
        autoAlpha: 0,
        x: 0,
        y: 0,
        scale: 0.97,
        duration: 0.3,
        stagger: 0.035,
        ease: "power2.inOut",
      });
      transition.call(() => applyFrame(next));
      transition.fromTo(
        cards,
        { autoAlpha: 0, x: 0, y: 0, scale: 0.97 },
        { autoAlpha: 1, x: 0, y: 0, scale: 1, duration: 0.42, stagger: 0.045, ease: "power2.out" },
      );
      return;
    }

    if (reducedMotion.matches) {
      applyFrame(next);
      scheduleAdvance();
      return;
    }

    cardLayer.classList.add("is-changing");
    fallbackTimer = window.setTimeout(() => {
      applyFrame(next);
      window.requestAnimationFrame(() => cardLayer.classList.remove("is-changing"));
      scheduleAdvance();
    }, 280);
  }

  const onToggle = () => {
    userPaused = !userPaused;
    if (userPaused) {
      clearAutoAdvance();
      stopFloats();
      transition?.pause();
    } else {
      transition?.resume();
      startFloats();
      scheduleAdvance();
    }
    updateRotationState();
  };

  const onVisibility = () => {
    visible = !document.hidden;
    if (!visible) {
      clearAutoAdvance();
      stopFloats();
      transition?.pause();
    } else {
      transition?.resume();
      startFloats();
      scheduleAdvance();
    }
    updateRotationState();
  };

  const onMotionPreference = (event) => {
    if (event.matches) {
      clearAutoAdvance();
      transition?.kill();
      transition = null;
      window.clearTimeout(fallbackTimer);
      fallbackTimer = null;
      cardLayer.classList.remove("is-changing");
      stopFloats();
      if (gsap) gsap.set(cards, { clearProps: "transform,opacity,visibility" });
    } else {
      startFloats();
      scheduleAdvance();
    }
    updateRotationState();
  };

  const onKeyDown = (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      switchFrame(active - 1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      switchFrame(active + 1);
    }
  };

  const onPointerDown = (event) => { swipeStart = event.clientX; };
  const onPointerUp = (event) => {
    if (swipeStart === null) return;
    const distance = event.clientX - swipeStart;
    swipeStart = null;
    if (Math.abs(distance) <= SWIPE_THRESHOLD) return;
    suppressClick = true;
    window.setTimeout(() => { suppressClick = false; }, 0);
    switchFrame(active + (distance < 0 ? 1 : -1));
  };
  const onClickCapture = (event) => {
    if (!suppressClick) return;
    event.preventDefault();
    event.stopPropagation();
    suppressClick = false;
  };
  const onFocusOut = () => {
    window.setTimeout(() => {
      if (hasKeyboardFocus()) return;
      startFloats();
      scheduleAdvance();
    }, 0);
  };
  const onFocusIn = () => {
    clearAutoAdvance();
    stopFloats();
    updateRotationState();
  };

  listen(toggle, "click", onToggle);
  listen(controls, "keydown", onKeyDown);
  listen(host, "pointerdown", onPointerDown, { passive: true });
  listen(host, "pointerup", onPointerUp, { passive: true });
  listen(host, "pointercancel", () => { swipeStart = null; }, { passive: true });
  listen(host, "click", onClickCapture, true);
  listen(host, "focusout", onFocusOut);
  listen(host, "focusin", onFocusIn);
  listen(controls, "focusout", onFocusOut);
  listen(controls, "focusin", onFocusIn);
  dots.forEach((dot) => listen(dot, "click", () => switchFrame(Number(dot.dataset.showcaseFrame))));
  listen(controls?.querySelector("[data-showcase-prev]"), "click", () => switchFrame(active - 1));
  listen(controls?.querySelector("[data-showcase-next]"), "click", () => switchFrame(active + 1));
  listen(document, "visibilitychange", onVisibility);
  reducedMotion.addEventListener?.("change", onMotionPreference);
  if (reducedMotion.addListener && !reducedMotion.addEventListener) {
    reducedMotion.addListener(onMotionPreference);
    removers.push(() => reducedMotion.removeListener(onMotionPreference));
  } else if (reducedMotion.removeEventListener) {
    removers.push(() => reducedMotion.removeEventListener("change", onMotionPreference));
  }

  const observer = "IntersectionObserver" in window
    ? new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        if (visible) {
          startFloats();
          scheduleAdvance();
        } else {
          clearAutoAdvance();
          stopFloats();
        }
        updateRotationState();
      }, { threshold: 0.12 })
    : null;
  observer?.observe(host);

  const cleanup = () => {
    if (disposed) return;
    disposed = true;
    clearAutoAdvance();
    transition?.kill();
    window.clearTimeout(fallbackTimer);
    stopFloats();
    observer?.disconnect();
    removers.forEach((remove) => remove());
    if (gsap) gsap.set(cards, { clearProps: "transform,opacity,visibility" });
    document.documentElement.classList.remove("has-carousel-gsap");
  };
  listen(window, "pagehide", cleanup, { once: true });

  applyFrame(0);
  if (gsap && !reducedMotion.matches) document.documentElement.classList.add("has-carousel-gsap");
  updateRotationState();
  startFloats();
  scheduleAdvance();
}
