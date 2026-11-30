import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { ShieldCheck, Lock, LogOut, Upload, UserCog, ChevronLeft, Cloud, HardDrive, UserX } from "lucide-react";
import { useAuth, crearUsuario } from "@/lib/auth";
import { getConfig, setConfig, importarTodo } from "@/lib/db";
import { cargarDemo } from "@/lib/demo";
import { modoNube, crearAdministrador } from "@/lib/nube";

function useMarca() {
  return useLiveQuery(() => getConfig("marca", null), [], null);
}

function LogoApp({ grande }) {
  const marca = useMarca();
  return <div className={"logo-app" + (grande ? " grande" : "")}>{marca?.logo ? <img src={marca.logo} alt="" /> : <ShieldCheck size={grande ? 44 : 38} />}</div>;
}

// Pantalla dividida: panel de marca + formulario
function Marco({ children }) {
  const marca = useMarca();
  return (
    <div className="acceso">
      <aside className="acceso-marca">
        <LogoApp grande />
        <div className="acceso-marca-nombre">{marca?.nombre || "SG-SST Hub"}</div>
        <div className="acceso-marca-lema">Sistema Integrado de Gestión</div>
        <ul className="acceso-marca-lista">
          <li>Seguridad y Salud en el Trabajo · Dec. 1072/2015 · Res. 0312/2019</li>
          <li>Gestión del Talento Humano</li>
          <li>Plan Estratégico de Seguridad Vial · Res. 40595/2022</li>
        </ul>
        <div className="acceso-marca-pie">
          {modoNube ? <><Cloud size={14} />Datos protegidos en Google Cloud</> : <><HardDrive size={14} />Datos guardados en este dispositivo</>}
        </div>
      </aside>
      <main className="acceso-panel">{children}</main>
    </div>
  );
}

// Primera vez: crear la cuenta del administrador principal
export function ConfiguracionInicial() {
  const { login, elegirEmpresa } = useAuth();
  const [f, setF] = useState({ nombre: "", consultora: "", usuario: "admin", clave: "", clave2: "", demo: true });
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  // En la nube no hay archivos que cargar: se va directo a crear el administrador
  const [modo, setModo] = useState(modoNube ? "admin" : null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  async function enviar(e) {
    e.preventDefault();
    setError("");
    if (f.clave.length < 6) return setError("La contraseña debe tener al menos 6 caracteres.");
    if (f.clave !== f.clave2) return setError("Las contraseñas no coinciden.");
    setEnviando(true);
    try {
      if (modoNube) await crearAdministrador({ nombre: f.nombre || "Administrador", usuario: f.usuario, clave: f.clave });
      else await crearUsuario({ nombre: f.nombre || "Administrador", usuario: f.usuario, clave: f.clave, rol: "superadmin" });
      await setConfig("marca", { nombre: f.consultora || "SG-SST Hub", logo: null });
      if (f.demo) elegirEmpresa((await cargarDemo()).id);
      if (!modoNube) await login(f.usuario, f.clave);
    } catch (err) {
      setError(err.message);
      setEnviando(false);
    }
  }

  // Un usuario de empresa NO crea cuentas: carga el archivo que le envió el administrador
  async function cargarArchivo(e) {
    const archivo = e.target.files?.[0];
    e.target.value = "";
    if (!archivo) return;
    setError("");
    try {
      await importarTodo(JSON.parse(await archivo.text()));
    } catch (err) {
      setError(err.message || "No se pudo leer el archivo.");
    }
  }

  if (!modo) {
    return (
      <Marco>
        <div className="acceso-form">
          <h1>Bienvenido</h1>
          <p className="centro">Este dispositivo aún no tiene datos. ¿Quién es usted?</p>
          <div className="lista">
            <label className="fila" style={{ cursor: "pointer" }}>
              <span className="icono-tile" style={{ background: "var(--verde)" }}><Upload size={16} /></span>
              <div className="cuerpo"><div className="t1">Soy usuario de una empresa</div><div className="t2" style={{ whiteSpace: "normal" }}>Cargue el archivo que le envió su administrador y luego ingrese con su usuario.</div></div>
              <input type="file" accept="application/json,.json" hidden onChange={cargarArchivo} />
            </label>
            <button className="fila" onClick={() => setModo("admin")}>
              <span className="icono-tile" style={{ background: "var(--azul)" }}><UserCog size={16} /></span>
              <div className="cuerpo"><div className="t1">Soy el administrador</div><div className="t2" style={{ whiteSpace: "normal" }}>Configurar este dispositivo por primera vez.</div></div>
            </button>
          </div>
          {error && <div className="error" style={{ marginTop: 12 }}>{error}</div>}
          <p className="muted" style={{ fontSize: 13, textAlign: "center", marginTop: 16 }}>Solo el administrador puede crear usuarios. Si no tiene usuario, pídaselo a él.</p>
        </div>
      </Marco>
    );
  }

  return (
    <Marco>
      <form className="acceso-form" onSubmit={enviar}>
        {!modoNube && <button type="button" className="volver" onClick={() => setModo(null)}><ChevronLeft size={20} />Atrás</button>}
        <h1>Configuración inicial</h1>
        <p className="centro">Cree la cuenta del administrador. Con ella controlará todas las empresas{modoNube ? " desde cualquier dispositivo" : ""}.</p>
        <div style={{ display: "grid", gap: 12 }}>
          <div className="campo"><label htmlFor="ci-nombre">Su nombre</label><input id="ci-nombre" className="input" value={f.nombre} onChange={set("nombre")} required /></div>
          <div className="campo"><label htmlFor="ci-marca">Nombre de su consultora o marca</label><input id="ci-marca" className="input" value={f.consultora} onChange={set("consultora")} placeholder="Ej: Asesorías SST" /></div>
          <div className="campo"><label htmlFor="ci-usuario">Usuario</label><input id="ci-usuario" className="input" value={f.usuario} onChange={set("usuario")} autoCapitalize="none" required /></div>
          <div className="campo"><label htmlFor="ci-clave">Contraseña</label><input id="ci-clave" className="input" type="password" value={f.clave} onChange={set("clave")} required /></div>
          <div className="campo"><label htmlFor="ci-clave2">Repita la contraseña</label><input id="ci-clave2" className="input" type="password" value={f.clave2} onChange={set("clave2")} required /></div>
          <label className="fila-flex" style={{ fontSize: 15 }}>
            <input type="checkbox" checked={f.demo} onChange={set("demo")} style={{ width: 20, height: 20 }} />
            Cargar una empresa de ejemplo para practicar
          </label>
          {error && <div className="error">{error}</div>}
          <button className="btn bloque" disabled={enviando}>{enviando ? "Creando…" : "Comenzar"}</button>
        </div>
      </form>
    </Marco>
  );
}

export function Login() {
  const { login } = useAuth();
  const [u, setU] = useState("");
  const [c, setC] = useState("");
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    setError(""); setEnviando(true);
    try { await login(u, c); } catch (err) { setError(err.message); setEnviando(false); }
  }

  return (
    <Marco>
      <form className="acceso-form" onSubmit={enviar}>
        <h1>Iniciar sesión</h1>
        <p className="centro">Ingrese con el usuario que le asignó su administrador.</p>
        <div style={{ display: "grid", gap: 12 }}>
          <div className="campo"><label htmlFor="lg-u">Usuario</label><input id="lg-u" className="input" placeholder="Usuario" value={u} onChange={(e) => setU(e.target.value)} autoCapitalize="none" autoComplete="username" required /></div>
          <div className="campo"><label htmlFor="lg-c">Contraseña</label><input id="lg-c" className="input" placeholder="Contraseña" type="password" value={c} onChange={(e) => setC(e.target.value)} autoComplete="current-password" required /></div>
          {error && <div className="error">{error}</div>}
          <button className="btn bloque" disabled={enviando}>{enviando ? "Ingresando…" : "Iniciar sesión"}</button>
        </div>
      </form>
    </Marco>
  );
}

export function Suspendida() {
  const { empresa, logout } = useAuth();
  const marca = useMarca();
  return (
    <Marco>
      <div className="acceso-form" style={{ textAlign: "center" }}>
        <div className="logo-app" style={{ background: "var(--rojo)", boxShadow: "none" }}><Lock size={36} /></div>
        <h1>Cuenta suspendida</h1>
        <p className="centro">
          El acceso de <b>{empresa?.nombre}</b> está suspendido temporalmente
          {empresa?.motivoSuspension ? <> por: <b>{empresa.motivoSuspension}</b></> : " por mora en el pago"}.
          <br /><br />Comuníquese con {marca?.nombre || "su administrador"} para reactivar el servicio.
        </p>
        <button className="btn gris bloque" onClick={logout}><LogOut size={18} />Cerrar sesión</button>
      </div>
    </Marco>
  );
}

export function SinAcceso() {
  const { logout } = useAuth();
  return (
    <Marco>
      <div className="acceso-form" style={{ textAlign: "center" }}>
        <div className="logo-app" style={{ background: "var(--naranja)", boxShadow: "none" }}><UserX size={36} /></div>
        <h1>Usuario sin acceso</h1>
        <p className="centro">Su usuario fue desactivado o aún no tiene una empresa asignada. Comuníquese con su administrador.</p>
        <button className="btn gris bloque" onClick={logout}><LogOut size={18} />Cerrar sesión</button>
      </div>
    </Marco>
  );
}
