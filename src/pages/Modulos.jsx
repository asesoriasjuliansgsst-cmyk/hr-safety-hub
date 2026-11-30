import { useMemo, useState } from "react";
import { Link, useParams, Navigate } from "react-router-dom";
import { Plus, ChevronLeft } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { MODULOS, getModulo, getSubmodulo } from "@/lib/modules";
import { columnasDe, valorCampo, mapasDe, filasExcel } from "@/lib/registros";
import { enPeriodo, normalizar, nombreTrabajador, exportarExcel, MESES } from "@/lib/util";
import { Tile, Chevron, Buscador, Vacio, FiltroPeriodo, useTrabajadores, useVehiculos, useAreas } from "@/components/app/ui";
import RegistroForm from "@/components/app/RegistroForm";
import Ausentismo from "./Ausentismo";
import { SinEmpresa, useRegistrosEmpresa } from "./Inicio";
import { FileSpreadsheet } from "lucide-react";

// Lista de sistemas (vista móvil)
export function ListaModulos() {
  const { puedeVer } = useAuth();
  return (
    <>
      <h1 className="titulo-grande">Módulos</h1>
      <p className="subtitulo">Sistemas habilitados para su empresa</p>
      <div className="lista">
        {MODULOS.filter((m) => puedeVer(m.clave)).map((m) => (
          <Link key={m.clave} to={`/m/${m.clave}`} className="fila">
            <Tile icono={m.icono} color={m.color} />
            <div className="cuerpo"><div className="t1">{m.nombre}</div><div className="t2">{m.nombreLargo}</div></div>
            <Chevron />
          </Link>
        ))}
      </div>
    </>
  );
}

export function Modulo() {
  const { mod } = useParams();
  const { empresaId, puedeVer } = useAuth();
  const registros = useRegistrosEmpresa(empresaId);
  const m = getModulo(mod);
  if (!m || !puedeVer(mod)) return <Navigate to="/" replace />;
  if (!empresaId) return <SinEmpresa />;
  const anio = new Date().getFullYear();

  return (
    <>
      <div className="fila-flex" style={{ marginBottom: 6 }}><Tile icono={m.icono} color={m.color} grande /></div>
      <h1 className="titulo-grande">{m.nombre}</h1>
      <p className="subtitulo">{m.nombreLargo}<br /><span style={{ fontSize: 13 }}>{m.norma}</span></p>
      <div className="lista">
        {m.submodulos.filter((s) => puedeVer(mod, s.clave)).map((s) => {
          const regs = registros.filter((r) => r.tipo === s.clave);
          return (
            <Link key={s.clave} to={`/m/${mod}/${s.clave}`} className="fila">
              <Tile icono={s.icono} color={s.color} />
              <div className="cuerpo"><div className="t1">{s.nombre}</div><div className="t2">{regs.filter((r) => enPeriodo(r.fecha, anio)).length} en {anio}</div></div>
              <span className="valor">{regs.length}</span>
              <Chevron />
            </Link>
          );
        })}
      </div>
      <div style={{ marginTop: 16 }}><Link className="btn gris" to={`/informes/modulo?m=${mod}`}>Ver informe de {m.nombre}</Link></div>
    </>
  );
}

export function Submodulo() {
  const { mod, sub } = useParams();
  const { empresaId, puedeVer, puedeEditar } = useAuth();
  const registros = useRegistrosEmpresa(empresaId);
  const trabajadores = useTrabajadores(empresaId);
  const vehiculos = useVehiculos(empresaId);
  const areas = useAreas(empresaId);
  const mapas = useMemo(() => mapasDe(trabajadores, vehiculos), [trabajadores, vehiculos]);
  const [anio, setAnio] = useState(new Date().getFullYear());
  const [mes, setMes] = useState(0);
  const [area, setArea] = useState("");
  const [q, setQ] = useState("");
  const [form, setForm] = useState(null);
  const m = getModulo(mod);
  const s = getSubmodulo(mod, sub);

  const lista = useMemo(() => {
    if (!s) return [];
    const n = normalizar(q);
    const todoPeriodo = s.clave === "vehiculos"; // los vehículos no se filtran por fecha
    return registros
      .filter((r) => r.tipo === s.clave)
      .filter((r) => todoPeriodo || enPeriodo(r.fecha, anio, mes))
      .filter((r) => !area || r.area === area)
      .filter((r) => !n || normalizar(nombreTrabajador(mapas.trabajadores.get(r.trabajadorId)) + " " + (mapas.trabajadores.get(r.trabajadorId)?.documento || "") + " " + Object.values(r.datos || {}).join(" ")).includes(n))
      .sort((a, b) => (b.fecha || "").localeCompare(a.fecha || ""));
  }, [registros, s, anio, mes, area, q, mapas]);

  if (!m || !s || !puedeVer(mod, sub)) return <Navigate to="/" replace />;
  // Submódulos con pantalla propia
  if (s.pantalla === "ausencias") return <Ausentismo />;
  if (!empresaId) return <SinEmpresa />;
  const cols = columnasDe(s);

  return (
    <>
      <Link className="volver" to={`/m/${mod}`}><ChevronLeft size={20} />{m.nombre}</Link>
      <div className="cabecera" style={{ marginTop: 8 }}>
        <div className="fila-flex"><Tile icono={s.icono} color={s.color} grande /><h1 className="titulo-grande" style={{ fontSize: 28 }}>{s.nombre}</h1></div>
        <div className="acciones">
          <button className="btn gris" onClick={() => exportarExcel(`${s.clave}_${anio}${mes ? "_" + MESES[mes - 1] : ""}`, [{ nombre: s.nombre, filas: filasExcel(s, lista, mapas) }])}><FileSpreadsheet size={16} />Excel</button>
          {puedeEditar && <button className="btn" onClick={() => setForm({})}><Plus size={18} />Nuevo</button>}
        </div>
      </div>

      {s.clave !== "vehiculos" && (
        <FiltroPeriodo anio={anio} mes={mes} onAnio={setAnio} onMes={setMes}>
          <div className="campo"><label>Área</label>
            <select className="select" value={area} onChange={(e) => setArea(e.target.value)}><option value="">Todas</option>{areas.map((a) => <option key={a}>{a}</option>)}</select>
          </div>
        </FiltroPeriodo>
      )}
      <div style={{ marginBottom: 14 }}><Buscador valor={q} onChange={setQ} placeholder="Buscar por trabajador, documento o texto" /></div>

      {lista.length === 0 ? <div className="lista"><Vacio texto="No hay registros para este periodo." /></div> : (
        <div className="tabla-wrap">
          <table className="tabla">
            <thead><tr>{cols.map((c) => <th key={c.clave} className={c.tipo === "numero" ? "num" : ""}>{c.etiqueta}</th>)}</tr></thead>
            <tbody>
              {lista.map((r) => (
                <tr key={r.id} className="clic" onClick={() => setForm({ registro: r })}>
                  {cols.map((c) => <td key={c.clave} className={c.tipo === "numero" ? "num" : ""}>{valorCampo(c, r, mapas)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="muted" style={{ fontSize: 13 }}>{lista.length} registros. Toque una fila para ver o editar.</p>
      {form && <RegistroForm modulo={mod} sub={s} registro={form.registro} onCerrar={() => setForm(null)} />}
    </>
  );
}
