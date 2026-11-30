import { NavLink, useLocation } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { House, Users, LayoutGrid, FileChartColumn, Building2, Settings, LogOut, WifiOff } from "lucide-react";
import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { MODULOS } from "@/lib/modules";
import { Tile } from "./ui";

function useEnLinea() {
  const [en, setEn] = useState(typeof navigator === "undefined" ? true : navigator.onLine);
  useEffect(() => {
    const a = () => setEn(true), b = () => setEn(false);
    window.addEventListener("online", a); window.addEventListener("offline", b);
    return () => { window.removeEventListener("online", a); window.removeEventListener("offline", b); };
  }, []);
  return en;
}

export function LogoEmpresa({ empresa, size = 40 }) {
  if (empresa?.logo) return <img src={empresa.logo} alt="" style={{ width: size, height: size, borderRadius: size / 4, objectFit: "contain", background: "#fff" }} />;
  return <span className="logo-ph" style={{ width: size, height: size }}>{(empresa?.nombre || "S")[0]}</span>;
}

const Enlace = ({ to, icono, color, children, end }) => (
  <NavLink to={to} end={end} className={({ isActive }) => "side-link" + (isActive ? " activo" : "")}>
    <Tile color={color}>{icono}</Tile>
    {children}
  </NavLink>
);

export default function Shell({ children }) {
  const { usuario, esSuper, empresa, empresaId, elegirEmpresa, puedeVer, logout } = useAuth();
  const empresas = useLiveQuery(() => (esSuper ? db.empresas.orderBy("nombre").toArray() : []), [esSuper], []);
  const enLinea = useEnLinea();
  const loc = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [loc.pathname]);

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="sidebar-marca">
          <LogoEmpresa empresa={empresa} />
          <div style={{ minWidth: 0 }}>
            <div className="sidebar-titulo">{empresa?.nombre || "SG-SST Hub"}</div>
            <div className="sidebar-sub">{esSuper ? "Administrador" : usuario?.nombre}</div>
          </div>
        </div>
        {esSuper && (
          <select className="select" value={empresaId || ""} onChange={(e) => elegirEmpresa(e.target.value || null)} aria-label="Empresa activa" style={{ marginBottom: 6 }}>
            <option value="">— Elegir empresa —</option>
            {empresas.map((e) => <option key={e.id} value={e.id}>{e.nombre}{e.estado === "suspendida" ? " (suspendida)" : ""}</option>)}
          </select>
        )}
        {!enLinea && <div className="pill naranja" style={{ margin: "6px 8px" }}><WifiOff size={13} />Sin internet · funcionando local</div>}

        <div className="side-sec">General</div>
        <Enlace to="/" end color="#007AFF" icono={<House size={17} />}>Inicio</Enlace>
        <Enlace to="/trabajadores" color="#5856D6" icono={<Users size={17} />}>Trabajadores</Enlace>

        <div className="side-sec">Sistemas</div>
        {MODULOS.filter((m) => puedeVer(m.clave)).map((m) => (
          <NavLink key={m.clave} to={`/m/${m.clave}`} className={({ isActive }) => "side-link" + (isActive ? " activo" : "")}>
            <Tile icono={m.icono} color={m.color} />{m.nombre}
          </NavLink>
        ))}
        <Enlace to="/informes" color="#FF2D55" icono={<FileChartColumn size={17} />}>Informes</Enlace>

        {esSuper && (<>
          <div className="side-sec">Administración</div>
          <Enlace to="/admin/empresas" color="#8E8E93" icono={<Building2 size={17} />}>Empresas y permisos</Enlace>
        </>)}

        <div className="side-pie">
          <Enlace to="/ajustes" color="#8E8E93" icono={<Settings size={17} />}>Ajustes</Enlace>
          <button className="side-link" style={{ border: 0, background: "none", width: "100%" }} onClick={logout}>
            <Tile color="#FF3B30"><LogOut size={16} /></Tile>Cerrar sesión
          </button>
        </div>
      </aside>

      <main className="contenido">
        {esSuper && (
          <div className="no-imprimir mostrar-movil" style={{ marginBottom: 12 }}>
            <select className="select" value={empresaId || ""} onChange={(e) => elegirEmpresa(e.target.value || null)} aria-label="Empresa activa">
              <option value="">— Elegir empresa —</option>
              {empresas.map((e) => <option key={e.id} value={e.id}>{e.nombre}{e.estado === "suspendida" ? " (suspendida)" : ""}</option>)}
            </select>
          </div>
        )}
        {!enLinea && <div className="banner naranja no-imprimir mostrar-movil"><WifiOff size={16} />Sin internet. Sus datos se guardan en este dispositivo.</div>}
        {children}
      </main>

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
