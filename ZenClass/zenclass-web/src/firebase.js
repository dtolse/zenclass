import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getStorage } from "firebase/storage";

// Configuración de tu proyecto ZenClass (AQUÍ AGREGAMOS EL EXPORT)
export const firebaseConfig = {
  apiKey: "AIzaSyD5q-QoWRe-PP1IONwGXEHxpaT3LPiDU2w",
  authDomain: "zenclass-64817.firebaseapp.com",
  projectId: "zenclass-64817",
  storageBucket: "zenclass-64817.firebasestorage.app",
  messagingSenderId: "650803769142",
  appId: "1:650803769142:web:be41e913177b7adb224d97"
};

// Inicializar Firebase
const app = initializeApp(firebaseConfig);

// Exportar servicios para usar en toda la App
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

export default app;