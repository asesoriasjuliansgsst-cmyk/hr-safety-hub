// =====================================================================
//  CONEXIÓN CON GOOGLE CLOUD (FIREBASE)
//  Pegue aquí la configuración de su proyecto de Firebase
//  (Consola de Firebase → Configuración del proyecto → Tus apps → Web).
//  Estos datos NO son secretos: la seguridad la dan las reglas
//  del archivo firestore.rules.
//
//  Si se deja en null, la app funciona solo en el dispositivo (modo local).
// =====================================================================
export const FIREBASE_CONFIG = {
  apiKey: "AIzaSyAY3akDkawC9cxwjXnQbrRJjbkiuMYL2gs",
  authDomain: "sgsst-hub.firebaseapp.com",
  projectId: "sgsst-hub",
  storageBucket: "sgsst-hub.firebasestorage.app",
  messagingSenderId: "853917599685",
  appId: "1:853917599685:web:23a362cf86c6245f4b2dac",
};

// Ejemplo de cómo debe quedar:
// export const FIREBASE_CONFIG = {
//   apiKey: "AIza...",
//   authDomain: "mi-proyecto.firebaseapp.com",
//   projectId: "mi-proyecto",
//   storageBucket: "mi-proyecto.appspot.com",
//   messagingSenderId: "1234567890",
//   appId: "1:1234567890:web:abc123",
// };
