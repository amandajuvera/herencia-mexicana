/* =========================================================
   pinata.js — the piñata drops in from the top of the page and
   gets pulled around like at a party. Hit it until it breaks.
   ========================================================= */
(() => {
  const HITS_TO_BREAK = 6;

  // Difficulty knobs — raise them to make it even harder
  const PULL = 0.0055;         // how hard the rope yanks toward the next spot
  const DAMP = 0.9;            // lower = snappier
  const RETARGET = [500, 1200]; // ms between yanks (min, max)
  const DODGE_RADIUS = 1.1;    // × piñata width: how close the stick can get before it dodges
  const DODGE_FORCE = 10;
  const DODGE_COOLDOWN = 500;  // ms
  const SLEEPY = 0.5;          // chance it doesn't react in time (your only hope)
  const NS = "http://www.w3.org/2000/svg";
  // With "reduce motion" turned on, it still moves (that's the game), just slower and gentler.
  const reduced = window.REDUCED_MOTION;
  const SPEED = reduced ? 0.45 : 1;

  const stage = document.getElementById("stage");
  const box = document.getElementById("pinataBox");
  const svg = document.getElementById("pinata");
  const ropeLayer = document.getElementById("ropeLayer");
  const rope = document.getElementById("rope");
  const conesG = document.getElementById("cones");
  const cracksG = document.getElementById("cracks");
  const stick = document.getElementById("stick");
  const status = document.getElementById("status");
  const bodyL = document.getElementById("bodyL");
  const bodyR = document.getElementById("bodyR");

  const floorEl = stage.querySelector(".party-floor");
  let FLOOR = 96;                   // height of the floor strip (px), read from CSS
  const VB = { x: 30, y: 40, w: 340, h: 350 };   // svg viewBox
  const ATTACH = { x: 200, y: 137 };            // where the rope ties on (svg units)
  const BODY = { x: 200, y: 215 };              // center of the body

  let hits = 0;
  let broken = false;
  let running = [];

  /* ---------- Cones ---------- */
  const cones = [];
  for (let i = 0; i < 7; i++) {
    const angle = (360 / 7) * i + 360 / 14;
    const piece = document.createElementNS(NS, "g");
    piece.classList.add("piece");
    const inner = document.createElementNS(NS, "g");
    inner.setAttribute("transform", `translate(200 215) rotate(${angle})`);
    const use = document.createElementNS(NS, "use");
    use.setAttribute("href", "#cone");
    inner.appendChild(use);
    piece.appendChild(inner);
    conesG.appendChild(piece);
    cones.push({ el: piece, angle });
  }

  /* ---------- Geometry ---------- */
  let W, H, bw, bh, offX, offY;
  function measure() {
    FLOOR = floorEl.offsetHeight;
    W = stage.clientWidth;
    H = stage.clientHeight;
    bw = box.offsetWidth;
    bh = (bw * VB.h) / VB.w;
    offX = ((ATTACH.x - VB.x) / VB.w) * bw;
    offY = ((ATTACH.y - VB.y) / VB.h) * bh;
    box.style.transformOrigin = `${offX}px ${offY}px`;
    ropeLayer.setAttribute("viewBox", `0 0 ${W} ${H}`);
  }
  measure();
  window.addEventListener("resize", () => { measure(); pickTarget(); });

  // Where the rope may pull the piñata (attach point), keeping it above the floor
  function bounds() {
    const below = bh - offY; // how far the piñata hangs below the attach point
    return {
      minX: bw * 0.6 + 10,
      maxX: W - bw * 0.6 - 10,
      minY: offY + 20,             // keep the top cones below the header
      maxY: Math.max(H - FLOOR - below - 20, H * 0.2),
    };
  }

  /* ---------- Motion (a spring pulling toward random spots) ---------- */
  let ax, ay, vx = 0, vy = 0, tx, ty, nextPick = 0;

  function pickTarget() {
    const b = bounds();
    tx = b.minX + Math.random() * (b.maxX - b.minX);
    ty = b.minY + Math.random() * (b.maxY - b.minY);
  }

  function enter() {
    ax = W / 2;
    ay = -bh;              // start above the page
    vx = vy = 0;
    tx = W / 2;
    ty = (bounds().minY + bounds().maxY) / 2;
    nextPick = performance.now() + 1600;
  }

  // smoothed rope lead + tilt so it swings instead of shaking
  let leadS = 0, thetaS = 0;
  function draw(f = 1) {
    const lead = Math.max(-160, Math.min(160, vx * 7));
    leadS += (lead - leadS) * Math.min(1, 0.12 * f);
    const ancX = ax + leadS;
    const theta = Math.atan2(ancX - ax, Math.max(ay, 1));
    thetaS += (theta - thetaS) * Math.min(1, 0.15 * f);
    box.style.transform = `translate3d(${(ax - offX).toFixed(1)}px, ${(ay - offY).toFixed(1)}px, 0) rotate(${thetaS.toFixed(4)}rad)`;
    rope.setAttribute("x1", ancX);
    rope.setAttribute("y1", -5);
    rope.setAttribute("x2", ax);
    rope.setAttribute("y2", ay);
  }

  let last = performance.now();
  function tick(now) {
    const f = Math.min(3, (now - last) / 16.67);
    last = now;
    if (!broken) {
      if (now > nextPick) {
        pickTarget();
        nextPick = now + (RETARGET[0] + Math.random() * (RETARGET[1] - RETARGET[0])) / SPEED;
      }
      vx += (tx - ax) * PULL * SPEED * f;
      vy += (ty - ay) * PULL * SPEED * f;
      vx *= Math.pow(DAMP, f);
      vy *= Math.pow(DAMP, f);
      // speed limit keeps it fast but smooth (no teleporting)
      const sp = Math.hypot(vx, vy), MAX = 20;
      if (sp > MAX) { vx *= MAX / sp; vy *= MAX / sp; }
      ax += vx * f;
      ay += vy * f;
      // keep it on screen (bounce softly off the sides)
      const edge = bw * 0.4;
      if (ax < edge) { ax = edge; vx = Math.abs(vx) * 0.5; }
      if (ax > W - edge) { ax = W - edge; vx = -Math.abs(vx) * 0.5; }
    }
    draw(f);
    requestAnimationFrame(tick);
  }

  enter();
  requestAnimationFrame(tick);

  /* ---------- Music: starts on the first hit ---------- */
  /* ---------- Song on Spotify: "Dale, dale, dale (La piñata)" ---------- */
  let spotify = null;
  window.onSpotifyIframeApiReady = (IFrameAPI) => {
    IFrameAPI.createController(
      document.getElementById("spotifyMount"),
      { uri: "spotify:track:1vhq88z5Fcb5CldC2PpCeg", width: "100%", height: 80 },
      (controller) => { spotify = controller; }
    );
  };
  function playSong() { if (spotify) spotify.play(); }
  function fadeOutSong() { if (spotify) spotify.pause(); }

  /* ---------- Stick follows the mouse ---------- */
  stage.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    stick.classList.toggle("show", !e.target.closest(".party-cue, .party-player"));
    const r = stage.getBoundingClientRect();
    stick.style.transform = `translate(${e.clientX - r.left - 13}px, ${e.clientY - r.top - 4}px) rotate(-38deg)`;
    stick.style.transformOrigin = "13px 4px";
  });
  stage.addEventListener("pointerleave", () => stick.classList.remove("show"));
  document.getElementById("partyPlayer").addEventListener("pointerenter", () => stick.classList.remove("show"));

  /* ---------- Dodge: it jerks away when the stick gets close ---------- */
  let lastDodge = 0;
  stage.addEventListener("pointermove", (e) => {
    if (broken || ay < 0) return;
    const now = performance.now();
    if (now - lastDodge < DODGE_COOLDOWN) return;
    const r = stage.getBoundingClientRect();
    const px = e.clientX - r.left, py = e.clientY - r.top;
    const bx = ax, by = ay + ((BODY.y - ATTACH.y) / VB.h) * bh;   // body center
    const dx = bx - px, dy = by - py;
    const dist = Math.hypot(dx, dy) || 1;
    if (dist > bw * DODGE_RADIUS) return;
    if (Math.random() < SLEEPY) return;          // sometimes it doesn't react in time
    lastDodge = now;
    let ux = dx / dist, uy = dy / dist;
    // don't get cornered against a wall: escape up/down and swing back past the stick
    if ((bx < W * 0.22 && ux < 0) || (bx > W * 0.78 && ux > 0)) {
      ux = -ux * 0.8;
      uy = py > by ? -1 : 1;
    }
    vx += ux * DODGE_FORCE * SPEED;
    vy += uy * DODGE_FORCE * 0.6 * SPEED;
    // and the "person on the rope" keeps pulling that way
    const b = bounds();
    tx = Math.max(b.minX, Math.min(b.maxX, bx + ux * W * 0.45));
    ty = Math.max(b.minY, Math.min(b.maxY, ay + uy * H * 0.3));
    nextPick = now + 500;
  });

  function swingStick() {
    if (reduced) return;
    stick.querySelector("svg").animate(
      [{ transform: "rotate(0)" }, { transform: "rotate(28deg)" }, { transform: "rotate(0)" }],
      { duration: 220, easing: "ease-out" }
    );
  }

  /* ---------- Hitting ---------- */
  stage.addEventListener("pointerdown", (e) => {
    if (e.target.closest(".party-cue, .party-player")) return;
    swingStick();
    // only the round body counts — the cones are just for show
    if (!broken && (e.target.closest("#bodyL") || e.target.closest("#bodyR") || e.target.closest("#cracks"))) hit(e);
  });
  // keyboard: Tab to the piñata, then Enter or Space
  box.addEventListener("keydown", (e) => {
    if ((e.key === "Enter" || e.key === " ") && !broken) { e.preventDefault(); hit(); }
  });

  function hit(e) {
    hits++;
    if (hits === 1) playSong();
    if (hits >= HITS_TO_BREAK) return breakPinata();

    addCrack();

    // knock it away from where it was hit
    const dir = e ? Math.sign(ax - (e.clientX - stage.getBoundingClientRect().left)) || 1 : (Math.random() < 0.5 ? -1 : 1);
    vx += dir * (12 + Math.random() * 8);
    vy -= 5 + Math.random() * 5;
    nextPick = performance.now() + 250; // and the "person on the rope" pulls it somewhere new
  }

  function addCrack() {
    const ang = Math.random() * Math.PI * 2;
    let x = BODY.x + Math.cos(ang) * 74;
    let y = BODY.y + Math.sin(ang) * 74;
    let d = `M${x.toFixed(1)} ${y.toFixed(1)}`;
    const heading = ang + Math.PI + (Math.random() - 0.5) * 0.8;
    for (let i = 0; i < 4; i++) {
      const h = heading + (Math.random() - 0.5) * 1.2;
      x += Math.cos(h) * (10 + Math.random() * 10);
      y += Math.sin(h) * (10 + Math.random() * 10);
      d += ` L${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    const path = document.createElementNS(NS, "path");
    path.setAttribute("d", d);
    cracksG.appendChild(path);
  }

  /* ---------- Breaking ---------- */
  function breakPinata() {
    broken = true;
    cracksG.innerHTML = "";
    status.textContent = "¡Se rompió!";
    setTimeout(fadeOutSong, 2500);
    setTimeout(hangNew, 6000);   // a new piñata drops in by itself
    ropeLayer.style.opacity = "0";

    const dur = 1400;
    cones.forEach(({ el, angle }) => {
      const rad = ((angle - 90) * Math.PI) / 180;
      const dist = 120 + Math.random() * 90;
      const dx = Math.cos(rad) * dist, dy = Math.sin(rad) * dist;
      const rot = (Math.random() - 0.5) * 300;
      running.push(el.animate(
        [
          { transform: "none", opacity: 1 },
          { transform: `translate(${dx * 0.7}px, ${dy * 0.7 - 30}px) rotate(${rot / 2}deg)`, opacity: 1, offset: 0.35 },
          { transform: `translate(${dx}px, ${dy + 420}px) rotate(${rot}deg)`, opacity: 0 },
        ],
        { duration: dur, easing: "cubic-bezier(.2,.6,.4,1)", fill: "forwards" }
      ));
    });
    [[bodyL, -1], [bodyR, 1]].forEach(([el, dir]) => {
      running.push(el.animate(
        [
          { transform: "none", opacity: 1 },
          { transform: `translate(${dir * 40}px, -10px) rotate(${dir * 15}deg)`, opacity: 1, offset: 0.25 },
          { transform: `translate(${dir * 110}px, 380px) rotate(${dir * 70}deg)`, opacity: 0 },
        ],
        { duration: dur, easing: "ease-in", fill: "forwards" }
      ));
    });
    dropCandy();
  }

  /* ---------- Candy ---------- */
  const COLORS = ["#56693f", "#7d93b0", "#f6efe4", "#a9b896", "#c9ccd3"];
  function candySVG(color, round) {
    if (round) {
      return `<svg viewBox="0 0 34 20"><circle cx="17" cy="10" r="8" fill="${color}" stroke="#1c1a18" stroke-width="1"/>
        <path d="M13 10a4 4 0 0 1 8 0" fill="none" stroke="#1c1a18" stroke-opacity=".4"/></svg>`;
    }
    return `<svg viewBox="0 0 34 20">
      <path d="M2 4 L10 10 L2 16 Z M32 4 L24 10 L32 16 Z" fill="${color}" stroke="#1c1a18" stroke-width="1" stroke-linejoin="round"/>
      <ellipse cx="17" cy="10" rx="8.5" ry="6.5" fill="${color}" stroke="#1c1a18" stroke-width="1"/>
      <path d="M13 7.5 l3 5 M17 7.5 l3 5" stroke="#1c1a18" stroke-opacity=".3"/></svg>`;
  }

  function dropCandy() {
    const s = stage.getBoundingClientRect();
    const p = svg.getBoundingClientRect();
    const cx = p.left - s.left + p.width / 2;
    const cy = p.top - s.top + p.height * ((BODY.y - VB.y) / VB.h);
    const count = W < 600 ? 18 : 32;

    for (let i = 0; i < count; i++) {
      const c = document.createElement("div");
      c.className = "candy";
      c.innerHTML = candySVG(COLORS[i % COLORS.length], Math.random() < 0.35);
      stage.appendChild(c);

      const endX = 20 + Math.random() * (W - 60);
      const endY = H - FLOOR + 6 + Math.random() * 26;
      const rot = (Math.random() - 0.5) * 540;
      const peakX = cx + (endX - cx) * 0.4;
      const peakY = cy - 40 - Math.random() * 80;

      c.style.transform = `translate(${endX}px, ${endY}px) rotate(${rot}deg)`;
      {
        running.push(c.animate(
          [
            { transform: `translate(${cx - 17}px, ${cy - 10}px) rotate(0deg)` },
            { transform: `translate(${peakX}px, ${peakY}px) rotate(${rot / 2}deg)`, offset: 0.35 },
            { transform: `translate(${endX}px, ${endY}px) rotate(${rot}deg)` },
          ],
          { duration: 900 + Math.random() * 700, delay: Math.random() * 150, easing: "cubic-bezier(.3,0,.6,1)", fill: "backwards" }
        ));
      }
    }
  }

  /* ---------- Hang a new one ---------- */
  function hangNew() {
    const candy = [...stage.querySelectorAll(".candy")];
    candy.forEach((c) => c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, fill: "forwards" }));
    setTimeout(() => {
      running.forEach((a) => a.cancel());
      running = [];
      candy.forEach((c) => c.remove());
      cracksG.innerHTML = "";
      hits = 0;
      broken = false;
      status.textContent = "";
      ropeLayer.style.opacity = "1";
      enter();
    }, 600);
  }
})();
