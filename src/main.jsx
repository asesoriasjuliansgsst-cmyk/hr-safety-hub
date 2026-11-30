import { createRoot } from "react-dom/client";
import { registerSW } from "virtual:pwa-register";
import App from "./App.jsx";
import { aplicarTema } from "./pages/Ajustes.jsx";
import "./index.css";

// Tema guardado (automático / claro / oscuro)
try { aplicarTema(localStorage.getItem("tema") || "auto"); } catch { /* sin almacenamiento */ }

// Pide al navegador que no borre los datos guardados en el dispositivo
navigator.storage?.persist?.().catch(() => {});

// Activa el funcionamiento sin internet (service worker) y actualizaciones automáticas
registerSW({ immediate: true });

createRoot(document.getElementById("root")).render(<App />);
