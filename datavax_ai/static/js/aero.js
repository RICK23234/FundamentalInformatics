/* Frutiger Aero behaviour: dock magnification, glossy highlights, jelly press. */

(function () {
  "use strict";

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function initDock() {
    const links = Array.from(document.querySelectorAll(".nav-link"));
    if (!links.length || reduceMotion) return;

    const nav = links[0].closest(".nav-links");
    if (!nav) return;

    let raf = 0;
    let lastX = null;

    const render = () => {
      raf = 0;
      if (lastX === null) return;
      links.forEach((link) => {
        const rect = link.getBoundingClientRect();
        const center = rect.left + rect.width / 2;
        const distance = Math.abs(lastX - center);
        const falloff = Math.exp(-Math.pow(distance / 110, 2));
        const scale = 1 + 0.42 * falloff;
        const lift = 7 * falloff;
        link.style.transform = `translateY(${-lift}px) scale(${scale.toFixed(3)})`;
        link.style.zIndex = String(1 + Math.round(falloff * 10));
      });
    };

    nav.addEventListener("pointermove", (event) => {
      lastX = event.clientX;
      if (!raf) raf = requestAnimationFrame(render);
    });

    nav.addEventListener("pointerleave", () => {
      lastX = null;
      links.forEach((link) => {
        link.style.transform = "";
        link.style.zIndex = "";
      });
    });
  }

  function initHighlights() {
    const surfaces = document.querySelectorAll(".btn, .card, .tab-btn, .feature-card");
    surfaces.forEach((node) => {
      node.addEventListener("pointermove", (event) => {
        const rect = node.getBoundingClientRect();
        const x = ((event.clientX - rect.left) / rect.width) * 100;
        const y = ((event.clientY - rect.top) / rect.height) * 100;
        node.style.setProperty("--mx", `${x}%`);
        node.style.setProperty("--my", `${y}%`);
      });
    });
  }

  function initJelly() {
    if (reduceMotion) return;
    document.addEventListener("pointerdown", (event) => {
      const target = event.target.closest(".btn, .tab-btn, .quick-dropzone, .share-dropzone");
      if (!target) return;
      target.classList.remove("is-jelly");
      void target.offsetWidth;
      target.classList.add("is-jelly");
      window.setTimeout(() => target.classList.remove("is-jelly"), 600);
    });
  }

  function initParallax() {
    if (reduceMotion) return;
    const blobs = document.querySelectorAll(".aero-blob");
    if (!blobs.length) return;
    let ticking = false;
    window.addEventListener(
      "scroll",
      () => {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(() => {
          const shift = window.scrollY * 0.06;
          blobs.forEach((blob, index) => {
            const direction = index % 2 === 0 ? 1 : -1;
            blob.style.setProperty("--scroll-shift", `${shift * direction}px`);
          });
          ticking = false;
        });
      },
      { passive: true }
    );
  }

  document.addEventListener("DOMContentLoaded", () => {
    initDock();
    initHighlights();
    initJelly();
    initParallax();
  });
})();
