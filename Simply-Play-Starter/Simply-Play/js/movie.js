
import { db } from "./firebase.js";

import {
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/12.7.0/firebase-firestore.js";

const message = document.getElementById("movieMessage");
const details = document.getElementById("movieDetails");

const continueButton = document.getElementById("continueDownload");
const downloadOptions = document.getElementById("downloadOptions");

const params = new URLSearchParams(window.location.search);
const movieId = params.get("id");

function validUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:";
  } catch {
    return false;
  }
}

function showMessage(text) {
  message.textContent = text;
  message.hidden = false;
  details.hidden = true;
}

function renderDownloads(downloads) {
  downloadOptions.replaceChildren();

  const validDownloads = Array.isArray(downloads)
    ? downloads.filter(item =>
        item &&
        typeof item.quality === "string" &&
        validUrl(item.url || "")
      )
    : [];

  if (validDownloads.length === 0) {
    downloadOptions.textContent = "No download links available.";
    return;
  }

  validDownloads.forEach(item => {
    const link = document.createElement("a");

    link.className = "download-button";
    link.href = item.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = `Download ${item.quality}`;

    downloadOptions.appendChild(link);
  });
}

// Continue button
continueButton.addEventListener("click", () => {
  // Reveal download links only after user interaction.
  continueButton.hidden = true;
  downloadOptions.hidden = false;
});

async function loadMovie() {
  if (!movieId) {
    showMessage("Movie not found. Please return to the homepage.");
    return;
  }

  try {
    const movieRef = doc(db, "movies", movieId);
    const movieSnap = await getDoc(movieRef);

    if (!movieSnap.exists()) {
      showMessage("Movie not found.");
      return;
    }

    const movie = movieSnap.data();

    if (movie.status !== "published") {
      showMessage("This movie is currently unavailable.");
      return;
    }

    document.title = `${movie.title} | Simply Play`;

    document.getElementById("movieTitle").textContent =
      movie.title || "Untitled Movie";

    document.getElementById("movieDescription").textContent =
      movie.description || "No description available.";

    document.getElementById("movieReleaseDate").textContent =
      movie.releaseDate
        ? `Release Date: ${movie.releaseDate}`
        : "";

    const poster = document.getElementById("moviePoster");

    if (validUrl(movie.posterUrl || "")) {
      poster.src = movie.posterUrl;
    } else {
      poster.alt = "Poster unavailable";
    }

    // Trailer
    if (validUrl(movie.trailerUrl || "")) {
      const trailerSection =
        document.getElementById("trailerSection");

      const trailerButton =
        document.getElementById("trailerButton");

      trailerButton.href = movie.trailerUrl;
      trailerSection.hidden = false;
    }

    // Download links remain hidden initially
    renderDownloads(movie.downloads);

    downloadOptions.hidden = true;

    const hasDownloads =
      downloadOptions.children.length > 0;

    continueButton.hidden = !hasDownloads;

    message.hidden = true;
    details.hidden = false;

  } catch (error) {
    console.error("Movie details error:", error);
    showMessage(
      "Unable to load movie details. Please try again."
    );
  }
}

loadMovie();
