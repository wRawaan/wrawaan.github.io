// ASCII dividers: a shimmering row of characters between your sections, with a little comet that crosses it.
// They are added automatically between every pair of <section>s inside <main>. No HTML changes needed.
// To skip one, add data-no-divider to the section that comes AFTER it.
(() => {
  // ---- Settings you can tweak ----
  const SELECTOR = "main > section";   // which sections get a divider before them (the first one never does)
  const FPS = 14;                      // how often the characters change (lower = calmer and lighter)
  const COMET = true;                  // the little shooting star that crosses each divider
  const RAMP = " .:-=+*";              // from empty to brightest (plain ASCII only)

  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const sections = [...document.querySelectorAll(SELECTOR)];
  if (sections.length < 2) return;

  const style = document.createElement("style");
  style.textContent = `
    .ascii-divider { max-width: 64rem; margin: 0 auto; padding: 0 1.5rem; overflow: hidden; pointer-events: none;
                     opacity: 0; transition: opacity 1.2s ease; }
    .ascii-divider.in { opacity: 1; }
    .ad-row { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: .8rem; line-height: 1.2;
              letter-spacing: .35em; white-space: pre; text-align: center; color: transparent; user-select: none;
              background: linear-gradient(90deg, #9fb4ff, #e8d9a8 50%, #9fb4ff);
              -webkit-background-clip: text; background-clip: text;
              -webkit-mask-image: linear-gradient(90deg, transparent, #000 14%, #000 86%, transparent);
              mask-image: linear-gradient(90deg, transparent, #000 14%, #000 86%, transparent); }
  `;
  document.head.appendChild(style);

  const items = [];
  sections.forEach((sec, i) => {
    if (i === 0 || sec.hasAttribute("data-no-divider")) return;
    const el = document.createElement("div");
    el.className = "ascii-divider";
    el.setAttribute("aria-hidden", "true");
    const row = document.createElement("div");
    row.className = "ad-row";
    el.appendChild(row);
    sec.parentNode.insertBefore(el, sec);
    items.push({ el, row, cols: 41, seed: Math.random() * 100, visible: false });
  });
  if (!items.length) return;

  // Work out how many characters fit across each divider
  function measure() {
    const row = items[0].row, probe = document.createElement("span");
    probe.style.cssText = "display:inline-block;white-space:pre";
    probe.textContent = "0".repeat(40);
    row.textContent = "";
    row.appendChild(probe);
    const charW = probe.getBoundingClientRect().width / 40 || 10;   // width of one character, spacing included
    probe.remove();
    for (const it of items) {
      const w = it.el.clientWidth - 48;                     // minus the side padding
      let cols = Math.max(21, Math.floor(w / charW));
      if (cols % 2 === 0) cols--;                            // an odd count keeps a true centre character
      it.cols = cols;
    }
  }

  const rand = (a, b, c) => { const x = Math.sin(a * 12.9898 + b * 78.233 + c) * 43758.5453; return x - Math.floor(x); };

  function draw(it, t) {
    const n = it.cols, mid = (n - 1) / 2, top = RAMP.length - 1;
    const head = COMET ? Math.floor((t * 20 + it.seed * 3) % (n + 46)) - 14 : -99;   // comet position (a whole column)
    let out = "";
    for (let i = 0; i < n; i++) {
      const env = Math.max(0, 1 - Math.abs(i - mid) / mid);                          // brightest in the middle, fading to the edges
      const wave = 0.5 + 0.5 * Math.sin(i * 0.5 - t * 1.6 + it.seed);   // a ripple drifting along the row
      let v = Math.pow(env, 0.7) * (0.3 + 0.7 * wave);
      if (rand(i, Math.floor(t * 6), it.seed) > 0.97) v += 0.5;          // the odd twinkle
      let idx = Math.round(v * top);
      const dh = head - i;                                               // distance behind the comet's head
      if (dh >= 0 && dh <= top - 1) idx = Math.max(idx, top - dh);
      out += i === mid ? (Math.floor(t * 2) % 2 ? "+" : "*") : RAMP[Math.max(0, Math.min(top, idx))];
    }
    it.row.textContent = out;
  }

  // ---- Animate only the dividers that are on screen ----
  let running = false, last = 0;
  function loop(now) {
    if (now - last >= 1000 / FPS) {
      last = now;
      for (const it of items) if (it.visible) draw(it, now / 1000);
    }
    if (items.some((it) => it.visible)) requestAnimationFrame(loop); else running = false;
  }
  function start() { if (!running && !reduceMotion) { running = true; requestAnimationFrame(loop); } }

  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      const it = items.find((x) => x.el === e.target);
      it.visible = e.isIntersecting;
      if (e.isIntersecting) { it.el.classList.add("in"); if (reduceMotion) draw(it, 0); }
    }
    start();
  }, { rootMargin: "120px" });

  measure();
  items.forEach((it) => { draw(it, 0); io.observe(it.el); });
  addEventListener("resize", () => { measure(); items.forEach((it) => draw(it, performance.now() / 1000)); });
  document.fonts && document.fonts.ready.then(() => { measure(); items.forEach((it) => draw(it, 0)); });
})();
