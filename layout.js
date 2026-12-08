// ?solo=1 shows only the first screen (title + animation), for embedding in Google Sites
if (new URLSearchParams(location.search).has("solo")) document.documentElement.classList.add("solo");
/* =========================================================
   layout.js — header, menu, prev/next and footer for every page.
   Edit the lists here once and every page updates.
   ========================================================= */

// Top nav (desktop)
const NAV = [
  ["poema.html", "Poema"],
  ["frijoles.html", "Frijoles"],
  ["pinata.html", "Piñata"],
  ["busca-una-mujer.html", "Busca una mujer"],
  ["creditos.html", "Créditos"],
];

// Full menu (hamburger)
const MENU = [
  ["index.html#introduccion", "Introducción"],
  ["index.html#presentacion", "Presentación personal"],
  ["poema.html", "Poema"],
  ["frijoles.html", "Los frijoles"],
  ["pinata.html", "La piñata"],
  ["busca-una-mujer.html", "Busca una mujer"],
  ["creditos.html", "Agradecimientos y créditos"],
];

// Reading order for the "anterior / siguiente" links
const ORDER = [
  ["index.html", "Inicio"],
  ["poema.html", "Poema"],
  ["frijoles.html", "Los frijoles"],
  ["pinata.html", "La piñata"],
  ["busca-una-mujer.html", "Busca una mujer"],
  ["creditos.html", "Agradecimientos y créditos"],
];

const here = location.pathname.split("/").pop() || "index.html";
const current = (href) => (href === here ? ' aria-current="page"' : "");

/* ---------- Header + menu ---------- */
const headerHTML = `
  <a class="skip-link" href="#main">Saltar al contenido</a>
  <header class="site-header">
    <a href="index.html" class="brand">Mi herencia mexicana</a>
    <button class="menu-toggle" aria-label="Abrir menú" aria-expanded="false" aria-controls="menu">
      <span></span><span></span><span></span>
    </button>
  </header>
  <div class="menu-overlay" id="menu" hidden>
    <nav aria-label="Menú completo">
      <ol>
        ${MENU.map(([h, t], i) =>
          `<li><a href="${h}"${current(h)}><span class="num">${String(i + 1).padStart(2, "0")}</span>${t}</a></li>`
        ).join("")}
      </ol>
    </nav>
  </div>`;

/* ---------- Prev / next ---------- */
function pagerHTML() {
  const i = ORDER.findIndex(([h]) => h === here);
  if (i === -1) return "";
  const prev = ORDER[i - 1], next = ORDER[i + 1];
  return `
    <nav class="pager" aria-label="Recorrido">
      ${prev ? `<a class="prev" href="${prev[0]}"><small>← Anterior</small><span>${prev[1]}</span></a>` : ""}
      ${next ? `<a class="next" href="${next[0]}"><small>Siguiente →</small><span>${next[1]}</span></a>` : ""}
    </nav>`;
}

/* ---------- Footer ---------- */
function footerHTML(creditLine) {
  return `
  <footer class="site-footer">
    <div class="footer-inner">
      <div class="footer-col">
        <p class="footer-brand">Amanda Juvera</p>
        <p class="footer-sub">Mi herencia mexicana</p>
      </div>
      <div class="footer-col">
        <h3>Curso</h3>
        <p>Español 278</p>
        <p>Prof. Tatiana Calixto</p>
        <p>Otoño 2026</p>
      </div>
      <div class="footer-col">
        <h3>Contacto</h3>
        <p><a href="mailto:ajuvera@umich.edu">ajuvera@umich.edu</a></p>
      </div>
      <div class="footer-col">
        <h3>Páginas</h3>
        ${NAV.map(([h, t]) => `<p><a href="${h}">${t}</a></p>`).join("")}
      </div>
    </div>
  </footer>`;
}

/* ---------- Insert everything ---------- */
document.querySelectorAll("[data-include]").forEach((slot) => {
  const kind = slot.dataset.include;
  if (kind === "header") slot.outerHTML = headerHTML;
  if (kind === "pager") slot.outerHTML = pagerHTML();
  if (kind === "footer")
    slot.outerHTML = footerHTML(
      slot.dataset.credit ||
        'Créditos de imágenes y recursos en <a href="creditos.html">Agradecimientos y créditos</a>.'
    );
});

/* ---------- Menu behavior ---------- */
const toggle = document.querySelector(".menu-toggle");
const menu = document.getElementById("menu");

function openMenu() {
  menu.hidden = false;
  requestAnimationFrame(() => menu.classList.add("open"));
  toggle.setAttribute("aria-expanded", "true");
  toggle.setAttribute("aria-label", "Cerrar menú");
  menu.querySelector("a").focus();
}
function closeMenu() {
  menu.classList.remove("open");
  toggle.setAttribute("aria-expanded", "false");
  toggle.setAttribute("aria-label", "Abrir menú");
  setTimeout(() => (menu.hidden = true), 300);
}
toggle.addEventListener("click", () =>
  toggle.getAttribute("aria-expanded") === "true" ? closeMenu() : openMenu()
);
menu.addEventListener("click", (e) => { if (e.target.closest("a")) closeMenu(); });
// click anywhere else on the page closes it
document.addEventListener("click", (e) => {
  if (!menu.hidden && !e.target.closest("#menu, .menu-toggle")) closeMenu();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && !menu.hidden) { closeMenu(); toggle.focus(); }
});

/* ---------- Photo placeholders ---------- */
// <figure class="photo-slot" data-placeholder="..."> shows a dashed box until the image exists
document.querySelectorAll(".photo-slot img").forEach((img) => {
  const mark = () => img.parentElement.classList.add("empty");
  if (img.complete && img.naturalWidth === 0) mark();
  img.addEventListener("error", mark);
});

/* ---------- Click-to-load YouTube videos ---------- */
// <div class="video" data-youtube="VIDEO_ID" data-title="..."></div>
document.querySelectorAll(".video[data-youtube]").forEach((box) => {
  const id = box.dataset.youtube.trim();
  const title = box.dataset.title || "Video";
  if (!id || id.startsWith("PEGA")) {
    box.classList.add("pending");
    box.textContent = "Video próximamente";
    return;
  }
  const btn = document.createElement("button");
  btn.className = "video-poster";
  btn.style.backgroundImage = `url(https://i.ytimg.com/vi/${id}/hqdefault.jpg)`;
  btn.setAttribute("aria-label", `Reproducir: ${title}`);
  btn.innerHTML = '<span class="play"></span>';
  btn.addEventListener("click", () => {
    box.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0"
      title="${title}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe>`;
  });
  box.appendChild(btn);
});

/* Shared helper for the games */
window.REDUCED_MOTION = matchMedia("(prefers-reduced-motion: reduce)").matches;
