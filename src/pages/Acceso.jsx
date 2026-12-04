// Pantallas de acceso con la identidad de AVANZA PROSST
import { useState } from "react";
import { Lock, LogOut, Upload, UserCog, ChevronLeft, UserX, Mail, Eye, EyeOff, ShieldCheck, UserRound, ChartColumn, KeyRound, User } from "lucide-react";
import { useAuth, crearUsuario } from "@/lib/auth";
import { setConfig, importarTodo } from "@/lib/db";
import { cargarDemo } from "@/lib/demo";
import { modoNube, crearAdministrador, enviarCorreoClave, ultimoErrorNube } from "@/lib/nube";
import { useMarca, LEMA_SISTEMA, NOMBRE_SISTEMA } from "@/lib/marca";
import { useDialogo, CargandoMarca } from "@/components/app/ui";

// Líneas tipo circuito del panel izquierdo
function Circuito() {
  return (
    <svg className="login-circuito" viewBox="0 0 400 600" preserveAspectRatio="none" aria-hidden="true">
      <g fill="none" stroke="currentColor" strokeWidth="1.4">
        <polyline points="0,70 75,70 75,110 135,110" />
        <polyline points="20,160 20,260 65,260" />
        <polyline points="400,45 355,45 355,140 290,140" />
        <polyline points="400,135 345,135 345,175 300,175" />
        <polyline points="0,280 42,280 42,330" />
        <polyline points="400,370 320,370 320,470" />
        <polyline points="0,470 52,470 52,520 120,520" />
        <polyline points="210,600 210,560 260,560" />
        <polyline points="380,500 380,560 400,560" />
      </g>
      <g fill="currentColor">
        <circle cx="135" cy="110" r="4" /><circle cx="65" cy="260" r="4" /><circle cx="290" cy="140" r="4" />
        <circle cx="300" cy="175" r="4" /><circle cx="42" cy="330" r="4" /><circle cx="320" cy="470" r="4" />
        <circle cx="120" cy="520" r="4" /><circle cx="260" cy="560" r="4" /><circle cx="235" cy="85" r="4" />
      </g>
    </svg>
  );
}

// Tarjeta dividida: panel de marca (izquierda) + formulario (derecha)
function Marco({ children, pie = true }) {
  const marca = useMarca();
  return (
    <div className="login-fondo">
      <div className="login-tarjeta">
        <aside className="login-izq">
          <Circuito />
          <div className="login-izq-contenido">
            <img className="login-logo-grande" src={marca.logo} alt={marca.nombre} />
            <p className="login-lema">{LEMA_SISTEMA}</p>
            <div className="login-rasgos">
              <div><span><UserRound size={22} /></span>Gestión eficiente</div>
              <div><span><ShieldCheck size={22} /></span>Datos seguros</div>
              <div><span><ChartColumn size={22} /></span>Reportes inteligentes</div>
            </div>
          </div>
        </aside>
        <main className="login-der">
          <img className="login-logo" src={marca.logo} alt={marca.nombre} />
          {children}
          {pie && <div className="login-pie"><ShieldCheck size={14} />Acceso restringido · Datos protegidos (Ley 1581/2012)</div>}
        </main>
      </div>
    </div>
  );
}

function CampoIcono({ id, etiqueta, icono, tipo = "text", valor, onChange, auto, placeholder }) {
  const [ver, setVer] = useState(false);
  const esClave = tipo === "password";
  return (
    <div className="login-campo">
      <label htmlFor={id}>{etiqueta}</label>
      <div className="login-input">
        {icono}
        <input id={id} type={esClave && !ver ? "password" : esClave ? "text" : tipo} value={valor} placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)} autoComplete={auto} autoCapitalize="none" required />
        {esClave && (
          <button type="button" className="login-ojo" onClick={() => setVer(!ver)} aria-label={ver ? "Ocultar contraseña" : "Mostrar contraseña"}>
            {ver ? <EyeOff size={20} /> : <Eye size={20} />}
          </button>
        )}
      </div>
    </div>
  );
}

const BotonEntrar = ({ cargando, texto, cargandoTexto }) => (
  <button className="login-boton" disabled={cargando}>
    {cargando && <span className="login-spinner" />}{cargando ? cargandoTexto : texto}
  </button>
);

export function Login() {
  const { login } = useAuth();
  const dialogo = useDialogo();
  const [u, setU] = useState("");
  const [c, setC] = useState("");
  const [recordar, setRecordar] = useState(true);
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    setError(""); setEnviando(true);
    try { await login(u, c, recordar); } catch (err) { setError(err.message); setEnviando(false); }
  }

  async function recuperar() {
    if (modoNube && u.includes("@")) {
      try {
        await enviarCorreoClave(u);
        dialogo.informar({ titulo: "Correo enviado", mensaje: `Si ${u} está registrado, recibirá un enlace para crear una nueva contraseña.` });
      } catch (err) { dialogo.informar({ titulo: "No se pudo enviar", mensaje: err.message }); }
    } else {
      dialogo.informar({ titulo: "Recuperar contraseña", mensaje: modoNube ? "Si su usuario es un correo electrónico, escríbalo arriba y vuelva a tocar «Recuperar contraseña».\n\nSi no, pida a su administrador que le restablezca el acceso." : "Pida a su administrador que le asigne una nueva contraseña." });
    }
  }

  return (
    <Marco>
      <h1 className="login-titulo">Bienvenido</h1>
      <p className="login-sub">Inicia sesión para continuar</p>
      <form className="login-form" onSubmit={enviar}>
        <CampoIcono id="lg-u" etiqueta="Usuario o correo electrónico" icono={<Mail size={20} />} valor={u} onChange={setU} auto="username" placeholder="Usuario" />
        <CampoIcono id="lg-c" etiqueta="Clave" icono={<Lock size={20} />} tipo="password" valor={c} onChange={setC} auto="current-password" placeholder="Contraseña" />
        <div className="login-opciones">
          <label><input type="checkbox" checked={recordar} onChange={(e) => setRecordar(e.target.checked)} />Recordar mi sesión</label>
          <button type="button" onClick={recuperar}>Recuperar contraseña</button>
        </div>
        {error && <div className="error">{error}</div>}
        <BotonEntrar cargando={enviando} texto="Iniciar sesión" cargandoTexto="Entrando…" />
      </form>
      {enviando && <CargandoMarca texto="Entrando…" superpuesto />}
    </Marco>
  );
}

// Primera vez: crear la cuenta del administrador principal
export function ConfiguracionInicial() {
  const { login, elegirEmpresa } = useAuth();
  const [f, setF] = useState({ nombre: "", consultora: NOMBRE_SISTEMA, usuario: "admin", clave: "", clave2: "", demo: true });
  const [error, setError] = useState("");
  const [enviando, setEnviando] = useState(false);
  // En la nube no hay archivos que cargar: se va directo a crear el administrador
  const [modo, setModo] = useState(modoNube ? "admin" : null);
  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));

  async function enviar(e) {
    e.preventDefault();
    setError("");
    if (f.clave.length < 6) return setError("La contraseña debe tener al menos 6 caracteres.");
    if (f.clave !== f.clave2) return setError("Las contraseñas no coinciden.");
    setEnviando(true);
    try {
      if (modoNube) await crearAdministrador({ nombre: f.nombre || "Administrador", usuario: f.usuario, clave: f.clave });
      else await crearUsuario({ nombre: f.nombre || "Administrador", usuario: f.usuario, clave: f.clave, rol: "superadmin" });
      await setConfig("marca", { nombre: f.consultora || NOMBRE_SISTEMA, logo: null });
      if (f.demo) elegirEmpresa((await cargarDemo()).id);
      if (!modoNube) await login(f.usuario, f.clave, true);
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
    try { await importarTodo(JSON.parse(await archivo.text())); } catch (err) { setError(err.message || "No se pudo leer el archivo."); }
  }

  if (!modo) {
    return (
      <Marco>
        <h1 className="login-titulo">Bienvenido</h1>
        <p className="login-sub">Este dispositivo aún no tiene datos. ¿Quién es usted?</p>
        <div className="lista login-elegir">
          <label className="fila" style={{ cursor: "pointer" }}>
            <span className="icono-tile" style={{ background: "var(--verde)" }}><Upload size={16} /></span>
            <div className="cuerpo"><div className="t1">Soy usuario de una empresa</div><div className="t2" style={{ whiteSpace: "normal" }}>Cargue el archivo que le envió su administrador.</div></div>
            <input type="file" accept="application/json,.json" hidden onChange={cargarArchivo} />
          </label>
          <button className="fila" onClick={() => setModo("admin")}>
            <span className="icono-tile" style={{ background: "var(--azul)" }}><UserCog size={16} /></span>
            <div className="cuerpo"><div className="t1">Soy el administrador</div><div className="t2" style={{ whiteSpace: "normal" }}>Configurar este dispositivo por primera vez.</div></div>
          </button>
        </div>
        {error && <div className="error">{error}</div>}
      </Marco>
    );
  }

  return (
    <Marco>
      {!modoNube && <button type="button" className="volver" onClick={() => setModo(null)} style={{ alignSelf: "flex-start" }}><ChevronLeft size={20} />Atrás</button>}
      <h1 className="login-titulo">Configuración inicial</h1>
      <p className="login-sub">Cree la cuenta del administrador del sistema</p>
      <form className="login-form" onSubmit={enviar}>
        <CampoIcono id="ci-nombre" etiqueta="Su nombre" icono={<User size={20} />} valor={f.nombre} onChange={set("nombre")} auto="name" />
        <CampoIcono id="ci-usuario" etiqueta="Usuario o correo electrónico" icono={<Mail size={20} />} valor={f.usuario} onChange={set("usuario")} auto="username" />
        <CampoIcono id="ci-clave" etiqueta="Clave" icono={<Lock size={20} />} tipo="password" valor={f.clave} onChange={set("clave")} auto="new-password" />
        <CampoIcono id="ci-clave2" etiqueta="Repita la clave" icono={<KeyRound size={20} />} tipo="password" valor={f.clave2} onChange={set("clave2")} auto="new-password" />
        <div className="login-opciones">
          <label><input type="checkbox" checked={f.demo} onChange={(e) => set("demo")(e.target.checked)} />Cargar una empresa de ejemplo para practicar</label>
        </div>
        {error && <div className="error">{error}</div>}
        <BotonEntrar cargando={enviando} texto="Comenzar" cargandoTexto="Creando…" />
      </form>
      {enviando && <CargandoMarca texto="Preparando su sistema…" superpuesto />}
    </Marco>
  );
}

// La empresa del usuario no existe o no se pudo leer
export function EmpresaNoDisponible() {
  const { logout } = useAuth();
  const marca = useMarca();
  return (
    <Marco>
      <div className="login-estado" style={{ background: "var(--naranja)" }}><Lock size={30} /></div>
      <h1 className="login-titulo">Empresa no disponible</h1>
      <p className="login-sub">No se encontró la empresa asignada a su usuario. Puede que haya sido eliminada o que no haya conexión. Comuníquese con {marca.nombre}.</p>
      {ultimoErrorNube && <p className="error" style={{ marginBottom: 14 }}>Detalle: {ultimoErrorNube}</p>}
      <button className="login-boton gris" onClick={logout}><LogOut size={18} />Cerrar sesión</button>
    </Marco>
  );
}

export function Suspendida() {
  const { empresa, logout } = useAuth();
  const marca = useMarca();
  return (
    <Marco>
      <div className="login-estado" style={{ background: "var(--rojo)" }}><Lock size={30} /></div>
      <h1 className="login-titulo">Cuenta suspendida</h1>
      <p className="login-sub">
        El acceso de <b>{empresa?.nombre}</b> está suspendido temporalmente
        {empresa?.motivoSuspension ? <> por: <b>{empresa.motivoSuspension}</b></> : " por mora en el pago"}.
        Comuníquese con {marca.nombre} para reactivar el servicio.
      </p>
      <button className="login-boton gris" onClick={logout}><LogOut size={18} />Cerrar sesión</button>
    </Marco>
  );
}

export function SinAcceso() {
  const { logout } = useAuth();
  return (
    <Marco>
      <div className="login-estado" style={{ background: "var(--naranja)" }}><UserX size={30} /></div>
      <h1 className="login-titulo">Usuario sin acceso</h1>
      <p className="login-sub">Su usuario fue desactivado, eliminado o le asignaron una contraseña nueva. Cierre sesión e ingrese con los datos que le entregó su administrador.</p>
      {ultimoErrorNube && <p className="error" style={{ marginBottom: 14 }}>Detalle: {ultimoErrorNube}</p>}
      <button className="login-boton" onClick={logout}><LogOut size={18} />Volver a ingresar</button>
    </Marco>
  );
}
