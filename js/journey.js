// "Path so far": links each stop in the list to its map marker and draws the route on first view.

export function mountJourney(root) {
  const items = [...root.querySelectorAll("[data-stop]")];

  const setActive = (key, on) =>
    items.forEach((el) => el.dataset.stop === key && el.classList.toggle("is-active", on));

  items.forEach((el) => {
    const key = el.dataset.stop;
    el.addEventListener("pointerenter", () => setActive(key, true));
    el.addEventListener("pointerleave", () => setActive(key, false));
    el.addEventListener("focus", () => setActive(key, true));
    el.addEventListener("blur", () => setActive(key, false));
  });

  const io = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      root.classList.add("is-drawn");
      io.disconnect();
    },
    { threshold: 0.2 }
  );
  io.observe(root.querySelector(".journey-maps") ?? root);
}
