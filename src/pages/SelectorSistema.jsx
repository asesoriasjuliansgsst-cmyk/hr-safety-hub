// =====================================================================
//  ELECCIÓN DEL SISTEMA AL INICIAR SESIÓN
//  La persona escoge a qué sistema ingresa: SG-SST, Recursos Humanos
//  o PESV. Solo se muestran los que el administrador habilitó.
// =====================================================================
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowRight, LogOut } from "lucide-react";
import { useAuth, empresaBloqueada } from "@/lib/auth";
import { db } from "@/lib/db";
import { MODULOS } from "@/lib/modules";
import { useMarca } from "@/lib/marca";
import { Tile } from "@/components/app/ui";
import { LogoEmpresa } from "@/components/app/Shell";

export default function SelectorSistema() {
  const { usuario, esSuper, empresa, empresaId, elegirEmpresa, puedeVer, elegirSistema, logout } = useAuth();
  const marca = useMarca();
  const nav = useNavigate();
  const empresas = useLiveQuery(() => (esSuper ? db.empresas.orderBy("nombre").toArray() : []), [esSuper], []);
  const sistemas = MODULOS.filter((m) => puedeVer(m.clave));

  // Si la empresa tiene un solo sistema habilitado, entra directo
  useEffect(() => {
    if (!esSuper && sistemas.length === 1) { elegirSistema(sistemas[0].clave); nav(`/m/${sistemas[0].clave}`, { replace: true }); }
  }, [esSuper, sistemas.length]); // eslint-disable-line react-hooks/exhaustive-deps

  function entrar(clave) {
    elegirSistema(clave);
    nav(`/m/${clave}`, { replace: true });
  }

  const hora = new Date().getHours();
  const saludo = hora < 12 ? "Buenos días" : hora < 19 ? "Buenas tardes" : "Buenas noches";

  return (
    <div className="selector-fondo">
      <header className="selector-cab">
        <img src={marca.logo} alt={marca.nombre} className="selector-marca" />
        <div className="selector-usuario">
          <span className="usuario-ini">{(usuario?.nombre || "?").split(" ").map((x) => x[0]).slice(0, 2).join("").toUpperCase()}</span>
          <span className="selector-nombre">{usuario?.nombre}</span>
          <button className="selector-salir" onClick={logout} aria-label="Cerrar sesión" title="Cerrar sesión"><LogOut size={18} /></button>
        </div>
      </header>

      <main className="selector-centro">
        <div className="selector-empresa">
          <LogoEmpresa empresa={empresa} size={64} />
          <div>
            <div className="selector-empresa-nombre">{empresa?.nombre || "Elija una empresa"}</div>
            {empresa?.nit && <div className="selector-empresa-nit">NIT {empresa.nit}</div>}
          </div>
        </div>
        {esSuper && (
          <select className="select selector-select" value={empresaId || ""} onChange={(e) => elegirEmpresa(e.target.value || null)} aria-label="Empresa">
            <option value="">— Elegir empresa —</option>
            {empresas.map((e) => <option key={e.id} value={e.id}>{e.nombre}{empresaBloqueada(e) ? " (suspendida)" : ""}</option>)}
          </select>
        )}

        <h1 className="selector-titulo">{saludo}, {(usuario?.nombre || "").split(" ")[0]}</h1>
        <p className="selector-sub">¿A qué sistema desea ingresar?</p>

        {sistemas.length === 0 ? (
          <div className="banner naranja">Su empresa aún no tiene sistemas habilitados. Comuníquese con {marca.nombre}.</div>
        ) : (
          <div className="selector-grilla">
            {sistemas.map((m) => {
              const subs = m.submodulos.filter((s) => puedeVer(m.clave, s.clave));
              return (
                <button key={m.clave} className="selector-tarjeta" style={{ "--color-mod": m.color }} onClick={() => entrar(m.clave)}>
                  <Tile icono={m.icono} color={m.color} grande />
                  <div className="selector-mod-nombre">{m.clave === "rrhh" ? "Recursos Humanos" : m.nombre}</div>
                  <div className="selector-mod-desc">{m.nombreLargo}</div>
                  <div className="selector-mod-norma">{m.norma}</div>
                  <ul className="selector-mod-subs">
                    {subs.length === 0 && <li className="muted">Módulos en preparación</li>}
                    {subs.slice(0, 4).map((s) => <li key={s.clave}>{s.nombre}</li>)}
                    {subs.length > 4 && <li>y {subs.length - 4} más…</li>}
                  </ul>
                  <span className="selector-ingresar">Ingresar <ArrowRight size={18} /></span>
                </button>
              );
            })}
          </div>
        )}
      </main>
      <footer className="selector-pie">© {new Date().getFullYear()} {marca.nombre} · Datos protegidos (Ley 1581/2012)</footer>
    </div>
  );
}
