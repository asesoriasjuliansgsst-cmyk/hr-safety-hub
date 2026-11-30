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
  connectFirestoreEmulator, collection, doc, getDoc, getDocFromServer, setDoc, onSnapshot, query, where, writeBatch,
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
};
export const traducirError = (e) => new Error(mensajesError[e?.code] || e?.message || "Ocurrió un error.");

// ---------------- Sesión ----------------
export const escucharSesion = (fn) => onAuthStateChanged(auth, fn);

export async function ingresar(usuario, clave, recordar = true) {
  try {
    // "Recordar mi sesión": si no se marca, la sesión se cierra al cerrar el navegador
    await setPersistence(auth, recordar ? indexedDBLocalPersistence : browserSessionPersistence).catch(() => {});
    await signInWithEmailAndPassword(auth, correoDe(usuario), clave);
  } catch (e) { throw traducirError(e); }
}

export async function salir() {
  detenerSincronizacion();
  await signOut(auth);
  await limpiarLocal();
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

// Primera configuración: crea la cuenta del administrador principal
export async function crearAdministrador({ nombre, usuario, clave }) {
  try {
    const cred = await createUserWithEmailAndPassword(auth, correoDe(usuario), clave);
    const uid = cred.user.uid;
    try { localStorage.setItem("ultimoUid", uid); } catch { /* sin almacenamiento */ }
    await setDoc(doc(fs, "config", "sistema"), { adminUid: uid, creado: new Date().toISOString() });
    await setDoc(doc(fs, "usuarios", uid), { id: uid, nombre, usuario: usuario.trim().toLowerCase(), rol: "superadmin", empresaId: null, activo: true, creado: new Date().toISOString() });
    return uid;
  } catch (e) { throw traducirError(e); }
}

// El administrador crea usuarios sin cerrar su propia sesión (usa una conexión secundaria)
export async function crearUsuarioNube({ nombre, usuario, clave, rol, empresaId }) {
  const secundaria = initializeApp(CONFIG, "alta-" + Date.now());
  try {
    const auth2 = initializeAuth(secundaria, { persistence: inMemoryPersistence });
    if (EMULADOR) connectAuthEmulator(auth2, "http://127.0.0.1:9099", { disableWarnings: true });
    const cred = await createUserWithEmailAndPassword(auth2, correoDe(usuario), clave);
    const reg = { id: cred.user.uid, nombre: nombre.trim(), usuario: usuario.trim().toLowerCase(), rol, empresaId, activo: true, creado: new Date().toISOString() };
    await signOut(auth2);
    await db.usuarios.put(reg); // se sube a la nube por la sincronización
    return reg;
  } catch (e) {
    throw traducirError(e);
  } finally {
    deleteApp(secundaria).catch(() => {});
  }
}

export async function cambiarMiClave(clave) {
  try { await updatePassword(auth.currentUser, clave); } catch (e) { throw traducirError(e); }
}

export async function enviarCorreoClave(usuario) {
  try { await sendPasswordResetEmail(auth, correoDe(usuario)); } catch (e) { throw traducirError(e); }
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
  await db.transaction("rw", TABLAS_NUBE.map((t) => db.table(t)), async (tx) => {
    tx.__remoto = true;
    for (const t of TABLAS_NUBE) await db.table(t).clear();
  });
}

const desdeDoc = (tabla, d) => (tabla === "config" ? { ...d.data(), clave: d.id } : { ...d.data(), id: d.id });

function escucharColeccion(tabla, q, alError) {
  return onSnapshot(q, (snap) => {
    const puts = [], borrados = [];
    for (const c of snap.docChanges()) c.type === "removed" ? borrados.push(c.doc.id) : puts.push(desdeDoc(tabla, c.doc));
    aplicarRemoto(tabla, puts, borrados);
  }, (e) => alError?.(e));
}

function escucharDocumento(tabla, ref) {
  return onSnapshot(ref, (d) => {
    if (d.exists()) aplicarRemoto(tabla, [desdeDoc(tabla, d)], []);
    else if (!d.metadata.fromCache) aplicarRemoto(tabla, [], [d.id]);
  }, () => {});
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
    await limpiarLocal();
    try { localStorage.setItem("ultimoUid", perfil.id); } catch { /* sin almacenamiento */ }
  }
  await aplicarRemoto("usuarios", [perfil], []);

  if (perfil.rol === "superadmin") {
    for (const t of TABLAS_NUBE) cancelar.push(escucharColeccion(t, collection(fs, t)));
    return;
  }

  const E = perfil.empresaId;
  if (!E) return;
  cancelar.push(escucharDocumento("config", doc(fs, "config", "marca")));
  let claveActual = "";
  // Cuando cambian los permisos o el estado de la empresa, se vuelven a pedir los datos
  cancelar.push(onSnapshot(doc(fs, "empresas", E), async (d) => {
    if (!d.exists()) return;
    const emp = { ...d.data(), id: d.id };
    await aplicarRemoto("empresas", [emp], []);
    const modulos = Object.entries(emp.permisos?.modulos || {}).filter(([, v]) => v.activo).map(([k]) => k).sort();
    const habil = estaHabilitada(emp);
    const clave = habil + "|" + modulos.join(",");
    if (clave === claveActual) return;
    claveActual = clave;
    cancelarDatos.forEach((f) => f());
    cancelarDatos = [];
    // Se borra lo local y se vuelve a bajar solo lo permitido
    await db.transaction("rw", db.trabajadores, db.registros, async (tx) => {
      tx.__remoto = true;
      await db.trabajadores.clear();
      await db.registros.clear();
    });
    if (!habil) return;
    cancelarDatos.push(escucharColeccion("trabajadores", query(collection(fs, "trabajadores"), where("empresaId", "==", E))));
    for (const m of modulos) {
      cancelarDatos.push(escucharColeccion("registros", query(collection(fs, "registros"), where("empresaId", "==", E), where("modulo", "==", m))));
    }
  }, () => {}));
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
