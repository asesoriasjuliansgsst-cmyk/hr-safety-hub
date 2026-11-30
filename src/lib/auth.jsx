// =====================================================================
//  INICIO DE SESIÓN, ROLES Y PERMISOS
//  Roles:
//   - superadmin : usted (administrador). Ve todas las empresas, decide
//                  qué ve cada una y puede suspenderlas.
//   - editor     : usuario de una empresa que puede registrar y editar.
//   - lector     : usuario de una empresa que solo puede consultar.
// =====================================================================
import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "./db";
import { uid, diasHasta } from "./util";
import { permisosPorDefecto } from "./modules";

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
  const u = usuario.trim().toLowerCase();
  if (await db.usuarios.where("usuario").equals(u).first()) throw new Error("Ese nombre de usuario ya existe.");
  const sal = uid();
  const registro = { id: uid(), nombre: nombre.trim(), usuario: u, sal, hash: await hashClave(clave, sal), rol, empresaId, activo: true, creado: new Date().toISOString() };
  await db.usuarios.add(registro);
  return registro;
}

export async function cambiarClave(usuarioId, clave) {
  const sal = uid();
  await db.usuarios.update(usuarioId, { sal, hash: await hashClave(clave, sal) });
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
const escribir = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* sin almacenamiento */ } };

const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [usuarioId, setUsuarioId] = useState(() => leer("sesion"));
  const [empresaSel, setEmpresaSel] = useState(() => leer("empresaSel"));
  const [listo, setListo] = useState(false);

  useEffect(() => { verificarMoras().finally(() => setListo(true)); }, []);

  const totalUsuarios = useLiveQuery(() => db.usuarios.count(), [], null);
  const usuario = useLiveQuery(() => (usuarioId ? db.usuarios.get(usuarioId) : null), [usuarioId], undefined);
  const esSuper = usuario?.rol === "superadmin";
  const empresaId = esSuper ? empresaSel : usuario?.empresaId;
  const empresa = useLiveQuery(() => (empresaId ? db.empresas.get(empresaId) : null), [empresaId], undefined);

  const login = useCallback(async (nombreUsuario, clave) => {
    const u = await db.usuarios.where("usuario").equals(nombreUsuario.trim().toLowerCase()).first();
    if (!u || u.hash !== (await hashClave(clave, u.sal))) throw new Error("Usuario o contraseña incorrectos.");
    if (u.activo === false) throw new Error("Este usuario está desactivado. Contacte al administrador.");
    await verificarMoras();
    escribir("sesion", u.id);
    setUsuarioId(u.id);
  }, []);

  const logout = useCallback(() => { escribir("sesion", null); setUsuarioId(null); }, []);

  const elegirEmpresa = useCallback((id) => { escribir("empresaSel", id); setEmpresaSel(id); }, []);

  // ¿Puede ver este módulo/submódulo/informe?
  const puedeVer = useCallback((mod, sub) => {
    if (esSuper) return true;
    const pm = empresa?.permisos?.modulos?.[mod];
    if (!pm?.activo) return false;
    return sub ? pm.subs?.[sub] !== false : true;
  }, [esSuper, empresa]);

  const puedeInforme = useCallback((tipo) => esSuper || empresa?.permisos?.informes?.[tipo] !== false, [esSuper, empresa]);

  const puedeEditar = esSuper || usuario?.rol === "editor";

  const cargando = !listo || totalUsuarios === null || usuario === undefined || (empresaId && empresa === undefined);

  return (
    <AuthCtx.Provider value={{ usuario, esSuper, empresa, empresaId, login, logout, elegirEmpresa, puedeVer, puedeInforme, puedeEditar, cargando, totalUsuarios }}>
      {children}
    </AuthCtx.Provider>
  );
}

export const useAuth = () => useContext(AuthCtx);
