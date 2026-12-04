// =====================================================================
//  SINCRONIZACIÓN CON GOOGLE CLOUD (Firestore)
//
//  La app sigue trabajando sobre la base local (Dexie), que es la que
//  permite trabajar sin internet. Este módulo:
//   1. Sube a la nube cada cambio que se hace en el dispositivo.
//   2. Escucha la nube y baja al dispositivo los cambios de otros equipos.
//  Firestore guarda en cola los cambios hechos sin conexión y los envía
//  cuando vuelve el internet.
// =====================================================================
import Dexie from "dexie";
import { initializeApp, deleteApp } from "firebase/app";
import {
  initializeAuth, getAuth, indexedDBLocalPersistence, browserLocalPersistence, inMemoryPersistence,
  browserSessionPersistence, setPersistence,
  signInWithEmailAndPassword, connectAuthEmulator, createUserWithEmailAndPassword, signOut, onAuthStateChanged,
  updatePassword, sendPasswordResetEmail,
} from "firebase/auth";
import {
  initializeFirestore, persistentLocalCache, persistentMultipleTabManager, memoryLocalCache,
  connectFirestoreEmulator, collection, doc, getDoc, getDocFromServer, setDoc, deleteDoc, onSnapshot, query, where, writeBatch,
  terminate,
} from "firebase/firestore";
import { FIREBASE_CONFIG } from "./firebase-config";
import { db } from "./db";

// Solo para pruebas automáticas con el simulador de Firebase (nunca en producción)
const EMULADOR = import.meta.env.VITE_FIREBASE_EMULADOR;
const CONFIG = EMULADOR ? { apiKey: "demo-clave", authDomain: "demo-sgsst.firebaseapp.com", projectId: "demo-sgsst", appId: "demo" } : FIREBASE_CONFIG;

export const modoNube = !!(CONFIG && CONFIG.apiKey);
export const DOMINIO_USUARIOS = "usuarios.sgsst-hub.app";

let app, auth, fs;
if (modoNube) {
  app = initializeApp(CONFIG);
  try {
    auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
  } catch {
    auth = getAuth(app);
  }
  try {
    fs = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }), ignoreUndefinedProperties: true });
  } catch {
    fs = initializeFirestore(app, { localCache: memoryLocalCache(), ignoreUndefinedProperties: true });
  }
}
if (modoNube && EMULADOR) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(fs, "127.0.0.1", 8085);
}
export { auth, fs };

// El usuario escribe "maria" y por dentro se usa "maria@usuarios.sgsst-hub.app".
// Si escribe un correo real, se usa tal cual (y podrá recuperar su contraseña).
export const correoDe = (usuario) => {
  const u = String(usuario || "").trim().toLowerCase();
  return u.includes("@") ? u : `${u}@${DOMINIO_USUARIOS}`;
};

const mensajesError = {
  "auth/invalid-credential": "Usuario o contraseña incorrectos.",
  "auth/wrong-password": "Usuario o contraseña incorrectos.",
  "auth/user-not-found": "Usuario o contraseña incorrectos.",
  "auth/invalid-email": "El usuario no es válido. Use solo letras, números, puntos o guiones.",
  "auth/email-already-in-use": "Ese usuario ya existe.",
  "auth/weak-password": "La contraseña debe tener al menos 6 caracteres.",
  "auth/network-request-failed": "No hay conexión a internet. La primera vez debe ingresar con internet.",
  "auth/too-many-requests": "Demasiados intentos. Espere unos minutos e intente de nuevo.",
  "auth/requires-recent-login": "Por seguridad, cierre sesión, vuelva a ingresar e intente de nuevo.",
  "permission-denied": "No tiene permiso para esta acción.",
  "resource-exhausted": "Se superó el límite diario gratuito de Firebase. El servicio se restablece solo (a medianoche, hora del Pacífico) o puede activar el plan de pago «Blaze» en la consola de Firebase.",
  "unavailable": "No se pudo conectar con el servidor de Google Cloud. Revise la conexión a internet.",
  "failed-precondition": "Falta una configuración en Firebase (índice o base de datos).",
};

// Último error de la nube durante la carga: se muestra si la carga tarda demasiado
export let ultimoErrorNube = "";
export function registrarErrorNube(e, donde = "") {
  const base = mensajesError[e?.code] || e?.message || String(e || "");
  ultimoErrorNube = (donde ? donde + ": " : "") + base + (e?.code ? ` (${e.code})` : "");
  window.dispatchEvent(new CustomEvent("nube-error-carga", { detail: ultimoErrorNube }));
}

// Prueba rápida de conexión con la base de datos de Google Cloud
export async function diagnosticarNube(ms = 8000) {
  if (!fs) return "";
  try {
    await Promise.race([getDocFromServer(doc(fs, "config", "sistema")), new Promise((_, r) => setTimeout(() => r({ code: "tiempo" }), ms))]);
    return "";
  } catch (e) {
    if (e?.code === "tiempo" || e?.code === "unavailable") return "Este equipo no logra comunicarse con la base de datos de Google Cloud (firestore.googleapis.com). Revise el internet; si usa una red de empresa, un antivirus o un bloqueador, permita ese sitio.";
    return (mensajesError[e?.code] || e?.message || "Error desconocido") + (e?.code ? ` (${e.code})` : "");
  }
}

// Borra los datos guardados en este equipo (no los de la nube) y vuelve a descargar todo.
// Sirve cuando la información local quedó dañada o la app quedó en una versión vieja.
// Espera una tarea como máximo "ms" milisegundos (para que nada se quede colgado)
export const conTiempo = (promesa, ms) => Promise.race([Promise.resolve(promesa).catch(() => {}), new Promise((r) => setTimeout(r, ms))]);

// Borra una base de datos del navegador sin quedarse esperando si otra pestaña la tiene abierta
const borrarBase = (nombre) => new Promise((r) => {
  try { const q = indexedDB.deleteDatabase(nombre); q.onsuccess = q.onerror = q.onblocked = () => r(); } catch { r(); }
});

// cerrarSesion = true también olvida la sesión guardada en este equipo
export async function repararEquipo(cerrarSesion = false) {
  // Pase lo que pase, la página se recarga en máximo 8 segundos
  const seguro = setTimeout(() => location.reload(), 8000);
  try { detenerSincronizacion(); } catch { /* */ }
  try { Object.keys(localStorage).filter((k) => /^(ultimoUid|datosLocales:|claveDatos:|hayAdmin|empresaSel)/.test(k)).forEach((k) => localStorage.removeItem(k)); } catch { /* */ }
  if (fs) await conTiempo(terminate(fs), 1500);
  try { db.close(); } catch { /* */ }
  let nombres = [];
  try { nombres = ((await conTiempo(indexedDB.databases?.(), 1000)) || []).map((d) => d.name); } catch { /* */ }
  const borrar = nombres.filter((n) => n && (n.startsWith("firestore/") || n === db.name || (cerrarSesion && n === "firebaseLocalStorageDb")));
  if (!borrar.includes(db.name)) borrar.push(db.name);
  if (cerrarSesion && !borrar.includes("firebaseLocalStorageDb")) borrar.push("firebaseLocalStorageDb");
  await conTiempo(Promise.all(borrar.map(borrarBase)), 3000);
  await conTiempo((async () => { for (const r of (await navigator.serviceWorker?.getRegistrations?.()) || []) await r.unregister(); })(), 1500);
  await conTiempo((async () => { for (const k of (await caches?.keys?.()) || []) await caches.delete(k); })(), 1500);
  clearTimeout(seguro);
  location.reload();
}
export const traducirError = (e) => new Error(mensajesError[e?.code] || e?.message || "Ocurrió un error.");

// ---------------- Sesión ----------------
export const escucharSesion = (fn) => onAuthStateChanged(auth, fn);

export async function ingresar(usuario, clave, recordar = true) {
  try {
    // "Recordar mi sesión": si no se marca, la sesión se cierra al cerrar el navegador
    await setPersistence(auth, recordar ? indexedDBLocalPersistence : browserSessionPersistence).catch(() => {});
    await signInWithEmailAndPassword(auth, await correoParaIngresar(usuario), clave);
  } catch (e) { throw traducirError(e); }
}

export async function salir() {
  detenerSincronizacion();
  let listo = false;
  await conTiempo(signOut(auth).then(() => { listo = true; }), 4000);
  // Si el navegador no responde, se borra la sesión guardada a la fuerza
  if (!listo) return repararEquipo(true);
  await conTiempo(limpiarLocal(), 3000);
}

// Trae el nombre y logo de la consultora para la pantalla de ingreso
export async function cargarMarcaPublica() {
  try {
    const d = await getDoc(doc(fs, "config", "marca"));
    if (d.exists()) await aplicarRemoto("config", [{ ...d.data(), clave: "marca" }], []);
  } catch { /* sin conexión */ }
}

export async function hayAdministrador() {
  try {
    const s = await getDocFromServer(doc(fs, "config", "sistema"));
    return s.exists();
  } catch {
    try { return (await getDoc(doc(fs, "config", "sistema"))).exists(); } catch { return true; }
  }
}

// ---------------- Gestión de accesos ----------------
// "accesos/{usuario}" indica con qué cuenta interna entra cada usuario.
// Así el administrador puede asignar una contraseña nueva: se crea una
// cuenta interna nueva y el usuario sigue entrando con el mismo nombre.
const claveAcceso = (usuario) => String(usuario || "").trim().toLowerCase().replace(/\//g, "_");
const baseCorreo = (usuario) => String(usuario || "").trim().toLowerCase().replace(/[^a-z0-9._-]/g, "_").slice(0, 40) || "usuario";
const accesoDoc = (usuario) => doc(fs, "accesos", claveAcceso(usuario));

async function correoParaIngresar(usuario) {
  try {
    const d = await getDoc(accesoDoc(usuario));
    if (d.exists() && d.data().email) return d.data().email;
  } catch { /* sin conexión o sin reglas: se usa el correo directo */ }
  return correoDe(usuario);
}

async function guardarAcceso(usuario, email, uid, obligatorio = false) {
  try {
    await setDoc(accesoDoc(usuario), { usuario: claveAcceso(usuario), email, uid, actualizado: new Date().toISOString() });
  } catch (e) {
    if (obligatorio) throw new Error("No se pudo guardar el acceso. Actualice las reglas de seguridad en Firebase (archivo firestore.rules) e intente de nuevo.");
  }
}

// Crea una cuenta interna sin cerrar la sesión del administrador
async function crearCuentaInterna(email, clave) {
  const secundaria = initializeApp(CONFIG, "alta-" + Date.now() + Math.random().toString(36).slice(2, 6));
  try {
    const auth2 = initializeAuth(secundaria, { persistence: inMemoryPersistence });
    if (EMULADOR) connectAuthEmulator(auth2, "http://127.0.0.1:9099", { disableWarnings: true });
    const cred = await createUserWithEmailAndPassword(auth2, email, clave);
    await signOut(auth2);
    return cred.user.uid;
  } finally {
    deleteApp(secundaria).catch(() => {});
  }
}

const correoNuevo = (usuario) => `${baseCorreo(usuario)}.${Date.now().toString(36)}@${DOMINIO_USUARIOS}`;

export async function usuarioExiste(usuario) {
  if ((await db.usuarios.where("usuario").equals(claveAcceso(usuario)).count()) > 0) return true;
  try { return (await getDoc(accesoDoc(usuario))).exists(); } catch { return false; }
}

// Primera configuración: crea la cuenta del administrador principal
export async function crearAdministrador({ nombre, usuario, clave }) {
  try {
    const email = correoDe(usuario);
    const cred = await createUserWithEmailAndPassword(auth, email, clave);
    const uid = cred.user.uid;
    try { localStorage.setItem("ultimoUid", uid); } catch { /* sin almacenamiento */ }
    await setDoc(doc(fs, "config", "sistema"), { adminUid: uid, creado: new Date().toISOString() });
    await setDoc(doc(fs, "usuarios", uid), { id: uid, nombre, usuario: claveAcceso(usuario), email, rol: "superadmin", empresaId: null, activo: true, creado: new Date().toISOString() });
    await guardarAcceso(usuario, email, uid);
    return uid;
  } catch (e) { throw traducirError(e); }
}

export async function crearUsuarioNube({ nombre, usuario, clave, rol, empresaId }) {
  if (await usuarioExiste(usuario)) throw new Error("Ese nombre de usuario ya existe.");
  try {
    let email = correoDe(usuario);
    let uid;
    try {
      uid = await crearCuentaInterna(email, clave);
    } catch (e) {
      // Si quedó una cuenta interna antigua con ese nombre, se usa una nueva
      if (e?.code !== "auth/email-already-in-use" || usuario.includes("@")) throw e;
      email = correoNuevo(usuario);
      uid = await crearCuentaInterna(email, clave);
    }
    const reg = { id: uid, nombre: nombre.trim(), usuario: claveAcceso(usuario), email, rol, empresaId: rol === "superadmin" ? null : empresaId, activo: true, creado: new Date().toISOString() };
    await db.usuarios.put(reg); // se sube a la nube por la sincronización
    await guardarAcceso(usuario, email, uid, email !== correoDe(usuario));
    return reg;
  } catch (e) { throw traducirError(e); }
}

// El administrador asigna una contraseña nueva a otro usuario
export async function restablecerClaveNube(u, clave) {
  if (u.id === auth.currentUser?.uid) return cambiarMiClave(clave);
  try {
    const email = correoNuevo(u.usuario);
    const uid = await crearCuentaInterna(email, clave);
    await guardarAcceso(u.usuario, email, uid, true);
    const nuevo = { ...u, id: uid, email, claveAsignada: new Date().toISOString() };
    await db.transaction("rw", db.usuarios, async () => {
      await db.usuarios.delete(u.id);
      await db.usuarios.put(nuevo);
    });
    return nuevo;
  } catch (e) { throw traducirError(e); }
}

export async function renombrarUsuarioNube(u, nuevoUsuario) {
  const n = claveAcceso(nuevoUsuario);
  if (n === u.usuario) return;
  if (await usuarioExiste(n)) throw new Error("Ese nombre de usuario ya existe.");
  const email = u.email || correoDe(u.usuario);
  await guardarAcceso(n, email, u.id, true);
  try { await deleteDoc(accesoDoc(u.usuario)); } catch { /* no existía */ }
  await db.usuarios.update(u.id, { usuario: n, email });
}

export async function eliminarUsuarioNube(u) {
  await db.usuarios.delete(u.id);
  try { await deleteDoc(accesoDoc(u.usuario)); } catch { /* no existía */ }
}

export async function cambiarMiClave(clave) {
  try { await updatePassword(auth.currentUser, clave); } catch (e) { throw traducirError(e); }
}

export async function enviarCorreoClave(usuario) {
  try { await sendPasswordResetEmail(auth, await correoParaIngresar(usuario)); } catch (e) { throw traducirError(e); }
}

export const perfilDoc = (uid) => doc(fs, "usuarios", uid);
export { onSnapshot };

// ---------------- Subida: del dispositivo a la nube ----------------
const TABLAS_NUBE = ["empresas", "usuarios", "trabajadores", "registros", "pagos", "config"];
const idDoc = (tabla, obj, clave) => String(tabla === "config" ? (obj?.clave ?? clave) : (obj?.id ?? clave));

const cola = new Map();
let temporizador = null;
let pendientes = 0;
const avisarEstado = () => window.dispatchEvent(new CustomEvent("nube-estado", { detail: { pendientes } }));

function limpiarParaNube(tabla, obj) {
  const o = { ...obj };
  if (tabla === "usuarios") { delete o.hash; delete o.sal; }
  if (tabla === "empresas") {
    // Fecha límite de acceso que verifica el servidor (suspensión automática por mora)
    const p = o.pago || {};
    if (p.autoSuspender && p.proximoPago) {
      const [y, m, d] = p.proximoPago.split("-").map(Number);
      o.bloquearDesdeMs = new Date(y, m - 1, d + 1 + (Number(p.diasGracia) || 0)).getTime();
    } else o.bloquearDesdeMs = null;
  }
  return JSON.parse(JSON.stringify(o));
}

function encolar(tabla, id, obj) {
  cola.set(tabla + "|" + id, { tabla, id, obj });
  clearTimeout(temporizador);
  temporizador = setTimeout(subir, 150);
}

async function subir() {
  if (!fs || !auth?.currentUser || !cola.size) return;
  const ops = [...cola.values()];
  cola.clear();
  for (let i = 0; i < ops.length; i += 400) {
    const lote = writeBatch(fs);
    for (const op of ops.slice(i, i + 400)) {
      const ref = doc(fs, op.tabla, op.id);
      op.obj ? lote.set(ref, limpiarParaNube(op.tabla, op.obj)) : lote.delete(ref);
    }
    pendientes++;
    avisarEstado();
    lote.commit()
      .catch((e) => window.dispatchEvent(new CustomEvent("nube-error", { detail: traducirError(e).message })))
      .finally(() => { pendientes--; avisarEstado(); });
  }
}

// Ganchos de Dexie: cada escritura local se copia a la nube
let ganchosListos = false;
function instalarGanchos() {
  if (ganchosListos) return;
  ganchosListos = true;
  for (const tabla of TABLAS_NUBE) {
    const t = db.table(tabla);
    t.hook("creating", function (clave, obj, tx) {
      if (tx.__remoto) return;
      const id = idDoc(tabla, obj, clave);
      tx.on("complete", () => encolar(tabla, id, obj));
    });
    t.hook("updating", function (mods, clave, obj, tx) {
      if (tx.__remoto) return;
      const nuevo = Dexie.deepClone(obj);
      for (const [k, v] of Object.entries(mods)) v === undefined ? Dexie.delByKeyPath(nuevo, k) : Dexie.setByKeyPath(nuevo, k, v);
      const id = idDoc(tabla, nuevo, clave);
      tx.on("complete", () => encolar(tabla, id, nuevo));
    });
    t.hook("deleting", function (clave, obj, tx) {
      if (tx.__remoto) return;
      const id = idDoc(tabla, obj, clave);
      tx.on("complete", () => encolar(tabla, id, null));
    });
  }
}

// ---------------- Bajada: de la nube al dispositivo ----------------
async function aplicarRemoto(tabla, puts, borrados) {
  if (!puts.length && !borrados.length) return;
  await db.transaction("rw", db.table(tabla), async (tx) => {
    tx.__remoto = true;
    if (borrados.length) await db.table(tabla).bulkDelete(borrados);
    if (puts.length) await db.table(tabla).bulkPut(puts);
  });
}

export async function limpiarLocal() {
  // Sin datos locales: el próximo ingreso espera la descarga y vuelve a pedir todo
  try { Object.keys(localStorage).filter((k) => k.startsWith("datosLocales:") || k.startsWith("claveDatos:")).forEach((k) => localStorage.removeItem(k)); } catch { /* */ }
  await db.transaction("rw", TABLAS_NUBE.map((t) => db.table(t)), async (tx) => {
    tx.__remoto = true;
    for (const t of TABLAS_NUBE) await db.table(t).clear();
  });
}

const desdeDoc = (tabla, d) => (tabla === "config" ? { ...d.data(), clave: d.id } : { ...d.data(), id: d.id });

function escucharColeccion(tabla, q, alError, alPrimera) {
  let primera = true;
  const avisar = () => { if (primera) { primera = false; alPrimera?.(); } };
  return onSnapshot(q, async (snap) => {
    const puts = [], borrados = [];
    for (const c of snap.docChanges()) c.type === "removed" ? borrados.push(c.doc.id) : puts.push(desdeDoc(tabla, c.doc));
    await aplicarRemoto(tabla, puts, borrados);
    avisar();
  }, (e) => { registrarErrorNube(e, "Datos de " + tabla); avisar(); alError?.(e); });
}

// Espera la primera bajada de datos (máximo unos segundos, por si no hay conexión)
function esperarTodos(n, maxMs = 8000) {
  let resolver;
  const p = new Promise((r) => { resolver = r; });
  let faltan = n;
  const listo = () => { if (--faltan <= 0) resolver(); };
  setTimeout(resolver, maxMs);
  if (n <= 0) resolver();
  return { p, listo };
}

function escucharDocumento(tabla, ref) {
  return onSnapshot(ref, { includeMetadataChanges: true }, (d) => {
    if (d.exists()) aplicarRemoto(tabla, [desdeDoc(tabla, d)], []);
    else if (!d.metadata.fromCache) aplicarRemoto(tabla, [], [d.id]);
  }, (e) => registrarErrorNube(e, "Configuración"));
}

let cancelar = [];
let cancelarDatos = [];
export function detenerSincronizacion() {
  [...cancelar, ...cancelarDatos].forEach((f) => { try { f(); } catch { /* ya cerrado */ } });
  cancelar = [];
  cancelarDatos = [];
}

export function estaHabilitada(e) {
  if (!e || e.estado !== "activa") return false;
  return !(e.bloquearDesdeMs && Date.now() >= e.bloquearDesdeMs);
}

export async function iniciarSincronizacion(perfil) {
  detenerSincronizacion();
  instalarGanchos();
  // Si en este dispositivo había otra persona, se borran sus datos locales
  let ultimo = null;
  try { ultimo = localStorage.getItem("ultimoUid"); } catch { /* sin almacenamiento */ }
  if (ultimo !== perfil.id) {
    await conTiempo(limpiarLocal(), 4000);
    try { localStorage.setItem("ultimoUid", perfil.id); } catch { /* sin almacenamiento */ }
  }
  await conTiempo(aplicarRemoto("usuarios", [perfil], []), 3000);

  if (perfil.rol === "superadmin") {
    const espera = esperarTodos(TABLAS_NUBE.length);
    for (const t of TABLAS_NUBE) cancelar.push(escucharColeccion(t, collection(fs, t), null, espera.listo));
    return espera.p;
  }

  const E = perfil.empresaId;
  if (!E) return;
  const espera = esperarTodos(1);
  let avisado = false;
  const primeraLista = () => { if (!avisado) { avisado = true; espera.listo(); } };
  cancelar.push(escucharDocumento("config", doc(fs, "config", "marca")));
  // La clave de permisos se recuerda en el equipo: si no cambió, no se borra ni se vuelve a bajar todo
  const memoria = "claveDatos:" + perfil.id + ":" + E;
  let claveActual = "";
  try { claveActual = localStorage.getItem(memoria) || ""; } catch { /* */ }
  let primeraVez = true;
  // Cuando cambian los permisos o el estado de la empresa, se vuelven a pedir los datos
  cancelar.push(onSnapshot(doc(fs, "empresas", E), async (d) => {
    if (!d.exists()) return;
    const emp = { ...d.data(), id: d.id };
    await aplicarRemoto("empresas", [emp], []);
    const modulos = Object.entries(emp.permisos?.modulos || {}).filter(([, v]) => v.activo).map(([k]) => k).sort();
    const habil = estaHabilitada(emp);
    const clave = habil + "|" + modulos.join(",");
    const igual = clave === claveActual;
    if (igual && !primeraVez) return;
    primeraVez = false;
    claveActual = clave;
    try { localStorage.setItem(memoria, clave); } catch { /* */ }
    cancelarDatos.forEach((f) => f());
    cancelarDatos = [];
    // Si cambiaron los permisos se borra lo local y se vuelve a bajar solo lo permitido
    if (!igual) {
      await db.transaction("rw", db.trabajadores, db.registros, async (tx) => {
        tx.__remoto = true;
        await db.trabajadores.clear();
        await db.registros.clear();
      });
    }
    if (!habil) return primeraLista();
    const datos = esperarTodos(1 + modulos.length);
    datos.p.then(primeraLista);
    cancelarDatos.push(escucharColeccion("trabajadores", query(collection(fs, "trabajadores"), where("empresaId", "==", E)), null, datos.listo));
    for (const m of modulos) {
      cancelarDatos.push(escucharColeccion("registros", query(collection(fs, "registros"), where("empresaId", "==", E), where("modulo", "==", m)), null, datos.listo));
    }
  }, (e) => { registrarErrorNube(e, "Empresa"); primeraLista(); }));
  return espera.p;
}

// Sube todo lo que hay en este dispositivo (por ejemplo, después de importar una copia)
export async function subirTodoLocal() {
  instalarGanchos();
  for (const t of ["empresas", "trabajadores", "registros", "pagos", "config"]) {
    const filas = await db.table(t).toArray();
    for (const f of filas) encolar(t, idDoc(t, f), f);
  }
  await subir();
}
if (modoNube) instalarGanchos();
