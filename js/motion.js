"use strict";

(() => {
  const { gsap } = globalThis;
  const main = document.querySelector("#main");
  if (!gsap || !main) return;

  const tiltSurfaces = [
    ".category-grid--packshots > a",
    ".card .product-image",
    ".store-hero-art",
    ".learn-product-photo",
  ].join(", ");
  const tiltArtwork = ".category-shot, .product-image img, .detail-photo, img";
  const revealSelector = [
    ".store-hero-copy",
    ".product-hero-copy",
    ".product-hero-art",
    ".reference-hero-content",
    ".page-intro",
    ".category-grid--packshots",
    ".section-head",
    ".buy-grid",
    ".feature-pair",
    ".store-business-copy",
    ".pastry-hero-copy",
    ".pastry-hero-visual",
    ".pastry-range-card",
    ".story-strip",
  ].join(", ");

  gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
    const listeners = new AbortController();
    const { signal } = listeners;
    document.querySelectorAll("[data-stockist-carousel]").forEach((carousel) => {
      const logos = [...carousel.querySelectorAll(".stockist-slide img")];
      logos.forEach((logo) => {
        const card = logo.closest(".stockist-slide");
        const lift = () => gsap.to(logo, { y: -5, scale: 1.06, rotation: -2, duration: .3, ease: "back.out(2)", overwrite: true });
        const settle = () => gsap.to(logo, { y: 0, scale: 1, rotation: 0, duration: .25, ease: "power2.out", overwrite: true });
        card.addEventListener("pointerenter", lift, { signal });
        card.addEventListener("pointerleave", settle, { signal });
      });
      const entrance = new IntersectionObserver(([entry], observer) => {
        if (!entry.isIntersecting) return;
        gsap.fromTo(logos.filter((logo) => !logo.closest("[hidden]")), { y: 14, opacity: 0 }, {
          y: 0, opacity: 1, duration: .45, stagger: .06, ease: "back.out(1.5)", clearProps: "transform,opacity"
        });
        observer.disconnect();
      }, { threshold: .2 });
      entrance.observe(carousel);
      signal.addEventListener("abort", () => {
        entrance.disconnect();
        gsap.killTweensOf(logos);
        gsap.set(logos, { clearProps: "transform,opacity" });
      }, { once: true });
    });
    const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
    const entering = new Map();
    const tiltedImages = new Set();
    const basketCount = document.querySelector(".header-actions .count");
    let activeTilt;
    let basketPulse;
    let frame = 0;
    let pointerX, pointerY;

    document.documentElement.classList.add("has-gsap");

    const reveal = (element) => {
      if (element.matches(":focus-within")) return;
      const tween = gsap.fromTo(
        element,
        { y: 10, opacity: 0.86 },
        {
          y: 0,
          opacity: 1,
          duration: 0.35,
          ease: "power2.out",
          clearProps: "transform,opacity",
          onComplete: () => entering.delete(element),
        },
      );
      entering.set(element, tween);
    };

    let observer;
    if ("IntersectionObserver" in window) {
      observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          observer.unobserve(entry.target);
          reveal(entry.target);
        }
      }, { threshold: 0.12 });
      main.querySelectorAll(revealSelector).forEach((element) => observer.observe(element));

    }

    function resetTilt() {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      if (!activeTilt) return;
      const { image } = activeTilt;
      activeTilt = undefined;
      gsap.to(image, {
        rotationX: 0,
        rotationY: 0,
        y: 0,
        scale: 1,
        duration: 0.24,
        ease: "power2.out",
        overwrite: true,
        clearProps: "transform",
        onComplete: () => tiltedImages.delete(image),
      });
    }

    main.addEventListener("pointermove", (event) => {
      if (!finePointer.matches || event.pointerType !== "mouse") return;
      const surface = event.target.closest(tiltSurfaces);
      if (!surface) return resetTilt();

      if (activeTilt?.surface !== surface) {
        resetTilt();
        const image = surface.querySelector(tiltArtwork);
        if (!image) return;
        const bounds = surface.getBoundingClientRect();
        if (!bounds.width || !bounds.height) return;
        tiltedImages.add(image);
        gsap.to(image, {
          y: -3, scale: 1.025, transformPerspective: 800,
          duration: 0.24, ease: "power2.out", overwrite: true,
        });
        activeTilt = {
          surface,
          image,
          bounds,
          tiltX: gsap.quickTo(image, "rotationX", { duration: 0.24, ease: "power2.out" }),
          tiltY: gsap.quickTo(image, "rotationY", { duration: 0.24, ease: "power2.out" }),
        };
      }
      pointerX = event.clientX;
      pointerY = event.clientY;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const { bounds, tiltX, tiltY } = activeTilt;
        const x = gsap.utils.clamp(-0.5, 0.5, (pointerX - bounds.left) / bounds.width - 0.5);
        const y = gsap.utils.clamp(-0.5, 0.5, (pointerY - bounds.top) / bounds.height - 0.5);
        tiltX(-y * 12);
        tiltY(x * 14);
      });
    }, { passive: true, signal });
    main.addEventListener("pointerleave", resetTilt, { signal });
    window.addEventListener("scroll", resetTilt, { passive: true, signal });
    window.addEventListener("resize", resetTilt, { passive: true, signal });
    finePointer.addEventListener("change", resetTilt, { signal });

    document.addEventListener("store:basket-add", () => {
      if (!basketCount) return;
      basketPulse?.kill();
      basketPulse = gsap.fromTo(
        basketCount,
        { scale: 1.35, y: -2 },
        { scale: 1, y: 0, duration: 0.58, ease: "back.out(2.5)", clearProps: "transform" },
      );
    }, { signal });

    return () => {
      listeners.abort();
      observer?.disconnect();
      if (frame) cancelAnimationFrame(frame);
      for (const tween of entering.values()) tween.revert();
      for (const image of tiltedImages) {
        gsap.killTweensOf(image);
        gsap.set(image, { clearProps: "transform" });
      }
      basketPulse?.revert();
      document.documentElement.classList.remove("has-gsap");
    };
  });
})();
