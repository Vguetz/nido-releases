// Nido's landing: the eggs, and a few small behaviours. No framework.
import { eggs } from "./eggs.js";

// the source is private: installers and latest.json are published to this public repo
const REPO = "Vguetz/nido-releases";
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);

/* ── the eggs ── */
const hero = $("#hero"), stage = $(".stage"), handoff = $("#handoff"), brief = $(".brief"), download = $("#download"), copy = $(".hero-copy"), words = $(".stage-words");

// Where each egg sits, as fractions of the width and height: centre x, centre y, half-length, tilt.
// Drawn in this order, so the first ones are at the back.
const E = [
  { id: "gemini", key: "3", wide: [0.628, 0.79, 0.245, 0.16], tall: [0.66, 0.79, 0.46, 0.14], end: [0.66, 0.86, 0.2, 0.2], endTall: [0.66, 0.86, 0.38, 0.2] },
  { id: "codex", key: "2", wide: [0.368, 0.81, 0.248, -0.14], tall: [0.33, 0.81, 0.46, -0.12], end: [0.4, 0.88, 0.19, -0.22], endTall: [0.36, 0.88, 0.36, -0.2] },
  { id: "opencode", key: "4", wide: [0.858, 0.89, 0.256, 0.3], tall: [0.93, 0.95, 0.46, 0.28], end: [0.85, 0.95, 0.205, 0.5], endTall: [0.93, 0.96, 0.38, 0.45] },
  { id: "claude", key: "1", wide: [0.146, 0.89, 0.266, -0.26], tall: [0.08, 0.95, 0.48, -0.26], end: [0.17, 0.96, 0.22, -0.48], endTall: [0.08, 0.97, 0.4, -0.45] },
];
const byKey = [...E].sort((a, b) => a.key - b.key);
for (const e of E) {
  e.src = `img/shell-${e.id}.webp`;
  e.tag = $(`[data-agent="${e.id}"]`);
  e.pane = $(`[data-pane="${e.id}"]`);
  e.now = null; // sprung: x, y, s, tilt, turn
  e.v = [0, 0, 0, 0, 0];
  e.open = 0;
  e.ov = 0;
  e.tag.addEventListener("click", () => pick(e));
}

let sel = null, mx = 0, W = innerWidth, H = innerHeight, HH = 0, draw = null, last = 0, seen = 0;
const tall = () => W <= 800; // a phone
const upright = () => tall() || H > W * 1.05; // or a tablet held upright

function pick(e) {
  sel = sel === e ? null : e;
  for (const x of E) x.tag.setAttribute("aria-pressed", String(x === sel));
  seen = performance.now();
}

// the open pane: as tall as there is room for, in the proportions of the capture
function paneBox(e) {
  const pad = tall() ? 20 : Math.max(24, W * 0.028);
  const top = copy.offsetTop + copy.offsetHeight + (tall() ? 26 : 40);
  if (tall()) return { x: pad + 6, y: top, w: W - pad * 2 - 12, h: Math.max(240, HH - top - 84) };
  const w = Math.min(W * (upright() ? 0.56 : 0.46), (HH - top - (upright() ? 170 : 32)) * 0.804), h = w / 0.804;
  return { x: e.key <= "2" ? pad : W - pad - w, y: top, w, h };
}

// where an egg wants to be inside the hero
function heroSpot(e) {
  const p = upright() ? e.tall : e.wide;
  // on a short screen they shrink rather than climb over the words
  if (!sel) return [W * p[0], HH * p[1], Math.min(W * p[2], HH * p[1] - copy.offsetTop - copy.offsetHeight + 6), p[3], 0];
  const b = paneBox(sel);
  if (e === sel) {
    // it sits on the corner of its own pane
    const s = tall() ? W * 0.11 : Math.min(W * 0.05, 84);
    return [b.x + b.w - 4, b.y + s * 0.72, s, 0.24, 0];
  }
  const rest = byKey.filter((x) => x !== sel), i = rest.indexOf(e);
  if (upright()) return [W * [0.16, 0.5, 0.84][i], HH + W * (tall() ? 0.2 : 0.1), W * 0.27, [-0.2, 0, 0.2][i], 0];
  const left = sel.key <= "2", x0 = left ? b.x + b.w : 0, g = (W - b.w - b.x * (left ? 1 : 0) - (left ? 0 : W - b.x - b.w)) / 3;
  const s = Math.min(g * 0.84, HH * 0.4);
  return [x0 + g * (i + 0.5) + (left ? 16 : -16), HH * (i === 1 ? 0.84 : 0.9), s, [-0.16, 0.04, 0.2][i], 0];
}

function frame(t) {
  requestAnimationFrame(frame);
  if (document.hidden) return;
  const dt = Math.min(0.032, (t - last) / 1000 || 0.016);
  last = t;
  W = document.documentElement.clientWidth;
  H = innerHeight;
  HH = hero.offsetHeight;
  const y = scrollY, still = calm.matches;
  const heroTop = -y, st = stage.getBoundingClientRect(), hb = handoff.getBoundingClientRect(), dl = download.getBoundingClientRect();

  // springs, in the hero's own coordinates, so scrolling never lags behind
  for (const e of E) {
    const T = heroSpot(e);
    if (!still) T[1] += Math.sin(t / 2100 + e.key * 2.1) * 4;
    T[3] += mx * 0.05;
    T[4] = mx * 0.45 + (still ? 0 : Math.sin(t / 2600 + e.key * 1.7) * 0.07);
    if (!e.now || still) { e.now = T; e.v = [0, 0, 0, 0, 0]; }
    else T.forEach((to, i) => {
      const k = i === 4 ? 26 : 120, d = i === 4 ? 9 : 17.5;
      e.v[i] += ((to - e.now[i]) * k - e.v[i] * d) * dt;
      e.now[i] += e.v[i] * dt;
    });
    const go = sel === e ? 1 : 0;
    if (still) e.open = go;
    else { e.ov += ((go - e.open) * 110 - e.ov * 18.5) * dt; e.open += e.ov * dt; }
  }

  // from the hero to the hand-off: Claude's egg and Codex's end up facing each other
  const move = smooth(clamp((y - HH * 0.18) / (handoff.offsetTop - HH * 0.18)));
  const pass = still ? 0.5 : smooth(clamp((-hb.top - H * 0.12) / (hb.height - H - H * 0.3)));
  const ends = dl.top < H && dl.bottom > 0;
  let visible = false;
  E.forEach((e) => {
    let [x, yy, s, tilt, turn] = e.now;
    yy += heroTop;
    if (ends) {
      const p = upright() ? e.endTall : e.end;
      x = W * p[0]; s = W * p[2]; tilt = p[3] + mx * 0.05;
      yy = dl.top + dl.height * 1 - s * (1 - (p[1] - 0.8) * 2.2);
      turn += (dl.top / H) * 0.3;
    } else if (e.id === "claude" || e.id === "codex") {
      const me = e.id === "claude", cy = st.height * (tall() ? 0.74 : 0.72), big = tall() ? W * 0.4 : Math.min(W * 0.27, H * 0.5, cy - words.offsetHeight + 10);
      const side = W < 1100 ? 0.07 : 0.14;
      const hx = me ? (tall() ? -0.05 * W : W * side) : tall() ? W * 1.05 : W * (1 - side);
      // the one that has the brief leans towards the other
      const lean = me ? lerp(0.16, -0.06, pass) : lerp(0.06, -0.16, pass);
      x = lerp(x, hx, move);
      yy = lerp(yy, st.top + cy, move);
      s = lerp(s, big, move);
      tilt = lerp(tilt, lean, move);
      turn += (me ? 0.5 : -0.5) * move * (1 - 2 * pass) * 0.24;
    } else yy -= move * H * 0.7; // the other two get out of the way
    Object.assign(e, { x, y: yy, s, tilt, rot: turn, shadow: 0.3 });
    e.on = yy + s > -20 && yy - s < H + 20 && x + s > 0 && x - s < W ? 1 : 0;
    if (e.on) visible = true;
  });

  // the words come in once the eggs are out of their way
  words.style.opacity = still ? 1 : clamp((move - 0.72) / 0.25);

  // the brief goes across
  if (hb.top < H && hb.bottom > 0) {
    const far = tall() ? W * 0.09 : Math.min(W * 0.17, 250), k = lerp(-1, 1, pass), up = Math.sin(pass * Math.PI);
    brief.style.transform = `translate(${k * far}px, ${-up * H * 0.035}px) rotate(${k * 2.6}deg)`;
  }

  if (y < HH) {
    const small = tall();
    $(".agents").style.opacity = 1 - clamp(move * 5);
    for (const e of E) {
      const w = e.tag.offsetWidth, back = e.id === "codex" || e.id === "gemini";
      // on a phone the names make two rows
      const tx = small ? (back ? (e.id === "codex" ? W * 0.3 : W * 0.7) : e.id === "claude" ? w / 2 + 10 : W - w / 2 - 10) : e.now[0];
      const ty = HH - (small ? (back && !sel ? 112 : 56) : 72);
      const sx = small && sel ? W * [0.17, 0.5, 0.83][byKey.filter((x) => x !== sel).indexOf(e)] || tx : tx;
      e.tag.style.transform = `translate(${clamp(sx - w / 2, 8, W - w - 8)}px, ${ty}px)`;
      const b = paneBox(e), p = e.pane;
      p.style.visibility = e.open < 0.004 ? "hidden" : "visible";
      if (e.open < 0.004) continue;
      p.style.width = b.w + "px";
      p.style.height = b.h + "px";
      p.style.transform = `translate(${b.x}px, ${b.y + (1 - e.open) * (HH - b.y + 40)}px)`;
    }
  }
  if (visible || seen) draw?.(E);
  seen = visible ? 1 : 0;
}

addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") mx = e.clientX / innerWidth - 0.5; }, { passive: true });
$(".hit").addEventListener("click", (ev) => {
  const hit = [...E].reverse().find((e) => Math.hypot((ev.clientX - e.x) / (e.s * 0.62), (ev.clientY - e.y) / e.s) < 1);
  if (hit) pick(hit);
  else if (sel) pick(sel);
});

eggs($("#eggs"), E).then((d) => (draw = d)).catch(() => document.documentElement.classList.add("no-gl"));
requestAnimationFrame(frame);

/* ── the question Claude asks ── */
const shot = $("#ask-shot"), yes = $("[data-yes]");
function answer() {
  const done = !("done" in shot.dataset);
  if (done) shot.dataset.done = ""; else delete shot.dataset.done;
  $("#ask-try").hidden = done;
  $("#ask-done").hidden = !done;
  $("[data-yes-text]").textContent = done ? "Ask me again" : "Yes, run them";
}
yes.addEventListener("click", answer);

/* ── keys ── */
const inView = (el) => { const r = el.getBoundingClientRect(); return r.top < innerHeight * 0.6 && r.bottom > innerHeight * 0.35; };
addEventListener("keydown", (e) => {
  const key = e.key.toLowerCase();
  const combo = (e.ctrlKey || e.metaKey ? "ctrl+" : "") + (e.altKey ? "alt+" : "") + (e.shiftKey ? "shift+" : "") + key;
  const row = $$("[data-combo]").find((r) => r.dataset.combo === combo);
  if (row && inView($("#keyboard"))) {
    e.preventDefault();
    row.dataset.hit = "";
    setTimeout(() => delete row.dataset.hit, 700);
    return;
  }
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (inView(hero)) {
    const egg = E.find((x) => x.key === e.key);
    if (egg) pick(egg);
    else if (e.key === "Escape" && sel) pick(sel);
  } else if (key === "1" && inView($("#ask"))) answer();
});

/* ── on a Mac: its own key, and its own download first ── */
if (/Macintosh/.test(navigator.userAgent)) $$("[data-mod]").forEach((k) => (k.textContent = "⌘"));

/* ── the latest release: its version, and a direct link to the installer when there is one ── */
const release = (path) => fetch(`https://api.github.com/repos/${REPO}/releases/${path}`, { headers: { Accept: "application/vnd.github+json" } }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
release("latest").then((rel) => {
  if (!rel?.tag_name) return;
  const v = rel.tag_name.replace(/^v?/, "Version ");
  $$("[data-version]").forEach((el) => (el.textContent = v));
  // Nido-Setup.exe, Nido's own installer; the bare NSIS one if a release doesn't have it
  const assets = rel.assets || [];
  const asset = assets.find((a) => a.name === "Nido-Setup.exe") || assets.find((a) => /setup\.exe$/i.test(a.name));
  if (asset) $$("[data-download]").forEach((a) => (a.href = asset.browser_download_url));
});
// the Mac beta has a release of its own (.github/workflows/mac.yml)
release("tags/mac-beta").then((rel) => {
  const dmg = rel?.assets?.find((a) => a.name === "Nido-mac.dmg");
  if (dmg) $("[data-mac-beta] a").href = dmg.browser_download_url;
});
