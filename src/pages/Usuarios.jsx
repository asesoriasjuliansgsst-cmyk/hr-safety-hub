// =====================================================================
//  USUARIOS Y CONTRASEÑAS (solo el administrador)
//  Crear usuarios, cambiar su nombre, rol y empresa, activarlos o
//  desactivarlos, asignar contraseñas nuevas y eliminarlos.
// =====================================================================
import { useMemo, useState } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { Plus, KeyRound, Trash2, Eye, EyeOff, Copy, RefreshCw, ShieldCheck, Building2 } from "lucide-react";
import { useAuth, crearUsuario, restablecerClave, cambiarNombreUsuario, eliminarUsuario, generarClave } from "@/lib/auth";
import { db } from "@/lib/db";
import { normalizar, fmtFecha } from "@/lib/util";
import { Hoja, Switch, Buscador, Vacio, Chevron, useAviso, useDialogo } from "@/components/app/ui";

export const ROLES = {
  superadmin: { nombre: "Administrador", desc: "Ve y controla todas las empresas", color: "azul" },
  editor: { nombre: "Editor", desc: "Registra y edita datos de su empresa", color: "verde" },
  lector: { nombre: "Solo lectura", desc: "Consulta datos e informes de su empresa", color: "gris" },
};

const iniciales = (n) => String(n || "?").split(" ").filter(Boolean).map((x) => x[0]).slice(0, 2).join("").toUpperCase();

function CampoClave({ valor, onChange, id = "f-clave" }) {
  const [ver, setVer] = useState(true);
  return (
    <div className="campo">
      <label htmlFor={id}>Contraseña (mínimo 6 caracteres)</label>
      <div className="fila-flex" style={{ flexWrap: "nowrap" }}>
        <input id={id} className="input" type={ver ? "text" : "password"} value={valor} minLength={6} required autoComplete="new-password" onChange={(e) => onChange(e.target.value)} style={{ fontFamily: "ui-monospace, Menlo, monospace" }} />
        <button type="button" className="btn gris" aria-label={ver ? "Ocultar" : "Mostrar"} onClick={() => setVer(!ver)}>{ver ? <EyeOff size={16} /> : <Eye size={16} />}</button>
        <button type="button" className="btn gris" onClick={() => onChange(generarClave())}><RefreshCw size={16} />Generar</button>
      </div>
    </div>
  );
}

// Muestra los datos de ingreso para entregarlos al usuario
function Credenciales({ usuario, clave, onCerrar }) {
  const avisar = useAviso();
  const texto = `Ingreso a AVANZA PROSST\nDirección: ${location.origin}${location.pathname}\nUsuario: ${usuario}\nContraseña: ${clave}`;
  async function copiar() {
    try { await navigator.clipboard.writeText(texto); avisar("Datos copiados"); } catch { avisar("Seleccione el texto y cópielo"); }
  }
  return (
    <Hoja titulo="Datos de ingreso" onCerrar={onCerrar} acciones={<button className="btn texto" onClick={onCerrar} style={{ fontWeight: 700 }}>Listo</button>}>
      <div className="banner azul"><ShieldCheck size={18} />Entregue estos datos solo a esa persona. Por seguridad no se volverán a mostrar.</div>
      <div className="credenciales">
        <div><span>Usuario</span><b>{usuario}</b></div>
        <div><span>Contraseña</span><b>{clave}</b></div>
      </div>
      <button className="btn bloque" style={{ marginTop: 16 }} onClick={copiar}><Copy size={18} />Copiar para enviar</button>
    </Hoja>
  );
}

// Formulario para crear o editar un usuario
export function FormUsuario({ usuario, empresaFija, onCerrar }) {
  const { usuario: yo } = useAuth();
  const avisar = useAviso();
  const dialogo = useDialogo();
  const empresas = useLiveQuery(() => db.empresas.orderBy("nombre").toArray(), [], []);
  const admins = useLiveQuery(() => db.usuarios.where("rol").equals("superadmin").toArray(), [], []);
  const nuevo = !usuario;
  const [f, setF] = useState(() => ({
    nombre: usuario?.nombre || "", usuario: usuario?.usuario || "", rol: usuario?.rol || "editor",
    empresaId: usuario?.empresaId || empresaFija || "", activo: usuario?.activo !== false, clave: nuevo ? generarClave() : "",
  }));
  const [cambiarClave, setCambiarClave] = useState(nuevo);
  const [error, setError] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [creds, setCreds] = useState(null);
  const soyYo = usuario?.id === yo?.id;
  const otrosAdminsActivos = admins.filter((a) => a.id !== usuario?.id && a.activo !== false).length;
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));

  async function guardar(e) {
    e.preventDefault();
    setError("");
    if (f.rol !== "superadmin" && !f.empresaId) return setError("Elija la empresa del usuario.");
    if (usuario?.rol === "superadmin" && (f.rol !== "superadmin" || !f.activo) && otrosAdminsActivos === 0) return setError("Debe quedar al menos un administrador activo.");
    if (soyYo && !f.activo) return setError("No puede desactivar su propio usuario.");
    if (cambiarClave && f.clave.length < 6) return setError("La contraseña debe tener al menos 6 caracteres.");
    setGuardando(true);
    try {
      const empresaId = f.rol === "superadmin" ? null : f.empresaId;
      if (nuevo) {
        await crearUsuario({ nombre: f.nombre, usuario: f.usuario, clave: f.clave, rol: f.rol, empresaId });
        setCreds({ usuario: f.usuario.trim().toLowerCase(), clave: f.clave });
        avisar("Usuario creado");
      } else {
        let actual = usuario;
        if (f.usuario.trim().toLowerCase() !== usuario.usuario) {
          await cambiarNombreUsuario(actual, f.usuario);
          actual = { ...actual, usuario: f.usuario.trim().toLowerCase() };
        }
        await db.usuarios.update(actual.id, { nombre: f.nombre.trim(), rol: f.rol, empresaId, activo: f.activo });
        if (cambiarClave) {
          await restablecerClave({ ...actual, nombre: f.nombre.trim(), rol: f.rol, empresaId, activo: f.activo }, f.clave);
          setCreds({ usuario: actual.usuario, clave: f.clave });
        } else onCerrar();
        avisar("Cambios guardados");
      }
    } catch (err) {
      setError(err.message);
    }
    setGuardando(false);
  }

  async function borrar() {
    if (soyYo) return setError("No puede eliminar su propio usuario.");
    if (usuario.rol === "superadmin" && otrosAdminsActivos === 0) return setError("Debe quedar al menos un administrador activo.");
    if (!(await dialogo.confirmar({ titulo: `¿Eliminar a ${usuario.nombre}?`, mensaje: `El usuario «${usuario.usuario}» ya no podrá ingresar. Sus registros se conservan.`, boton: "Eliminar", peligro: true }))) return;
    await eliminarUsuario(usuario);
    avisar("Usuario eliminado");
    onCerrar();
  }

  if (creds) return <Credenciales {...creds} onCerrar={onCerrar} />;

  return (
    <Hoja titulo={nuevo ? "Nuevo usuario" : "Editar usuario"} onCerrar={onCerrar}
      acciones={<button className="btn texto" form="f-usuario" style={{ fontWeight: 700 }} disabled={guardando}>Guardar</button>}>
      <form id="f-usuario" onSubmit={guardar} style={{ display: "grid", gap: 14 }}>
        <div className="form-grid">
          <div className="campo"><label htmlFor="f-nombre">Nombre de la persona</label><input id="f-nombre" className="input" required value={f.nombre} onChange={(e) => set("nombre")(e.target.value)} /></div>
          <div className="campo"><label htmlFor="f-usuario-n">Usuario (para ingresar)</label><input id="f-usuario-n" className="input" required autoCapitalize="none" placeholder="ej: maria.gomez" value={f.usuario} onChange={(e) => set("usuario")(e.target.value.replace(/\s/g, ""))} /></div>
        </div>

        <div className="campo">
          <label>Permiso</label>
          <div className="lista sin-icono">
            {Object.entries(ROLES).map(([k, r]) => (
              <label key={k} className="fila" style={{ cursor: soyYo ? "default" : "pointer" }}>
                <input type="radio" name="rol" checked={f.rol === k} disabled={soyYo} onChange={() => set("rol")(k)} style={{ width: 20, height: 20, accentColor: "var(--azul)" }} />
                <div className="cuerpo"><div className="t1">{r.nombre}</div><div className="t2">{r.desc}</div></div>
              </label>
            ))}
          </div>
        </div>

        {f.rol !== "superadmin" && (
          <div className="campo"><label htmlFor="f-emp">Empresa</label>
            <select id="f-emp" className="select" value={f.empresaId} disabled={!!empresaFija} onChange={(e) => set("empresaId")(e.target.value)}>
              <option value="">— Elija la empresa —</option>
              {empresas.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
            </select>
          </div>
        )}

        {!nuevo && (
          <div className="lista sin-icono">
            <div className="fila"><div className="cuerpo"><div className="t1">Usuario activo</div><div className="t2">Si lo desactiva, no podrá ingresar</div></div><Switch checked={f.activo} disabled={soyYo} onChange={set("activo")} /></div>
          </div>
        )}

        <div className="h-seccion" style={{ margin: "8px 4px 0" }}>Contraseña</div>
        {cambiarClave ? <CampoClave valor={f.clave} onChange={set("clave")} /> : (
          <button type="button" className="btn gris" style={{ justifySelf: "start" }} onClick={() => { setCambiarClave(true); set("clave")(generarClave()); }}>
            <KeyRound size={16} />{soyYo ? "Cambiar mi contraseña" : "Asignar nueva contraseña"}
          </button>
        )}
        {!nuevo && usuario.claveAsignada && <div className="muted" style={{ fontSize: 13 }}>Última contraseña asignada: {fmtFecha(usuario.claveAsignada.slice(0, 10))}</div>}

        {error && <div className="error">{error}</div>}
        <button className="btn bloque" disabled={guardando}>{guardando ? "Guardando…" : nuevo ? "Crear usuario" : "Guardar cambios"}</button>
        {!nuevo && !soyYo && <button type="button" className="btn texto rojo" onClick={borrar}><Trash2 size={16} />Eliminar usuario</button>}
      </form>
    </Hoja>
  );
}

// Lista de usuarios (todas las empresas o una sola)
export function ListaUsuarios({ empresaId, mostrarEmpresa = true }) {
  const { usuario: yo } = useAuth();
  const [sp] = useSearchParams();
  const usuarios = useLiveQuery(() => db.usuarios.toArray(), [], []);
  const empresas = useLiveQuery(() => db.empresas.toArray(), [], []);
  const [q, setQ] = useState("");
  const [filtro, setFiltro] = useState(empresaId || sp.get("empresa") || "");
  const [form, setForm] = useState(null);
  const nombreEmpresa = (id) => empresas.find((e) => e.id === id)?.nombre || "—";

  const lista = useMemo(() => {
    const n = normalizar(q);
    return usuarios
      .filter((u) => !filtro || (filtro === "admin" ? u.rol === "superadmin" : u.empresaId === filtro))
      .filter((u) => !n || normalizar(`${u.nombre} ${u.usuario} ${nombreEmpresa(u.empresaId)}`).includes(n))
      .sort((a, b) => (a.rol === "superadmin" ? -1 : 0) - (b.rol === "superadmin" ? -1 : 0) || String(a.nombre).localeCompare(String(b.nombre)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [usuarios, empresas, q, filtro]);

  return (
    <>
      {!empresaId && (
        <div className="filtros">
          <div className="campo" style={{ flex: 3, minWidth: 220 }}><label>Buscar</label><Buscador valor={q} onChange={setQ} placeholder="Nombre, usuario o empresa" /></div>
          <div className="campo"><label>Mostrar</label>
            <select className="select" value={filtro} onChange={(e) => setFiltro(e.target.value)}>
              <option value="">Todos los usuarios</option>
              <option value="admin">Administradores</option>
              {empresas.map((e) => <option key={e.id} value={e.id}>{e.nombre}</option>)}
            </select>
          </div>
        </div>
      )}
      <div className="cabecera" style={{ marginBottom: 10 }}>
        <div className="muted">{lista.length} usuario{lista.length === 1 ? "" : "s"}</div>
        <button className="btn" onClick={() => setForm({})}><Plus size={18} />Nuevo usuario</button>
      </div>
      {lista.length === 0 ? <div className="lista"><Vacio texto="No hay usuarios con ese filtro." /></div> : (
        <div className="lista">
          {lista.map((u) => (
            <button key={u.id} className="fila" onClick={() => setForm({ usuario: u })}>
              <span className="usuario-ini" style={{ width: 38, height: 38, background: u.activo === false ? "var(--texto-3)" : undefined }}>{iniciales(u.nombre)}</span>
              <div className="cuerpo">
                <div className="t1">{u.nombre}{u.id === yo?.id ? " (usted)" : ""}</div>
                <div className="t2">@{u.usuario}{mostrarEmpresa ? ` · ${u.rol === "superadmin" ? "Todas las empresas" : nombreEmpresa(u.empresaId)}` : ""}</div>
              </div>
              {u.activo === false && <span className="pill rojo">Inactivo</span>}
              <span className={"pill " + (ROLES[u.rol]?.color || "gris")}>{ROLES[u.rol]?.nombre || u.rol}</span>
              <Chevron />
            </button>
          ))}
        </div>
      )}
      {form && <FormUsuario usuario={form.usuario} empresaFija={empresaId} onCerrar={() => setForm(null)} />}
    </>
  );
}

export default function Usuarios() {
  const { esSuper } = useAuth();
  if (!esSuper) return <Navigate to="/" replace />;
  return (
    <>
      <h1 className="titulo-grande">Usuarios y contraseñas</h1>
      <p className="subtitulo">Cree usuarios, asígneles empresa y permiso, y cambie sus contraseñas cuando lo necesiten.</p>
      <ListaUsuarios />
      <p className="muted" style={{ fontSize: 13, marginTop: 14, display: "flex", gap: 6, alignItems: "center" }}>
        <Building2 size={14} />Toque un usuario para editarlo, asignarle una nueva contraseña o eliminarlo.
      </p>
    </>
  );
}
