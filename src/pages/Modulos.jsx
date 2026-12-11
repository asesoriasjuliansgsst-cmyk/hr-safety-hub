import { useMemo, useState } from "react";
import { Link, useParams, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { Plus, ChevronLeft, UserRound, X, FileChartColumn as IcoGeneral } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { SISTEMAS, getModulo, getSubmodulo, tiposDe, vistaRegistro, enSistema, destinoRegistro } from "@/lib/modules";
import { columnasDe, valorCampo, mapasDe, filasExcel, trabajadoresEnMes } from "@/lib/registros";
import { enPeriodo, normalizar, nombreTrabajador, exportarExcel, MESES, fmtNum } from "@/lib/util";
import { Tile, Chevron, Buscador, Vacio, FiltroPeriodo, ModTile, Icono, Segmentado, Hoja, SelectorTrabajador, TipoPill, TiempoAusente, useTrabajadores, useVehiculos, useAreas } from "@/components/app/ui";
import RegistroForm from "@/components/app/RegistroForm";
import { SinEmpresa, useRegistrosEmpresa } from "./Inicio";
import { TablaSinAusentismo, filasSinAusentismo } from "./InformeAnalisis";
import { FileSpreadsheet, FileChartColumn } from "lucide-react";

// Lista de sistemas (vista móvil)
export function ListaModulos() {
  const { puedeVer } = useAuth();
  return (
    <>
      <h1 className="titulo-grande">Módulos</h1>
      <p className="subtitulo">Sistemas habilitados para su empresa</p>
      <div className="mod-grilla">
        {SISTEMAS.filter((m) => puedeVer(m.clave)).map((m) => (
          <ModTile key={m.clave} to={`/m/${m.clave}`} icono={m.icono} color={m.color} titulo={m.nombre} desc={m.nombreLargo} />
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
      <div className="mod-hero" style={{ "--c": m.color }}>
        <span className="mod-tile-icono" style={{ "--c": m.color }}><Icono nombre={m.icono} size={38} strokeWidth={2.1} /></span>
        <div style={{ position: "relative", zIndex: 1 }}>
          <h1>{m.nombre}</h1>
          <p>{m.nombreLargo}<br /><span style={{ fontSize: 12.5, opacity: .8 }}>{m.norma}</span></p>
        </div>
      </div>
      {m.submodulos.length === 0 && (
        <div className="tarjeta vacio-sistema">
          <span className="mod-tile-icono" style={{ "--c": m.color }}><Icono nombre={m.icono} size={30} /></span>
          <div><b>Este sistema aún no tiene módulos</b><div className="muted">Los módulos de {m.nombre} se agregarán próximamente.</div></div>
        </div>
      )}
      <div className="mod-grilla">
        {m.submodulos.filter((s) => puedeVer(mod, s.clave)).map((s) => {
          const regs = registros.filter((r) => enSistema(r, mod) && tiposDe(s).includes(r.tipo));
          return (
            <ModTile key={s.clave} to={`/m/${mod}/${s.clave}`} icono={s.icono} color={s.color} titulo={s.nombre}
              dato={regs.filter((r) => enPeriodo(r.fecha, anio)).length} datoPie={`registros en ${anio}`} />
          );
        })}
        {m.submodulos.length > 0 && <ModTile to={`/informes/modulo?m=${mod}`} icono={<FileChartColumn size={30} />} color="#FF2D55" titulo={`Informe de ${m.nombre}`} desc="Indicadores, gráficas, PDF y Excel" />}
      </div>
    </>
  );
}

export function Submodulo() {
  const { mod, sub } = useParams();
  const { empresaId, puedeVer, puedeEditar, puedeInforme } = useAuth();
  const [informeInd, setInformeInd] = useState(false);
  const [informeGen, setInformeGen] = useState(false);
  const registros = useRegistrosEmpresa(empresaId);
  const trabajadores = useTrabajadores(empresaId);
  const vehiculos = useVehiculos(empresaId);
  const areas = useAreas(empresaId);
  const mapas = useMemo(() => mapasDe(trabajadores, vehiculos), [trabajadores, vehiculos]);
  // Al volver de un informe se recuperan los filtros que había (trabajador, mes y año)
  const [sp] = useSearchParams();
  const numParam = (k, d) => (sp.get(k) !== null && !isNaN(Number(sp.get(k))) ? Number(sp.get(k)) : d);
  const [anio, setAnio] = useState(() => numParam("anio", new Date().getFullYear()));
  const [mes, setMes] = useState(() => numParam("mes", 0));
  const [area, setArea] = useState("");
  const [q, setQ] = useState("");
  const [rev, setRev] = useState("");
  const [tFiltro, setTFiltro] = useState(() => sp.get("t") || ""); // trabajador elegido en Control de Ausentismo
  const nav = useNavigate();
  const [form, setForm] = useState(null);
  const [vista, setVista] = useState("registros");
  const m = getModulo(mod);
  const s = getSubmodulo(mod, sub);

  const lista = useMemo(() => {
    if (!s) return [];
    const n = normalizar(q);
    const todoPeriodo = s.clave === "vehiculos"; // los vehículos no se filtran por fecha
    return registros
      .filter((r) => tiposDe(s).includes(r.tipo) && enSistema(r, mod))
      .map((r) => vistaRegistro(s, r))
      .filter((r) => todoPeriodo || enPeriodo(r.fecha, anio, mes))
      .filter((r) => !area || r.area === area)
      .filter((r) => !tFiltro || r.trabajadorId === tFiltro)
      .filter((r) => !rev || (rev === "pendiente" ? !r.datos?.revisado : rev === "sin" ? r.datos?.revisado && r.datos?.revisionSinObs : r.datos?.revisado && !r.datos?.revisionSinObs))
      .filter((r) => !n || normalizar(nombreTrabajador(mapas.trabajadores.get(r.trabajadorId)) + " " + (mapas.trabajadores.get(r.trabajadorId)?.documento || "") + " " + Object.values(r.datos || {}).join(" ")).includes(n))
      .sort((a, b) => (b.fecha || "").localeCompare(a.fecha || ""));
  }, [registros, s, anio, mes, area, q, rev, mapas, tFiltro, mod]);

  // Control de ausentismo: trabajadores activos sin ninguna ausencia con los mismos filtros
  const esAusentismo = s?.clave === "ausencias" || s?.clave === "ausentismo";
  const sinAus = useMemo(() => {
    if (!esAusentismo) return { lista: [], total: 0 };
    const meses = mes ? [mes] : Array.from({ length: 12 }, (_, i) => i + 1);
    const activos = trabajadores.filter((t) => (!area || t.area === area) && meses.some((x) => trabajadoresEnMes([t], anio, x) > 0));
    const con = new Set(registros.filter((r) => tiposDe(s).includes(r.tipo) && enPeriodo(r.fecha, anio, mes)).map((r) => r.trabajadorId));
    return { lista: activos.filter((t) => !con.has(t.id)).sort((a, b) => nombreTrabajador(a).localeCompare(nombreTrabajador(b))), total: activos.length };
  }, [esAusentismo, trabajadores, registros, s, anio, mes, area]); // eslint-disable-line react-hooks/exhaustive-deps

  // Informe individual del trabajador filtrado, con el mes y año de la pantalla
  const abrirInforme = () => nav(`/informes/analisis?t=${encodeURIComponent(tFiltro)}&anio=${anio}&mes=${mes}&volver=${encodeURIComponent(`/m/${mod}/${sub}?t=${tFiltro}&anio=${anio}&mes=${mes}`)}`);

  if (!m || !s || !puedeVer(mod, sub)) return <Navigate to="/" replace />;
  if (!empresaId) return <SinEmpresa />;
  const cols = columnasDe(s);

  return (
    <>
      <Link className="volver" to={`/m/${mod}`}><ChevronLeft size={20} />{m.nombre}</Link>
      <div className="cabecera" style={{ marginTop: 8 }}>
        <div className="fila-flex"><Tile icono={s.icono} color={s.color} grande /><h1 className="titulo-grande" style={{ fontSize: 28 }}>{s.nombre}</h1></div>
        <div className="acciones">
          {esAusentismo && puedeInforme("general") && <button className="btn gris" onClick={() => setInformeGen(true)}><IcoGeneral size={16} />Generar informe general</button>}
          {esAusentismo && puedeInforme("general") && <button className="btn gris" onClick={() => (tFiltro ? abrirInforme() : setInformeInd(true))}><UserRound size={16} />Generar informe individual</button>}
          <button className="btn gris" onClick={() => exportarExcel(`${s.clave}_${anio}${mes ? "_" + MESES[mes - 1] : ""}`, [{ nombre: s.nombre, filas: filasExcel(s, lista, mapas) }])}><FileSpreadsheet size={16} />Excel</button>
          {puedeEditar && <button className="btn" onClick={() => setForm({})}><Plus size={18} />Nuevo</button>}
        </div>
      </div>

      {s.clave !== "vehiculos" && (
        <FiltroPeriodo anio={anio} mes={mes} onAnio={setAnio} onMes={setMes}>
          <div className="campo"><label>Área</label>
            <select className="select" value={area} onChange={(e) => setArea(e.target.value)}><option value="">Todas</option>{areas.map((a) => <option key={a}>{a}</option>)}</select>
          </div>
          {esAusentismo && (
            <div className="campo filtro-trab"><label>Trabajador</label>
              <div className="fila-flex" style={{ gap: 8, alignItems: "flex-start", flexWrap: "nowrap" }}>
                <div style={{ flex: 1, minWidth: 0 }}><SelectorTrabajador valor={tFiltro} onChange={(v) => { setTFiltro(v); if (v) setVista("registros"); }} trabajadores={area ? trabajadores.filter((t) => t.area === area) : trabajadores} /></div>
                {tFiltro && <button className="btn gris" onClick={() => setTFiltro("")} title="Ver todos los trabajadores"><X size={16} />Todos</button>}
              </div>
            </div>
          )}
          {s.campos.some((c) => c.formato === "revision") && (
            <div className="campo"><label>Revisión</label>
              <select className="select" value={rev} onChange={(e) => setRev(e.target.value)}>
                <option value="">Todas</option><option value="pendiente">Pendientes de revisar</option>
                <option value="con">Revisados con observaciones</option><option value="sin">Revisados sin observaciones</option>
              </select>
            </div>
          )}
        </FiltroPeriodo>
      )}
      <div style={{ marginBottom: 14 }}><Buscador valor={q} onChange={setQ} placeholder="Buscar por trabajador, documento o texto" /></div>

      {esAusentismo && tFiltro && (
        <div className="tarjeta ind-resumen">
          <div className="ind-quien">
            <b>{nombreTrabajador(mapas.trabajadores.get(tFiltro))}</b>
            <span className="muted">{[mapas.trabajadores.get(tFiltro)?.cargo, mapas.trabajadores.get(tFiltro)?.area].filter(Boolean).join(" · ")} · {mes ? `${MESES[mes - 1]} de ${anio}` : `Año ${anio}`}</span>
          </div>
          <div className="ind-cifras">
            <div><b>{lista.length}</b><span>eventos</span></div>
            <div><b>{fmtNum(lista.reduce((a, r) => a + (Number(r.datos?.dias) || 0), 0))}</b><span>días</span></div>
            <div><b>{fmtNum(lista.reduce((a, r) => a + (Number(r.datos?.horas) || 0), 0))}</b><span>horas</span></div>
          </div>
          {puedeInforme("general") && <button className="btn" onClick={abrirInforme}><UserRound size={16} />Generar informe individual</button>}
        </div>
      )}

      {esAusentismo && !tFiltro && (
        <div className="segmento-sa">
          <Segmentado valor={vista} onChange={setVista} opciones={[{ valor: "registros", etiqueta: `Ausencias (${lista.length})` }, { valor: "sin", etiqueta: `Sin ausentismo (${sinAus.lista.length})` }]} />
        </div>
      )}

      {vista === "sin" && esAusentismo && !tFiltro ? (
        <TablaSinAusentismo lista={sinAus.lista} total={sinAus.total} onExcel={() => exportarExcel(`sin_ausentismo_${anio}${mes ? "_" + MESES[mes - 1] : ""}`, [{ nombre: "Sin ausentismo", filas: filasSinAusentismo(sinAus.lista) }])} />
      ) : lista.length === 0 ? <div className="lista"><Vacio texto="No hay registros para este periodo." /></div> : (
        <div className="tabla-wrap">
          <table className="tabla">
            <thead><tr>{cols.map((c) => <th key={c.clave} className={c.tipo === "numero" ? "num" : ""}>{c.etiqueta}</th>)}</tr></thead>
            <tbody>
              {lista.map((r) => (
                <tr key={r.id} className="clic" onClick={() => setForm({ registro: registros.find((x) => x.id === r.id) || r })}>
                  {cols.map((c) => <td key={c.clave} className={c.tipo === "numero" ? "num" : ""}>{c.formato === "revision"
                    ? <span className={"pill " + (!r.datos?.revisado ? "naranja" : r.datos?.revisionSinObs ? "verde" : "azul")} title={r.datos?.revisionObs || ""}>{!r.datos?.revisado ? "Pendiente" : r.datos?.revisionSinObs ? "Sin observaciones" : "Con observaciones"}</span>
                    : c.colores ? <TipoPill tipo={r.datos?.[c.clave]} />
                    : c.detalleHorario ? <TiempoAusente datos={r.datos} />
                    : valorCampo(c, r, mapas)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!(vista === "sin" && esAusentismo && !tFiltro) && <p className="muted" style={{ fontSize: 13 }}>{lista.length} registros. Toque una fila para ver o editar.</p>}
      {form && <RegistroForm {...destinoRegistro(mod, s, form.registro, puedeVer)} registro={form.registro} onCerrar={() => setForm(null)} />}
      {informeGen && <InformeGeneralAusentismo areas={areas} anio={anio} mes={mes} area={area} volver={`/m/${mod}/${sub}?anio=${anio}&mes=${mes}`} onCerrar={() => setInformeGen(false)} />}
      {informeInd && <InformeIndividual trabajadores={trabajadores} anio={anio} mes={mes} volver={`/m/${mod}/${sub}`} onCerrar={() => setInformeInd(false)} />}
    </>
  );
}

// Ventana para elegir el periodo (y el área) del informe general de ausentismo
function InformeGeneralAusentismo({ areas, anio: a0, mes: m0, area: ar0, volver, onCerrar }) {
  const nav = useNavigate();
  const [anio, setAnio] = useState(a0);
  const [mes, setMes] = useState(m0);
  const [area, setArea] = useState(ar0 || "");
  const anios = Array.from({ length: 6 }, (_, i) => new Date().getFullYear() + 1 - i);
  function generar(e) {
    e.preventDefault();
    nav(`/informes/analisis?tipo=ausentismo&anio=${anio}&mes=${mes}${area ? `&area=${encodeURIComponent(area)}` : ""}&volver=${encodeURIComponent(volver)}`);
  }
  return (
    <Hoja titulo="Informe general" onCerrar={onCerrar}>
      <form onSubmit={generar} style={{ display: "grid", gap: 14 }}>
        <p className="muted" style={{ margin: 0 }}>Genera el informe de ausentismo de toda la empresa (o de un área) para el periodo elegido: índice de ausentismo, comparación con el periodo anterior, causas, trabajadores y áreas con más ausencias, trabajadores sin ausentismo, lectura y recomendaciones. Se puede imprimir, guardar en PDF o exportar a Excel.</p>
        <div className="form-grid">
          <div className="campo"><label htmlFor="ig-anio">Año</label>
            <select id="ig-anio" className="select" value={anio} onChange={(e) => setAnio(Number(e.target.value))}>{anios.map((x) => <option key={x} value={x}>{x}</option>)}</select>
          </div>
          <div className="campo"><label htmlFor="ig-mes">Mes</label>
            <select id="ig-mes" className="select" value={mes} onChange={(e) => setMes(Number(e.target.value))}><option value={0}>Todo el año</option>{MESES.map((x, i) => <option key={x} value={i + 1}>{x}</option>)}</select>
          </div>
          <div className="campo ancho"><label htmlFor="ig-area">Área (opcional)</label>
            <select id="ig-area" className="select" value={area} onChange={(e) => setArea(e.target.value)}><option value="">Todas las áreas</option>{areas.map((a) => <option key={a}>{a}</option>)}</select>
          </div>
        </div>
        <button className="btn bloque"><IcoGeneral size={18} />Generar informe general</button>
      </form>
    </Hoja>
  );
}

// Elegir trabajador y periodo para el informe individual de ausentismo
function InformeIndividual({ trabajadores, anio: a0, mes: m0, volver, onCerrar }) {
  const nav = useNavigate();
  const [tId, setTId] = useState("");
  const [anio, setAnio] = useState(a0);
  const [mes, setMes] = useState(m0);
  const [error, setError] = useState("");
  function generar(e) {
    e.preventDefault();
    if (!tId) return setError("Seleccione el trabajador.");
    nav(`/informes/analisis?t=${encodeURIComponent(tId)}&anio=${anio}&mes=${mes}&volver=${encodeURIComponent(volver)}`);
  }
  const anios = Array.from({ length: 6 }, (_, i) => new Date().getFullYear() + 1 - i);
  return (
    <Hoja titulo="Informe individual" onCerrar={onCerrar}>
      <form onSubmit={generar} style={{ display: "grid", gap: 14 }}>
        <p className="muted" style={{ margin: 0 }}>Genera el informe de ausentismo de un trabajador con indicadores, detalle de ausencias, lectura y recomendaciones. Se puede imprimir, guardar en PDF o exportar a Excel.</p>
        <div className="campo"><label>Trabajador *</label>
          <SelectorTrabajador valor={tId} onChange={(v) => { setTId(v); setError(""); }} trabajadores={trabajadores} requerido />
        </div>
        <div className="form-grid">
          <div className="campo"><label htmlFor="ii-anio">Año</label>
            <select id="ii-anio" className="select" value={anio} onChange={(e) => setAnio(Number(e.target.value))}>{anios.map((x) => <option key={x} value={x}>{x}</option>)}</select>
          </div>
          <div className="campo"><label htmlFor="ii-mes">Mes</label>
            <select id="ii-mes" className="select" value={mes} onChange={(e) => setMes(Number(e.target.value))}><option value={0}>Todo el año</option>{MESES.map((x, i) => <option key={x} value={i + 1}>{x}</option>)}</select>
          </div>
        </div>
        {error && <div className="error">{error}</div>}
        <button className="btn bloque"><UserRound size={18} />Generar informe</button>
      </form>
    </Hoja>
  );
}
