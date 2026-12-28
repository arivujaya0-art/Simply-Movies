
import { initializeApp } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-firestore.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyAnuKdASDCWYv5gtNyNLhQi7B_dDuT1ty0",
  authDomain: "movie-project-46424.firebaseapp.com",
  databaseURL: "https://movie-project-46424-default-rtdb.firebaseio.com",
  projectId: "movie-project-46424",
  storageBucket: "movie-project-46424.firebasestorage.app",
  messagingSenderId: "1075477183398",
  appId: "1:1075477183398:web:0865ddffaa54740cb6ad67"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);
