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

function Pantallas() {
  const { cargando, totalUsuarios, usuario, esSuper, empresa, empresaId, sinAcceso, sistema, puedeVer } = useAuth();

  if (sinAcceso) return <SinAcceso />;
  if (cargando) return <CargandoMarca texto="Cargando datos…" />;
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
