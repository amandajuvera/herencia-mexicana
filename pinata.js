/* =========================================================
   pinata.js — hit the piñata until it breaks
   ========================================================= */
(() => {
  const HITS_TO_BREAK = 7;
  const NS = "http://www.w3.org/2000/svg";
  const reduced = window.REDUCED_MOTION;

  const stage = document.getElementById("stage");
  const svg = document.getElementById("pinata");
  const swing = document.getElementById("swing");
  const hitArea = document.getElementById("pinataHit");
  const conesG = document.getElementById("cones");
  const cracksG = document.getElementById("cracks");
  const stick = document.getElementById("stick");
  const status = document.getElementById("status");
  const hitBtn = document.getElementById("hitBtn");
  const musicBtn = document.getElementById("musicBtn");
  const resetBtn = document.getElementById("resetBtn");
  const song = document.getElementById("song");

  let hits = 0;
  let broken = false;
  let running = [];         // animations to cancel on reset

  /* ---------- Build the 7 cones ---------- */
  const CONES = 7;
  const cones = [];
  for (let i = 0; i < CONES; i++) {
    const angle = (360 / CONES) * i + 360 / CONES / 2; // no cone straight up (rope is there)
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
  const bodyL = document.getElementById("bodyL");
  const bodyR = document.getElementById("bodyR");

  /* ---------- Music ---------- */
  let musicOn = true;
  let audioOk = true;
  song.addEventListener("error", () => {
    audioOk = false;
    musicBtn.disabled = true;
    musicBtn.textContent = "♪ (sin audio)";
  });
  musicBtn.addEventListener("click", () => {
    musicOn = !musicOn;
    musicBtn.setAttribute("aria-pressed", String(musicOn));
    musicBtn.textContent = musicOn ? "♪ Música" : "♪ Sin música";
    if (!musicOn) song.pause();
    else if (hits > 0 && !broken) playSong();
  });
  function playSong() {
    if (!musicOn || !audioOk) return;
    song.play().catch(() => {});
  }
  function fadeOutSong() {
    if (song.paused) return;
    const start = song.volume;
    const t0 = performance.now();
    (function step(now) {
      const k = Math.min(1, (now - t0) / 1500);
      song.volume = start * (1 - k);
      if (k < 1) requestAnimationFrame(step);
      else { song.pause(); song.volume = start; song.currentTime = 0; }
    })(t0);
  }

  /* ---------- Stick follows the mouse ---------- */
  let stickX = 0, stickY = 0;
  function placeStick() {
    stick.style.transform = `translate(${stickX - 13}px, ${stickY - 4}px) rotate(-38deg)`;
  }
  stage.addEventListener("pointermove", (e) => {
    if (e.pointerType !== "mouse") return;
    const r = stage.getBoundingClientRect();
    stickX = e.clientX - r.left;
    stickY = e.clientY - r.top;
    placeStick();
    stick.classList.add("show");
  });
  stage.addEventListener("pointerleave", () => stick.classList.remove("show"));

  function swingStick() {
    if (reduced) return;
    stick.querySelector("svg").animate(
      [{ transform: "rotate(0)" }, { transform: "rotate(28deg)" }, { transform: "rotate(0)" }],
      { duration: 220, easing: "ease-out" }
    );
  }

  /* ---------- Hitting ---------- */
  stage.addEventListener("pointerdown", (e) => {
    swingStick();
    if (broken) return;
    if (e.target.closest("#pinataHit")) hit();
    else status.textContent = "¡Casi! Apunta a la piñata.";
  });
  hitBtn.addEventListener("click", () => { if (!broken) { swingStick(); hit(); } });

  function hit() {
    hits++;
    if (hits === 1) playSong();

    if (hits >= HITS_TO_BREAK) return breakPinata();

    addCrack();
    const left = HITS_TO_BREAK - hits;
    status.textContent = left === 1 ? "¡Uno más!" : `¡Dale! Faltan ${left} golpes.`;

    if (!reduced) {
      const dir = Math.random() < 0.5 ? -1 : 1;
      const a = 10 + hits * 2;
      running.push(swing.animate(
        [
          { transform: "rotate(0deg)" },
          { transform: `rotate(${dir * a}deg)` },
          { transform: `rotate(${-dir * a * 0.6}deg)` },
          { transform: `rotate(${dir * a * 0.3}deg)` },
          { transform: "rotate(0deg)" },
        ],
        { duration: 900, easing: "ease-out" }
      ));
    }
  }

  function addCrack() {
    // random jagged line inside the body circle
    const ang = Math.random() * Math.PI * 2;
    let x = 200 + Math.cos(ang) * 74;
    let y = 215 + Math.sin(ang) * 74;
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
    status.textContent = "¡Se rompió! Ya llovieron los dulces.";
    hitBtn.hidden = true;
    resetBtn.hidden = false;
    setTimeout(fadeOutSong, 2500);

    const dur = reduced ? 1 : 1400;
    cones.forEach(({ el, angle }) => {
      const rad = ((angle - 90) * Math.PI) / 180;
      const dist = 120 + Math.random() * 90;
      const dx = Math.cos(rad) * dist;
      const dy = Math.sin(rad) * dist;
      const rot = (Math.random() - 0.5) * 300;
      running.push(el.animate(
        [
          { transform: "none", opacity: 1 },
          { transform: `translate(${dx * 0.7}px, ${dy * 0.7 - 30}px) rotate(${rot / 2}deg)`, opacity: 1, offset: 0.35 },
          { transform: `translate(${dx}px, ${dy + 360}px) rotate(${rot}deg)`, opacity: 0 },
        ],
        { duration: dur, easing: "cubic-bezier(.2,.6,.4,1)", fill: "forwards" }
      ));
    });
    [[bodyL, -1], [bodyR, 1]].forEach(([el, dir]) => {
      running.push(el.animate(
        [
          { transform: "none", opacity: 1 },
          { transform: `translate(${dir * 40}px, -10px) rotate(${dir * 15}deg)`, opacity: 1, offset: 0.25 },
          { transform: `translate(${dir * 110}px, 320px) rotate(${dir * 70}deg)`, opacity: 0 },
        ],
        { duration: dur, easing: "ease-in", fill: "forwards" }
      ));
    });

    dropCandy();
  }

  /* ---------- Candy ---------- */
  const COLORS = ["#2f5d50", "#b77f8b", "#f6efe4", "#c9ccd3", "#7fa596"];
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
    const scale = p.width / 400;
    const cx = p.left - s.left + 200 * scale;
    const cy = p.top - s.top + 215 * scale;
    const count = s.width < 500 ? 16 : 26;

    for (let i = 0; i < count; i++) {
      const c = document.createElement("div");
      c.className = "candy";
      c.innerHTML = candySVG(COLORS[i % COLORS.length], Math.random() < 0.35);
      stage.appendChild(c);

      const endX = 20 + Math.random() * (s.width - 60);
      const endY = s.height - 30 - Math.random() * (s.height * 0.12);
      const rot = (Math.random() - 0.5) * 540;
      const peakX = cx + (endX - cx) * 0.4;
      const peakY = cy - 40 - Math.random() * 80;

      c.style.transform = `translate(${endX}px, ${endY}px) rotate(${rot}deg)`; // final state
      if (!reduced) {
        running.push(c.animate(
          [
            { transform: `translate(${cx - 17}px, ${cy - 10}px) rotate(0deg)` },
            { transform: `translate(${peakX}px, ${peakY}px) rotate(${rot / 2}deg)`, offset: 0.35 },
            { transform: `translate(${endX}px, ${endY}px) rotate(${rot}deg)` },
          ],
          { duration: 900 + Math.random() * 600, delay: Math.random() * 150, easing: "cubic-bezier(.3,0,.6,1)", fill: "backwards" }
        ));
      }
    }
  }

  /* ---------- Reset ---------- */
  resetBtn.addEventListener("click", () => {
    running.forEach((a) => a.cancel());
    running = [];
    stage.querySelectorAll(".candy").forEach((c) => c.remove());
    cracksG.innerHTML = "";
    hits = 0;
    broken = false;
    hitBtn.hidden = false;
    resetBtn.hidden = true;
    status.textContent = "Haz clic en la piñata para pegarle.";
    hitBtn.focus();
  });
})();
