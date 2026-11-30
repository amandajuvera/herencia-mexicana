/* =========================================================
   frijoles.js — spill the jar, then sort good beans vs. bad
   ========================================================= */
(() => {
  const reduced = window.REDUCED_MOTION;
  const NS = "http://www.w3.org/2000/svg";

  const stage = document.getElementById("stage");
  const jar = document.getElementById("jar");
  const jarBeans = document.getElementById("jarBeans");
  const spillBtn = document.getElementById("spillBtn");
  const pot = document.getElementById("pot");
  const trash = document.getElementById("trash");
  const potFill = document.getElementById("potFill");
  const lid = document.getElementById("lid");
  const status = document.getElementById("status");
  const countEl = document.getElementById("count");
  const resetBtn = document.getElementById("resetBtn");
  const targets = [pot, trash];

  let beans = [];
  let goodTotal = 0, badTotal = 0, goodDone = 0, badDone = 0;
  let selected = null;
  let jarAnim = null;

  /* ---------- Bean drawings ---------- */
  const SVGS = {
    good: () => `<svg viewBox="0 0 30 20"><path d="M3 11 C2 4 10 1 16 3 C20 4 22 2 25 3 C29 5 29 13 25 16 C20 20 6 19 3 11 Z" fill="#e3cfae" stroke="#1c1a18" stroke-width=".9"/>
      <g fill="#7b5b4f"><ellipse cx="9" cy="9" rx="2" ry="1.2"/><ellipse cx="15" cy="13" rx="2.4" ry="1.3"/><ellipse cx="21" cy="8" rx="1.8" ry="1"/><ellipse cx="23" cy="13" rx="1.3" ry=".9"/><ellipse cx="12" cy="6" rx="1.2" ry=".8"/></g></svg>`,
    shriveled: () => `<svg viewBox="0 0 30 20"><path d="M4 10 C3 5 8 3 12 4 L15 2 L18 4 C23 3 28 6 26 12 C25 16 20 18 15 16 L12 18 C7 18 5 14 4 10 Z" fill="#4a3a33" stroke="#1c1a18" stroke-width=".9"/>
      <path d="M8 8 q3 3 0 6 M14 6 q3 4 0 8 M20 6 q2 4 -1 8" fill="none" stroke="#1c1a18" stroke-opacity=".6"/></svg>`,
    broken: () => `<svg viewBox="0 0 30 20"><path d="M3 11 C2 4 10 1 15 3 L13 7 L17 9 L14 12 L17 15 L14 18 C8 18 4 15 3 11 Z" fill="#e3cfae" stroke="#1c1a18" stroke-width=".9"/>
      <g fill="#7b5b4f"><ellipse cx="8" cy="10" rx="2" ry="1.2"/><ellipse cx="10" cy="5.5" rx="1.2" ry=".8"/></g></svg>`,
    pebble: () => `<svg viewBox="0 0 30 20"><path d="M5 12 C3 6 9 3 14 4 C19 2 26 5 26 10 C27 15 21 18 15 17 C10 18 6 16 5 12 Z" fill="#8f8c87" stroke="#1c1a18" stroke-width=".9"/>
      <path d="M10 8 q4 -2 8 0" fill="none" stroke="#fff" stroke-opacity=".35"/></svg>`,
  };
  const LABELS = {
    good: "Frijol",
    shriveled: "Frijol arrugado",
    broken: "Frijol roto",
    pebble: "Piedrita",
  };

  /* ---------- Setup ---------- */
  function setup() {
    stage.querySelectorAll(".bean").forEach((b) => b.remove());
    potFill.innerHTML = "";
    beans = [];
    selected = null;
    goodDone = badDone = 0;

    const small = stage.clientWidth < 600;
    goodTotal = small ? 10 : 16;
    badTotal = small ? 5 : 8;
    const kinds = [
      ...Array(goodTotal).fill("good"),
      ...Array(badTotal).fill(0).map((_, i) => ["shriveled", "pebble", "broken"][i % 3]),
    ].sort(() => Math.random() - 0.5);

    kinds.forEach((kind) => {
      const b = document.createElement("button");
      b.className = "bean hidden";
      b.dataset.kind = kind;
      b.dataset.good = kind === "good" ? "1" : "0";
      b.setAttribute("aria-label", LABELS[kind]);
      b.setAttribute("aria-pressed", "false");
      b.tabIndex = -1;
      b.style.setProperty("--r", `${Math.round(Math.random() * 360)}deg`);
      b.innerHTML = SVGS[kind]();
      stage.appendChild(b);
      beans.push(b);
    });

    jar.disabled = false;
    jarBeans.style.display = "";
    spillBtn.hidden = false;
    resetBtn.hidden = true;
    if (jarAnim) jarAnim.cancel();
    jar.style.transform = "";
    status.textContent = "Vacía el frasco para empezar.";
    updateCount();
  }

  /* ---------- Spill ---------- */
  function spill() {
    if (jar.disabled) return;
    jar.disabled = true;
    spillBtn.hidden = true;
    jarBeans.style.display = "none";

    jarAnim = jar.animate(
      [{ transform: "rotate(0deg)" }, { transform: "rotate(118deg)" }],
      { duration: reduced ? 1 : 550, easing: "cubic-bezier(.5,0,.3,1.3)", fill: "forwards" }
    );

    jarAnim.finished.then(() => {
      const s = stage.getBoundingClientRect();
      const j = jar.getBoundingClientRect();
      // mouth of the tipped jar ≈ its right side, a bit below the middle
      const mx = j.right - s.left - 8;
      const my = j.top - s.top + j.height * 0.6;

      const avoid = [j, pot.getBoundingClientRect(), trash.getBoundingClientRect()].map((r) => ({
        l: r.left - s.left - 20, r: r.right - s.left + 20, t: r.top - s.top - 20, b: r.bottom - s.top + 20,
      }));

      beans.forEach((b, i) => {
        let x, y, tries = 0;
        do {
          x = s.width * (0.08 + Math.random() * 0.86);
          y = s.height * (0.1 + Math.random() * 0.5);
          tries++;
        } while (tries < 60 && avoid.some((a) => x > a.l && x < a.r && y > a.t && y < a.b));

        setPos(b, x, y);
        b.classList.remove("hidden");
        b.tabIndex = 0;
        if (!reduced) {
          b.animate(
            [
              { transform: `translate(${mx - x}px, ${my - y}px) scale(.6)` },
              { transform: `translate(${(mx - x) * 0.4}px, ${(my - y) * 0.4 - 30}px)`, offset: 0.5 },
              { transform: "none" },
            ],
            { duration: 650 + Math.random() * 300, delay: i * 22, easing: "ease-out", fill: "backwards" }
          );
        }
      });
      status.textContent = "Ahora, a limpiarlos: arrastra cada uno a la olla o a la basura.";
      updateCount();
    });
  }
  jar.addEventListener("click", spill);
  spillBtn.addEventListener("click", spill);

  /* ---------- Position helpers (stored as % so it survives resizing) ---------- */
  function setPos(b, x, y) {
    b.style.left = (x / stage.clientWidth) * 100 + "%";
    b.style.top = (y / stage.clientHeight) * 100 + "%";
  }
  function getPos(b) {
    return [
      (parseFloat(b.style.left) / 100) * stage.clientWidth,
      (parseFloat(b.style.top) / 100) * stage.clientHeight,
    ];
  }
  function targetAt(clientX, clientY) {
    return targets.find((t) => {
      const r = t.getBoundingClientRect();
      return clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom;
    });
  }

  /* ---------- Dragging ---------- */
  let drag = null;
  let justDragged = false;

  stage.addEventListener("pointerdown", (e) => {
    const b = e.target.closest(".bean");
    if (!b || b.classList.contains("hidden")) return;
    e.preventDefault();
    b.setPointerCapture(e.pointerId);
    const s = stage.getBoundingClientRect();
    const [x, y] = getPos(b);
    drag = { b, startX: x, startY: y, offX: e.clientX - s.left - x, offY: e.clientY - s.top - y, moved: false, sx: e.clientX, sy: e.clientY };
  });

  stage.addEventListener("pointermove", (e) => {
    if (!drag) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 5) return;
    drag.moved = true;
    drag.b.classList.add("dragging");
    const s = stage.getBoundingClientRect();
    const x = Math.max(0, Math.min(s.width, e.clientX - s.left - drag.offX));
    const y = Math.max(0, Math.min(s.height, e.clientY - s.top - drag.offY));
    setPos(drag.b, x, y);
    const over = targetAt(e.clientX, e.clientY);
    targets.forEach((t) => t.classList.toggle("over", t === over));
  });

  function endDrag(e) {
    if (!drag) return;
    const { b, moved, startX, startY } = drag;
    drag = null;
    b.classList.remove("dragging");
    targets.forEach((t) => t.classList.remove("over"));
    if (!moved) return;                // a tap → handled by "click" (select)
    justDragged = true;
    setTimeout(() => (justDragged = false), 0);
    const t = targetAt(e.clientX, e.clientY);
    if (t) drop(b, t, startX, startY);
  }
  stage.addEventListener("pointerup", endDrag);
  stage.addEventListener("pointercancel", endDrag);

  /* ---------- Tap / keyboard: select a bean, then a target ---------- */
  stage.addEventListener("click", (e) => {
    const b = e.target.closest(".bean");
    if (!b || justDragged) return;
    if (selected === b) return select(null);
    select(b);
  });
  function select(b) {
    if (selected) selected.setAttribute("aria-pressed", "false");
    selected = b;
    if (b) {
      b.setAttribute("aria-pressed", "true");
      status.textContent = `${LABELS[b.dataset.kind]} seleccionado. ¿A la olla o a la basura?`;
    }
  }
  targets.forEach((t) =>
    t.addEventListener("click", () => {
      if (!selected) {
        status.textContent = "Primero elige un frijol.";
        return;
      }
      const b = selected;
      select(null);
      const [x, y] = getPos(b);
      drop(b, t, x, y);
    })
  );

  /* ---------- Checking a drop ---------- */
  function drop(b, target, backX, backY) {
    const good = b.dataset.good === "1";
    const correct = (good && target === pot) || (!good && target === trash);

    if (!correct) {
      status.textContent = good ? "¡Ese estaba bueno! No lo tires." : "¡Uy! Ese no va en la olla.";
      setPos(b, backX, backY);
      if (!reduced) {
        b.animate(
          [{ transform: "translateX(0)" }, { transform: "translateX(-6px)" }, { transform: "translateX(6px)" }, { transform: "translateX(0)" }],
          { duration: 300 }
        );
      }
      return;
    }

    // fly into the target, then remove
    const s = stage.getBoundingClientRect();
    const r = target.getBoundingClientRect();
    const [x, y] = getPos(b);
    const tx = r.left - s.left + r.width / 2 - x;
    const ty = r.top - s.top + r.height * 0.3 - y;
    b.tabIndex = -1;
    b.style.pointerEvents = "none";
    const anim = b.animate(
      [{ transform: "none", opacity: 1 }, { transform: `translate(${tx}px, ${ty}px) scale(.5)`, opacity: 0 }],
      { duration: reduced ? 1 : 300, easing: "ease-in", fill: "forwards" }
    );
    anim.finished.then(() => b.remove());

    if (good) {
      goodDone++;
      addToPot();
      status.textContent = "¡Bien! A la olla.";
    } else {
      badDone++;
      if (!reduced) {
        lid.animate([{ transform: "translateY(0)" }, { transform: "translateY(-8px) rotate(-6deg)" }, { transform: "translateY(0)" }], { duration: 350 });
      }
      status.textContent = b.dataset.kind === "pebble" ? "¡Una piedrita menos!" : "¡Bien! A la basura.";
    }
    updateCount();

    if (goodDone === goodTotal && badDone === badTotal) {
      status.textContent = "¡Listo! Los frijoles están limpios. Ahora sí, a cocinarlos.";
      resetBtn.hidden = false;
    }
  }

  // little pile of beans that grows in the pot
  function addToPot() {
    const n = potFill.children.length;
    const MAX = 14;
    if (n >= MAX) return;
    const e = document.createElementNS(NS, "ellipse");
    const x = 40 + ((n * 37) % 120);
    const y = 32 - Math.floor(n / 5) * 3 + ((n * 13) % 5) - 2;
    e.setAttribute("cx", x);
    e.setAttribute("cy", y);
    e.setAttribute("rx", 7);
    e.setAttribute("ry", 4.5);
    e.setAttribute("transform", `rotate(${(n * 47) % 60 - 30} ${x} ${y})`);
    potFill.appendChild(e);
  }

  function updateCount() {
    countEl.textContent = `Olla ${goodDone}/${goodTotal} · Basura ${badDone}/${badTotal}`;
  }

  resetBtn.addEventListener("click", () => { setup(); jar.focus(); });

  setup();
})();
