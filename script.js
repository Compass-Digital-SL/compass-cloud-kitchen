// GHOSTLADLE: one sample late-night order over a 3D night city.
// Concept site by Compass Digital. Contacts below are Compass Digital's own.

const CONFIG = {
  brand: "GHOSTLADLE",
  whatsapp: "94763651998",
  phoneDisplay: "+94 76 365 1998",
  email: "info@compassdigital.space",
  location: "Colombo, Sri Lanka",
};

// The sample story: what the lock screen says at each stop.
const STOPS = [
  { status: "Waiting for an order", clock: "21:46", minutes: 0 },
  { status: "Order placed", clock: "21:47", minutes: 0, title: "Order placed", body: "The kitchen has your ticket." },
  { status: "Cooking", clock: "21:49", minutes: 2, title: "Cooking now", body: "Your order is on the line." },
  { status: "Packed", clock: "21:58", minutes: 11, title: "Packed and sealed", body: "Waiting on the pickup shelf." },
  { status: "On the way", clock: "22:03", minutes: 16, title: "Rider on the way", body: "Watch the route on your map." },
  { status: "Delivered", clock: "22:19", minutes: 32, title: "Delivered", body: "Your rider is at the door." },
];

const root = document.documentElement;
const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isSmall = window.matchMedia("(max-width: 820px)").matches;

const hasWebGL = (() => {
  try {
    const c = document.createElement("canvas");
    return !!(window.WebGLRenderingContext && (c.getContext("webgl2") || c.getContext("webgl")));
  } catch (e) {
    return false;
  }
})();

const use3D = hasWebGL && !reduceMotion && typeof window.gsap !== "undefined";

const state = { idx: 0, q: 0, shown: -1 };

const ICON = '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M20 4c-7 0-12 5-12 12v18l4-3 4 3 4-3 4 3 4-3 4 3V16c0-7-5-12-12-12z" fill="currentColor"/></svg>';

const chapters = [...document.querySelectorAll(".chapter")];
const pushes = document.querySelector(".pushes");
const statusEl = document.querySelector("[data-status]");
const clockEl = document.querySelector("[data-clock]");
const elapsedEl = document.querySelector("[data-elapsed]");
const segLinks = [...document.querySelectorAll("[data-seg]")];

function minutesToClock(m) {
  const total = 21 * 60 + 47 + Math.round(m);
  const h = Math.floor(total / 60) % 24;
  return String(h).padStart(2, "0") + ":" + String(total % 60).padStart(2, "0");
}

// Lock-screen stack: shows notifications 1..idx, newest on top.
function renderPushes(idx) {
  if (!pushes || idx === state.shown) return;
  state.shown = idx;
  pushes.innerHTML = "";
  for (let i = idx; i >= Math.max(1, idx - 2); i--) {
    const s = STOPS[i];
    const el = document.createElement("div");
    el.className = "push";
    el.innerHTML = '<span class="push-icon">' + ICON + '</span><span class="push-meta"><span>' + CONFIG.brand + '</span><span>' + (i === idx ? "now" : s.clock) + '</span></span><span class="push-text"><b></b><span></span></span>';
    el.querySelector("b").textContent = s.title;
    el.querySelector(".push-text > span").textContent = s.body;
    pushes.appendChild(el);
  }
}

// Order tracker sheet (the page's nav).
function updateSheet(idx, q) {
  const s = STOPS[idx];
  statusEl.textContent = s.status;
  const next = STOPS[Math.min(idx + 1, STOPS.length - 1)];
  const mins = idx === 0 ? 0 : s.minutes + (next.minutes - s.minutes) * (idx < 5 ? q : 0);
  clockEl.textContent = idx === 0 ? s.clock : minutesToClock(mins);
  elapsedEl.textContent = String(Math.round(mins));
  segLinks.forEach((a, i) => {
    const n = i + 1;
    a.classList.toggle("is-done", n < idx);
    a.querySelector(".seg").style.setProperty("--fill", n === idx ? String(Math.min(1, 0.15 + q)) : n < idx ? "1" : "0");
    if (n === idx) a.setAttribute("aria-current", "step");
    else a.removeAttribute("aria-current");
  });
}

function setupSheet() {
  // the tracker belongs to the story: it slides away once the order has been delivered
  const sheet = document.querySelector(".sheet");
  const story = document.getElementById("story");
  new IntersectionObserver(([en]) => {
    sheet.classList.toggle("is-away", !en.isIntersecting && en.boundingClientRect.top < 0);
    if (pushes) pushes.classList.toggle("is-away", !en.isIntersecting);
  }).observe(story);
  const toggle = document.querySelector(".sheet-toggle");
  const more = document.getElementById("sheet-more");
  toggle.addEventListener("click", () => {
    const open = toggle.getAttribute("aria-expanded") === "true";
    toggle.setAttribute("aria-expanded", String(!open));
    toggle.textContent = open ? "More" : "Less";
    more.hidden = open;
  });
  more.addEventListener("click", (e) => {
    if (e.target.closest("a")) { more.hidden = true; toggle.setAttribute("aria-expanded", "false"); toggle.textContent = "More"; }
  });
}

// Scroll story: which chapter is active and how far through it we are.
function setupStory() {
  const { gsap, ScrollTrigger } = window;
  if (!gsap || !ScrollTrigger) {
    // No GSAP: keep the tracker in step with a simple observer.
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => { if (en.isIntersecting) { const i = +en.target.dataset.stop; state.idx = i; renderPushes(i); updateSheet(i, 0.5); } });
    }, { threshold: 0.4 });
    chapters.forEach((c) => io.observe(c));
    return;
  }
  gsap.registerPlugin(ScrollTrigger);
  chapters.forEach((ch, i) => {
    const portal = ch.querySelector(".portal");
    const card = ch.querySelector(".card");
    ScrollTrigger.create({
      trigger: ch,
      start: use3D ? "top top" : "top 60%",
      end: use3D ? "bottom bottom" : "bottom 40%",
      onToggle: (self) => { if (self.isActive) { state.idx = i; renderPushes(i); } },
      onUpdate: (self) => {
        if (state.idx === i) state.q = self.progress;
        if (use3D) paintChapter(i, self.progress, portal, card);
        if (state.idx === i) updateSheet(i, self.progress);
      },
    });
  });
  if (use3D) {
    ScrollTrigger.create({
      trigger: "#story", start: "top bottom", end: "bottom top",
      toggleClass: { targets: "#city", className: "is-on" },
    });
  }
}

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Each stop: the city first, then the photo opens like a portal from the 3D point and we move into it.
function paintChapter(i, q, portal, card) {
  if (card) card.style.setProperty("--card", String(smooth(0.08, 0.2, q) * (1 - smooth(0.86, 0.97, q))));
  if (!portal || i === 0) return;
  const open = smooth(0.22, 0.52, q) * (1 - smooth(0.8, 0.96, q));
  const diag = Math.hypot(window.innerWidth, window.innerHeight);
  portal.style.clipPath = "circle(" + (open * diag).toFixed(1) + "px at var(--px, 50%) var(--py, 50%))";
  portal.style.setProperty("--zoom", (1.35 - 0.3 * smooth(0.22, 0.75, q)).toFixed(3));
}

// Box tower: twists with scroll, turns with drag, opens a photo on tap.
function setupTower() {
  const tower = document.querySelector("[data-tower]");
  const stack = tower && tower.querySelector(".stack");
  if (!stack) return;
  let ry = -24;
  let dragging = false, startX = 0, startRy = 0, moved = 0;
  const apply = () => stack.style.setProperty("--ry", ry + "deg");
  tower.addEventListener("pointerdown", (e) => { dragging = true; moved = 0; startX = e.clientX; startRy = ry; });
  window.addEventListener("pointermove", (e) => {
    if (!dragging) return;
    moved = Math.abs(e.clientX - startX);
    ry = startRy + (e.clientX - startX) * 0.5; apply();
  });
  window.addEventListener("pointerup", () => { dragging = false; });
  tower.addEventListener("click", (e) => { if (moved > 6) { e.preventDefault(); e.stopPropagation(); } }, true);
  if (window.gsap && window.ScrollTrigger && !reduceMotion) {
    window.ScrollTrigger.create({
      trigger: tower, start: "top bottom", end: "bottom top",
      onUpdate: (self) => {
        stack.style.setProperty("--twist", (4 + self.progress * 16).toFixed(1) + "deg");
        if (!dragging) { ry = -60 + self.progress * 80; apply(); }
      },
    });
  }
  const viewer = document.querySelector(".viewer");
  const vImg = viewer.querySelector("img");
  stack.querySelectorAll(".box").forEach((box) => {
    box.addEventListener("click", () => {
      vImg.src = box.dataset.full;
      vImg.alt = box.dataset.alt;
      viewer.querySelector("#viewer-title").textContent = box.dataset.name + " (sample dish)";
      viewer.querySelector(".viewer-cap span").textContent = "Photo: " + box.dataset.credit;
      if (typeof viewer.showModal === "function") viewer.showModal();
      else window.open(box.dataset.full, "_blank", "noopener");
    });
  });
  viewer.addEventListener("click", (e) => { if (e.target === viewer) viewer.close(); });
}

// Phone order form: four app screens, ending in a WhatsApp or email message.
function setupOrderForm() {
  const form = document.getElementById("order-form");
  if (!form) return;
  const track = form.querySelector(".track");
  const tabs = [...form.querySelectorAll('[role="tab"]')];
  const screens = [...form.querySelectorAll(".screen")];
  const countEl = form.querySelector("[data-count]");
  const preview = form.querySelector("[data-preview]");
  const errorEl = form.querySelector("[data-error]");
  const wa = form.querySelector("[data-wa]");
  const mail = form.querySelector("[data-mail]");
  const qty = new Map();

  function go(n, focus) {
    track.style.setProperty("--screen", n);
    tabs.forEach((t, i) => { t.setAttribute("aria-selected", String(i === n)); t.tabIndex = i === n ? 0 : -1; });
    screens.forEach((s, i) => { s.inert = i !== n; });
    if (n === 3) buildMessage();
    if (focus) tabs[n].focus();
  }
  tabs.forEach((t, i) => {
    t.addEventListener("click", () => go(i));
    t.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        go((i + (e.key === "ArrowRight" ? 1 : tabs.length - 1)) % tabs.length, true);
      }
    });
  });
  form.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => go(+b.dataset.go, true)));

  form.querySelectorAll(".dishes li").forEach((li) => {
    const out = li.querySelector("output");
    li.querySelectorAll("[data-step]").forEach((b) => b.addEventListener("click", () => {
      const n = Math.max(0, Math.min(20, (qty.get(li.dataset.dish) || 0) + +b.dataset.step));
      qty.set(li.dataset.dish, n);
      out.textContent = n;
      li.classList.toggle("on", n > 0);
      countEl.textContent = [...qty.values()].reduce((a, v) => a + v, 0);
    }));
  });

  form.addEventListener("change", (e) => {
    if (e.target.name === "when") form.classList.toggle("is-later", e.target.value === "Later");
  });
  form.addEventListener("input", () => { if (track.style.getPropertyValue("--screen") === "3") buildMessage(); });
  form.addEventListener("submit", (e) => e.preventDefault());

  function buildMessage() {
    const data = new FormData(form);
    const items = [...qty.entries()].filter(([, n]) => n > 0);
    const name = (data.get("name") || "").trim();
    const phone = (data.get("phone") || "").trim();
    const missing = [];
    if (!items.length) missing.push("at least one dish");
    if (!name) missing.push("your name");
    if (!phone) missing.push("your phone number");
    const when = data.get("when") === "Later" && data.get("time") ? "Later, around " + data.get("time") : data.get("when");
    const lines = [
      "Hello, I'd like to request an order from the " + CONFIG.brand + " concept site.",
      "",
      ...items.map(([dish, n]) => n + " x " + dish),
      "",
      "Area: " + ((data.get("area") || "").trim() || "not given"),
      "Address or landmark: " + ((data.get("address") || "").trim() || "not given"),
      "When: " + when,
      "Name: " + (name || "not given"),
      "Phone: " + (phone || "not given"),
    ];
    const note = (data.get("note") || "").trim();
    if (note) lines.push("Note: " + note);
    const text = lines.join("\n");
    preview.textContent = text;
    const ready = missing.length === 0;
    errorEl.hidden = ready;
    errorEl.textContent = ready ? "" : "Still needed: " + missing.join(", ") + ".";
    [wa, mail].forEach((a) => a.setAttribute("aria-disabled", String(!ready)));
    wa.href = "https://wa.me/" + CONFIG.whatsapp + "?text=" + encodeURIComponent(text);
    mail.href = "mailto:" + CONFIG.email + "?subject=" + encodeURIComponent(CONFIG.brand + " order request") + "&body=" + encodeURIComponent(text);
  }
  go(0);
}

// ---------- 3D night city ----------
async function startCity() {
  const canvas = document.getElementById("city");
  let T;
  try {
    T = await import("./assets/vendor/three.bundle.js");
  } catch (e) {
    root.classList.add("static");
    return;
  }

  const renderer = new T.WebGLRenderer({ canvas, antialias: !isSmall, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isSmall ? 1.5 : 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;

  const scene = new T.Scene();
  const NIGHT = new T.Color("#160854");
  scene.background = NIGHT;
  scene.fog = new T.Fog(NIGHT, 60, 260);
  const camera = new T.PerspectiveCamera(isSmall ? 62 : 48, window.innerWidth / window.innerHeight, 0.3, 600);

  scene.add(new T.HemisphereLight("#7a5cff", "#0a0420", 0.9));
  const moon = new T.DirectionalLight("#c9c0ff", 1.1);
  moon.position.set(-80, 140, 60);
  scene.add(moon);

  // seeded random so the city is the same every visit
  let seed = 4719;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  const BLOCK = 24, HALF = 9;
  const K = new T.Vector3(-48, 0, 24);   // the ghost kitchen
  const H = new T.Vector3(48, 0, -48);   // the customer's tower

  // ground with street grid
  const gc = document.createElement("canvas");
  gc.width = gc.height = 1024;
  const g = gc.getContext("2d");
  g.fillStyle = "#1c0b5c"; g.fillRect(0, 0, 1024, 1024);
  const cell = 1024 / 20;
  for (let i = 0; i < 20; i++) {
    for (let j = 0; j < 20; j++) {
      g.fillStyle = "#2a1380";
      g.fillRect(i * cell + cell * 0.125, j * cell + cell * 0.125, cell * 0.75, cell * 0.75);
    }
  }
  g.strokeStyle = "rgba(207,198,255,.25)"; g.setLineDash([6, 8]); g.lineWidth = 1.5;
  for (let i = 0; i <= 20; i++) {
    g.beginPath(); g.moveTo(i * cell, 0); g.lineTo(i * cell, 1024); g.stroke();
    g.beginPath(); g.moveTo(0, i * cell); g.lineTo(1024, i * cell); g.stroke();
  }
  const groundTex = new T.CanvasTexture(gc);
  groundTex.colorSpace = T.SRGBColorSpace;
  const ground = new T.Mesh(new T.PlaneGeometry(480, 480), new T.MeshStandardMaterial({ map: groundTex, roughness: 0.9 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(12, 0, 12); // aligns painted blocks with BLOCK grid (480/20 = 24)
  scene.add(ground);

  // window texture for the towers
  const wc = document.createElement("canvas");
  wc.width = 64; wc.height = 128;
  const w = wc.getContext("2d");
  w.fillStyle = "#170a4d"; w.fillRect(0, 0, 64, 128);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 8; x++) {
      const r = rnd();
      w.fillStyle = r > 0.78 ? "#fff4d6" : r > 0.7 ? "#9fefff" : r > 0.62 ? "#c6b8ff" : "#24116b";
      w.fillRect(x * 8 + 2, y * 8 + 2, 4, 5);
    }
  }
  const winTex = new T.CanvasTexture(wc);
  winTex.colorSpace = T.SRGBColorSpace;
  winTex.wrapS = winTex.wrapT = T.RepeatWrapping;
  winTex.magFilter = T.LinearFilter;

  function boxWithWindows(wd, ht, dp, x, z) {
    const geo = new T.BoxGeometry(wd, ht, dp);
    const uv = geo.attributes.uv;
    // scale UVs so windows keep their size on every face (faces: +x,-x,+y,-y,+z,-z)
    for (let f = 0; f < 6; f++) {
      const sx = f < 2 ? dp / 8 : wd / 8;
      const sy = f === 2 || f === 3 ? dp / 8 : ht / 16;
      for (let v = 0; v < 4; v++) {
        const k = f * 4 + v;
        uv.setXY(k, uv.getX(k) * sx, (f === 2 || f === 3) ? 0 : uv.getY(k) * sy);
      }
    }
    geo.translate(x, ht / 2, z);
    return geo;
  }

  const towers = [];
  for (let gx = -6; gx <= 6; gx++) {
    for (let gz = -6; gz <= 6; gz++) {
      const cx = gx * BLOCK, cz = gz * BLOCK;
      if ((cx === K.x && cz === K.z) || (cx === H.x && cz === H.z)) continue;
      const dist = Math.hypot(cx, cz);
      const n = 1 + Math.floor(rnd() * 3);
      for (let b = 0; b < n; b++) {
        const wd = 5 + rnd() * 6, dp = 5 + rnd() * 6;
        const ht = 4 + rnd() * (dist < 80 ? 26 : 16);
        const x = cx + (rnd() - 0.5) * (2 * HALF - wd);
        const z = cz + (rnd() - 0.5) * (2 * HALF - dp);
        towers.push(boxWithWindows(wd, ht, dp, x, z));
      }
    }
  }
  const cityMat = new T.MeshStandardMaterial({ map: winTex, emissive: new T.Color("#ffffff"), emissiveMap: winTex, emissiveIntensity: 0.85, roughness: 0.8 });
  scene.add(new T.Mesh(T.mergeGeometries(towers), cityMat));

  // customer tower with the one cyan window
  scene.add(new T.Mesh(boxWithWindows(12, 44, 12, H.x, H.z), cityMat));
  const cyanMat = new T.MeshBasicMaterial({ color: "#3DE8FF" });
  const custWindow = new T.Mesh(new T.PlaneGeometry(2.4, 2.8), cyanMat);
  custWindow.position.set(H.x + 2, 26, H.z + 6.02);
  scene.add(custWindow);
  const door = new T.Mesh(new T.PlaneGeometry(2.6, 3.4), new T.MeshBasicMaterial({ color: "#fff4d6" }));
  door.position.set(H.x, 1.7, H.z + 6.02);
  scene.add(door);
  const doorLight = new T.PointLight("#fff1cc", 0, 16, 1.6);
  doorLight.position.set(H.x, 3.5, H.z + 8);
  scene.add(doorLight);

  // the ghost kitchen: low unit, rooftop vents, glowing hatch facing the street
  const kitchen = new T.Group();
  const unit = new T.Mesh(new T.RoundedBoxGeometry(14, 6, 12, 3, 0.4), new T.MeshStandardMaterial({ color: "#3a1fb0", roughness: 0.5, metalness: 0.2 }));
  unit.position.y = 3;
  kitchen.add(unit);
  const ventMat = new T.MeshStandardMaterial({ color: "#8c8aa8", metalness: 0.7, roughness: 0.35 });
  for (let i = 0; i < 3; i++) {
    const v = new T.Mesh(new T.CylinderGeometry(0.7, 0.9, 2.4, 16), ventMat);
    v.position.set(-3.5 + i * 3.5, 7.2, -2);
    kitchen.add(v);
  }
  const hatch = new T.Mesh(new T.PlaneGeometry(4.2, 2.6), cyanMat);
  hatch.rotation.y = Math.PI / 2;
  hatch.position.set(7.02, 2.4, 0);
  kitchen.add(hatch);
  const shelf = new T.Mesh(new T.BoxGeometry(1, 0.2, 4.6), new T.MeshStandardMaterial({ color: "#d8d2ff" }));
  shelf.position.set(7.4, 1.05, 0);
  kitchen.add(shelf);
  const bag = new T.Mesh(new T.BoxGeometry(0.9, 1.1, 0.7), new T.MeshStandardMaterial({ color: "#c79a62", roughness: 0.9 }));
  bag.position.set(7.4, 1.7, 0.6);
  kitchen.add(bag);
  // sign on the roof edge
  const sc = document.createElement("canvas");
  sc.width = 512; sc.height = 96;
  const sg = sc.getContext("2d");
  try { await document.fonts.load('48px "Rubik Mono One"'); } catch (e) { /* fallback font */ }
  sg.fillStyle = "#3DE8FF"; sg.font = '48px "Rubik Mono One", monospace'; sg.textAlign = "center"; sg.textBaseline = "middle";
  sg.fillText("GHOSTLADLE", 256, 50);
  const signTex = new T.CanvasTexture(sc);
  signTex.colorSpace = T.SRGBColorSpace;
  const sign = new T.Mesh(new T.PlaneGeometry(10, 1.9), new T.MeshBasicMaterial({ map: signTex, transparent: true }));
  sign.rotation.y = Math.PI / 2;
  sign.position.set(7.05, 5.1, 0);
  kitchen.add(sign);
  const hatchLight = new T.PointLight("#3DE8FF", 18, 22, 1.6);
  hatchLight.position.set(10, 3, 0);
  kitchen.add(hatchLight);
  kitchen.position.copy(K);
  scene.add(kitchen);

  // steam from the vents
  const steamCount = 90;
  const steamGeo = new T.BufferGeometry();
  const steamPos = new Float32Array(steamCount * 3);
  const steamSeed = new Float32Array(steamCount);
  for (let i = 0; i < steamCount; i++) steamSeed[i] = rnd();
  steamGeo.setAttribute("position", new T.Float32BufferAttribute(steamPos, 3));
  const steam = new T.Points(steamGeo, new T.PointsMaterial({ color: "#e9e4ff", size: 0.9, transparent: true, opacity: 0.45, depthWrite: false }));
  steam.position.copy(K);
  scene.add(steam);

  // stars
  const starGeo = new T.BufferGeometry();
  const starPos = [];
  for (let i = 0; i < 500; i++) {
    const a = rnd() * Math.PI * 2, r = 180 + rnd() * 120;
    starPos.push(Math.cos(a) * r, 70 + rnd() * 140, Math.sin(a) * r);
  }
  starGeo.setAttribute("position", new T.Float32BufferAttribute(starPos, 3));
  const starMat = new T.PointsMaterial({ color: "#ffffff", size: 1.2, sizeAttenuation: false, fog: false });
  scene.add(new T.Points(starGeo, starMat));

  // the rider's route along the streets, kitchen hatch to the tower door
  const S = (x, z) => new T.Vector3(x, 0.35, z);
  const route = new T.CatmullRomCurve3([
    S(K.x + 8.5, K.z), S(-36, K.z), S(-36, 18), S(-36, 0), S(-36, -12),
    S(-30, -12), S(0, -12), S(12, -12), S(12, -18), S(12, -30), S(12, -36),
    S(18, -36), S(36, -36), S(48, -36), S(H.x, H.z + 8.5),
  ], false, "centripetal");
  const tubeSeg = 400, radial = 8;
  const routeGeo = new T.TubeGeometry(route, tubeSeg, 0.32, radial, false);
  const routeMesh = new T.Mesh(routeGeo, cyanMat);
  routeGeo.setDrawRange(0, 0);
  scene.add(routeMesh);

  // the scooter
  const scooter = new T.Group();
  const purpleBody = new T.MeshStandardMaterial({ color: "#5B2EFF", roughness: 0.4, metalness: 0.3 });
  const body = new T.Mesh(new T.RoundedBoxGeometry(0.9, 0.6, 2.2, 2, 0.2), purpleBody);
  body.position.y = 0.75;
  scooter.add(body);
  const stem = new T.Mesh(new T.CylinderGeometry(0.08, 0.08, 1.2, 8), ventMat);
  stem.position.set(0, 1.3, 0.95); stem.rotation.x = -0.3;
  scooter.add(stem);
  const carrier = new T.Mesh(new T.RoundedBoxGeometry(1.1, 1, 1, 2, 0.12), new T.MeshStandardMaterial({ color: "#ffffff", roughness: 0.6 }));
  carrier.position.set(0, 1.55, -0.75);
  scooter.add(carrier);
  const stripe = new T.Mesh(new T.BoxGeometry(1.12, 0.18, 1.02), cyanMat);
  stripe.position.set(0, 1.55, -0.75);
  scooter.add(stripe);
  const riderBody = new T.Mesh(new T.CylinderGeometry(0.32, 0.38, 1.1, 12), new T.MeshStandardMaterial({ color: "#0b0428", roughness: 0.8 }));
  riderBody.position.set(0, 1.55, 0.15);
  scooter.add(riderBody);
  const helmet = new T.Mesh(new T.SphereGeometry(0.34, 16, 12), purpleBody);
  helmet.position.set(0, 2.35, 0.2);
  scooter.add(helmet);
  const wheelGeo = new T.CylinderGeometry(0.38, 0.38, 0.22, 18);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelMat = new T.MeshStandardMaterial({ color: "#0b0428", roughness: 0.7 });
  const wheels = [0.85, -0.85].map((z) => { const m = new T.Mesh(wheelGeo, wheelMat); m.position.set(0, 0.38, z); scooter.add(m); return m; });
  const lamp = new T.Mesh(new T.SphereGeometry(0.16, 12, 12), new T.MeshBasicMaterial({ color: "#fff8e0" }));
  lamp.position.set(0, 1.0, 1.2);
  scooter.add(lamp);
  const headlight = new T.PointLight("#fff1cc", 10, 14, 1.5);
  headlight.position.set(0, 1.2, 2.4);
  scooter.add(headlight);
  scene.add(scooter);

  // other riders: small lights moving on the streets
  const traffic = [];
  const dotGeo = new T.SphereGeometry(0.35, 8, 8);
  for (let i = 0; i < 16; i++) {
    const m = new T.Mesh(dotGeo, new T.MeshBasicMaterial({ color: i % 3 ? "#fff4d6" : "#ff7ad9" }));
    const alongX = i % 2 === 0;
    const lane = (Math.floor(rnd() * 10) - 5) * BLOCK + BLOCK / 2;
    traffic.push({ m, alongX, lane, off: rnd() * 300, speed: 6 + rnd() * 8 });
    scene.add(m);
  }

  // camera poses per stop
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const POSES = [
    { pos: V(10, 150, 170), look: V(0, 0, -10) },                          // 0 the whole city
    { pos: V(H.x + 10, 28, H.z + 26), look: custWindow.position.clone() },    // 1 the customer's window
    { pos: V(K.x + 24, 8, K.z + 14), look: V(K.x + 6, 3, K.z) },              // 2 the kitchen hatch
    { pos: V(K.x + 14, 3.2, K.z + 7), look: V(K.x + 7.4, 1.6, K.z) },          // 3 the pickup shelf
    null,                                                                       // 4 chase cam
    { pos: V(H.x + 6, 4, H.z + 20), look: door.position.clone() },            // 5 the door
  ];
  const END = { pos: V(H.x + 40, 70, H.z + 90), look: V(H.x - 10, 10, H.z) };

  const tmpPos = new T.Vector3(), tmpLook = new T.Vector3();
  const camPos = POSES[0].pos.clone(), camLook = POSES[0].look.clone();
  const curPos = camPos.clone(), curLook = camLook.clone();
  const pointer = { x: 0, y: 0 };
  window.addEventListener("pointermove", (e) => {
    pointer.x = e.clientX / window.innerWidth - 0.5;
    pointer.y = e.clientY / window.innerHeight - 0.5;
  }, { passive: true });

  function chasePose(t, out, look) {
    const p = route.getPointAt(t);
    const tan = route.getTangentAt(t);
    out.copy(p).addScaledVector(tan, -9).add(V(0, 6.5, 0));
    look.copy(p).addScaledVector(tan, 6).add(V(0, 1, 0));
  }

  function targetFor(idx, q) {
    let riderT = idx < 4 ? 0 : idx > 4 ? 1 : smooth(0.06, 0.94, q);
    let reveal = idx < 3 ? 0 : idx === 3 ? smooth(0.5, 0.95, q) : 1;
    if (idx === 0) {
      camPos.copy(POSES[0].pos).lerp(V(-20, 110, 120), q);
      camLook.copy(POSES[0].look);
    } else if (idx === 4) {
      chasePose(riderT, tmpPos, tmpLook);
      const k = smooth(0, 0.12, q);
      camPos.copy(POSES[3].pos).lerp(tmpPos, k);
      camLook.copy(POSES[3].look).lerp(tmpLook, k);
    } else {
      let fromPos, fromLook;
      if (idx === 5) { chasePose(1, tmpPos, tmpLook); fromPos = tmpPos; fromLook = tmpLook; }
      else { fromPos = POSES[idx - 1].pos; fromLook = POSES[idx - 1].look; }
      const k = smooth(0, 0.3, q);
      camPos.copy(fromPos).lerp(POSES[idx].pos, k);
      camLook.copy(fromLook).lerp(POSES[idx].look, k);
      if (idx === 5) {
        const up = smooth(0.82, 1, q);
        camPos.lerp(END.pos, up); camLook.lerp(END.look, up);
      }
    }
    return { riderT, reveal };
  }

  // the point each photo opens from
  const ANCHORS = [null, custWindow.position, hatch.getWorldPosition(new T.Vector3()), bag.getWorldPosition(new T.Vector3()), scooter.position, door.position];
  const proj = new T.Vector3();

  let visible = true, running = false;
  let last = performance.now(), time = 0;

  function frame() {
    if (!visible || document.hidden) { running = false; return; }
    running = true;
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, 0.05);
    last = now; time += dt;
    const { riderT, reveal } = targetFor(state.idx, state.q);

    // ease the camera towards the target, plus a little pointer parallax
    curPos.lerp(camPos, 1 - Math.pow(0.0015, dt));
    curLook.lerp(camLook, 1 - Math.pow(0.0015, dt));
    camera.position.copy(curPos).add(V(pointer.x * 3, -pointer.y * 2, 0));
    camera.lookAt(curLook);

    // route and scooter
    routeGeo.setDrawRange(0, Math.floor(reveal * tubeSeg) * radial * 6);
    const sp = route.getPointAt(Math.min(riderT, 0.999));
    const st = route.getTangentAt(Math.min(riderT, 0.999));
    if (state.idx < 4) { scooter.position.set(K.x + 10, 0, K.z + 2.5); scooter.rotation.y = 0; }
    else { scooter.position.set(sp.x, 0, sp.z); scooter.rotation.y = Math.atan2(st.x, st.z); }
    wheels.forEach((wl) => { wl.rotation.x += dt * (state.idx === 4 ? 12 : 0); });
    bag.visible = state.idx < 4;
    doorLight.intensity = state.idx === 5 ? 14 * smooth(0, 0.3, state.q) : 0;
    cyanMat.color.setHSL(0.52, 1, 0.6 + Math.sin(time * 3) * 0.04);

    // steam
    const arr = steamGeo.attributes.position.array;
    for (let i = 0; i < steamCount; i++) {
      const life = (time * 0.35 + steamSeed[i]) % 1;
      const vent = i % 3;
      arr[i * 3] = -3.5 + vent * 3.5 + Math.sin(i + time) * 0.6 * life;
      arr[i * 3 + 1] = 8.4 + life * 9;
      arr[i * 3 + 2] = -2 + Math.cos(i * 1.7 + time) * 0.6 * life;
    }
    steamGeo.attributes.position.needsUpdate = true;

    // traffic
    traffic.forEach((c) => {
      const s = ((time * c.speed + c.off) % 300) - 150;
      if (c.alongX) c.m.position.set(s, 0.6, c.lane); else c.m.position.set(c.lane, 0.6, s);
    });

    // place the active photo portal at its 3D point on screen
    const a = ANCHORS[state.idx];
    const ch = chapters[state.idx];
    if (a && ch) {
      proj.copy(a).project(camera);
      const px = Math.min(95, Math.max(5, (proj.x * 0.5 + 0.5) * 100));
      const py = Math.min(95, Math.max(5, (-proj.y * 0.5 + 0.5) * 100));
      ch.style.setProperty("--px", px.toFixed(1) + "%");
      ch.style.setProperty("--py", py.toFixed(1) + "%");
    }

    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }

  function wake() { if (!running && visible && !document.hidden) { last = performance.now(); requestAnimationFrame(frame); } }
  new IntersectionObserver((entries) => { visible = entries[0].isIntersecting; wake(); }).observe(document.getElementById("story"));
  document.addEventListener("visibilitychange", wake);
  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight, false);
  });
  wake();
}

function start() {
  if (!use3D) root.classList.add("static");
  setupSheet();
  setupStory();
  setupTower();
  setupOrderForm();
  updateSheet(0, 0);
  if (use3D) startCity();
}

start();
