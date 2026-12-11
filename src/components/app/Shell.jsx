import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import {
  LayoutGrid, ChartLine, ChartColumn, UsersRound, FileText, Cake, Users, Lock, Building2, Settings, LogOut, ArrowLeftRight,
  Menu, UserPlus, RefreshCw, Bell, Power, WifiOff, Cloud, CloudUpload, HardDrive, TriangleAlert,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth, empresaBloqueada } from "@/lib/auth";
import { db } from "@/lib/db";
import { useMarca } from "@/lib/marca";
import { getModulo, seccionDe } from "@/lib/modules";
import { modoNube } from "@/lib/nube";
import { Icono } from "./ui";
import { Notificaciones, useNotificaciones } from "./Notificaciones";

export const COLOR_CORPORATIVO = "#0A5CC2";

function useEnLinea() {
  const [en, setEn] = useState(typeof navigator === "undefined" ? true : navigator.onLine);
  useEffect(() => {
    const a = () => setEn(true), b = () => setEn(false);
    window.addEventListener("online", a); window.addEventListener("offline", b);
    return () => { window.removeEventListener("online", a); window.removeEventListener("offline", b); };
  }, []);
  return en;
}

// Estado de la sincronización con Google Cloud
function useEstadoNube() {
  const [pendientes, setPendientes] = useState(0);
  const [error, setError] = useState("");
  useEffect(() => {
    const a = (e) => setPendientes(e.detail.pendientes);
    const b = (e) => { setError(e.detail); setTimeout(() => setError(""), 6000); };
    window.addEventListener("nube-estado", a); window.addEventListener("nube-error", b);
    return () => { window.removeEventListener("nube-estado", a); window.removeEventListener("nube-error", b); };
  }, []);
  return { pendientes, error };
}

export function LogoEmpresa({ empresa, size = 40 }) {
  if (empresa?.logo) return <img src={empresa.logo} alt="" style={{ width: size, height: size, borderRadius: size / 4, objectFit: "contain", background: "#fff", flexShrink: 0 }} />;
  return <span className="logo-ph" style={{ width: size, height: size, fontSize: size * 0.42, background: empresa?.color || undefined }}>{(empresa?.nombre || "S")[0]}</span>;
}

const nombreSis = (m) => (m?.clave === "rrhh" ? "Recursos Humanos" : m?.nombre || "");

// Páginas fijas de la sección PRINCIPAL de cada sistema
const PAGINAS = {
  historial: { nombre: "Historial / Monitoreo", icono: <ChartLine size={20} />, desc: "Movimientos registrados en el sistema" },
  indicadores: { nombre: "Indicadores", icono: <ChartColumn size={20} />, desc: "Indicadores de gestión por periodo" },
  perfil: { nombre: "Perfil Sociodemográfico", icono: <UsersRound size={20} />, desc: "Caracterización de la población trabajadora" },
  cumpleanos: { nombre: "Cumpleaños", icono: <Cake size={20} />, desc: "Cumpleaños de los trabajadores" },
};

// Título y subtítulo de la página actual (barra superior)
function useTitulo(sistema) {
  const { pathname } = useLocation();
  const p = pathname.split("/").filter(Boolean);
  const m = getModulo(p[1]);
  if (p[0] === "m" && m) {
    if (!p[2]) return ["Estado General", `Panorama consolidado · ${nombreSis(m)}`];
    if (p[2] === "p") return [PAGINAS[p[3]]?.nombre || "", PAGINAS[p[3]]?.desc || ""];
    const s = m.submodulos.find((x) => x.clave === p[2]);
    return [s?.nombre || "", nombreSis(m)];
  }
  const fijos = {
    "": ["Inicio", nombreSis(getModulo(sistema))], trabajadores: ["Trabajadores", "Hojas de vida y buscador"], informes: ["Reportes", "Informes por módulo, trabajador y área"],
    modulos: ["Módulos", "Sistemas habilitados"], ajustes: ["Ajustes", "Cuenta, apariencia y copias de seguridad"],
  };
  if (p[0] === "admin") return p[1] === "usuarios" ? ["Usuarios", "Usuarios y contraseñas"] : ["Empresas y permisos", "Administración"];
  return fijos[p[0] || ""] || ["", ""];
}

function Indicador({ enLinea }) {
  const { pendientes, error } = useEstadoNube();
  if (error) return <span className="estado-sinc rojo" title={error}><TriangleAlert size={14} /><span className="estado-txt">{error}</span></span>;
  if (!modoNube) return <span className="estado-sinc" title="Datos guardados en este equipo"><HardDrive size={14} /><span className="estado-txt">Local</span></span>;
  if (!enLinea) return <span className="estado-sinc naranja" title="Sin conexión"><WifiOff size={14} /><span className="estado-txt">Sin conexión{pendientes ? ` · ${pendientes} por subir` : ""}</span></span>;
  if (pendientes) return <span className="estado-sinc azul" title="Sincronizando"><CloudUpload size={14} /><span className="estado-txt">Sincronizando…</span></span>;
  return <span className="estado-sinc verde" title="Guardado en la nube"><Cloud size={14} /><span className="estado-txt">En la nube</span></span>;
}

const Item = ({ to, icono, children, end }) => (
  <NavLink to={to} end={end} className={({ isActive }) => "nav-item" + (isActive ? " activo" : "")}>
    <span className="nav-ico">{icono}</span><span className="nav-txt">{children}</span>
  </NavLink>
);

// Agrupa los submódulos por su grupo (los que no tienen grupo quedan en "Módulos")
function grupos(subs) {
  const m = new Map();
  for (const s of subs) { const g = s.grupo || "Módulos"; if (!m.has(g)) m.set(g, []); m.get(g).push(s); }
  return [...m];
}

// Menú lateral por secciones: PRINCIPAL, MÓDULOS (por grupos) y ADMINISTRACIÓN
function Menu_({ sistema }) {
  const { puedeVer, esSuper } = useAuth();
  const m = getModulo(sistema);
  if (!m) return null;
  const subs = m.submodulos.filter((s) => puedeVer(m.clave, s.clave));
  const de = (sec) => subs.filter((s) => seccionDe(s) === sec);
  const sub = (s) => <Item key={s.clave} to={`/m/${m.clave}/${s.clave}`} icono={<Icono nombre={s.icono} size={20} />}>{s.nombre}</Item>;
  const pag = (k) => <Item key={k} to={`/m/${m.clave}/p/${k}`} icono={PAGINAS[k].icono}>{PAGINAS[k].nombre}</Item>;
  return (
    <>
      <div className="nav-sec">Principal</div>
      <Item to={`/m/${m.clave}`} end icono={<LayoutGrid size={20} />}>Estado General</Item>
      {pag("historial")}
      {pag("indicadores")}
      {pag("perfil")}
      <Item to="/informes" icono={<FileText size={20} />}>Reportes</Item>
      {de("principal").map(sub)}
      {pag("cumpleanos")}

      {/* En el sistema integrado los módulos se agrupan por tema (ausentismo y salud, SST, formación) */}
      {grupos(de("modulos")).map(([titulo, lista]) => (
        <div key={titulo} className="nav-grupo">
          <div className="nav-sec">{titulo}</div>
          {lista.map(sub)}
        </div>
      ))}
      {!de("modulos").length && <><div className="nav-sec">Módulos</div><div className="nav-vacio">Aún sin módulos</div></>}

      <div className="nav-sec">Administración</div>
      {de("administracion").map(sub)}
      <Item to="/trabajadores" icono={<Users size={20} />}>Trabajadores</Item>
      {esSuper && <Item to="/admin/usuarios" icono={<Lock size={20} />}>Usuarios</Item>}
      {esSuper && <Item to="/admin/empresas" icono={<Building2 size={20} />}>Empresas y permisos</Item>}
    </>
  );
}

export default function Shell({ children }) {
  const { usuario, esSuper, empresa, empresaId, elegirEmpresa, logout, sistema, elegirSistema, puedeEditar } = useAuth();
  const navegar = useNavigate();
  const empresas = useLiveQuery(() => (esSuper ? db.empresas.orderBy("nombre").toArray() : []), [esSuper], []);
  const marca = useMarca();
  const enLinea = useEnLinea();
  const loc = useLocation();
  const [titulo, subtitulo] = useTitulo(sistema);
  const notif = useNotificaciones();
  const [verNotif, setVerNotif] = useState(false);
  const [menuMovil, setMenuMovil] = useState(false);
  const [colapsado, setColapsado] = useState(() => { try { return localStorage.getItem("menuColapsado") === "1"; } catch { return false; } });
  const [girando, setGirando] = useState(false);

  useEffect(() => { window.scrollTo(0, 0); setMenuMovil(false); }, [loc.pathname]);

  // Si se abre un módulo de otro sistema (por ejemplo desde un enlace), el menú cambia a ese sistema
  const { puedeVer } = useAuth();
  const sisRuta = loc.pathname.startsWith("/m/") ? loc.pathname.split("/")[2] : null;
  useEffect(() => { if (sisRuta && sisRuta !== sistema && getModulo(sisRuta) && puedeVer(sisRuta)) elegirSistema(sisRuta); }, [sisRuta, sistema, puedeVer, elegirSistema]);

  // Color corporativo de la empresa activa
  useEffect(() => {
    const c = empresa?.color || COLOR_CORPORATIVO;
    document.documentElement.style.setProperty("--azul", c);
    document.documentElement.style.setProperty("--acento", c);
  }, [empresa?.color]);

  function alternarMenu() {
    if (window.matchMedia("(max-width: 1024px)").matches) return setMenuMovil((v) => !v);
    setColapsado((v) => { try { localStorage.setItem("menuColapsado", v ? "0" : "1"); } catch { /* */ } return !v; });
  }
  function actualizar() {
    setGirando(true);
    setTimeout(() => window.location.reload(), 350);
  }

  const rol = esSuper ? "Administrador" : usuario?.rol === "editor" ? "Editor" : "Consulta";
  const selector = (
    <select className="select" value={empresaId || ""} onChange={(e) => elegirEmpresa(e.target.value || null)} aria-label="Empresa activa">
      <option value="">— Elegir empresa —</option>
      {empresas.map((e) => <option key={e.id} value={e.id}>{e.nombre}{empresaBloqueada(e) ? " (suspendida)" : ""}</option>)}
    </select>
  );

  return (
    <div className={"shell" + (colapsado ? " colapsado" : "") + (menuMovil ? " menu-abierto" : "")}>
      <div className="nav-fondo" onClick={() => setMenuMovil(false)} />
      <aside className="sidebar" aria-label="Menú principal">
        <div className="side-logo"><img src={marca.logo} alt={marca.nombre} /></div>

        <div className="side-empresa">
          <div className="fila-flex" style={{ flexWrap: "nowrap" }}>
            <LogoEmpresa empresa={empresa} size={36} />
            <div style={{ minWidth: 0 }}>
              <div className="side-empresa-nombre">{empresa?.nombre || "Sin empresa seleccionada"}</div>
              <div className="side-empresa-nit">{empresa?.nit ? `NIT ${empresa.nit}` : esSuper ? "Elija una empresa" : ""}</div>
            </div>
          </div>
          {esSuper && selector}
          <button className="side-sistema" onClick={() => { elegirSistema(null); navegar("/"); }} title="Cambiar de sistema">
            <Icono nombre={getModulo(sistema)?.icono} size={16} /><span>{nombreSis(getModulo(sistema))}</span><ArrowLeftRight size={15} />
          </button>
        </div>

        <nav className="nav"><Menu_ sistema={sistema} /></nav>

        <div className="side-pie">
          <Item to="/ajustes" icono={<Settings size={20} />}>Ajustes</Item>
          <button className="nav-item" onClick={logout}><span className="nav-ico"><LogOut size={20} /></span><span className="nav-txt">Cerrar sesión</span></button>
          <div className="side-copy">© {marca.nombre} · Datos protegidos (Ley 1581/2012)</div>
        </div>
      </aside>

      <div className="principal">
        <header className="topbar no-imprimir">
          <button className="tb-menu" onClick={alternarMenu} aria-label="Mostrar u ocultar el menú"><Menu size={26} /></button>
          <div className="tb-titulo">
            <h1>{titulo}</h1>
            <div>{subtitulo}</div>
          </div>
          <div className="topbar-der">
            <Indicador enLinea={enLinea} />
            {puedeEditar && <button className="tb-btn oscuro" onClick={() => navegar("/trabajadores?nuevo=1")} title="Nuevo trabajador" aria-label="Nuevo trabajador"><UserPlus size={20} /></button>}
            <button className="tb-btn oscuro" onClick={actualizar} title="Actualizar" aria-label="Actualizar"><RefreshCw size={20} className={girando ? "girar" : ""} /></button>
            <button className="tb-btn claro" onClick={() => setVerNotif(true)} title="Notificaciones" aria-label={`Notificaciones (${notif.alertas.length})`}>
              <Bell size={20} />{notif.alertas.length > 0 && <span className="tb-badge">{notif.alertas.length > 99 ? "99+" : notif.alertas.length}</span>}
            </button>
            <button className="tb-avatar" onClick={() => navegar("/ajustes")} title={`${usuario?.nombre || ""} · ${rol}`} aria-label="Mi cuenta">
              {(usuario?.nombre || "?")[0].toUpperCase()}
            </button>
            <button className="tb-btn rojo" onClick={logout} title="Cerrar sesión" aria-label="Cerrar sesión"><Power size={20} /></button>
          </div>
        </header>

        <main className="contenido">
          {children}
          <footer className="pie-app no-imprimir">
            © {new Date().getFullYear()} {marca.nombre} · Asesorías y Consultorías · Datos protegidos (Ley 1581/2012)
          </footer>
        </main>
      </div>
      {verNotif && <Notificaciones datos={notif} onCerrar={() => setVerNotif(false)} />}
    </div>
  );
}
