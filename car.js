/* =========================================================
   car.js — pick up the "Busca una mujer" CD and put it in the
   car stereo. The album plays on the dashboard Spotify player.
   ========================================================= */
(() => {
  const car = document.getElementById("car");
  const disc = document.getElementById("disc");
  const lcd = document.getElementById("lcd");
  const eject = document.getElementById("eject");

  const ALBUM = "spotify:album:6JSqwckfTYWbJj4R1fdOOo";   // Busca Una Mujer (1988)
  // where the CD sits on the dash (scene units); on phones it sits under the stereo so it stays on screen
  const REST = matchMedia("(max-aspect-ratio: 1/1)").matches ? { x: 760, y: 640 } : { x: 960, y: 625 };
  const SLOT = { x: 630, y: 444 };     // the CD slot
  const SLOT_ZONE = { l: 470, r: 790, t: 395, b: 530 };

  let inside = false;

  /* ---------- Spotify player (official embed, audio only) ---------- */
  let spotify = null;
  window.onSpotifyIframeApiReady = (IFrameAPI) => {
    IFrameAPI.createController(
      document.getElementById("spotifyMount"),
      { uri: ALBUM, width: "100%", height: "100%" },
      (controller) => { spotify = controller; }
    );
  };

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
  function show(text, scroll = false) {
    lcd.classList.toggle("scroll", scroll);
    lcd.innerHTML = `<span>${text}</span>`;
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
    // start the album right away (inside the click, so the browser allows audio)
    if (spotify) spotify.play();
    setTimeout(() => {
      if (!inside) return;
      show("♪ LUIS MIGUEL · BUSCA UNA MUJER · 1988 ♪", true);
      car.classList.add("playing");
    }, 900);
  }

  function ejectDisc() {
    if (!inside) return;
    inside = false;
    if (spotify) spotify.pause();
    car.classList.remove("playing");
    show("SIN DISCO");
    disc.classList.remove("inside");
    place(SLOT);
    disc.animate(
      [
        { transform: "translate(-50%, -50%) scale(.9, .04)", opacity: 0 },
        { transform: "translate(-50%, -20%) scale(1, 1)", opacity: 1 },
      ],
      { duration: 350, easing: "ease-out" }
    ).finished.then(() => {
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
    if (spotify) spotify.play();          // start audio during the click itself
    const from = { left: disc.style.left || "80%", top: disc.style.top || "82.24%" };
    place(SLOT);
    disc.animate([from, { left: disc.style.left, top: disc.style.top }], { duration: 400, easing: "ease-in-out" })
      .finished.then(insert);
  });

  place(REST);
})();
