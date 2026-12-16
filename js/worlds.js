// ===================================================================
// Главная страница — каталог миров.
// Загружает коллекцию worlds, рендерит карточки, поиск и фильтр.
// ===================================================================

import { db, resolveMediaUrl } from "./firebase-config.js";
import {
  collection, getDocs, orderBy, query
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { initAuthUI } from "./auth.js";

let allWorlds = [];

const grid      = document.getElementById("worlds-grid");
const emptyMsg  = document.getElementById("empty-msg");
const searchInp = document.getElementById("search-input");
const genreSel  = document.getElementById("genre-filter");

async function loadWorlds() {
  try {
    // orderBy по одному полю — составной индекс не нужен
    const q = query(collection(db, "worlds"), orderBy("createdAt", "desc"));
    const snap = await getDocs(q);
    allWorlds = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    renderWorlds(allWorlds);
  } catch (err) {
    console.error("Ошибка загрузки миров:", err);
    grid.innerHTML = `<p class="empty">Не удалось загрузить миры: ${err.message}</p>`;
  }
}

function renderWorlds(worlds) {
  grid.innerHTML = "";
  if (worlds.length === 0) { emptyMsg.hidden = false; return; }
  emptyMsg.hidden = true;

  const fragment = document.createDocumentFragment();
  worlds.forEach((world) => {
    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = `
      <div class="card-img">
        ${world.coverUrl ? `<img src="${escapeAttr(resolveMediaUrl(world.coverUrl))}" alt="${escapeAttr(world.title)}" loading="lazy">` : ``}
      </div>
      <div class="card-body">
        <h3 class="card-title">${escapeHtml(world.title)}</h3>
        <div class="card-meta"><span class="tag">${escapeHtml(world.genre || "—")}</span></div>
        <p class="card-desc">${escapeHtml(world.description || "")}</p>
      </div>
    `;
    card.addEventListener("click", () => {
      window.location.href = `world.html?id=${encodeURIComponent(world.id)}`;
    });
    fragment.appendChild(card);
  });
  grid.appendChild(fragment);
}

function applyFilters() {
  const term  = searchInp.value.trim().toLowerCase();
  const genre = genreSel.value;
  const filtered = allWorlds.filter((w) => {
    const matchTitle = w.title.toLowerCase().includes(term);
    const matchGenre = !genre || w.genre === genre;
    return matchTitle && matchGenre;
  });
  renderWorlds(filtered);
}

function escapeHtml(str) {
  return String(str ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}
function escapeAttr(str) {
  return escapeHtml(str).replaceAll('"', "&quot;");
}

initAuthUI();
searchInp.addEventListener("input", applyFilters);
genreSel.addEventListener("change", applyFilters);
loadWorlds();