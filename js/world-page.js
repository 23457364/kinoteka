// ===================================================================
// Страница мира — лор, карта, персонажи.
// Читает ?id= из URL, загружает мир и связанные документы.
// ===================================================================

import { db } from "./firebase-config.js";
import {
  doc, getDoc, collection, getDocs, query, where
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { initAuthUI } from "./auth.js";

const headerEl = document.getElementById("world-header");
const mapEl    = document.getElementById("world-map");
const loreEl   = document.getElementById("lore-list");
const charsEl  = document.getElementById("characters-grid");

function escapeHtml(str) {
  return String(str ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}
function escapeAttr(str) {
  return escapeHtml(str).replaceAll('"', "&quot;");
}
function sortByDateDesc(arr) {
  return arr.sort((a, b) => ((b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0)));
}

async function loadWorldPage() {
  const params = new URLSearchParams(window.location.search);
  const worldId = params.get("id");
  if (!worldId) {
    headerEl.innerHTML = `<p class="empty">Мир не найден (нет параметра id).</p>`;
    return;
  }

  try {
    // 1. Мир
    const snap = await getDoc(doc(db, "worlds", worldId));
    if (!snap.exists()) {
      headerEl.innerHTML = `<p class="empty">Такого мира нет в базе.</p>`;
      return;
    }
    const world = { id: snap.id, ...snap.data() };
    document.title = `${world.title} — Кинотека`;
    renderWorldHeader(world);
    renderMap(world);

    // 2. Персонажи и лор (по worldId; без orderBy — не нужен составной индекс)
    const [charsSnap, loreSnap] = await Promise.all([
      getDocs(query(collection(db, "characters"), where("worldId", "==", worldId))),
      getDocs(query(collection(db, "lore"), where("worldId", "==", worldId)))
    ]);
    renderCharacters(sortByDateDesc(charsSnap.docs.map(d => ({ id: d.id, ...d.data() }))));
    renderLore(sortByDateDesc(loreSnap.docs.map(d => ({ id: d.id, ...d.data() }))));
  } catch (err) {
    console.error("Ошибка загрузки мира:", err);
    headerEl.innerHTML = `<p class="empty">Ошибка: ${escapeHtml(err.message)}</p>`;
  }
}

function renderWorldHeader(world) {
  headerEl.innerHTML = `
    <div class="cover">
      ${world.coverUrl ? `<img src="${escapeAttr(world.coverUrl)}" alt="${escapeAttr(world.title)}">` : ``}
    </div>
    <div>
      <h1>${escapeHtml(world.title)}</h1>
      <div class="card-meta"><span class="tag">${escapeHtml(world.genre || "—")}</span></div>
      <p>${escapeHtml(world.description || "")}</p>
    </div>
  `;
}

function renderMap(world) {
  if (world.mapUrl) {
    mapEl.innerHTML = `<img src="${escapeAttr(world.mapUrl)}" alt="Карта мира ${escapeAttr(world.title)}" loading="lazy">`;
  } else {
    mapEl.innerHTML = `<p class="empty">Карта для этого мира пока не добавлена.</p>`;
  }
}

function renderCharacters(characters) {
  if (characters.length === 0) {
    charsEl.innerHTML = `<p class="empty">Персонажи не добавлены.</p>`;
    return;
  }
  charsEl.innerHTML = characters.map((c) => `
    <article class="card">
      <div class="card-img">
        ${c.imageUrl ? `<img src="${escapeAttr(c.imageUrl)}" alt="${escapeAttr(c.name)}" loading="lazy">` : ``}
      </div>
      <div class="card-body">
        <h3 class="card-title">${escapeHtml(c.name)}</h3>
        <div class="card-meta"><span class="tag">${escapeHtml(c.role || "—")}</span></div>
        <p class="card-desc">${escapeHtml(c.description || "")}</p>
      </div>
    </article>
  `).join("");
}

function renderLore(lore) {
  if (lore.length === 0) {
    loreEl.innerHTML = `<p class="empty">Статьи лора не добавлены.</p>`;
    return;
  }
  loreEl.innerHTML = lore.map((item) => `
    <article class="lore-item">
      <h3>${escapeHtml(item.title)}</h3>
      <p>${escapeHtml(item.content)}</p>
    </article>
  `).join("");
}

initAuthUI();
loadWorldPage();