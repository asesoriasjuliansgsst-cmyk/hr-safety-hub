import { lazy, Suspense, useEffect, useState } from "react";
import { RefreshCw, Wrench, LogOut } from "lucide-react";
import { modoNube, ultimoErrorNube, repararEquipo, diagnosticarNube } from "@/lib/nube";
import { HashRouter, Routes, Route, Navigate, useParams, useLocation } from "react-router-dom";
import { sistemaDe, subVisible } from "@/lib/modules";
import { AuthProvider, useAuth, empresaBloqueada } from "@/lib/auth";
import { ToastProvider, DialogoProvider } from "@/components/app/ui";
import Shell from "@/components/app/Shell";
import { ConfiguracionInicial, Login, Suspendida, SinAcceso, EmpresaNoDisponible } from "@/pages/Acceso";
import SelectorSistema from "@/pages/SelectorSistema";

// Las pantallas se descargan por partes: la app abre rápido y el resto
// se trae por detrás apenas el usuario entra (queda guardado para usar sin internet).
const CARGADORES = {
  paneles: () => import("@/pages/Paneles"),
  trabajadores: () => import("@/pages/Trabajadores"),
  modulos: () => import("@/pages/Modulos"),
  analisis: () => import("@/pages/InformeAnalisis"),
  informes: () => import("@/pages/Informes"),
  admin: () => import("@/pages/Admin"),
  ajustes: () => import("@/pages/Ajustes"),
  usuarios: () => import("@/pages/Usuarios"),
};
const perezoso = (archivo, nombre = "default") => lazy(() => CARGADORES[archivo]().then((m) => ({ default: m[nombre] })));
const precargarTodo = () => Object.values(CARGADORES).forEach((f) => f().catch(() => {}));
const EstadoGeneral = perezoso("paneles", "EstadoGeneral");
const Historial = perezoso("paneles", "Historial");
const Indicadores = perezoso("paneles", "Indicadores");
const PerfilSociodemografico = perezoso("paneles", "PerfilSociodemografico");
const Cumpleanos = perezoso("paneles", "Cumpleanos");
const Trabajadores = perezoso("trabajadores");
const TrabajadorDetalle = perezoso("trabajadores", "TrabajadorDetalle");
const ListaModulos = perezoso("modulos", "ListaModulos");
const Submodulo = perezoso("modulos", "Submodulo");
const InformeAnalisis = perezoso("analisis");
const Informes = perezoso("informes");
const InformeModulo = perezoso("informes", "InformeModulo");
const InformeTrabajador = perezoso("informes", "InformeTrabajador");
const InformeAreas = perezoso("informes", "InformeAreas");
const InformeGeneral = perezoso("informes", "InformeGeneral");
const Empresas = perezoso("admin");
const EmpresaDetalle = perezoso("admin", "EmpresaDetalle");
const Ajustes = perezoso("ajustes");
const Usuarios = perezoso("usuarios");

// Mientras llega una pantalla (solo la primera vez) se ve un círculo pequeño
const CargaPantalla = () => <div className="carga-pantalla" role="status" aria-label="Cargando"><span className="spinner" /></div>;
import { CargandoMarca, PantallaSaludo } from "@/components/app/ui";

// Fuerza a recrear la pantalla cuando cambia el parámetro de la ruta
const ConClave = ({ C, p }) => {
  const params = useParams();
  const loc = useLocation();
  // Enlaces viejos de SG-SST o Recursos Humanos llevan al sistema integrado (los módulos repetidos, al que los reúne)
  const sis = params.mod && sistemaDe(params.mod);
  if (sis && sis.clave !== params.mod) {
    const partes = loc.pathname.split("/");
    partes[2] = sis.clave;
    if (params.sub) partes[3] = subVisible(params.sub);
    return <Navigate to={partes.join("/") + loc.search} replace />;
  }
  return <C key={params[p]} />;
};

// Pantalla de carga: si tarda demasiado o la nube responde con error, explica qué pasa
// y ofrece reintentar, reparar los datos de este equipo o cerrar sesión.
function CargaDatos() {
  const { pasos, usuario, esSuper, empresa } = useAuth();
  const [segundos, setSegundos] = useState(0);
  const [error, setError] = useState(() => ultimoErrorNube);
  const [reparando, setReparando] = useState(false);
  useEffect(() => {
    const t = setInterval(() => setSegundos((s) => s + 1), 1000);
    const f = (e) => setError(e.detail);
    window.addEventListener("nube-error-carga", f);
    return () => { clearInterval(t); window.removeEventListener("nube-error-carga", f); };
  }, []);
  const lento = segundos >= 10;
  // Cuando ya tardó, se prueba la conexión con la nube para explicar la causa
  useEffect(() => {
    if (!lento || error || !modoNube) return;
    let vivo = true;
    diagnosticarNube().then((m) => { if (vivo && m) setError(m); });
    return () => { vivo = false; };
  }, [lento, error]);
  const sinInternet = typeof navigator !== "undefined" && navigator.onLine === false;
  const mostrar = lento || !!error || sinInternet;
  const reparar = (cerrar) => { setReparando(true); repararEquipo(cerrar); };

  // Pasos del ingreso: si algo se queda pegado, se ve exactamente dónde
  const lista = modoNube && pasos ? [
    { t: "Conexión a internet", ok: !sinInternet },
    { t: "Sesión guardada en el equipo", ok: pasos.sesion },
    ...(pasos.conSesion ? [
      { t: "Perfil del usuario", ok: pasos.perfil },
      { t: "Datos de la nube", ok: pasos.datos },
      ...(usuario && !esSuper ? [{ t: "Empresa", ok: !!empresa }] : []),
    ] : []),
  ] : [];
  const actual = lista.findIndex((x) => !x.ok);

  return (
    <CargandoMarca texto={reparando ? "Reparando…" : "Cargando datos…"}>
      {segundos >= 3 && !reparando && lista.length > 0 && (
        <ul className="carga-pasos">
          {lista.map((x, i) => (
            <li key={x.t} className={x.ok ? "ok" : i === actual ? "actual" : ""}>
              <span>{x.ok ? "✓" : i === actual ? "…" : "·"}</span>{x.t}
            </li>
          ))}
          <li className="muted" style={{ fontSize: 12 }}>{segundos} s</li>
        </ul>
      )}
      {mostrar && !reparando && (
        <div className="carga-ayuda">
          <b>{error || sinInternet ? "No se pudieron cargar los datos" : "La carga está tardando más de lo normal"}</b>
          <p>{sinInternet ? "Este equipo no tiene conexión a internet. Conéctese y toque «Reintentar»." : error || "Puede ser una conexión lenta. Espere un momento o pruebe las opciones de abajo."}</p>
          <div className="carga-botones">
            <button className="btn" onClick={() => location.reload()}><RefreshCw size={16} />Reintentar</button>
            <button className="btn gris" onClick={() => reparar(false)} title="Borra solo la copia guardada en este equipo y la vuelve a descargar de la nube"><Wrench size={16} />Reparar este equipo</button>
            {modoNube && <button className="btn gris" onClick={() => reparar(true)}><LogOut size={16} />Reparar y volver a ingresar</button>}
          </div>
          <p className="muted" style={{ fontSize: 12 }}>Ninguna opción borra información de la nube: solo la copia guardada en este navegador. «Reparar y volver a ingresar» también le pide de nuevo usuario y contraseña.</p>
        </div>
      )}
    </CargandoMarca>
  );
}

function Pantallas() {
  const { cargando, totalUsuarios, usuario, esSuper, empresa, empresaId, sinAcceso, sistema, puedeVer, empresaFaltante } = useAuth();
  // Con la sesión abierta, se traen por detrás todas las pantallas para que abran al instante
  useEffect(() => {
    if (!usuario) return;
    const id = (window.requestIdleCallback || ((f) => setTimeout(f, 300)))(precargarTodo);
    return () => (window.cancelIdleCallback || clearTimeout)(id);
  }, [usuario]);

  if (sinAcceso) return <SinAcceso />;
  if (cargando) return <CargaDatos />;
  if (totalUsuarios === 0) return <ConfiguracionInicial />;
  if (!usuario) return <Login />;
  if (empresaFaltante) return <EmpresaNoDisponible />;
  if (!esSuper && empresaBloqueada(empresa)) return <Suspendida />;
  // Al iniciar sesión se elige el sistema: SG-SST, Recursos Humanos o PESV
  if (!sistema || !puedeVer(sistema)) return <SelectorSistema />;

  return (
    <Shell>
      <Suspense fallback={<CargaPantalla />}>
      <Routes key={empresaId || "sin"}>
        <Route path="/" element={<Navigate to={`/m/${sistema}`} replace />} />
        <Route path="/trabajadores" element={<Trabajadores />} />
        <Route path="/trabajadores/:id" element={<ConClave C={TrabajadorDetalle} p="id" />} />
        <Route path="/modulos" element={<ListaModulos />} />
        <Route path="/m/:mod" element={<ConClave C={EstadoGeneral} p="mod" />} />
        <Route path="/m/:mod/p/historial" element={<ConClave C={Historial} p="mod" />} />
        <Route path="/m/:mod/p/indicadores" element={<ConClave C={Indicadores} p="mod" />} />
        <Route path="/m/:mod/p/perfil" element={<ConClave C={PerfilSociodemografico} p="mod" />} />
        <Route path="/m/:mod/p/cumpleanos" element={<ConClave C={Cumpleanos} p="mod" />} />
        <Route path="/m/:mod/:sub" element={<ConClave C={Submodulo} p="sub" />} />
        <Route path="/informes" element={<Informes />} />
        <Route path="/informes/modulo" element={<InformeModulo />} />
        <Route path="/informes/trabajador" element={<InformeTrabajador />} />
        <Route path="/informes/trabajador/:id" element={<ConClave C={InformeTrabajador} p="id" />} />
        <Route path="/informes/areas" element={<InformeAreas />} />
        <Route path="/informes/general" element={<InformeGeneral />} />
        <Route path="/informes/analisis" element={<InformeAnalisis />} />
        <Route path="/admin/empresas" element={<Empresas />} />
        <Route path="/admin/empresas/:id" element={<ConClave C={EmpresaDetalle} p="id" />} />
        <Route path="/admin/usuarios" element={<Usuarios />} />
        <Route path="/ajustes" element={<Ajustes />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </Suspense>
    </Shell>
  );
}

// Muestra la bienvenida o la despedida encima de la pantalla actual
function Rutas() {
  const { cargando, saludo, cerrarSaludo } = useAuth();
  return (<>
    <Pantallas />
    {saludo && !cargando && <PantallaSaludo key={saludo.tipo + saludo.frase} saludo={saludo} onCerrar={cerrarSaludo} />}
  </>);
}

export default function App() {
  return (
    <HashRouter>
      <ToastProvider>
        <DialogoProvider>
          <AuthProvider>
            <Rutas />
          </AuthProvider>
        </DialogoProvider>
      </ToastProvider>
    </HashRouter>
  );
}
