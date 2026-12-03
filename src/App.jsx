import { useEffect, useState } from "react";
import { RefreshCw, Wrench, LogOut } from "lucide-react";
import { modoNube, ultimoErrorNube, repararEquipo, diagnosticarNube } from "@/lib/nube";
import { HashRouter, Routes, Route, Navigate, useParams } from "react-router-dom";
import { AuthProvider, useAuth, empresaBloqueada } from "@/lib/auth";
import { ToastProvider, DialogoProvider } from "@/components/app/ui";
import Shell from "@/components/app/Shell";
import { ConfiguracionInicial, Login, Suspendida, SinAcceso } from "@/pages/Acceso";
import { EstadoGeneral, Historial, Indicadores, PerfilSociodemografico, Cumpleanos } from "@/pages/Paneles";
import Trabajadores, { TrabajadorDetalle } from "@/pages/Trabajadores";
import { ListaModulos, Submodulo } from "@/pages/Modulos";
import InformeAnalisis from "@/pages/InformeAnalisis";
import Informes, { InformeModulo, InformeTrabajador, InformeAreas, InformeGeneral } from "@/pages/Informes";
import Empresas, { EmpresaDetalle } from "@/pages/Admin";
import Ajustes from "@/pages/Ajustes";
import Usuarios from "@/pages/Usuarios";
import SelectorSistema from "@/pages/SelectorSistema";
import { CargandoMarca, PantallaSaludo } from "@/components/app/ui";

// Fuerza a recrear la pantalla cuando cambia el parámetro de la ruta
const ConClave = ({ C, p }) => { const params = useParams(); return <C key={params[p]} />; };

// Pantalla de carga: si tarda demasiado o la nube responde con error, explica qué pasa
// y ofrece reintentar, reparar los datos de este equipo o cerrar sesión.
function CargaDatos() {
  const { logout } = useAuth();
  const [lento, setLento] = useState(false);
  const [error, setError] = useState(() => ultimoErrorNube);
  const [reparando, setReparando] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setLento(true), 15000);
    const f = (e) => setError(e.detail);
    window.addEventListener("nube-error-carga", f);
    return () => { clearTimeout(t); window.removeEventListener("nube-error-carga", f); };
  }, []);
  // Cuando ya tardó, se prueba la conexión con la nube para explicar la causa
  useEffect(() => {
    if (!lento || error || !modoNube) return;
    let vivo = true;
    diagnosticarNube().then((m) => { if (vivo && m) setError(m); });
    return () => { vivo = false; };
  }, [lento, error]);
  const sinInternet = typeof navigator !== "undefined" && navigator.onLine === false;
  const mostrar = lento || !!error || sinInternet;
  return (
    <CargandoMarca texto={reparando ? "Reparando…" : "Cargando datos…"}>
      {mostrar && !reparando && (
        <div className="carga-ayuda">
          <b>{error || sinInternet ? "No se pudieron cargar los datos" : "La carga está tardando más de lo normal"}</b>
          <p>{sinInternet ? "Este equipo no tiene conexión a internet. Conéctese y toque «Reintentar»." : error || "Puede ser una conexión lenta. Espere un momento o pruebe las opciones de abajo."}</p>
          <div className="carga-botones">
            <button className="btn" onClick={() => location.reload()}><RefreshCw size={16} />Reintentar</button>
            <button className="btn gris" onClick={() => { setReparando(true); repararEquipo(); }} title="Borra solo la copia guardada en este equipo y la vuelve a descargar de la nube"><Wrench size={16} />Reparar este equipo</button>
            {modoNube && <button className="btn gris" onClick={logout}><LogOut size={16} />Cerrar sesión</button>}
          </div>
          <p className="muted" style={{ fontSize: 12 }}>«Reparar este equipo» no borra información de la nube: solo la copia local de este navegador.</p>
        </div>
      )}
    </CargandoMarca>
  );
}

function Pantallas() {
  const { cargando, totalUsuarios, usuario, esSuper, empresa, empresaId, sinAcceso, sistema, puedeVer } = useAuth();

  if (sinAcceso) return <SinAcceso />;
  if (cargando) return <CargaDatos />;
  if (totalUsuarios === 0) return <ConfiguracionInicial />;
  if (!usuario) return <Login />;
  if (!esSuper && empresaBloqueada(empresa)) return <Suspendida />;
  // Al iniciar sesión se elige el sistema: SG-SST, Recursos Humanos o PESV
  if (!sistema || !puedeVer(sistema)) return <SelectorSistema />;

  return (
    <Shell>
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
