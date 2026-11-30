import { useEffect, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Download, Upload, ImagePlus, Smartphone, KeyRound, ShieldCheck, Cloud, HardDrive } from "lucide-react";
import { modoNube } from "@/lib/nube";
import { useMarca, NOMBRE_SISTEMA } from "@/lib/marca";
import { useAuth } from "@/lib/auth";
import { exportarTodo, importarTodo, getConfig, setConfig } from "@/lib/db";
import { descargar, hoyISO, leerImagen } from "@/lib/util";
import { Segmentado, Tile, useAviso, useDialogo } from "@/components/app/ui";
import { CambiarClave } from "./Admin";

const leerTema = () => { try { return localStorage.getItem("tema") || "auto"; } catch { return "auto"; } };
export function aplicarTema(t) {
  if (t === "auto") document.documentElement.removeAttribute("data-theme");
  else document.documentElement.setAttribute("data-theme", t);
}

let eventoInstalar = null;
if (typeof window !== "undefined") window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); eventoInstalar = e; });

export default function Ajustes() {
  const { usuario, esSuper, empresaId, empresa } = useAuth();
  const avisar = useAviso();
  const dialogo = useDialogo();
  const marca = useLiveQuery(() => getConfig("marca", { nombre: NOMBRE_SISTEMA }), [], null);
  const marcaVista = useMarca();
  const [tema, setTema] = useState(leerTema);
  const [clave, setClave] = useState(false);
  const [persistente, setPersistente] = useState(null);

  useEffect(() => { navigator.storage?.persisted?.().then(setPersistente).catch(() => {}); }, []);

  function cambiarTema(t) {
    setTema(t);
    try { localStorage.setItem("tema", t); } catch { /* sin almacenamiento */ }
    aplicarTema(t);
  }

  async function exportar(soloEmpresa) {
    const json = await exportarTodo(soloEmpresa ? empresaId : null);
    const nombre = soloEmpresa ? (empresa?.nombre || "empresa").replace(/\W+/g, "_") : "completa";
    descargar(`copia_${nombre}_${hoyISO()}.json`, JSON.stringify(json));
    avisar("Copia descargada");
  }

  async function importar(e) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (!(await dialogo.confirmar({ titulo: "¿Importar esta copia?", mensaje: "Se agregarán los datos del archivo. Si hay registros iguales, se reemplazarán por los del archivo.", boton: "Importar" }))) return;
    try {
      const json = JSON.parse(await f.text());
      // En la nube los usuarios se crean con su propia cuenta segura: no se importan
      if (modoNube && json?.datos) json.datos.usuarios = [];
      await importarTodo(json);
      avisar("Datos restaurados");
    } catch (err) {
      dialogo.informar({ titulo: "No se pudo importar", mensaje: err.message || "El archivo no es válido." });
    }
  }

  async function instalar() {
    if (eventoInstalar) { eventoInstalar.prompt(); eventoInstalar = null; }
    else dialogo.informar({ titulo: "Instalar la app", mensaje: "iPhone / iPad: en Safari toque Compartir (cuadro con flecha) y elija «Agregar a inicio».\n\nAndroid o computador: abra el menú del navegador (⋮) y elija «Instalar aplicación».", boton: "Entendido" });
  }

  return (
    <>
      <h1 className="titulo-grande">Ajustes</h1>
      <p className="subtitulo">{usuario?.nombre} · {usuario?.usuario}</p>

      <div className="h-seccion">Cuenta</div>
      <div className="lista">
        <button className="fila" onClick={() => setClave(true)}><Tile color="#8E8E93"><KeyRound size={16} /></Tile><div className="cuerpo">Cambiar mi contraseña</div></button>
        <button className="fila" onClick={instalar}><Tile color="#007AFF"><Smartphone size={16} /></Tile><div className="cuerpo"><div className="t1">Instalar la app en este dispositivo</div><div className="t2">Funciona sin internet una vez instalada</div></div></button>
      </div>

      <div className="h-seccion">Apariencia</div>
      <div className="lista sin-icono"><div className="fila"><div className="cuerpo">Tema</div>
        <Segmentado valor={tema} onChange={cambiarTema} opciones={[{ valor: "auto", etiqueta: "Automático" }, { valor: "light", etiqueta: "Claro" }, { valor: "dark", etiqueta: "Oscuro" }]} />
      </div></div>

      {esSuper && marca && (
        <>
          <div className="h-seccion">Marca del sistema (ingreso, menú e informes)</div>
          <div className="lista sin-icono">
            <div className="fila"><div className="cuerpo">Nombre</div><input className="input" style={{ maxWidth: 260 }} defaultValue={marca.nombre} onBlur={(e) => setConfig("marca", { ...marca, nombre: e.target.value })} /></div>
            <div className="fila"><div className="cuerpo">Logo</div>
              <img src={marcaVista.logo} alt="" style={{ height: 40, background: "#0e1a2b", padding: 4, borderRadius: 8 }} />
              {marca.logo && <button className="btn texto peq" onClick={() => setConfig("marca", { ...marca, logo: null })}>Usar logo AVANZA PROSST</button>}
              <label className="btn gris peq"><ImagePlus size={15} />Cambiar<input type="file" accept="image/*" hidden onChange={async (e) => e.target.files[0] && setConfig("marca", { ...marca, logo: await leerImagen(e.target.files[0]) })} /></label>
            </div>
          </div>
        </>
      )}

      <div className="h-seccion">Almacenamiento</div>
      {modoNube
        ? <div className="banner azul"><Cloud size={18} />Sus datos se guardan en Google Cloud (Firebase) y se sincronizan entre todos sus dispositivos. Sin internet puede seguir trabajando: los cambios se suben al volver la conexión.</div>
        : <div className="banner naranja"><HardDrive size={18} />Sus datos se guardan solo en este dispositivo. Descargue una copia con frecuencia, o active Google Cloud para tenerlos en todos sus equipos.</div>}

      <div className="h-seccion">Copias de seguridad</div>
      {!modoNube && <div className="banner azul"><ShieldCheck size={18} />Descargue una copia con frecuencia (por ejemplo cada semana) y guárdela en Drive o en su correo.</div>}
      <div className="lista">
        {empresaId && <button className="fila" onClick={() => exportar(true)}><Tile color="#34C759"><Download size={16} /></Tile><div className="cuerpo"><div className="t1">Descargar copia de {empresa?.nombre}</div><div className="t2">Solo los datos de esta empresa</div></div></button>}
        {esSuper && <button className="fila" onClick={() => exportar(false)}><Tile color="#34C759"><Download size={16} /></Tile><div className="cuerpo"><div className="t1">Descargar copia completa</div><div className="t2">Todas las empresas, usuarios y registros</div></div></button>}
        {esSuper && <label className="fila" style={{ cursor: "pointer" }}><Tile color="#FF9500"><Upload size={16} /></Tile><div className="cuerpo"><div className="t1">{modoNube ? "Subir una copia a la nube" : "Restaurar / importar copia"}</div><div className="t2">{modoNube ? "Pase a Google Cloud los datos que tenía en un dispositivo" : "Pasar datos desde otro dispositivo"}</div></div><input type="file" accept="application/json,.json" hidden onChange={importar} /></label>}
      </div>
      {persistente === false && <p className="muted" style={{ fontSize: 13 }}>Consejo: instale la app para que el navegador no borre los datos cuando falte espacio.</p>}

      <p className="muted" style={{ fontSize: 12, textAlign: "center", marginTop: 30 }}>SG-SST Hub · versión 2.0 · {modoNube ? "Google Cloud" : "modo local"} · funciona sin internet</p>
      {clave && <CambiarClave usuario={usuario} onCerrar={() => setClave(false)} />}
    </>
  );
}
