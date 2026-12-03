// Small enhancements: theme toggle, mobile menu, active nav, poster viewer.
(function () {
  const root = document.documentElement;
  root.classList.add("js");

  document.addEventListener("DOMContentLoaded", () => {
    // Theme toggle
    const themeBtn = document.getElementById("theme-toggle");
    const isDark = () =>
      root.dataset.theme
        ? root.dataset.theme === "dark"
        : window.matchMedia("(prefers-color-scheme: dark)").matches;
    const labelTheme = () =>
      themeBtn.setAttribute("aria-label", isDark() ? "Switch to light theme" : "Switch to dark theme");
    labelTheme();
    themeBtn.addEventListener("click", () => {
      const next = isDark() ? "light" : "dark";
      root.dataset.theme = next;
      try {
        localStorage.setItem("theme", next);
      } catch (e) {}
      labelTheme();
    });

    // Mobile menu
    const menuBtn = document.getElementById("menu-toggle");
    const nav = document.getElementById("site-nav");
    const setMenu = (open) => {
      nav.classList.toggle("is-open", open);
      menuBtn.setAttribute("aria-expanded", String(open));
      menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    };
    menuBtn.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
    nav.addEventListener("click", (e) => {
      if (e.target.closest("a")) setMenu(false);
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && nav.classList.contains("is-open")) {
        setMenu(false);
        menuBtn.focus();
      }
    });

    // In-page links (nav, "Get in touch", skip link) scroll to their section without adding
    // "#contact" and the like to the address. Without JavaScript they work as ordinary anchors.
    const goTo = (id) => {
      const target = id === "top" ? document.body : document.getElementById(id);
      if (!target) return false;
      if (id === "top") window.scrollTo({ top: 0 });
      else target.scrollIntoView();
      // Move keyboard focus along with the view, without a second jump.
      if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
      return true;
    };
    document.addEventListener("click", (e) => {
      const a = e.target.closest('a[href^="#"]');
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (goTo(a.getAttribute("href").slice(1))) e.preventDefault();
    });
    // A shared link like /#contact still opens at Contact; then the address is tidied up.
    if (location.hash) {
      const id = decodeURIComponent(location.hash.slice(1));
      history.replaceState(null, "", location.pathname + location.search);
      if (document.getElementById(id)) document.getElementById(id).scrollIntoView({ behavior: "instant" });
    }

    // Header border once scrolled
    const header = document.querySelector(".site-header");
    const onScroll = () => header.classList.toggle("is-scrolled", window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    // Mark the section in view in the nav
    const links = [...nav.querySelectorAll('a[href^="#"]')];
    const byId = new Map(links.map((a) => [a.getAttribute("href").slice(1), a]));
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          links.forEach((a) => a.removeAttribute("aria-current"));
          const a = byId.get(entry.target.id);
          if (a) a.setAttribute("aria-current", "true");
        });
      },
      { rootMargin: "-45% 0px -50% 0px" }
    );
    document.querySelectorAll("main section[id]").forEach((s) => io.observe(s));

    // Poster viewer
    const box = document.getElementById("lightbox");
    const boxImg = box.querySelector("img");
    let opener = null;
    // The carousel (js/carousel.js) and the publication figures ask for an image with a "poster:open" event.
    document.addEventListener("poster:open", (e) => {
      opener = e.target;
      boxImg.src = e.detail.src;
      boxImg.alt = `${e.detail.kind ?? "Poster"}: ${e.detail.label}`;
      box.showModal();
    });
    document.querySelectorAll(".pub-fig").forEach((btn) => {
      const title = btn.closest(".pub")?.querySelector(".pub-title")?.textContent.trim() ?? "";
      btn.setAttribute("aria-label", `Open figure: ${title}`);
      btn.addEventListener("click", () =>
        btn.dispatchEvent(
          new CustomEvent("poster:open", { bubbles: true, detail: { src: btn.dataset.full, label: title, kind: "Figure" } })
        )
      );
    });
    box.querySelector(".lightbox-close").addEventListener("click", () => box.close());
    box.addEventListener("click", (e) => {
      if (e.target === box) box.close();
    });
    box.addEventListener("close", () => {
      if (!opener) return;
      opener.focus();
      opener.dispatchEvent(new CustomEvent("poster:close", { bubbles: true }));
    });
  });
})();
