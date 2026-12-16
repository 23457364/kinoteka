// ===================================================================
// Админ-панель. Защищена проверкой: user.email === ADMIN_EMAIL.
// CRUD для коллекций worlds, characters, lore.
// ===================================================================

import { db, auth, ADMIN_EMAIL, resolveMediaUrl } from "./firebase-config.js";
import {
  collection, doc, addDoc, getDocs, updateDoc, deleteDoc,
  query, orderBy, serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

// DOM
const adminContent = document.getElementById("admin-content");
const accessDenied = document.getElementById("access-denied");
const adminLink    = document.getElementById("admin-link");
const logoutBtn    = document.getElementById("logout-btn");

const worldForm = document.getElementById("world-form");
const charForm  = document.getElementById("char-form");
const loreForm  = document.getElementById("lore-form");

const w = {
  id: document.getElementById("world-id"),
  title: document.getElementById("world-title"),
  genre: document.getElementById("world-genre"),
  desc: document.getElementById("world-description"),
  cover: document.getElementById("world-cover"),
  map: document.getElementById("world-map-url"),
  submit: document.getElementById("world-submit"),
  cancel: document.getElementById("world-cancel"),
  list: document.getElementById("worlds-admin-list")
};
const c = {
  id: document.getElementById("char-id"),
  world: document.getElementById("char-world"),
  name: document.getElementById("char-name"),
  role: document.getElementById("char-role"),
  desc: document.getElementById("char-description"),
  image: document.getElementById("char-image"),
  submit: document.getElementById("char-submit"),
  cancel: document.getElementById("char-cancel"),
  list: document.getElementById("chars-admin-list")
};
const l = {
  id: document.getElementById("lore-id"),
  world: document.getElementById("lore-world"),
  title: document.getElementById("lore-title"),
  content: document.getElementById("lore-content"),
  submit: document.getElementById("lore-submit"),
  cancel: document.getElementById("lore-cancel"),
  list: document.getElementById("lore-admin-list")
};

let worldsCache = [];
let initialized = false;

// Утилиты
function escapeHtml(str) {
  return String(str ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}
function escapeAttr(str) {
  return escapeHtml(str).replaceAll('"', "&quot;");
}
function sortByDateDesc(arr) {
  return arr.sort((a, b) => ((b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0)));
}

// ----- Защита страницы -----
onAuthStateChanged(auth, (user) => {
  const isAdmin = user && user.email === ADMIN_EMAIL;
  adminContent.hidden = !isAdmin;
  accessDenied.hidden = !!isAdmin;
  // Ссылка на админку и кнопка выхода видны только администратору
  if (adminLink) adminLink.hidden = !isAdmin;
  if (logoutBtn) logoutBtn.hidden = !isAdmin;
  if (isAdmin) initAdmin();
});

logoutBtn.addEventListener("click", async () => {
  await signOut(auth);
  window.location.href = "index.html";
});

// ----- Инициализация -----
async function initAdmin() {
  if (initialized) return;
  initialized = true;
  await loadWorldsForSelects();
  await renderWorldsAdmin();
  await renderCharactersAdmin();
  await renderLoreAdmin();
  bindForms();
  bindTabs();
}

function bindTabs() {
  document.querySelectorAll(".tab").forEach((tab) => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
      tab.classList.add("active");
      document.getElementById(`tab-${tab.dataset.tab}`).classList.add("active");
    });
  });
}

// ===== МИРЫ =====
async function loadWorldsForSelects() {
  const snap = await getDocs(query(collection(db, "worlds"), orderBy("createdAt", "desc")));
  worldsCache = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  const opts = worldsCache.map(x =>
    `<option value="${escapeAttr(x.id)}">${escapeHtml(x.title)}</option>`
  ).join("");
  c.world.innerHTML = `<option value="">— выберите мир —</option>${opts}`;
  l.world.innerHTML = `<option value="">— выберите мир —</option>${opts}`;
}

async function renderWorldsAdmin() {
  await loadWorldsForSelects();
  if (worldsCache.length === 0) {
    w.list.innerHTML = `<p class="empty">Миров пока нет.</p>`;
    return;
  }
  w.list.innerHTML = worldsCache.map(x => `
    <div class="admin-item">
      <div class="admin-item-thumb">${x.coverUrl ? `<img src="${escapeAttr(resolveMediaUrl(x.coverUrl))}" alt="">` : ``}</div>
      <div class="admin-item-info">
        <div class="admin-item-title">${escapeHtml(x.title)}</div>
        <div class="admin-item-sub">${escapeHtml(x.genre || "—")}</div>
      </div>
      <div class="admin-item-actions">
        <button class="btn btn-small btn-outline" data-edit-world="${escapeAttr(x.id)}">Изменить</button>
        <button class="btn btn-small btn-danger" data-del-world="${escapeAttr(x.id)}">Удалить</button>
      </div>
    </div>
  `).join("");
  w.list.querySelectorAll("[data-edit-world]").forEach(btn =>
    btn.addEventListener("click", () => fillWorldForm(btn.dataset.editWorld)));
  w.list.querySelectorAll("[data-del-world]").forEach(btn =>
    btn.addEventListener("click", () => deleteWorld(btn.dataset.delWorld)));
}

function fillWorldForm(id) {
  const x = worldsCache.find(i => i.id === id);
  if (!x) return;
  w.id.value = x.id; w.title.value = x.title || ""; w.genre.value = x.genre || "";
  w.desc.value = x.description || ""; w.cover.value = resolveMediaUrl(x.coverUrl); w.map.value = resolveMediaUrl(x.mapUrl);
  w.submit.textContent = "Сохранить изменения";
  w.cancel.hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function deleteWorld(id) {
  if (!confirm("Удалить мир? Связанные персонажи и лор останутся в базе.")) return;
  await deleteDoc(doc(db, "worlds", id));
  await renderWorldsAdmin();
}

// ===== ПЕРСОНАЖИ =====
async function renderCharactersAdmin() {
  const snap = await getDocs(collection(db, "characters"));
  const chars = sortByDateDesc(snap.docs.map(d => ({ id: d.id, ...d.data() })));
  if (chars.length === 0) { c.list.innerHTML = `<p class="empty">Персонажей пока нет.</p>`; return; }

  const worldName = (id) => worldsCache.find(x => x.id === id)?.title || "(мир удалён)";
  c.list.innerHTML = chars.map(ch => `
    <div class="admin-item">
      <div class="admin-item-thumb">${ch.imageUrl ? `<img src="${escapeAttr(resolveMediaUrl(ch.imageUrl))}" alt="">` : ``}</div>
      <div class="admin-item-info">
        <div class="admin-item-title">${escapeHtml(ch.name)}</div>
        <div class="admin-item-sub">${escapeHtml(ch.role || "—")} · ${escapeHtml(worldName(ch.worldId))}</div>
      </div>
      <div class="admin-item-actions">
        <button class="btn btn-small btn-outline" data-edit-char="${escapeAttr(ch.id)}">Изменить</button>
        <button class="btn btn-small btn-danger" data-del-char="${escapeAttr(ch.id)}">Удалить</button>
      </div>
    </div>
  `).join("");
  c.list.querySelectorAll("[data-edit-char]").forEach(btn =>
    btn.addEventListener("click", () => fillCharForm(btn.dataset.editChar, chars)));
  c.list.querySelectorAll("[data-del-char]").forEach(btn =>
    btn.addEventListener("click", () => deleteChar(btn.dataset.delChar)));
}

function fillCharForm(id, chars) {
  const x = chars.find(i => i.id === id);
  if (!x) return;
  c.id.value = x.id; c.world.value = x.worldId || ""; c.name.value = x.name || "";
  c.role.value = x.role || ""; c.desc.value = x.description || ""; c.image.value = resolveMediaUrl(x.imageUrl);
  c.submit.textContent = "Сохранить изменения";
  c.cancel.hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function deleteChar(id) {
  if (!confirm("Удалить персонажа?")) return;
  await deleteDoc(doc(db, "characters", id));
  await renderCharactersAdmin();
}

// ===== ЛОР =====
async function renderLoreAdmin() {
  const snap = await getDocs(collection(db, "lore"));
  const items = sortByDateDesc(snap.docs.map(d => ({ id: d.id, ...d.data() })));
  if (items.length === 0) { l.list.innerHTML = `<p class="empty">Статей лора пока нет.</p>`; return; }

  const worldName = (id) => worldsCache.find(x => x.id === id)?.title || "(мир удалён)";
  l.list.innerHTML = items.map(item => `
    <div class="admin-item">
      <div class="admin-item-info">
        <div class="admin-item-title">${escapeHtml(item.title)}</div>
        <div class="admin-item-sub">${escapeHtml(worldName(item.worldId))}</div>
      </div>
      <div class="admin-item-actions">
        <button class="btn btn-small btn-outline" data-edit-lore="${escapeAttr(item.id)}">Изменить</button>
        <button class="btn btn-small btn-danger" data-del-lore="${escapeAttr(item.id)}">Удалить</button>
      </div>
    </div>
  `).join("");
  l.list.querySelectorAll("[data-edit-lore]").forEach(btn =>
    btn.addEventListener("click", () => fillLoreForm(btn.dataset.editLore, items)));
  l.list.querySelectorAll("[data-del-lore]").forEach(btn =>
    btn.addEventListener("click", () => deleteLore(btn.dataset.delLore)));
}

function fillLoreForm(id, items) {
  const x = items.find(i => i.id === id);
  if (!x) return;
  l.id.value = x.id; l.world.value = x.worldId || "";
  l.title.value = x.title || ""; l.content.value = x.content || "";
  l.submit.textContent = "Сохранить изменения";
  l.cancel.hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

async function deleteLore(id) {
  if (!confirm("Удалить статью лора?")) return;
  await deleteDoc(doc(db, "lore", id));
  await renderLoreAdmin();
}

// ===== ФОРМЫ =====
function bindForms() {
  // Мир
  worldForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = {
      title: w.title.value.trim(),
      genre: w.genre.value,
      description: w.desc.value.trim(),
      coverUrl: w.cover.value.trim(),
      mapUrl: w.map.value.trim()
    };
    try {
      if (w.id.value) await updateDoc(doc(db, "worlds", w.id.value), data);
      else await addDoc(collection(db, "worlds"), { ...data, createdAt: serverTimestamp() });
      resetWorldForm();
      await renderWorldsAdmin();
    } catch (err) { alert("Ошибка: " + err.message); }
  });
  w.cancel.addEventListener("click", resetWorldForm);

  // Персонаж
  charForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = {
      worldId: c.world.value,
      name: c.name.value.trim(),
      role: c.role.value.trim(),
      description: c.desc.value.trim(),
      imageUrl: c.image.value.trim()
    };
    if (!data.worldId) { alert("Выберите мир"); return; }
    try {
      if (c.id.value) await updateDoc(doc(db, "characters", c.id.value), data);
      else await addDoc(collection(db, "characters"), { ...data, createdAt: serverTimestamp() });
      resetCharForm();
      await renderCharactersAdmin();
    } catch (err) { alert("Ошибка: " + err.message); }
  });
  c.cancel.addEventListener("click", resetCharForm);

  // Лор
  loreForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = {
      worldId: l.world.value,
      title: l.title.value.trim(),
      content: l.content.value.trim()
    };
    if (!data.worldId) { alert("Выберите мир"); return; }
    try {
      if (l.id.value) await updateDoc(doc(db, "lore", l.id.value), data);
      else await addDoc(collection(db, "lore"), { ...data, createdAt: serverTimestamp() });
      resetLoreForm();
      await renderLoreAdmin();
    } catch (err) { alert("Ошибка: " + err.message); }
  });
  l.cancel.addEventListener("click", resetLoreForm);
}

function resetWorldForm() {
  worldForm.reset(); w.id.value = "";
  w.submit.textContent = "Добавить мир"; w.cancel.hidden = true;
}
function resetCharForm() {
  charForm.reset(); c.id.value = "";
  c.submit.textContent = "Добавить персонажа"; c.cancel.hidden = true;
}
function resetLoreForm() {
  loreForm.reset(); l.id.value = "";
  l.submit.textContent = "Добавить статью"; l.cancel.hidden = true;
}