// The path map: links each stop in the list to its map marker and draws the route on first view.

export function mountJourney(root) {
  const items = [...root.querySelectorAll("[data-stop]")];

  // A stop lights up in the list and on the map together: while hovered or focused (either side),
  // and after a tap or click, until another stop is tapped or the visitor taps elsewhere.
  let hovered = null;
  let pinned = null;
  const render = () =>
    items.forEach((el) => el.classList.toggle("is-active", el.dataset.stop === hovered || el.dataset.stop === pinned));

  items.forEach((el) => {
    const key = el.dataset.stop;
    el.addEventListener("pointerenter", (e) => e.pointerType === "mouse" && ((hovered = key), render()));
    el.addEventListener("pointerleave", (e) => e.pointerType === "mouse" && ((hovered = null), render()));
    el.addEventListener("focus", () => ((hovered = key), render()));
    el.addEventListener("blur", () => ((hovered = null), render()));
    el.addEventListener("click", () => ((pinned = pinned === key ? null : key), render()));
  });
  document.addEventListener("click", (e) => {
    if (pinned && !e.target.closest?.("[data-stop]")) (pinned = null), render();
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
