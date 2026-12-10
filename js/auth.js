// ===================================================================
// Аутентификация и UI входа/выхода.
// Экспортирует initAuthUI() — вызывается на index.html и world.html.
// ===================================================================

import { auth, ADMIN_EMAIL } from "./firebase-config.js";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

let authMode = "login"; // "login" | "register"

function getEls() {
  return {
    loginBtn:   document.getElementById("login-btn"),
    adminLink:  document.getElementById("admin-link"),
    modal:      document.getElementById("auth-modal"),
    modalClose: document.getElementById("modal-close"),
    title:      document.getElementById("auth-title"),
    form:       document.getElementById("auth-form"),
    email:      document.getElementById("auth-email"),
    password:   document.getElementById("auth-password"),
    error:      document.getElementById("auth-error"),
    submit:     document.getElementById("auth-submit"),
    switchMode: document.getElementById("switch-mode"),
    switchText: document.getElementById("switch-text")
  };
}

function openModal(mode = "login") {
  const els = getEls();
  if (!els.modal) return;
  authMode = mode;
  els.modal.hidden = false;
  els.error.hidden = true;
  els.title.textContent = mode === "login" ? "Вход" : "Регистрация";
  els.submit.textContent = mode === "login" ? "Войти" : "Зарегистрироваться";
  els.switchText.textContent = mode === "login" ? "Нет аккаунта?" : "Уже есть аккаунт?";
  els.switchMode.textContent = mode === "login" ? "Зарегистрироваться" : "Войти";
  els.form.reset();
}

function closeModal() {
  const els = getEls();
  if (els.modal) els.modal.hidden = true;
}

function bindUI() {
  const els = getEls();
  if (!els.loginBtn) return;

  // Кнопка «Войти / Выйти» в шапке
  els.loginBtn.addEventListener("click", async () => {
    if (auth.currentUser) await signOut(auth);
    else openModal("login");
  });

  if (els.modalClose) els.modalClose.addEventListener("click", closeModal);
  if (els.modal) {
    els.modal.addEventListener("click", (e) => {
      if (e.target === els.modal) closeModal();
    });
  }

  if (els.switchMode) {
    els.switchMode.addEventListener("click", (e) => {
      e.preventDefault();
      openModal(authMode === "login" ? "register" : "login");
    });
  }

  if (els.form) {
    els.form.addEventListener("submit", async (e) => {
      e.preventDefault();
      els.error.hidden = true;
      const email = els.email.value.trim();
      const password = els.password.value;

      try {
        if (authMode === "login") {
          await signInWithEmailAndPassword(auth, email, password);
        } else {
          await createUserWithEmailAndPassword(auth, email, password);
        }
        closeModal();
      } catch (err) {
        const messages = {
          "auth/invalid-credential": "Неверный email или пароль",
          "auth/user-not-found": "Пользователь не найден",
          "auth/wrong-password": "Неверный пароль",
          "auth/email-already-in-use": "Этот email уже зарегистрирован",
          "auth/weak-password": "Пароль должен быть не менее 6 символов",
          "auth/invalid-email": "Некорректный email"
        };
        els.error.textContent = messages[err.code] || err.message;
        els.error.hidden = false;
      }
    });
  }
}

export function initAuthUI() {
  bindUI();
  onAuthStateChanged(auth, (user) => {
    const els = getEls();
    if (els.loginBtn) els.loginBtn.textContent = user ? "Выйти" : "Войти";
    if (els.adminLink) {
      // Ссылка на админку видна только администратору
      els.adminLink.hidden = !(user && user.email === ADMIN_EMAIL);
    }
  });
}