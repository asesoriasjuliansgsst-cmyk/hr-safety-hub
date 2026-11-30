import { useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { ShieldCheck, Lock, LogOut } from "lucide-react";
import { useAuth, crearUsuario } from "@/lib/auth";
import { getConfig, setConfig } from "@/lib/db";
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

  return (
    <div className="acceso">
      <form className="tarjeta" onSubmit={enviar}>
        <LogoApp />
        <h1>Bienvenido</h1>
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
