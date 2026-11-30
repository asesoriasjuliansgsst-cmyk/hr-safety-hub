import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { ShieldCheck, Lock, LogOut, Upload, UserCog, ChevronLeft } from "lucide-react";
import { useAuth, crearUsuario } from "@/lib/auth";
import { getConfig, setConfig, importarTodo } from "@/lib/db";
import { cargarDemo } from "@/lib/demo";

function useMarca() {
  return useLiveQuery(() => getConfig("marca", null), [], null);
}

function LogoApp() {
  const marca = useMarca();
  return <div className="logo-app">{marca?.logo ? <img src={marca.logo} alt="" /> : <ShieldCheck size={38} />}</div>;
}

// Primera vez: crear la cuenta del administrador principal
export function ConfiguracionInicial() {
  const { login } = useAuth();
  const [f, setF] = useState({ nombre: "", consultora: "", usuario: "admin", clave: "", clave2: "", demo: true });
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [modo, setModo] = useState(null); // null = elegir, "admin" = crear administrador
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  async function enviar(e) {
    e.preventDefault();
    setError("");
    if (f.clave.length < 6) return setError("La contraseña debe tener al menos 6 caracteres.");
    if (f.clave !== f.clave2) return setError("Las contraseñas no coinciden.");
    setEnviando(true);
    try {
      await crearUsuario({ nombre: f.nombre || "Administrador", usuario: f.usuario, clave: f.clave, rol: "superadmin" });
      await setConfig("marca", { nombre: f.consultora || "SG-SST Hub", logo: null });
      if (f.demo) {
        const emp = await cargarDemo();
        try { localStorage.setItem("empresaSel", emp.id); } catch { /* sin almacenamiento */ }
      }
      await login(f.usuario, f.clave);
      if (f.demo) window.location.reload();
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
      <div className="acceso">
        <div className="tarjeta">
          <LogoApp />
          <h1>Bienvenido</h1>
          <p className="centro">Este dispositivo aún no tiene datos. ¿Quién es usted?</p>
          <div className="lista" style={{ boxShadow: "none", background: "var(--fondo)" }}>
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
      </div>
    );
  }

  return (
    <div className="acceso">
      <form className="tarjeta" onSubmit={enviar}>
        <button type="button" className="volver" onClick={() => setModo(null)}><ChevronLeft size={20} />Atrás</button>
        <LogoApp />
        <h1>Administrador</h1>
        <p className="centro">Cree su cuenta de administrador. Con ella controlará todas las empresas.</p>
        <div style={{ display: "grid", gap: 12 }}>
          <div className="campo"><label>Su nombre</label><input className="input" value={f.nombre} onChange={set("nombre")} required /></div>
          <div className="campo"><label>Nombre de su consultora o marca</label><input className="input" value={f.consultora} onChange={set("consultora")} placeholder="Ej: Asesorías SST" /></div>
          <div className="campo"><label>Usuario</label><input className="input" value={f.usuario} onChange={set("usuario")} autoCapitalize="none" required /></div>
          <div className="campo"><label>Contraseña</label><input className="input" type="password" value={f.clave} onChange={set("clave")} required /></div>
          <div className="campo"><label>Repita la contraseña</label><input className="input" type="password" value={f.clave2} onChange={set("clave2")} required /></div>
          <label className="fila-flex" style={{ fontSize: 15 }}>
            <input type="checkbox" checked={f.demo} onChange={set("demo")} style={{ width: 20, height: 20 }} />
            Cargar una empresa de ejemplo para practicar
          </label>
          {error && <div className="error">{error}</div>}
          <button className="btn bloque" disabled={enviando}>{enviando ? "Creando…" : "Comenzar"}</button>
        </div>
      </form>
    </div>
  );
}

export function Login() {
  const { login } = useAuth();
  const marca = useMarca();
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
    <div className="acceso">
      <form className="tarjeta" onSubmit={enviar}>
        <LogoApp />
        <h1>{marca?.nombre || "SG-SST Hub"}</h1>
        <p className="centro">SG-SST · Recursos Humanos · PESV</p>
        <div style={{ display: "grid", gap: 12 }}>
          <input className="input" placeholder="Usuario" value={u} onChange={(e) => setU(e.target.value)} autoCapitalize="none" autoComplete="username" required />
          <input className="input" placeholder="Contraseña" type="password" value={c} onChange={(e) => setC(e.target.value)} autoComplete="current-password" required />
          {error && <div className="error">{error}</div>}
          <button className="btn bloque" disabled={enviando}>Iniciar sesión</button>
        </div>
      </form>
    </div>
  );
}

export function Suspendida() {
  const { empresa, logout } = useAuth();
  const marca = useMarca();
  return (
    <div className="acceso">
      <div className="tarjeta" style={{ textAlign: "center" }}>
        <div className="logo-app" style={{ background: "var(--rojo)" }}><Lock size={36} /></div>
        <h1>Cuenta suspendida</h1>
        <p className="centro">
          El acceso de <b>{empresa?.nombre}</b> está suspendido temporalmente
          {empresa?.motivoSuspension ? <> por: <b>{empresa.motivoSuspension}</b></> : ""}.
          <br /><br />Comuníquese con {marca?.nombre || "su administrador"} para reactivar el servicio.
        </p>
        <button className="btn gris bloque" onClick={logout}><LogOut size={18} />Cerrar sesión</button>
      </div>
    </div>
  );
}
