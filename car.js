/* =========================================================
   car.js — pick up the "Busca una mujer" CD and put it in the
   car stereo. The music video plays in the windshield.
   ========================================================= */
(() => {
  const car = document.getElementById("car");
  const disc = document.getElementById("disc");
  const lcd = document.getElementById("lcd");
  const eject = document.getElementById("eject");
  const video = document.getElementById("carVideo");

  const REST = { x: 1000, y: 610 };     // where the CD sits on the dash (scene units)
  const SLOT = { x: 630, y: 444 };      // the CD slot
  const SLOT_ZONE = { l: 470, r: 790, t: 395, b: 530 };
  const VIDEO_ID = (video.dataset.youtube || "").trim();
  const HAS_VIDEO = VIDEO_ID && !VIDEO_ID.startsWith("PEGA");

  let inside = false;
  let timer = null;

  /* ---------- helpers: scene units ↔ screen ---------- */
  function toScene(clientX, clientY) {
    const r = car.getBoundingClientRect();
    return { x: ((clientX - r.left) / r.width) * 1200, y: ((clientY - r.top) / r.height) * 760 };
  }
  function place(p) {
    disc.style.left = (p.x / 1200) * 100 + "%";
    disc.style.top = (p.y / 760) * 100 + "%";
  }
  function inSlotZone(p) {
    return p.x > SLOT_ZONE.l && p.x < SLOT_ZONE.r && p.y > SLOT_ZONE.t && p.y < SLOT_ZONE.b;
  }

  /* ---------- display ---------- */
  function show(text, scroll = false) {
    lcd.classList.toggle("scroll", scroll);
    lcd.innerHTML = `<span>${text}</span>`;
  }
  function startClock() {
    let s = 0;
    clearInterval(timer);
    timer = setInterval(() => {
      s++;
      const t = `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
      lcd.dataset.time = t;
    }, 1000);
  }

  /* ---------- insert / eject ---------- */
  function insert() {
    if (inside) return;
    inside = true;
    car.classList.remove("near-slot");
    place(SLOT);
    disc.animate(
      [
        { transform: "translate(-50%, -50%) scale(1, 1)", opacity: 1 },
        { transform: "translate(-50%, -50%) scale(1, .06)", opacity: 1, offset: 0.6 },
        { transform: "translate(-50%, -45%) scale(.9, .02)", opacity: 0 },
      ],
      { duration: 450, easing: "ease-in" }
    ).finished.then(() => disc.classList.add("inside"));

    show("CARGANDO…");
    setTimeout(() => {
      if (!inside) return;
      show("♪ LUIS MIGUEL · BUSCA UNA MUJER · 1988 ♪", true);
      startClock();
      car.classList.add("playing");
      if (HAS_VIDEO) {
        video.classList.add("has-video");
        video.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${VIDEO_ID}?autoplay=1&rel=0&playsinline=1"
          title="${video.dataset.title}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
      }
    }, 900);
  }

  function ejectDisc() {
    if (!inside) return;
    inside = false;
    clearInterval(timer);
    car.classList.remove("playing");
    video.innerHTML = "";
    show("SIN DISCO");
    disc.classList.remove("inside");
    place(SLOT);
    const back = disc.animate(
      [
        { transform: "translate(-50%, -50%) scale(.9, .04)", opacity: 0 },
        { transform: "translate(-50%, -20%) scale(1, 1)", opacity: 1 },
      ],
      { duration: 350, easing: "ease-out" }
    );
    back.finished.then(() => {
      place(REST);
      disc.animate(
        [
          { left: (SLOT.x / 1200) * 100 + "%", top: ((SLOT.y + 40) / 760) * 100 + "%" },
          { left: (REST.x / 1200) * 100 + "%", top: (REST.y / 760) * 100 + "%" },
        ],
        { duration: 450, easing: "ease-out" }
      );
    });
  }
  eject.addEventListener("click", ejectDisc);

  /* ---------- dragging the CD ---------- */
  let drag = null;
  let justDragged = false;

  disc.addEventListener("pointerdown", (e) => {
    if (inside) return;
    e.preventDefault();
    disc.setPointerCapture(e.pointerId);
    drag = { sx: e.clientX, sy: e.clientY, moved: false };
  });
  disc.addEventListener("pointermove", (e) => {
    if (!drag) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 5) return;
    drag.moved = true;
    disc.classList.add("dragging");
    const p = toScene(e.clientX, e.clientY);
    place(p);
    car.classList.toggle("near-slot", inSlotZone(p));
  });
  function endDrag(e) {
    if (!drag) return;
    const moved = drag.moved;
    drag = null;
    disc.classList.remove("dragging");
    if (!moved) return;
    justDragged = true;
    setTimeout(() => (justDragged = false), 0);
    const p = toScene(e.clientX, e.clientY);
    if (inSlotZone(p)) {
      insert();
    } else {
      // slide back to the dash
      car.classList.remove("near-slot");
      const from = { left: disc.style.left, top: disc.style.top };
      place(REST);
      disc.animate([from, { left: disc.style.left, top: disc.style.top }], { duration: 350, easing: "ease-out" });
    }
  }
  disc.addEventListener("pointerup", endDrag);
  disc.addEventListener("pointercancel", endDrag);

  // tap / Enter on the CD also puts it in
  disc.addEventListener("click", () => {
    if (justDragged || inside) return;
    const from = { left: disc.style.left || "83.33%", top: disc.style.top || "80.26%" };
    place(SLOT);
    disc.animate([from, { left: disc.style.left, top: disc.style.top }], { duration: 400, easing: "ease-in-out" })
      .finished.then(insert);
  });

  place(REST);
})();
