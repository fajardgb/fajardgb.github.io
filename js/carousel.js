// Poster carousel: one featured slide, neighbours at the sides, autoplay with pause.

/** Index wrapped into [0, n). */
export function wrapIndex(i, n) {
  return ((i % n) + n) % n;
}

/** Position of slide i relative to the active one: 0, 1 (next), -1 (previous) or null. */
export function slotOf(i, active, n) {
  if (i === active) return 0;
  if (n < 2) return null;
  if (wrapIndex(active + 1, n) === i) return 1;
  if (wrapIndex(active - 1, n) === i) return -1;
  return null;
}

const SWIPE_PX = 40;

export function mountCarousel(root, opts = {}) {
  const interval = opts.interval ?? 6000;
  const slides = [...root.querySelectorAll(".slide")];
  const n = slides.length;
  if (!n) return { goTo() {}, destroy() {} };

  const dotsBox = root.querySelector(".carousel-dots");
  const toggle = root.querySelector(".carousel-toggle");
  const status = root.querySelector(".carousel-status");
  const track = root.querySelector(".carousel-track");
  const titles = slides.map((s) => s.querySelector(".poster-title")?.textContent.trim() ?? "");
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const paused = { user: reduced, hover: false, focus: false, offscreen: false, dialog: false };
  let active = 0;
  let timer = 0;

  const dots = slides.map((_, i) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "carousel-dot";
    b.setAttribute("aria-label", `Show poster ${i + 1}`);
    b.addEventListener("click", () => goTo(i, true));
    dotsBox?.append(b);
    return b;
  });

  slides.forEach((s, i) => {
    s.setAttribute("role", "group");
    s.setAttribute("aria-roledescription", "slide");
    s.setAttribute("aria-label", `${i + 1} of ${n}`);
  });

  function render() {
    slides.forEach((s, i) => {
      const slot = slotOf(i, active, n);
      s.dataset.slot = slot === null ? "none" : String(slot);
      const btn = s.querySelector(".poster");
      if (btn) btn.setAttribute("aria-label", `${slot === 0 ? "Open" : "Show"} poster: ${titles[i]}`);
    });
    dots.forEach((d, i) =>
      i === active ? d.setAttribute("aria-current", "true") : d.removeAttribute("aria-current")
    );
    if (toggle) {
      toggle.setAttribute("aria-label", paused.user ? "Play slideshow" : "Pause slideshow");
      toggle.classList.toggle("is-paused", paused.user);
    }
  }

  function schedule() {
    clearTimeout(timer);
    if (Object.values(paused).some(Boolean) || document.hidden) return;
    timer = setTimeout(() => goTo(active + 1, false), interval);
  }

  function goTo(i, byUser) {
    active = wrapIndex(i, n);
    render();
    if (byUser && status) status.textContent = `Poster ${active + 1} of ${n}: ${titles[active]}`;
    schedule();
  }

  // Poster clicks: side slide → bring to centre; featured → open full size.
  let suppressClick = false;
  slides.forEach((s, i) => {
    s.querySelector(".poster")?.addEventListener("click", (e) => {
      if (suppressClick) {
        suppressClick = false;
        return;
      }
      if (i !== active) return goTo(i, true);
      e.currentTarget.dispatchEvent(
        new CustomEvent("poster:open", {
          bubbles: true,
          detail: { src: e.currentTarget.dataset.full, label: titles[i] },
        })
      );
    });
  });

  root.querySelector(".carousel-prev")?.addEventListener("click", () => goTo(active - 1, true));
  root.querySelector(".carousel-next")?.addEventListener("click", () => goTo(active + 1, true));
  toggle?.addEventListener("click", () => {
    paused.user = !paused.user;
    render();
    schedule();
  });

  root.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") goTo(active - 1, true);
    else if (e.key === "ArrowRight") goTo(active + 1, true);
    else return;
    e.preventDefault();
    // A poster that had focus may now be hidden; keep focus on the featured one.
    if (document.activeElement?.closest(".slide")) slides[active].querySelector(".poster")?.focus();
  });

  // Stay put while the full-size viewer is open, whoever opened it (a poster here or a
  // publication figure); script.js sends poster:close when it shuts.
  const onViewerOpen = () => ((paused.dialog = true), schedule());
  const onViewerClose = () => ((paused.dialog = false), schedule());
  document.addEventListener("poster:open", onViewerOpen);
  document.addEventListener("poster:close", onViewerClose);

  // Swipe (horizontal only; vertical movement stays with the page).
  let start = null;
  track?.addEventListener("pointerdown", (e) => (start = { x: e.clientX, y: e.clientY }));
  track?.addEventListener("pointerup", (e) => {
    if (!start) return;
    const dx = e.clientX - start.x;
    const dy = e.clientY - start.y;
    start = null;
    if (Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy)) {
      suppressClick = true;
      setTimeout(() => (suppressClick = false), 0);
      goTo(active + (dx < 0 ? 1 : -1), true);
    }
  });

  // Pause while hovered, focused, offscreen or the tab is hidden.
  root.addEventListener("pointerenter", (e) => {
    if (e.pointerType === "mouse") (paused.hover = true), schedule();
  });
  root.addEventListener("pointerleave", (e) => {
    if (e.pointerType === "mouse") (paused.hover = false), schedule();
  });
  root.addEventListener("focusin", () => ((paused.focus = true), schedule()));
  root.addEventListener("focusout", (e) => {
    if (!root.contains(e.relatedTarget)) (paused.focus = false), schedule();
  });
  const io = new IntersectionObserver((entries) => {
    // Several changes can arrive in one batch; the last one is the current state.
    paused.offscreen = !entries.at(-1).isIntersecting;
    schedule();
  });
  io.observe(root);
  const onVisibility = () => schedule();
  document.addEventListener("visibilitychange", onVisibility);

  root.classList.add("is-live");
  render();
  schedule();

  return {
    goTo: (i) => goTo(i, true),
    destroy() {
      clearTimeout(timer);
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("poster:open", onViewerOpen);
      document.removeEventListener("poster:close", onViewerClose);
      root.classList.remove("is-live");
    },
  };
}
