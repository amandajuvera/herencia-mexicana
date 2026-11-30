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
  const tracks = [...document.querySelectorAll(".track")];
  let current = 0;
  let advance = null;

  let inside = false;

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
  const upper = (t) => t.toLocaleUpperCase("es");

  /* ---------- play a song from the album ---------- */
  function playTrack(i) {
    current = (i + tracks.length) % tracks.length;
    tracks.forEach((t, j) => t.setAttribute("aria-current", String(j === current)));
    const t = tracks[current];
    const num = String(current + 1).padStart(2, "0");
    const title = t.querySelector(".t").textContent;
    show(`${num} · ${upper(title)} · ${t.dataset.len}`, true);
    car.classList.add("playing");

    clearTimeout(advance);
    const id = (t.dataset.youtube || "").trim();
    if (id) {
      video.classList.add("has-video");
      video.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1&enablejsapi=1"
        title="Luis Miguel — ${title}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
      // ask the YouTube player to tell us when the song ends, so the CD moves on to the next track
      const frame = video.querySelector("iframe");
      frame.addEventListener("load", () =>
        frame.contentWindow.postMessage(JSON.stringify({ event: "listening", id: "car" }), "*")
      );
    } else {
      // no video yet: the display still runs through the album, song by song
      video.classList.remove("has-video");
      video.innerHTML = "";
      const [m, sec] = t.dataset.len.split(":").map(Number);
      advance = setTimeout(() => inside && playTrack(current + 1), (m * 60 + sec) * 1000);
    }
  }

  /* ---------- insert / eject ---------- */
  let startAt = 0;
  function insert(at = 0) {
    if (inside) return;
    startAt = at;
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
    setTimeout(() => { if (inside) playTrack(startAt); }, 900);
  }

  function ejectDisc() {
    if (!inside) return;
    inside = false;
    clearTimeout(advance);
    tracks.forEach((t) => t.setAttribute("aria-current", "false"));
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

  // song finished (YouTube player state 0) → next track, like a real CD
  window.addEventListener("message", (e) => {
    if (!/youtube/.test(e.origin) || !inside) return;
    let data;
    try { data = JSON.parse(e.data); } catch { return; }
    const state = data?.event === "onStateChange" ? data.info : data?.info?.playerState;
    if (state === 0) playTrack(current + 1);
  });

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
  function slideIn(at = 0) {
    const from = { left: disc.style.left || "83.33%", top: disc.style.top || "80.26%" };
    place(SLOT);
    disc.animate([from, { left: disc.style.left, top: disc.style.top }], { duration: 400, easing: "ease-in-out" })
      .finished.then(() => insert(at));
  }
  disc.addEventListener("click", () => {
    if (justDragged || inside) return;
    slideIn(0);
  });

  // clicking a song on the back of the CD plays it in the car
  tracks.forEach((t, i) =>
    t.addEventListener("click", () => {
      car.scrollIntoView({ behavior: "smooth", block: "center" });
      if (inside) playTrack(i);
      else slideIn(i);
    })
  );

  place(REST);
})();
