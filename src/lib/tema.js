// Tema de colores y aviso de instalación de la app.
// Está aparte para que la pantalla de Ajustes pueda descargarse solo cuando se abre.
export function aplicarTema(t) {
  if (t === "auto") document.documentElement.removeAttribute("data-theme");
  else document.documentElement.setAttribute("data-theme", t);
}

// El navegador ofrece "Instalar" una sola vez al abrir: se guarda para usarlo en Ajustes
let eventoInstalar = null;
if (typeof window !== "undefined") window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); eventoInstalar = e; });
export function pedirInstalacion() {
  if (!eventoInstalar) return false;
  eventoInstalar.prompt(); eventoInstalar = null;
  return true;
}
