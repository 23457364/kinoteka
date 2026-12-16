import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

const firebaseConfig = {
   apiKey: "AIzaSyAqNSbFXepbZFgeHSjmz2kuxD3uCyjyKrQ",
  authDomain: "kyrsach1-b9308.firebaseapp.com",
  projectId: "kyrsach1-b9308",
  storageBucket: "kyrsach1-b9308.firebasestorage.app",
  messagingSenderId: "346189008294",
  appId: "1:346189008294:web:30a453d9bfc7f21df71367",
  measurementId: "G-JKTDNCN3WV"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);

export const ADMIN_EMAIL = "23457364@mail.ru";

// После переименования репозитория kyrsach -> kinoteka старые ссылки на media
// из Firestore заменяем на относительный путь media/...
export function resolveMediaUrl(url) {
  if (!url) return "";
  return String(url).replace(
    /^https?:\/\/(?:www\.)?23457364\.github\.io\/(?:kyrsach|kinoteka)\/media\//i,
    "media/"
  );
}