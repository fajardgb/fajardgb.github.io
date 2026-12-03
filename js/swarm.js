// Pixel swarm: the logo drawn as particles that scatter from the pointer and spring back.

// A soft spring with moderate damping: dots drift home over about a second instead of snapping back.
export const DEFAULTS = { spring: 0.012, damping: 0.85, radius: 90, force: 6 };
const BURST = { radius: 220, impulse: 18 };

/** Sampling gap, dot size and interaction radii for a logo drawn `logoH` px tall. */
export function tuneFor(logoH) {
  const gap = logoH < 300 ? 2 : 3;
  return {
    gap,
    dot: gap === 2 ? 1.6 : 2,
    radius: Math.min(90, Math.max(40, logoH * 0.25)),
    burstRadius: Math.min(BURST.radius, logoH * 0.9),
  };
}
const STRIDE = 6; // x, y, vx, vy, hx, hy

/** Largest aspect-preserving rect for a srcW×srcH image, centred in a padded boxW×boxH box. */
export function fitRect(srcW, srcH, boxW, boxH, pad = 0) {
  const scale = Math.min((boxW - 2 * pad) / srcW, (boxH - 2 * pad) / srcH);
  const w = srcW * scale;
  const h = srcH * scale;
  return { x: (boxW - w) / 2, y: (boxH - h) / 2, w, h };
}

/** True when a ResizeObserver size differs from the current one by at least a pixel. */
export function sizeChanged(prev, next) {
  return Math.abs(prev.w - next.w) >= 1 || Math.abs(prev.h - next.h) >= 1;
}

/** Grid points (every `gap` px) where RGBA data is more opaque than `threshold`. */
export function samplePoints(alpha, w, h, gap, threshold = 128) {
  const pts = [];
  for (let y = 0; y < h; y += gap) {
    for (let x = 0; x < w; x += gap) {
      if (alpha[(y * w + x) * 4 + 3] > threshold) pts.push([x, y]);
    }
  }
  return pts;
}

/** Particles at their home points, or scattered across a w×h area when `scatter` is given. */
export function createParticles(points, scatter) {
  const p = new Float32Array(points.length * STRIDE);
  points.forEach(([hx, hy], i) => {
    const o = i * STRIDE;
    p[o] = scatter ? scatter.rand() * scatter.w : hx;
    p[o + 1] = scatter ? scatter.rand() * scatter.h : hy;
    p[o + 4] = hx;
    p[o + 5] = hy;
  });
  return p;
}

/** Advance one frame. Returns true while anything is still moving. */
export function stepParticles(p, pointer, params) {
  const { spring, damping, radius, force } = params;
  let energy = 0;
  let farthest = 0;
  for (let o = 0; o < p.length; o += STRIDE) {
    let ax = (p[o + 4] - p[o]) * spring;
    let ay = (p[o + 5] - p[o + 1]) * spring;
    if (pointer.active) {
      const dx = p[o] - pointer.x;
      const dy = p[o + 1] - pointer.y;
      const d = Math.hypot(dx, dy);
      if (d < radius && d > 1e-4) {
        const f = force * (1 - d / radius);
        ax += (dx / d) * f;
        ay += (dy / d) * f;
      }
    }
    p[o + 2] = (p[o + 2] + ax) * damping;
    p[o + 3] = (p[o + 3] + ay) * damping;
    p[o] += p[o + 2];
    p[o + 1] += p[o + 3];
    energy += Math.abs(p[o + 2]) + Math.abs(p[o + 3]);
    farthest = Math.max(farthest, Math.abs(p[o + 4] - p[o]), Math.abs(p[o + 5] - p[o + 1]));
  }
  // Keep going until every particle is home: average speed alone hides a few stragglers.
  return farthest > 0.5 || energy > 0.01 * (p.length / STRIDE);
}

/** One-shot outward push from (x, y). */
export function burst(p, x, y, radius, impulse) {
  for (let o = 0; o < p.length; o += STRIDE) {
    let dx = p[o] - x;
    let dy = p[o + 1] - y;
    let d = Math.hypot(dx, dy);
    if (d >= radius) continue;
    if (d < 1e-4) {
      const a = Math.random() * Math.PI * 2;
      (dx = Math.cos(a)), (dy = Math.sin(a)), (d = 1);
    }
    const f = impulse * (1 - d / radius);
    p[o + 2] += (dx / d) * f;
    p[o + 3] += (dy / d) * f;
  }
}

export function mountSwarm(root) {
  const canvas = root.querySelector("canvas");
  const img = root.querySelector("img.swarm-fallback");
  const ctx = canvas?.getContext("2d");
  if (!ctx || !img) return { destroy() {} };

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const pointer = { x: 0, y: 0, active: false };
  let p = new Float32Array(0);
  let w = 0;
  let h = 0;
  let raf = 0;
  let visible = false;
  let firstLayout = true;
  let colors = { ink: "#000", accent: "#00f" };
  let tune = tuneFor(0);
  let params = DEFAULTS;

  function readColors() {
    const cs = getComputedStyle(document.documentElement);
    colors = { ink: cs.getPropertyValue("--ink").trim(), accent: cs.getPropertyValue("--accent").trim() };
  }

  function draw() {
    const s = tune.dot;
    ctx.clearRect(0, 0, w, h);
    for (const [color, accent] of [[colors.ink, false], [colors.accent, true]]) {
      ctx.fillStyle = color;
      for (let o = 0, i = 0; o < p.length; o += STRIDE, i++) {
        if ((i % 9 === 0) === accent) ctx.fillRect(p[o] - s / 2, p[o + 1] - s / 2, s, s);
      }
    }
  }

  function frame() {
    raf = 0;
    const moving = stepParticles(p, pointer, params);
    draw();
    if (moving) kick();
  }

  function kick() {
    if (reduced || raf || !visible || document.hidden) return;
    raf = requestAnimationFrame(frame);
  }

  function layout() {
    const rect = canvas.getBoundingClientRect();
    w = rect.width;
    h = rect.height;
    if (!w || !h) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const off = document.createElement("canvas");
    off.width = Math.ceil(w);
    off.height = Math.ceil(h);
    const octx = off.getContext("2d", { willReadFrequently: true });
    const fit = fitRect(img.naturalWidth, img.naturalHeight, off.width, off.height, 16);
    octx.drawImage(img, fit.x, fit.y, fit.w, fit.h);
    const data = octx.getImageData(0, 0, off.width, off.height).data;
    tune = tuneFor(fit.h);
    params = { ...DEFAULTS, radius: tune.radius };
    const pts = samplePoints(data, off.width, off.height, tune.gap);
    const scatter = firstLayout && !reduced ? { w, h, rand: Math.random } : undefined;
    p = createParticles(pts, scatter);
    firstLayout = false;
    draw();
    kick();
  }

  function toLocal(e) {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }

  if (!reduced) {
    canvas.addEventListener("pointermove", (e) => {
      [pointer.x, pointer.y] = toLocal(e);
      pointer.active = true;
      kick();
    });
    const release = () => {
      pointer.active = false;
      kick();
    };
    canvas.addEventListener("pointerleave", release);
    canvas.addEventListener("pointerup", (e) => e.pointerType !== "mouse" && release());
    canvas.addEventListener("pointercancel", release);
    canvas.addEventListener("pointerdown", (e) => {
      const [x, y] = toLocal(e);
      burst(p, x, y, tune.burstRadius, BURST.impulse);
      kick();
    });
  }

  const io = new IntersectionObserver((entries) => {
    // Several changes can arrive in one batch; the last one is the current state.
    visible = entries.at(-1).isIntersecting;
    if (visible) kick();
    else if (raf) (cancelAnimationFrame(raf), (raf = 0));
  });
  const onVisibility = () => kick();
  let resizeTimer = 0;
  const ro = new ResizeObserver(([entry]) => {
    // The first callback always fires on observe(); only a real size change should re-sample.
    const r = entry.contentRect;
    if (!sizeChanged({ w, h }, { w: r.width, h: r.height })) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(layout, 150);
  });
  const recolor = () => (readColors(), draw());
  const mo = new MutationObserver(recolor);
  const darkQuery = window.matchMedia("(prefers-color-scheme: dark)");

  function start() {
    readColors();
    root.classList.add("is-live");
    layout();
    io.observe(root);
    ro.observe(canvas);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    darkQuery.addEventListener("change", recolor);
    document.addEventListener("visibilitychange", onVisibility);
  }

  if (img.complete && img.naturalWidth) start();
  else img.addEventListener("load", start, { once: true });

  return {
    destroy() {
      if (raf) cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      mo.disconnect();
      darkQuery.removeEventListener("change", recolor);
      document.removeEventListener("visibilitychange", onVisibility);
      root.classList.remove("is-live");
    },
  };
}
