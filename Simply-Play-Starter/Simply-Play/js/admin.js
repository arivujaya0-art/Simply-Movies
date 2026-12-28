
import { auth, db } from "./firebase.js";

import {
  signInWithEmailAndPassword,
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/12.7.0/firebase-auth.js";

import {
  collection,
  addDoc,
  getDocs,
  doc,
  updateDoc,
  deleteDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.7.0/firebase-firestore.js";

// Existing admin UID
const ADMIN_UID = "d60gSqGEO7S24RUFMZ6xL3tBTJT2";

const loginSection = document.getElementById("loginSection");
const dashboard = document.getElementById("dashboard");
const message = document.getElementById("message");
const loginMessage = document.getElementById("loginMessage");
const movieForm = document.getElementById("movieForm");
const movieList = document.getElementById("movieList");

const posterUrlInput = document.getElementById("posterUrl");
const posterPreview = document.getElementById("posterPreview");

let editingId = null;

function showMessage(text, error = true) {
  message.textContent = text;
  message.style.color = error ? "#ff7777" : "#70e090";
}

function setLoginMessage(text, error = true) {
  loginMessage.textContent = text;
  loginMessage.style.color = error ? "#ff7777" : "#70e090";
}

// Validate URL
function validHttpsUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:";
  } catch {
    return false;
  }
}

// Authentication
function setLoggedIn(user) {
  const allowed = !!user && user.uid === ADMIN_UID;

  loginSection.classList.toggle("hidden", allowed);
  dashboard.classList.toggle("hidden", !allowed);

  if (user && !allowed) {
    setLoginMessage("Access denied. This account is not an authorized admin.");
  }

  if (allowed) {
    setLoginMessage("", false);
    loadMovies();
  }
}

onAuthStateChanged(auth, setLoggedIn);

// Login
document.getElementById("loginForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  setLoginMessage("Logging in...", false);

  try {
    await signInWithEmailAndPassword(
      auth,
      document.getElementById("email").value.trim(),
      document.getElementById("password").value
    );
  } catch (error) {
    setLoginMessage(error.message);
  }
});

// Logout
document.getElementById("logoutBtn").addEventListener("click", async () => {
  try {
    await signOut(auth);
    movieForm.reset();
    resetForm();
  } catch (error) {
    showMessage(error.message);
  }
});

// Poster URL preview
posterUrlInput.addEventListener("input", () => {
  const url = posterUrlInput.value.trim();

  if (validHttpsUrl(url)) {
    posterPreview.src = url;
    posterPreview.classList.remove("hidden");
  } else {
    posterPreview.classList.add("hidden");
    posterPreview.removeAttribute("src");
  }
});

posterPreview.addEventListener("error", () => {
  posterPreview.classList.add("hidden");
});

// Parse download links
function parseDownloads(value) {
  return value.split("\n")
    .map(line => {
      const parts = line.split("|");

      if (parts.length < 2) return null;

      const quality = parts[0].trim();
      const url = parts.slice(1).join("|").trim();

      if (!quality || !validHttpsUrl(url)) return null;

      return { quality, url };
    })
    .filter(Boolean);
}

// Save movie
movieForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const user = auth.currentUser;

  if (!user || user.uid !== ADMIN_UID) {
    showMessage("Admin access required.");
    return;
  }

  const saveBtn = document.getElementById("saveBtn");
  saveBtn.disabled = true;

  try {
    const title = document.getElementById("title").value.trim();
    const posterUrl = posterUrlInput.value.trim();
    const trailerUrl = document.getElementById("trailerUrl").value.trim();

    if (!title) {
      throw new Error("Enter a movie name.");
    }

    if (!posterUrl || !validHttpsUrl(posterUrl)) {
      throw new Error("Enter a valid HTTPS poster image URL.");
    }

    if (trailerUrl && !validHttpsUrl(trailerUrl)) {
      throw new Error("Trailer URL must use HTTPS.");
    }

    const movie = {
      title,
      language: "Tamil",
      posterUrl,
      trailerUrl,
      description: document.getElementById("description").value.trim(),
      releaseDate: document.getElementById("releaseDate").value,
      downloads: parseDownloads(
        document.getElementById("downloads").value
      ),
      featured: false,
      status: document.getElementById("published").checked
        ? "published"
        : "unpublished"
    };

    if (editingId) {
      await updateDoc(doc(db, "movies", editingId), movie);
      showMessage("Movie updated successfully!", false);
    } else {
      await addDoc(collection(db, "movies"), {
        ...movie,
        createdAt: serverTimestamp()
      });
      showMessage("Movie added successfully!", false);
    }

    movieForm.reset();
    resetForm();
    await loadMovies();

  } catch (error) {
    console.error("Save movie error:", error);
    showMessage(error.message || "Unable to save movie.");
  } finally {
    saveBtn.disabled = false;
  }
});

// Load movies
async function loadMovies() {
  movieList.textContent = "Loading movies...";

  try {
    const snapshot = await getDocs(collection(db, "movies"));
    movieList.replaceChildren();

    if (snapshot.empty) {
      movieList.textContent = "No movies added yet.";
      return;
    }

    const movies = snapshot.docs.map(item => ({
      id: item.id,
      ...item.data()
    }));

    movies.sort((a, b) => {
      const dateA = a.createdAt?.toMillis?.() || 0;
      const dateB = b.createdAt?.toMillis?.() || 0;
      return dateB - dateA;
    });

    movies.forEach(movie => {
      const row = document.createElement("div");
      row.className = "movie-row";

      const img = document.createElement("img");
      img.src = movie.posterUrl || "";
      img.alt = movie.title || "Movie poster";
      img.onerror = () => {
        img.style.display = "none";
      };

      const info = document.createElement("div");
      info.className = "movie-info";

      const title = document.createElement("strong");
      title.textContent = movie.title || "Untitled";

      const status = document.createElement("p");
      status.textContent =
        movie.status === "published" ? "Published" : "Unpublished";
      status.style.color =
        movie.status === "published" ? "#70e090" : "#ffb45c";
      status.style.fontSize = "12px";
      status.style.marginTop = "6px";

      info.append(title, status);

      const editBtn = document.createElement("button");
      editBtn.className = "admin-button secondary";
      editBtn.textContent = "EDIT";
      editBtn.addEventListener("click", () => editMovie(movie));

      const deleteBtn = document.createElement("button");
      deleteBtn.className = "admin-button";
      deleteBtn.textContent = "DELETE";
      deleteBtn.addEventListener("click", () => removeMovie(movie));

      row.append(img, info, editBtn, deleteBtn);
      movieList.appendChild(row);
    });

  } catch (error) {
    console.error("Load movies error:", error);
    movieList.textContent = "Unable to load movies: " + error.message;
  }
}

// Edit movie
function editMovie(movie) {
  editingId = movie.id;

  document.getElementById("title").value = movie.title || "";
  posterUrlInput.value = movie.posterUrl || "";
  document.getElementById("trailerUrl").value = movie.trailerUrl || "";
  document.getElementById("description").value = movie.description || "";
  document.getElementById("releaseDate").value = movie.releaseDate || "";

  document.getElementById("downloads").value =
    (movie.downloads || [])
      .map(item => `${item.quality} | ${item.url}`)
      .join("\n");

  document.getElementById("published").checked =
    movie.status === "published";

  if (validHttpsUrl(movie.posterUrl || "")) {
    posterPreview.src = movie.posterUrl;
    posterPreview.classList.remove("hidden");
  } else {
    posterPreview.classList.add("hidden");
  }

  document.getElementById("formTitle").textContent = "Edit Movie";
  document.getElementById("saveBtn").textContent = "UPDATE MOVIE";
  document.getElementById("cancelEdit").classList.remove("hidden");

  window.scrollTo({ top: 0, behavior: "smooth" });
}

// Delete movie
async function removeMovie(movie) {
  if (!confirm(`Delete "${movie.title}" permanently?`)) return;

  try {
    await deleteDoc(doc(db, "movies", movie.id));

    showMessage("Movie deleted successfully!", false);
    await loadMovies();

  } catch (error) {
    console.error("Delete movie error:", error);
    showMessage(error.message);
  }
}

// Reset form
function resetForm() {
  editingId = null;

  document.getElementById("formTitle").textContent = "Add New Movie";
  document.getElementById("saveBtn").textContent = "ADD MOVIE";
  document.getElementById("cancelEdit").classList.add("hidden");

  posterPreview.classList.add("hidden");
  posterPreview.removeAttribute("src");
}

document.getElementById("cancelEdit").addEventListener("click", () => {
  movieForm.reset();
  resetForm();
  showMessage("Edit cancelled.", false);
});
