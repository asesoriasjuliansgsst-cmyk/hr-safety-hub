import { NavLink, useLocation } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { House, Users, LayoutGrid, FileChartColumn, Building2, Settings, LogOut, KeyRound, WifiOff, Cloud, CloudUpload, HardDrive, TriangleAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth, empresaBloqueada } from "@/lib/auth";
import { db } from "@/lib/db";
import { useMarca } from "@/lib/marca";
import { MODULOS, getModulo } from "@/lib/modules";
import { modoNube } from "@/lib/nube";
import { Tile } from "./ui";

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

const Enlace = ({ to, icono, color, children, end }) => (
  <NavLink to={to} end={end} className={({ isActive }) => "side-link" + (isActive ? " activo" : "")}>
    <Tile color={color}>{icono}</Tile>
    {children}
  </NavLink>
);

const SECCIONES = { "": "Inicio", trabajadores: "Trabajadores", modulos: "Módulos", informes: "Informes", admin: "Administración", ajustes: "Ajustes" };
const SUB_ADMIN = { empresas: "Empresas y permisos", usuarios: "Usuarios y contraseñas" };
function useMigas() {
  const { pathname } = useLocation();
  const partes = pathname.split("/").filter(Boolean);
  if (partes[0] === "m") {
    const m = getModulo(partes[1]);
    const s = m?.submodulos.find((x) => x.clave === partes[2]);
    return [m?.nombre, s?.nombre].filter(Boolean);
  }
  if (partes[0] === "admin") return ["Administración", SUB_ADMIN[partes[1]]].filter(Boolean);
  return [SECCIONES[partes[0] || ""] || ""];
}

function Indicador({ enLinea }) {
  const { pendientes, error } = useEstadoNube();
  if (error) return <span className="estado-sinc rojo" title={error}><TriangleAlert size={14} />{error}</span>;
  if (!modoNube) return <span className="estado-sinc"><HardDrive size={14} />Local</span>;
  if (!enLinea) return <span className="estado-sinc naranja"><WifiOff size={14} />Sin conexión{pendientes ? ` · ${pendientes} por subir` : ""}</span>;
  if (pendientes) return <span className="estado-sinc azul"><CloudUpload size={14} />Sincronizando…</span>;
  return <span className="estado-sinc verde"><Cloud size={14} />Guardado en la nube</span>;
}

export default function Shell({ children }) {
  const { usuario, esSuper, empresa, empresaId, elegirEmpresa, puedeVer, logout } = useAuth();
  const empresas = useLiveQuery(() => (esSuper ? db.empresas.orderBy("nombre").toArray() : []), [esSuper], []);
  const marca = useMarca();
  const enLinea = useEnLinea();
  const loc = useLocation();
  const migas = useMigas();
  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);

  // Color corporativo de la empresa activa
  useEffect(() => {
    const c = empresa?.color || COLOR_CORPORATIVO;
    document.documentElement.style.setProperty("--azul", c);
    document.documentElement.style.setProperty("--acento", c);
  }, [empresa?.color]);

  const rol = esSuper ? "Administrador" : usuario?.rol === "editor" ? "Editor" : "Consulta";
  const selector = (
    <select className="select" value={empresaId || ""} onChange={(e) => elegirEmpresa(e.target.value || null)} aria-label="Empresa activa">
      <option value="">— Elegir empresa —</option>
      {empresas.map((e) => <option key={e.id} value={e.id}>{e.nombre}{empresaBloqueada(e) ? " (suspendida)" : ""}</option>)}
    </select>
  );

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="side-logo"><img src={marca.logo} alt={marca.nombre} /></div>

        <div className="side-empresa">
          <div className="fila-flex" style={{ flexWrap: "nowrap" }}>
            <LogoEmpresa empresa={empresa} size={38} />
            <div style={{ minWidth: 0 }}>
              <div className="side-empresa-nombre">{empresa?.nombre || "Sin empresa seleccionada"}</div>
              <div className="side-empresa-nit">{empresa?.nit ? `NIT ${empresa.nit}` : esSuper ? "Elija una empresa" : ""}</div>
            </div>
          </div>
          {esSuper && selector}
        </div>

        <div className="side-sec">General</div>
        <Enlace to="/" end color="#0A84FF" icono={<House size={17} />}>Inicio</Enlace>
        <Enlace to="/trabajadores" color="#5856D6" icono={<Users size={17} />}>Trabajadores</Enlace>

        <div className="side-sec">Sistemas de gestión</div>
        {MODULOS.filter((m) => puedeVer(m.clave)).map((m) => (
          <NavLink key={m.clave} to={`/m/${m.clave}`} className={({ isActive }) => "side-link" + (isActive ? " activo" : "")}>
            <Tile icono={m.icono} color={m.color} />{m.nombre}
          </NavLink>
        ))}
        <Enlace to="/informes" color="#FF2D55" icono={<FileChartColumn size={17} />}>Informes</Enlace>

        {esSuper && (<>
          <div className="side-sec">Administración</div>
          <Enlace to="/admin/empresas" color="#8E8E93" icono={<Building2 size={17} />}>Empresas y permisos</Enlace>
          <Enlace to="/admin/usuarios" color="#5856D6" icono={<KeyRound size={17} />}>Usuarios y contraseñas</Enlace>
        </>)}

        <div className="side-pie">
          <Enlace to="/ajustes" color="#8E8E93" icono={<Settings size={17} />}>Ajustes</Enlace>
          <button className="side-link" style={{ border: 0, background: "none", width: "100%" }} onClick={logout}>
            <Tile color="#FF3B30"><LogOut size={16} /></Tile>Cerrar sesión
          </button>
          <div className="side-copy">© {marca.nombre} · Datos protegidos (Ley 1581/2012)</div>
        </div>
      </aside>

      <div className="principal">
        <header className="topbar no-imprimir">
          <div className="migas">
            <span className="migas-emp">{empresa?.nombre || marca.nombre}</span>
            {migas.filter(Boolean).map((m) => <span key={m}><span className="migas-sep">/</span>{m}</span>)}
          </div>
          <div className="topbar-der">
            <Indicador enLinea={enLinea} />
            <div className="usuario-chip">
              <span className="usuario-ini">{(usuario?.nombre || "?").split(" ").map((x) => x[0]).slice(0, 2).join("").toUpperCase()}</span>
              <div className="usuario-txt"><div>{usuario?.nombre}</div><div className="muted">{rol}</div></div>
            </div>
          </div>
        </header>

        <main className="contenido">
          {esSuper && <div className="no-imprimir mostrar-movil" style={{ marginBottom: 12 }}>{selector}</div>}
          {children}
          <footer className="pie-app no-imprimir">
            © {new Date().getFullYear()} {marca.nombre} · Asesorías y Consultorías · Datos protegidos (Ley 1581/2012)
          </footer>
        </main>
      </div>

      <nav className="tabbar no-imprimir">
        <NavLink to="/" end className={({ isActive }) => (isActive ? "activo" : "")}><House size={24} />Inicio</NavLink>
        <NavLink to="/trabajadores" className={({ isActive }) => (isActive ? "activo" : "")}><Users size={24} />Personal</NavLink>
        <NavLink to="/modulos" className={() => (loc.pathname.startsWith("/m") ? "activo" : "")}><LayoutGrid size={24} />Módulos</NavLink>
        <NavLink to="/informes" className={({ isActive }) => (isActive ? "activo" : "")}><FileChartColumn size={24} />Informes</NavLink>
        <NavLink to={esSuper ? "/admin/empresas" : "/ajustes"} className={() => (loc.pathname.startsWith("/admin") || loc.pathname.startsWith("/ajustes") ? "activo" : "")}>
          {esSuper ? <Building2 size={24} /> : <Settings size={24} />}{esSuper ? "Empresas" : "Ajustes"}
        </NavLink>
      </nav>
    </div>
  );
}
