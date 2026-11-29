import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyD4lFS_c-TcFoGEmi6mkcNsqg0Z4fKXAzk",
  authDomain: "blog-app-d2b6e.firebaseapp.com",
  projectId: "blog-app-d2b6e",
  storageBucket: "blog-app-d2b6e.firebasestorage.app",
  messagingSenderId: "312347847217",
  appId: "1:312347847217:web:2afd11f328461ab0590310",
  measurementId: "G-V3CJS7CN8H"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

export default auth;