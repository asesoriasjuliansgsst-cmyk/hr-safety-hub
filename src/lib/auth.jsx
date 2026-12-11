// =====================================================================
//  INICIO DE SESIÓN, ROLES Y PERMISOS
//  Roles:
//   - superadmin : usted (administrador). Ve todas las empresas, decide
//                  qué ve cada una y puede suspenderlas.
//   - editor     : usuario de una empresa que puede registrar y editar.
//   - lector     : usuario de una empresa que solo puede consultar.
// =====================================================================
import { createContext, useContext, useEffect, useState, useCallback, useRef } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { FRASES_BIENVENIDA, FRASES_DESPEDIDA, fraseAlAzar } from "./frases";
import { db } from "./db";
import { uid, diasHasta } from "./util";
import { permisosPorDefecto, getModulo, getSubmodulo, sistemaDe } from "./modules";
import {
  modoNube, auth, escucharSesion, ingresar, salir, hayAdministrador, perfilDoc, onSnapshot,
  iniciarSincronizacion, crearUsuarioNube, cambiarMiClave, cargarMarcaPublica,
  restablecerClaveNube, renombrarUsuarioNube, eliminarUsuarioNube, registrarErrorNube,
} from "./nube";

// ---------- SHA-256 (funciona incluso sin conexión segura) ----------
function sha256Js(ascii) {
  const r = (v, a) => (v >>> a) | (v << (32 - a));
  const bytes = new TextEncoder().encode(ascii);
  const k = [], h = [];
  let p = 2;
  for (let c = 0; h.length < 8 || k.length < 64; p++) {
    let primo = true;
    for (let d = 2; d * d <= p; d++) if (p % d === 0) { primo = false; break; }
    if (primo) {
      if (h.length < 8) h.push((Math.pow(p, 1 / 2) * 2 ** 32) | 0);
      k.push((Math.pow(p, 1 / 3) * 2 ** 32) | 0);
      c++;
    }
  }
  const l = bytes.length;
  const words = [];
  const data = [...bytes, 0x80];
  while ((data.length % 64) !== 56) data.push(0);
  const bits = l * 8;
  for (let i = 7; i >= 0; i--) data.push(i > 3 ? 0 : (bits >>> (i * 8)) & 0xff);
  for (let i = 0; i < data.length; i += 4) words.push((data[i] << 24) | (data[i + 1] << 16) | (data[i + 2] << 8) | data[i + 3]);
  const H = h.slice(0, 8);
  for (let j = 0; j < words.length; j += 16) {
    const w = words.slice(j, j + 16);
    const a = H.slice();
    for (let i = 0; i < 64; i++) {
      if (i >= 16) {
        const w15 = w[i - 15], w2 = w[i - 2];
        w[i] = (w[i - 16] + (r(w15, 7) ^ r(w15, 18) ^ (w15 >>> 3)) + w[i - 7] + (r(w2, 17) ^ r(w2, 19) ^ (w2 >>> 10))) | 0;
      }
      const t1 = a[7] + (r(a[4], 6) ^ r(a[4], 11) ^ r(a[4], 25)) + ((a[4] & a[5]) ^ (~a[4] & a[6])) + k[i] + w[i];
      const t2 = (r(a[0], 2) ^ r(a[0], 13) ^ r(a[0], 22)) + ((a[0] & a[1]) ^ (a[0] & a[2]) ^ (a[1] & a[2]));
      a.unshift((t1 + t2) | 0);
      a[4] = (a[4] + t1) | 0;
      a.pop();
    }
    for (let i = 0; i < 8; i++) H[i] = (H[i] + a[i]) | 0;
  }
  return H.map((x) => (x >>> 0).toString(16).padStart(8, "0")).join("");
}

export async function hashClave(clave, sal) {
  const texto = `${sal}:${clave}`;
  try {
    if (crypto?.subtle) {
      const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto));
      return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
    }
  } catch { /* usa la versión JS */ }
  return sha256Js(texto);
}

export async function crearUsuario({ nombre, usuario, clave, rol, empresaId = null }) {
  if (modoNube) return crearUsuarioNube({ nombre, usuario, clave, rol, empresaId });
  const u = usuario.trim().toLowerCase();
  if (await db.usuarios.where("usuario").equals(u).first()) throw new Error("Ese nombre de usuario ya existe.");
  const sal = uid();
  const registro = { id: uid(), nombre: nombre.trim(), usuario: u, sal, hash: await hashClave(clave, sal), rol, empresaId, activo: true, creado: new Date().toISOString() };
  await db.usuarios.add(registro);
  return registro;
}

export async function cambiarClave(usuarioId, clave) {
  if (modoNube) {
    if (usuarioId !== auth.currentUser?.uid) throw new Error("Use «Usuarios y contraseñas» para asignar la contraseña de otra persona.");
    return cambiarMiClave(clave);
  }
  const sal = uid();
  await db.usuarios.update(usuarioId, { sal, hash: await hashClave(clave, sal) });
}

// ---------- Gestión de usuarios (solo administrador) ----------
// Asigna una contraseña nueva a cualquier usuario
export async function restablecerClave(usuario, clave) {
  if (String(clave).length < 6) throw new Error("La contraseña debe tener al menos 6 caracteres.");
  if (modoNube) return restablecerClaveNube(usuario, clave);
  await cambiarClave(usuario.id, clave);
  return usuario;
}

export async function cambiarNombreUsuario(usuario, nuevo) {
  const n = String(nuevo || "").trim().toLowerCase();
  if (!n) throw new Error("Escriba el nombre de usuario.");
  if (n === usuario.usuario) return;
  if (modoNube) return renombrarUsuarioNube(usuario, n);
  if (await db.usuarios.where("usuario").equals(n).first()) throw new Error("Ese nombre de usuario ya existe.");
  await db.usuarios.update(usuario.id, { usuario: n });
}

export async function eliminarUsuario(usuario) {
  if (modoNube) return eliminarUsuarioNube(usuario);
  await db.usuarios.delete(usuario.id);
}

// Contraseña aleatoria fácil de dictar (sin letras confusas como l, 1, O, 0)
export function generarClave() {
  const letras = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ";
  const numeros = "23456789";
  const al = (t, n) => Array.from(crypto.getRandomValues(new Uint32Array(n)), (v) => t[v % t.length]).join("");
  return al(letras, 1).toUpperCase() + al(letras, 4) + al(numeros, 3);
}

export async function crearEmpresa(datos) {
  const e = {
    id: uid(),
    nombre: datos.nombre,
    nit: datos.nit || "",
    logo: datos.logo || null,
    estado: "activa",
    motivoSuspension: "",
    permisos: permisosPorDefecto(),
    pago: { valorMensual: 0, proximoPago: "", diasGracia: 5, autoSuspender: false },
    creada: new Date().toISOString(),
    ...datos,
  };
  await db.empresas.put(e);
  return e;
}

// Suspende automáticamente las empresas con pago vencido (si se activó la opción)
export async function verificarMoras() {
  const empresas = await db.empresas.toArray();
  for (const e of empresas) {
    const p = e.pago || {};
    if (e.estado === "activa" && p.autoSuspender && p.proximoPago) {
      const d = diasHasta(p.proximoPago);
      if (d !== null && d < -(Number(p.diasGracia) || 0)) {
        await db.empresas.update(e.id, { estado: "suspendida", motivoSuspension: "Mora en el pago", suspendidaEl: new Date().toISOString() });
      }
    }
  }
}

const leer = (k) => { try { return localStorage.getItem(k); } catch { return null; } };
const leerSesion = () => { try { return sessionStorage.getItem("sesion"); } catch { return null; } };
const escribirSesion = (v) => { try { v === null ? sessionStorage.removeItem("sesion") : sessionStorage.setItem("sesion", v); } catch { /* sin almacenamiento */ } };
const escribir = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } };

const AuthCtx = createContext(null);

// ¿La empresa está bloqueada? (suspendida a mano o por mora automática)
export function empresaBloqueada(e) {
  if (!e) return false;
  if (e.estado === "suspendida") return true;
  const p = e.pago || {};
  if (p.autoSuspender && p.proximoPago) {
    const d = diasHasta(p.proximoPago);
    if (d !== null && d < -(Number(p.diasGracia) || 0)) return true;
  }
  return false;
}

// ---------- Sesión en modo local (solo este dispositivo) ----------
function useSesionLocal() {
  const [usuarioId, setUsuarioId] = useState(() => leer("sesion") || leerSesion());
  const [listo, setListo] = useState(false);
  useEffect(() => { if (!modoNube) verificarMoras().finally(() => setListo(true)); }, []);
  const totalUsuarios = useLiveQuery(() => db.usuarios.count(), [], null);
  const usuario = useLiveQuery(() => (usuarioId ? db.usuarios.get(usuarioId) : null), [usuarioId], undefined);
  const login = useCallback(async (nombreUsuario, clave, recordar = true) => {
    const u = await db.usuarios.where("usuario").equals(nombreUsuario.trim().toLowerCase()).first();
    if (!u || u.hash !== (await hashClave(clave, u.sal))) throw new Error("Usuario o contraseña incorrectos.");
    if (u.activo === false) throw new Error("Este usuario está desactivado. Contacte al administrador.");
    await verificarMoras();
    // "Recordar mi sesión": si no se marca, la sesión dura solo mientras el navegador esté abierto
    if (recordar) escribir("sesion", u.id); else escribirSesion(u.id);
    setUsuarioId(u.id);
  }, []);
  const logout = useCallback(() => { escribir("sesion", null); escribirSesion(null); setUsuarioId(null); }, []);
  return { usuario, login, logout, totalUsuarios, cargando: !listo || totalUsuarios === null || usuario === undefined, sinAcceso: false };
}

// ---------- Sesión en modo nube (Google Cloud) ----------
function useSesionNube() {
  const [fbUser, setFbUser] = useState(undefined);
  const [perfil, setPerfil] = useState(undefined);
  // Si este equipo ya sabe que existe el administrador, la pantalla de ingreso sale de inmediato
  const [hayAdmin, setHayAdmin] = useState(() => { try { return localStorage.getItem("hayAdmin") === "1" ? true : null; } catch { return null; } });
  const [datosListos, setDatosListos] = useState(false);
  const sincronizado = useRef("");

  useEffect(() => {
    if (!modoNube) return;
    // Si el navegador no responde con la sesión guardada en 8 s, se muestra el ingreso
    // (en algunos iPhone el almacenamiento del navegador se queda bloqueado)
    const t = setTimeout(() => setFbUser((u) => (u === undefined ? null : u)), 8000);
    const fin = escucharSesion((u) => { clearTimeout(t); setFbUser(u); });
    return () => { clearTimeout(t); fin(); };
  }, []);

  useEffect(() => {
    if (!modoNube || fbUser === undefined) return;
    if (!fbUser) { setPerfil(null); sincronizado.current = ""; hayAdministrador().then((h) => { setHayAdmin(h); try { h ? localStorage.setItem("hayAdmin", "1") : localStorage.removeItem("hayAdmin"); } catch { /* */ } }); cargarMarcaPublica(); return; }
    setPerfil(undefined);
    // includeMetadataChanges: avisa también cuando el servidor confirma que el perfil ya no existe
    return onSnapshot(perfilDoc(fbUser.uid), { includeMetadataChanges: true }, (d) => {
      if (d.exists()) setPerfil({ ...d.data(), id: d.id });
      else if (!d.metadata.fromCache) setPerfil(null);
    }, (e) => {
      registrarErrorNube(e, "Perfil del usuario");
      // Solo sin permiso se considera "sin acceso"; otros errores (sin conexión, límite de Firebase) se muestran en la carga
      if (e?.code === "permission-denied") setPerfil(null);
    });
  }, [fbUser]);

  // Inicia la sincronización cuando se conoce el perfil (y si cambia su rol o empresa)
  useEffect(() => {
    if (!perfil || perfil.activo === false) return;
    const clave = perfil.id + "|" + perfil.rol + "|" + perfil.empresaId;
    if (sincronizado.current === clave) return;
    sincronizado.current = clave;
    // Si este equipo ya tiene los datos de este usuario, se entra de inmediato
    // y la sincronización con la nube sigue por detrás.
    const marcaLocal = "datosLocales:" + perfil.id;
    let hayLocal = false;
    try { hayLocal = localStorage.getItem("ultimoUid") === perfil.id && localStorage.getItem(marcaLocal) === "1"; } catch { /* */ }
    setDatosListos(hayLocal);
    // La primera vez se muestra el círculo de carga mientras baja la información
    Promise.resolve(iniciarSincronizacion(perfil)).finally(() => {
      setDatosListos(true);
      try { localStorage.setItem(marcaLocal, "1"); } catch { /* */ }
    });
  }, [perfil]);

  const login = useCallback((u, c, recordar) => ingresar(u, c, recordar), []);
  const logout = useCallback(() => { salir(); }, []);
  const activo = perfil && perfil.activo !== false ? perfil : null;
  return {
    usuario: fbUser ? activo : null,
    login, logout,
    totalUsuarios: fbUser ? 1 : hayAdmin === false ? 0 : 1,
    cargando: fbUser === undefined || (fbUser && perfil === undefined) || (!fbUser && hayAdmin === null) || (!!fbUser && !!activo && !datosListos),
    sinAcceso: !!fbUser && perfil !== undefined && !activo,
    // Para la pantalla de carga: en qué paso va el ingreso
    pasos: { sesion: fbUser !== undefined, conSesion: !!fbUser, perfil: perfil !== undefined, datos: datosListos },
  };
}

export function AuthProvider({ children }) {
  const sesion = (modoNube ? useSesionNube : useSesionLocal)();
  const { usuario } = sesion;
  const [empresaSel, setEmpresaSel] = useState(() => leer("empresaSel"));
  const esSuper = usuario?.rol === "superadmin";
  const empresaId = esSuper ? empresaSel : usuario?.empresaId;
  // null = la empresa no existe en este equipo. (Antes quedaba "sin respuesta" y la app
  // se quedaba cargando para siempre si la empresa elegida había sido eliminada.)
  // (Se guarda a qué empresa corresponde la respuesta para no usar la de la empresa anterior.)
  const empresaRes = useLiveQuery(() => (empresaId ? db.empresas.get(empresaId).then((e) => ({ id: empresaId, e: e ?? null })) : { id: null, e: null }), [empresaId], undefined);
  const empresa = empresaRes === undefined || empresaRes.id !== (empresaId || null) ? undefined : empresaRes.e;

  const elegirEmpresa = useCallback((id) => { escribir("empresaSel", id); setEmpresaSel(id); }, []);

  // En un equipo nuevo, el administrador abre automáticamente la primera empresa
  const primera = useLiveQuery(() => (esSuper && !empresaSel ? db.empresas.orderBy("nombre").first() : null), [esSuper, empresaSel], null);
  useEffect(() => { if (primera?.id) elegirEmpresa(primera.id); }, [primera?.id, elegirEmpresa]);
  // Si la empresa que el administrador tenía abierta ya no existe, se abre otra
  const datosBajados = sesion.pasos ? sesion.pasos.datos : true;
  useEffect(() => { if (esSuper && empresaSel && empresa === null && datosBajados) elegirEmpresa(null); }, [esSuper, empresaSel, empresa, datosBajados, elegirEmpresa]);

  // ¿Puede ver este módulo/submódulo/informe?
  const puedeVer = useCallback((mod, sub) => {
    if (esSuper) return true;
    const base = (m, x) => {
      const pm = empresa?.permisos?.modulos?.[m];
      if (!pm?.activo) return false;
      return x ? pm.subs?.[x] !== false : true;
    };
    // Sistema integrado (SST + Talento Humano): se mira el módulo de origen de cada submódulo
    const sis = getModulo(mod);
    if (sis?.incluye) {
      if (!sub) return sis.incluye.some((m) => base(m));
      const s = sis.submodulos.find((x) => x.clave === sub);
      if (s) return base(s.origen, s.clave) || (!!s.fusion && base(s.fusion.origen, s.fusion.clave));
      return sis.incluye.some((m) => getSubmodulo(m, sub) && base(m, sub));
    }
    return base(mod, sub);
  }, [esSuper, empresa]);

  // Sistema elegido al iniciar sesión (SG-SST, RRHH o PESV). Dura mientras la pestaña esté abierta.
  // SG-SST y Recursos Humanos ahora son un solo sistema: una elección guardada antes se lleva al integrado
  const [sistema, setSistema] = useState(() => { try { const v = sessionStorage.getItem("sistema"); return v ? sistemaDe(v)?.clave || v : null; } catch { return null; } });
  const elegirSistema = useCallback((c) => {
    const clave = c ? sistemaDe(c)?.clave || c : c;
    try { clave ? sessionStorage.setItem("sistema", clave) : sessionStorage.removeItem("sistema"); } catch { /* sin almacenamiento */ }
    setSistema(clave);
  }, []);
  // Bienvenida al iniciar sesión y despedida al cerrarla, con una frase motivacional
  const [saludo, setSaludo] = useState(null);
  const cerrarSaludo = useCallback(() => setSaludo(null), []);
  const entrar = useCallback(async (u, c, recordar) => {
    try { sessionStorage.setItem("bienvenida", "1"); } catch { /* sin almacenamiento */ }
    try { return await sesion.login(u, c, recordar); }
    catch (e) { try { sessionStorage.removeItem("bienvenida"); } catch { /* */ } throw e; }
  }, [sesion]);
  useEffect(() => {
    if (!usuario?.nombre) return;
    let pendiente = false;
    try { pendiente = sessionStorage.getItem("bienvenida") === "1"; sessionStorage.removeItem("bienvenida"); } catch { /* */ }
    if (pendiente) setSaludo({ tipo: "bienvenida", nombre: usuario.nombre, frase: fraseAlAzar(FRASES_BIENVENIDA) });
  }, [usuario?.nombre]);
  const salirTodo = useCallback(() => {
    if (usuario?.nombre) setSaludo({ tipo: "despedida", nombre: usuario.nombre, frase: fraseAlAzar(FRASES_DESPEDIDA) });
    elegirSistema(null); sesion.logout();
  }, [elegirSistema, sesion, usuario?.nombre]);

  const puedeInforme = useCallback((tipo) => esSuper || empresa?.permisos?.informes?.[tipo] !== false, [esSuper, empresa]);
  const puedeEditar = esSuper || usuario?.rol === "editor";
  // En la nube, la empresa del usuario puede tardar un momento en llegar
  // (si ya bajaron los datos y la empresa no aparece, no se espera más: se avisa)
  const datosOk = sesion.pasos ? sesion.pasos.datos : true;
  const cargando = sesion.cargando || (usuario && empresaId && empresa === undefined) || (modoNube && usuario && !esSuper && empresaId && !empresa && !datosOk);
  const empresaFaltante = !!(modoNube && usuario && !esSuper && empresaId && empresa === null && datosOk);

  return (
    <AuthCtx.Provider value={{ ...sesion, login: entrar, logout: salirTodo, saludo, cerrarSaludo, usuario, esSuper, empresa, empresaId, elegirEmpresa, puedeVer, puedeInforme, puedeEditar, cargando, empresaFaltante, modoNube, sistema, elegirSistema }}>
      {children}
    </AuthCtx.Provider>
  );
}

export const useAuth = () => useContext(AuthCtx);
