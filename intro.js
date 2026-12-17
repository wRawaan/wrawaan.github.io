// Intro screen: your name "decodes" out of random ASCII characters, then the page fades in.
// Load this in the <head>, right after <title>, so the page never flashes before the intro.
(() => {
  // ---- Settings you can tweak ----
  const NAME = "";                       // leave blank to use the part of <title> before the "|"
  const ROLE = "";                       // leave blank to use the part of <title> after the "|"
  const GREETING = "> waking the stars";
  const SHOW = "session";                // "session" = once per browser session, "once" = only the very first visit, "always"
  const GLYPHS = "!<>-_\\/[]{}=+*^?#.:~|";

  const params = new URLSearchParams(location.search);
  const forced = params.has("intro");    // open index.html?intro to replay it while testing
  if (!forced) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    try {
      const store = SHOW === "once" ? localStorage : sessionStorage;
      if (SHOW !== "always" && store.getItem("intro-seen")) return;
    } catch (e) {}
  }

  const parts = document.title.split("|").map((s) => s.trim());
  const name = NAME || parts[0] || "Welcome";
  const role = (ROLE || parts[1] || "").toUpperCase();

  const root = document.documentElement;
  root.classList.add("intro-on");

  const style = document.createElement("style");
  style.textContent = `
    html.intro-on { overflow: hidden; }
    /* hold the page's own entrance animations until the intro is over */
    html.intro-on *:not(#intro):not(#intro *), html.intro-on *:not(#intro):not(#intro *)::before, html.intro-on *:not(#intro):not(#intro *)::after { animation-play-state: paused !important; }
    #intro { position: fixed; inset: 0; z-index: 40; display: grid; place-items: center; background: #05070f;
             font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
             transition: opacity .9s ease, visibility .9s ease; }
    #intro.fast { transition-duration: .35s; }
    #intro.out { opacity: 0; visibility: hidden; }
    #intro .in-wrap { text-align: center; padding: 0 1.5rem; }
    #intro .in-hello { height: 1.4em; font-size: .9rem; letter-spacing: .12em; color: #a9b0c6; }
    #intro .in-hello::after { content: "_"; margin-left: 2px; animation: in-blink 1s steps(1) infinite; }
    #intro .in-name { margin-top: 1.4rem; min-height: 1.3em; font-size: clamp(1.8rem, 6vw, 3.6rem); letter-spacing: .18em;
                      color: #f4f1ea; text-shadow: 0 0 30px rgba(232, 217, 168, .35); white-space: pre; }
    #intro .in-role { margin-top: 1rem; min-height: 1.4em; font-size: clamp(.75rem, 2vw, 1rem); letter-spacing: .3em; color: #e8d9a8; white-space: pre; }
    #intro .u { color: #9fb4ff; opacity: .75; }
    #intro .in-skip { position: absolute; bottom: 1.5rem; left: 0; right: 0; text-align: center; font-size: .75rem; letter-spacing: .1em; color: rgba(169, 176, 198, .55); }
    @keyframes in-blink { 50% { opacity: 0; } }
  `;
  document.head.appendChild(style);

  const el = document.createElement("div");
  el.id = "intro";
  el.setAttribute("aria-hidden", "true");
  el.innerHTML = '<div class="in-wrap"><div class="in-hello"></div><div class="in-name"></div><div class="in-role"></div></div>' +
                 '<div class="in-skip">click or press any key to skip</div>';
  root.appendChild(el);
  const helloEl = el.querySelector(".in-hello"), nameEl = el.querySelector(".in-name"), roleEl = el.querySelector(".in-role");

  let skipped = false, finished = false;
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const esc = (c) => c.replace(/[&<>]/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[m]));

  // Types a line one character at a time
  async function type(node, text, speed) {
    for (let i = 1; i <= text.length && !skipped; i++) { node.textContent = text.slice(0, i); await sleep(speed); }
    node.textContent = text;
  }

  // Shows random characters that settle, one by one, into the real text
  function scramble(node, text, duration) {
    return new Promise((resolve) => {
      const chars = [...text];
      const plan = chars.map((c) => {
        const start = Math.random() * duration * 0.4;
        return { c, start, end: start + duration * 0.3 + Math.random() * duration * 0.3, g: "" };
      });
      const t0 = performance.now();
      let lastDraw = 0;
      (function tick(now) {
        if (skipped) { node.textContent = text; return resolve(); }
        const t = now - t0;
        if (now - lastDraw > 40 || t >= duration) {          // about 25 flickers per second
          lastDraw = now;
          node.innerHTML = plan.map((p) => {
            if (p.c === " " || t >= p.end) return esc(p.c);
            if (t < p.start) return "&nbsp;";
            if (!p.g || Math.random() < 0.35) p.g = GLYPHS[(Math.random() * GLYPHS.length) | 0];
            return '<span class="u">' + esc(p.g) + "</span>";
          }).join("");
        }
        if (t >= duration) { node.textContent = text; return resolve(); }
        requestAnimationFrame(tick);
      })(t0);
    });
  }

  function finish() {
    if (finished) return;
    finished = true;
    if (skipped) el.classList.add("fast");
    el.classList.add("out");
    root.classList.remove("intro-on");                    // the page's own animations start under the fade
    try { (SHOW === "once" ? localStorage : sessionStorage).setItem("intro-seen", "1"); } catch (e) {}
    window.dispatchEvent(new Event("intro:done"));
    removeEventListener("keydown", skip);
    removeEventListener("pointerdown", skip);
    setTimeout(() => { el.remove(); style.remove(); }, 1000);
  }
  function skip(e) {
    if (e.type === "keydown" && ["Shift", "Control", "Alt", "Meta", "Tab"].includes(e.key)) return;
    skipped = true;
    finish();
  }
  addEventListener("keydown", skip);
  addEventListener("pointerdown", skip);
  setTimeout(finish, 10000);                              // safety net: never trap the visitor

  (async () => {
    await type(helloEl, GREETING, 38);
    await sleep(180);
    await scramble(nameEl, name, 1500);
    await sleep(140);
    if (role) await scramble(roleEl, role, 900);
    await sleep(800);
    finish();
  })();
})();