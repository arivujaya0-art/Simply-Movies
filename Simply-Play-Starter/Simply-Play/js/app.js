
import { db } from "./firebase.js";

import {
  collection,
  getDocs,
  query,
  where,
  orderBy
} from "https://www.gstatic.com/firebasejs/12.7.0/firebase-firestore.js";

const movieGrid = document.getElementById("movieGrid");

async function loadMovies() {
  try {
    const moviesQuery = query(
      collection(db, "movies"),
      where("status", "==", "published"),
      orderBy("createdAt", "desc")
    );

    const snapshot = await getDocs(moviesQuery);

    movieGrid.replaceChildren();

    if (snapshot.empty) {
      movieGrid.textContent = "No Tamil movies available yet.";
      return;
    }

    snapshot.forEach((item) => {
      const movie = item.data();

      const card = document.createElement("a");
      card.className = "movie-card";
      card.href = `movie.html?id=${encodeURIComponent(item.id)}`;

      const poster = document.createElement("img");
      poster.src = movie.posterUrl;
      poster.alt = movie.title;
      poster.loading = "lazy";

      const title = document.createElement("h3");
      title.textContent = movie.title;

      const label = document.createElement("p");
      label.textContent = "TAMIL MOVIE";

      card.append(poster, title, label);
      movieGrid.appendChild(card);
    });

  } catch (error) {
    console.error(error);
    movieGrid.textContent = "Unable to load movies. Please try again.";
  }
}

loadMovies();
