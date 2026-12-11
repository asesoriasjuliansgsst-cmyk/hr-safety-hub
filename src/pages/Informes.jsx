// =====================================================================
//  INFORMES
//  - Por módulo (filtros por mes, año y área)
//  - Ejecutivo por trabajador
//  - Por áreas
//  - General de trabajadores
//  Todos se pueden imprimir / guardar en PDF y exportar a Excel.
//  Solo muestran los módulos que la empresa tiene habilitados.
// =====================================================================
import { useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { ChevronLeft, BookOpenText, FileChartColumn, UserRound, Layers, Table2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getModulo, getSubmodulo, tiposDe, vistaRegistro, enSistema, subVisible } from "@/lib/modules";
import { columnasDe, valorCampo, mapasDe, filasExcel, indicadoresSST, subsVisibles, sumar, calcularAlertas } from "@/lib/registros";
import { enPeriodo, MESES, MESES_CORTOS, fmtNum, fmtFecha, nombreTrabajador, normalizar, exportarExcel, diasHasta } from "@/lib/util";
import { Tile, Chevron, Kpi, Vacio, FiltroPeriodo, BotonesInforme, EncabezadoInforme, Firmas, ModTile, Avatar, Buscador, Segmentado, useTrabajadores, useVehiculos, useAreas } from "@/components/app/ui";
import { SinEmpresa, useRegistrosEmpresa } from "./Inicio";

const textoPeriodo = (anio, mes) => (mes ? `${MESES[mes - 1]} de ${anio}` : `Año ${anio}`);
const numCols = (sub) => sub.campos.filter((c) => c.metrica);

function GraficaBarras({ datos, x, y, nombre }) {
  if (!datos.some((d) => d[y] > 0)) return <div className="muted" style={{ padding: 20, textAlign: "center" }}>Sin datos para graficar</div>;
  return (
    <div className="chart-box">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={datos} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--separador)" />
          <XAxis dataKey={x} tick={{ fill: "var(--texto-2)", fontSize: 12 }} axisLine={false} tickLine={false} interval={0} />
          <YAxis allowDecimals={false} tick={{ fill: "var(--texto-2)", fontSize: 12 }} axisLine={false} tickLine={false} />
          <Tooltip cursor={{ fill: "var(--relleno)" }} contentStyle={{ background: "var(--fondo-2)", border: "0.5px solid var(--separador)", borderRadius: 10, color: "var(--texto)" }} labelStyle={{ color: "var(--texto)", fontWeight: 600 }} formatter={(v) => [fmtNum(v), nombre]} />
          <Bar dataKey={y} name={nombre} fill="var(--azul)" radius={[4, 4, 0, 0]} maxBarSize={36} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function useBase() {
  const auth = useAuth();
  const registros = useRegistrosEmpresa(auth.empresaId);
  const trabajadores = useTrabajadores(auth.empresaId);
  const vehiculos = useVehiculos(auth.empresaId);
  const areas = useAreas(auth.empresaId);
  const mapas = useMemo(() => mapasDe(trabajadores, vehiculos), [trabajadores, vehiculos]);
  const modulos = useMemo(() => subsVisibles(auth.puedeVer).filter((m) => m.submodulos.length > 0), [auth.puedeVer]);
  return { ...auth, registros, trabajadores, vehiculos, areas, mapas, modulos };
}

// Sistema elegido al abrir el informe (acepta los nombres anteriores sgsst / rrhh)
function sistemaInicial(q, modulos) {
  const m = q && modulos.find((x) => x.clave === q || x.incluye?.includes(q));
  return m?.clave || modulos[0]?.clave || "sst";
}

// ---------- Menú de informes ----------
export default function Informes() {
  const { empresaId, puedeInforme } = useAuth();
  if (!empresaId) return <SinEmpresa />;
  const tipos = [
    { clave: "general", ruta: "/informes/analisis", nombre: "Informe general con análisis", desc: "Filtre por mes, año, área o trabajador. Incluye lectura del periodo y recomendaciones.", color: "#FF2D55", icono: <BookOpenText size={30} /> },
    { clave: "modulo", ruta: "/informes/modulo", nombre: "Informes por módulo", desc: "SST y Talento Humano y PESV, con filtros por mes, año y área. Incluye indicadores de la Res. 0312.", color: "#34C759", icono: <FileChartColumn size={30} /> },
    { clave: "trabajador", ruta: "/informes/trabajador", nombre: "Informe ejecutivo por trabajador", desc: "Resumen de una página con todo lo de un trabajador.", color: "#007AFF", icono: <UserRound size={30} /> },
    { clave: "areas", ruta: "/informes/areas", nombre: "Informe por áreas", desc: "Comparativo de indicadores entre áreas.", color: "#FF9500", icono: <Layers size={30} /> },
    { clave: "general", ruta: "/informes/general", nombre: "Informe general de trabajadores", desc: "Una fila por trabajador con sus indicadores del periodo.", color: "#AF52DE", icono: <Table2 size={30} /> },
  ].filter((t) => puedeInforme(t.clave));
  return (
    <>
      <h1 className="titulo-grande">Informes</h1>
      <p className="subtitulo">Imprímalos, guárdelos en PDF o expórtelos a Excel</p>
      {tipos.length === 0 ? <div className="lista"><Vacio texto="Su empresa no tiene informes habilitados." /></div> : (
        <div className="mod-grilla">
          {tipos.map((t) => <ModTile key={t.clave} to={t.ruta} icono={t.icono} color={t.color} titulo={t.nombre} desc={t.desc} />)}
        </div>
      )}
    </>
  );
}

const Volver = () => <Link className="volver no-imprimir" to="/informes"><ChevronLeft size={20} />Informes</Link>;
const SinPermiso = () => <><Volver /><div className="lista" style={{ marginTop: 12 }}><Vacio texto="Este informe no está habilitado para su empresa." /></div></>;

// ---------- 1. Informe por módulo ----------
export function InformeModulo() {
  const b = useBase();
  const [sp] = useSearchParams();
  const [mod, setMod] = useState(sistemaInicial(sp.get("m"), b.modulos));
  const [subSel, setSubSel] = useState("");
  const [anio, setAnio] = useState(new Date().getFullYear());
  const [mes, setMes] = useState(0);
  const [area, setArea] = useState("");

  const m = b.modulos.find((x) => x.clave === mod) || b.modulos[0];
  const subs = (m?.submodulos || []).filter((s) => !subSel || s.clave === subSel);
  const delPeriodo = (s) => b.registros.filter((r) => tiposDe(s).includes(r.tipo) && enSistema(r, m.clave) && (s.clave === "vehiculos" || enPeriodo(r.fecha, anio, mes)) && (!area || r.area === area))
    .sort((x, y) => (x.fecha || "").localeCompare(y.fecha || "")).map((r) => vistaRegistro(s, r));

  const porMes = MESES_CORTOS.map((nombre, i) => ({
    nombre, total: b.registros.filter((r) => enSistema(r, m?.clave) && subs.some((s) => tiposDe(s).includes(r.tipo)) && r.tipo !== "vehiculos" && enPeriodo(r.fecha, anio, i + 1) && (!area || r.area === area)).length,
  }));
  const trabajadoresArea = area ? b.trabajadores.filter((t) => t.area === area) : b.trabajadores;
  const verIndicadores = ["sgsst", "sst"].includes(m?.clave) && m.submodulos.some((s) => s.clave === "accidentes");
  const ind = verIndicadores ? indicadoresSST(b.registros.filter((r) => !area || r.area === area), trabajadoresArea, anio, mes) : [];

  if (!b.empresaId) return <SinEmpresa />;
  if (!b.puedeInforme("modulo")) return <SinPermiso />;
  if (!m) return <><Volver /><Vacio texto="No hay módulos habilitados." /></>;

  function excel() {
    const hojas = subs.map((s) => ({ nombre: s.nombre, filas: filasExcel(s, delPeriodo(s), b.mapas) }));
    if (verIndicadores) hojas.unshift({ nombre: "Indicadores SST", filas: ind.map((i) => ({ Mes: MESES[i.mes - 1], Trabajadores: i.trabajadores, "Accidentes de trabajo": i.accidentes, "Días incapacidad + cargados": i.diasAT, "Frecuencia (%)": +i.frecuencia.toFixed(2), "Severidad (%)": +i.severidad.toFixed(2), "Mortalidad (%)": +i.mortalidad.toFixed(2), "Días de ausencia": i.diasAusencia, "Ausentismo (%)": +i.ausentismo.toFixed(2) })) });
    exportarExcel(`informe_${m.clave}_${anio}${mes ? "_" + MESES[mes - 1] : ""}`, hojas);
  }

  return (
    <>
      <Volver />
      <div className="cabecera no-imprimir" style={{ marginTop: 8 }}>
        <h1 className="titulo-grande">Informe por módulo</h1>
        <BotonesInforme onExcel={excel} />
      </div>
      <FiltroPeriodo anio={anio} mes={mes} onAnio={setAnio} onMes={setMes}>
        <div className="campo"><label>Módulo</label>
          <select className="select" value={m.clave} onChange={(e) => { setMod(e.target.value); setSubSel(""); }}>{b.modulos.map((x) => <option key={x.clave} value={x.clave}>{x.nombre}</option>)}</select>
        </div>
        <div className="campo"><label>Submódulo</label>
          <select className="select" value={subSel} onChange={(e) => setSubSel(e.target.value)}><option value="">Todos</option>{m.submodulos.map((s) => <option key={s.clave} value={s.clave}>{s.nombre}</option>)}</select>
        </div>
        <div className="campo"><label>Área</label>
          <select className="select" value={area} onChange={(e) => setArea(e.target.value)}><option value="">Todas</option>{b.areas.map((a) => <option key={a}>{a}</option>)}</select>
        </div>
      </FiltroPeriodo>

      <EncabezadoInforme empresa={b.empresa} codigo={`INF-${m.clave.toUpperCase()}-01`} titulo={`Informe ${m.nombreLargo}`} detalle={`${textoPeriodo(anio, mes)}${area ? ` · Área: ${area}` : ""}`} />

      <div className="kpis">
        {subs.map((s) => {
          const regs = delPeriodo(s);
          const met = numCols(s)[0];
          return <Kpi key={s.clave} etiqueta={s.nombre} valor={regs.length} icono={s.icono} color={s.color} pie={met ? `${fmtNum(sumar(regs, met.clave))} ${met.etiqueta.toLowerCase()}` : "registros"} />;
        })}
      </div>

      <div className="h2">Registros por mes · {anio}</div>
      <div className="tarjeta"><GraficaBarras datos={porMes} x="nombre" y="total" nombre="Registros" /></div>

      {verIndicadores && (
        <>
          <div className="h2">Indicadores mínimos SG-SST (Res. 0312/2019)</div>
          <div className="tabla-wrap">
            <table className="tabla">
              <thead><tr><th>Mes</th><th className="num">Trab.</th><th className="num">AT</th><th className="num">Frecuencia %</th><th className="num">Severidad %</th><th className="num">Mortalidad %</th><th className="num">Días ausencia</th><th className="num">Ausentismo %</th></tr></thead>
              <tbody>{ind.map((i) => (
                <tr key={i.mes}><td>{MESES[i.mes - 1]}</td><td className="num">{i.trabajadores}</td><td className="num">{i.accidentes}</td><td className="num">{fmtNum(i.frecuencia)}</td><td className="num">{fmtNum(i.severidad)}</td><td className="num">{fmtNum(i.mortalidad)}</td><td className="num">{i.diasAusencia}</td><td className="num">{fmtNum(i.ausentismo)}</td></tr>
              ))}</tbody>
            </table>
          </div>
          <p className="muted" style={{ fontSize: 12 }}>Frecuencia = AT del mes ÷ trabajadores × 100 · Severidad = (días de incapacidad + días cargados) ÷ trabajadores × 100 · Ausentismo = días de ausencia ÷ (trabajadores × 30) × 100.</p>
        </>
      )}

      {subs.map((s) => {
        const regs = delPeriodo(s);
        const cols = columnasDe(s);
        const mets = numCols(s);
        return (
          <div key={s.clave}>
            <div className="h2 fila-flex"><Tile icono={s.icono} color={s.color} />{s.nombre} <span className="muted" style={{ fontWeight: 400, fontSize: 16 }}>({regs.length})</span></div>
            {regs.length === 0 ? <div className="lista sin-icono"><div className="fila muted">Sin registros en el periodo</div></div> : (
              <div className="tabla-wrap">
                <table className="tabla">
                  <thead><tr>{cols.map((c) => <th key={c.clave} className={c.tipo === "numero" ? "num" : ""}>{c.etiqueta}</th>)}</tr></thead>
                  <tbody>{regs.map((r) => <tr key={r.id}>{cols.map((c) => <td key={c.clave} className={c.tipo === "numero" ? "num" : ""}>{valorCampo(c, r, b.mapas)}</td>)}</tr>)}</tbody>
                  {mets.some((x) => cols.includes(x)) && <tfoot><tr>{cols.map((c, i) => <td key={c.clave} className="num">{c.metrica ? fmtNum(sumar(regs, c.clave)) : i === 0 ? "Total" : ""}</td>)}</tr></tfoot>}
                </table>
              </div>
            )}
          </div>
        );
      })}
      <Firmas />
    </>
  );
}

// ---------- Resumen por trabajador (usado en ejecutivo y general) ----------
function resumenTrabajador(regs) {
  const de = (...tipos) => regs.filter((r) => tipos.includes(r.tipo));
  const ultimoExamen = de("examenes", "examenesOcupacionales").sort((a, b) => (b.fecha || "").localeCompare(a.fecha || ""))[0];
  const desemp = de("desempeno");
  return {
    accidentes: de("accidentes", "accidentesTrabajo").filter((r) => r.datos.tipoEvento !== "Incidente").length,
    incidentes: de("accidentes", "accidentesTrabajo").filter((r) => r.datos.tipoEvento === "Incidente").length,
    diasIncapacidad: sumar(de("accidentes", "accidentesTrabajo"), "diasIncapacidad") + sumar(de("incapacidades"), "dias"),
    diasAusencia: sumar(de("ausentismo", "ausencias"), "dias"),
    capacitaciones: de("capacitaciones", "formacion", "induccion").length,
    horasCapacitacion: sumar(de("capacitaciones", "formacion", "induccion"), "horas"),
    examen: ultimoExamen,
    epp: sumar(de("epp", "dotacion"), "cantidad") || de("epp", "dotacion").length,
    diasVacaciones: sumar(de("vacaciones"), "dias"),
    horasPermiso: sumar(de("permisos"), "horas"),
    desempeno: desemp.length ? desemp.reduce((s, r) => s + (Number(r.datos.puntaje) || 0), 0) / desemp.length : null,
    disciplinarios: de("disciplinarios").length,
    preoperacionales: de("preoperacionales").length,
    siniestros: de("siniestros").length,
    horasVial: sumar(de("capacitacionVial"), "horas"),
  };
}

// ---------- 2. Informe ejecutivo por trabajador ----------
export function InformeTrabajador() {
  const { id } = useParams();
  const nav = useNavigate();
  const b = useBase();
  const [anio, setAnio] = useState(new Date().getFullYear());
  const [mes, setMes] = useState(0);
  const [modo, setModo] = useState("ejecutivo");
  const [q, setQ] = useState("");
  const t = useLiveQuery(() => (id ? db.trabajadores.get(id) : null), [id], null);

  if (!b.empresaId) return <SinEmpresa />;
  if (!b.puedeInforme("trabajador")) return <SinPermiso />;

  if (!id || !t) {
    const n = normalizar(q);
    const lista = b.trabajadores.filter((x) => !n || normalizar(`${nombreTrabajador(x)} ${x.documento} ${x.cargo} ${x.area}`).includes(n)).sort((x, y) => nombreTrabajador(x).localeCompare(nombreTrabajador(y)));
    return (
      <>
        <Volver />
        <h1 className="titulo-grande" style={{ marginTop: 8 }}>Informe ejecutivo</h1>
        <p className="subtitulo">Busque y elija un trabajador</p>
        <div style={{ marginBottom: 14 }}><Buscador valor={q} onChange={setQ} placeholder="Nombre, documento, cargo o área" /></div>
        <div className="lista">
          {lista.map((x) => (
            <button key={x.id} className="fila" onClick={() => nav(`/informes/trabajador/${x.id}`)}>
              <Avatar t={x} /><div className="cuerpo"><div className="t1">{nombreTrabajador(x)}</div><div className="t2">{x.documento} · {x.cargo} · {x.area}</div></div><Chevron />
            </button>
          ))}
          {!lista.length && <Vacio texto="Sin resultados" />}
        </div>
      </>
    );
  }

  const visibles = new Set(b.modulos.flatMap((m) => m.submodulos.flatMap(tiposDe)));
  const todos = b.registros.filter((r) => r.trabajadorId === t.id && visibles.has(r.tipo));
  const regs = todos.filter((r) => enPeriodo(r.fecha, anio, mes));
  const R = resumenTrabajador(regs);
  const examenVigente = resumenTrabajador(todos).examen;
  const alertas = calcularAlertas({ registros: todos, trabajadores: [t], puedeVer: b.puedeVer });
  // En el sistema integrado, un módulo fusionado cuenta si la empresa tiene cualquiera de los dos
  const ver = (mod, sub) => (!!getSubmodulo(mod, sub) && b.puedeVer(mod, sub)) || (["sgsst", "rrhh"].includes(mod) && b.puedeVer("sst", subVisible(sub)));

  function excel() {
    const hojas = [{ nombre: "Trabajador", filas: [{ Nombre: nombreTrabajador(t), Documento: t.documento, Cargo: t.cargo, Área: t.area, Estado: t.estado, Ingreso: fmtFecha(t.fechaIngreso), EPS: t.eps, AFP: t.afp, ARL: t.arl }] }];
    for (const m of b.modulos) for (const s of m.submodulos.filter((x) => x.porTrabajador)) {
      const rr = regs.filter((r) => tiposDe(s).includes(r.tipo)).map((r) => vistaRegistro(s, r));
      if (rr.length) hojas.push({ nombre: s.nombre, filas: filasExcel(s, rr, b.mapas) });
    }
    exportarExcel(`informe_${t.documento}_${anio}${mes ? "_" + MESES[mes - 1] : ""}`, hojas);
  }

  return (
    <>
      <button className="volver no-imprimir" onClick={() => nav("/informes/trabajador")}><ChevronLeft size={20} />Elegir otro trabajador</button>
      <div className="cabecera no-imprimir" style={{ marginTop: 8 }}>
        <h1 className="titulo-grande">Informe por trabajador</h1>
        <BotonesInforme onExcel={excel} />
      </div>
      <FiltroPeriodo anio={anio} mes={mes} onAnio={setAnio} onMes={setMes}>
        <div className="campo"><label>Tipo</label>
          <Segmentado valor={modo} onChange={setModo} opciones={[{ valor: "ejecutivo", etiqueta: "Ejecutivo" }, { valor: "completo", etiqueta: "Completo" }]} />
        </div>
      </FiltroPeriodo>

      <EncabezadoInforme empresa={b.empresa} codigo="INF-TRA-01" titulo={modo === "ejecutivo" ? "Informe ejecutivo del trabajador" : "Informe detallado del trabajador"} detalle={textoPeriodo(anio, mes)} />

      <div className="tarjeta" style={{ display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
        <Avatar t={t} xl />
        <div style={{ flex: 1, minWidth: 200 }}>
          <div style={{ fontSize: 22, fontWeight: 700 }}>{nombreTrabajador(t)}</div>
          <div className="muted">{t.tipoDocumento} {t.documento} · {t.cargo} · {t.area}</div>
          <div className="muted" style={{ fontSize: 14 }}>Ingreso: {fmtFecha(t.fechaIngreso)} · Estado: {t.estado}</div>
          <div className="muted" style={{ fontSize: 14 }}>EPS {t.eps || "—"} · AFP {t.afp || "—"} · ARL {t.arl || "—"} (riesgo {t.nivelRiesgo || "—"})</div>
        </div>
      </div>

      {["accidentes", "ausentismo", "capacitaciones", "examenes", "epp"].some((x) => ver("sgsst", x)) && (<>
        <div className="h2">Seguridad y salud en el trabajo</div>
        <div className="kpis">
          {ver("sgsst", "accidentes") && <Kpi etiqueta="Accidentes de trabajo" valor={R.accidentes} icono="Siren" color="var(--rojo)" pie={`${R.incidentes} incidentes · ${R.diasIncapacidad} días incap.`} />}
          {ver("sgsst", "ausentismo") && <Kpi etiqueta="Días de ausencia" valor={R.diasAusencia} icono="CalendarX" color="var(--naranja)" />}
          {ver("sgsst", "capacitaciones") && <Kpi etiqueta="Capacitaciones" valor={R.capacitaciones} icono="GraduationCap" color="var(--azul)" pie={`${fmtNum(R.horasCapacitacion)} horas`} />}
          {ver("sgsst", "examenes") && <Kpi etiqueta="Último examen médico" valor={examenVigente?.datos?.concepto || "—"} icono="Stethoscope" color="#5AC8FA" pie={examenVigente ? `${fmtFecha(examenVigente.fecha)} · próximo ${fmtFecha(examenVigente.datos.proximoExamen)}` : "Sin registro"} />}
          {ver("sgsst", "epp") && <Kpi etiqueta="EPP entregados" valor={R.epp} icono="HardHat" color="#C9A100" />}
        </div>
      </>)}
      {["vacaciones", "permisos", "desempeno", "disciplinarios"].some((x) => ver("rrhh", x)) && (<>
        <div className="h2">Recursos humanos</div>
        <div className="kpis">
          {ver("rrhh", "vacaciones") && <Kpi etiqueta="Días de vacaciones" valor={R.diasVacaciones} icono="TreePalm" color="var(--verde)" />}
          {ver("rrhh", "permisos") && <Kpi etiqueta="Horas de permiso" valor={fmtNum(R.horasPermiso)} icono="Clock" color="var(--naranja)" />}
          {ver("rrhh", "desempeno") && <Kpi etiqueta="Desempeño promedio" valor={R.desempeno === null ? "—" : fmtNum(R.desempeno)} icono="Star" color="#C9A100" pie="sobre 100" />}
          {ver("rrhh", "disciplinarios") && <Kpi etiqueta="Procesos disciplinarios" valor={R.disciplinarios} icono="Gavel" color="var(--rojo)" />}
        </div>
      </>)}
      {["preoperacionales", "siniestros", "capacitacionVial"].some((x) => ver("pesv", x)) && (t.esConductor || R.preoperacionales > 0 || R.siniestros > 0) && (<>
        <div className="h2">Seguridad vial (PESV)</div>
        <div className="kpis">
          <Kpi etiqueta="Licencia de conducción" valor={t.categoriaLicencia || "—"} icono="CarFront" color="var(--naranja)" pie={t.licenciaVence ? (diasHasta(t.licenciaVence) < 0 ? "VENCIDA " : "Vence ") + fmtFecha(t.licenciaVence) : "Sin fecha"} />
          {ver("pesv", "preoperacionales") && <Kpi etiqueta="Preoperacionales" valor={R.preoperacionales} icono="ClipboardList" color="var(--verde)" />}
          {ver("pesv", "siniestros") && <Kpi etiqueta="Siniestros viales" valor={R.siniestros} icono="OctagonAlert" color="var(--rojo)" />}
          {ver("pesv", "capacitacionVial") && <Kpi etiqueta="Horas formación vial" valor={fmtNum(R.horasVial)} icono="GraduationCap" color="var(--azul)" />}
        </div>
      </>)}

      <div className="h2">Alertas</div>
      <div className="lista sin-icono">
        {alertas.length === 0 ? <div className="fila muted">Sin vencimientos próximos.</div> : alertas.map((a) => (
          <div key={a.id} className="fila"><div className="cuerpo"><div className="t1">{a.titulo}</div><div className="t2">{a.sub}</div></div><span className={"pill " + (a.dias < 0 ? "rojo" : "naranja")}>{a.dias < 0 ? "Vencido " : "Vence "}{fmtFecha(a.fecha)}</span></div>
        ))}
      </div>

      {modo === "completo" && b.modulos.map((m) => m.submodulos.filter((s) => s.porTrabajador).map((s) => {
        const rr = regs.filter((r) => tiposDe(s).includes(r.tipo)).sort((x, y) => (x.fecha || "").localeCompare(y.fecha || "")).map((r) => vistaRegistro(s, r));
        if (!rr.length) return null;
        const cols = columnasDe(s).filter((c) => c.clave !== "trabajador");
        return (
          <div key={s.clave}>
            <div className="h2" style={{ fontSize: 18 }}>{s.grupo || m.nombre} · {s.nombre}</div>
            <div className="tabla-wrap"><table className="tabla">
              <thead><tr>{cols.map((c) => <th key={c.clave}>{c.etiqueta}</th>)}</tr></thead>
              <tbody>{rr.map((r) => <tr key={r.id}>{cols.map((c) => <td key={c.clave} className={c.tipo === "numero" ? "num" : ""}>{valorCampo(c, r, b.mapas)}</td>)}</tr>)}</tbody>
            </table></div>
          </div>
        );
      }))}

      <div className="solo-impresion" style={{ marginTop: 60 }}>
        <div style={{ display: "flex", gap: 60 }}>
          <div style={{ borderTop: "1px solid #000", flex: 1, paddingTop: 4 }}>Firma del trabajador</div>
          <div style={{ borderTop: "1px solid #000", flex: 1, paddingTop: 4 }}>Firma responsable SG-SST / RRHH</div>
        </div>
      </div>
    </>
  );
}

// ---------- 3. Informe por áreas ----------
export function InformeAreas() {
  const b = useBase();
  const [anio, setAnio] = useState(new Date().getFullYear());
  const [mes, setMes] = useState(0);
  const [mod, setMod] = useState("");
  if (!b.empresaId) return <SinEmpresa />;
  if (!b.puedeInforme("areas")) return <SinPermiso />;

  const subs = b.modulos.filter((m) => !mod || m.clave === mod).flatMap((m) => m.submodulos.filter((s) => s.clave !== "vehiculos"));
  const areas = b.areas.length ? b.areas : ["Sin área"];
  const filas = areas.map((a) => {
    const regs = b.registros.filter((r) => (r.area || "Sin área") === a && enPeriodo(r.fecha, anio, mes));
    const fila = { area: a, trabajadores: b.trabajadores.filter((t) => t.area === a && t.estado !== "Retirado").length, total: 0 };
    for (const s of subs) { fila[s.clave] = regs.filter((r) => tiposDe(s).includes(r.tipo)).length; fila.total += fila[s.clave]; }
    fila.diasAusencia = sumar(regs.filter((r) => ["ausentismo", "ausencias", "incapacidades"].includes(r.tipo)), "dias");
    fila.horasCap = sumar(regs.filter((r) => ["capacitaciones", "formacion", "induccion"].includes(r.tipo)), "horas");
    fila.diasIncap = sumar(regs.filter((r) => ["accidentes", "accidentesTrabajo"].includes(r.tipo)), "diasIncapacidad");
    return fila;
  });
  const conAccidentes = subs.some((s) => s.clave === "accidentes");
  const conAus = subs.some((s) => s.clave === "ausentismo");
  const conCap = subs.some((s) => s.clave === "capacitaciones");

  function excel() {
    exportarExcel(`informe_areas_${anio}${mes ? "_" + MESES[mes - 1] : ""}`, [{
      nombre: "Por áreas",
      filas: filas.map((f) => ({ Área: f.area, "Trabajadores activos": f.trabajadores, ...Object.fromEntries(subs.map((s) => [s.nombre, f[s.clave]])), ...(conAccidentes ? { "Días incapacidad AT": f.diasIncap } : {}), ...(conAus ? { "Días ausencia": f.diasAusencia } : {}), ...(conCap ? { "Horas capacitación": f.horasCap } : {}), "Total registros": f.total })),
    }]);
  }

  return (
    <>
      <Volver />
      <div className="cabecera no-imprimir" style={{ marginTop: 8 }}><h1 className="titulo-grande">Informe por áreas</h1><BotonesInforme onExcel={excel} /></div>
      <FiltroPeriodo anio={anio} mes={mes} onAnio={setAnio} onMes={setMes}>
        <div className="campo"><label>Módulo</label>
          <select className="select" value={mod} onChange={(e) => setMod(e.target.value)}><option value="">Todos</option>{b.modulos.map((m) => <option key={m.clave} value={m.clave}>{m.nombre}</option>)}</select>
        </div>
      </FiltroPeriodo>
      <EncabezadoInforme empresa={b.empresa} codigo="INF-ARE-01" titulo="Informe por áreas" detalle={`${textoPeriodo(anio, mes)}${mod ? " · " + getModulo(mod).nombre : ""}`} />
      <div className="tarjeta"><GraficaBarras datos={filas} x="area" y="total" nombre="Registros" /></div>
      <div className="espacio" />
      <div className="tabla-wrap">
        <table className="tabla">
          <thead><tr><th>Área</th><th className="num">Trab.</th>{subs.map((s) => <th key={s.clave} className="num" title={s.nombre}>{s.nombre}</th>)}{conAccidentes && <th className="num">Días incap.</th>}{conAus && <th className="num">Días ausencia</th>}{conCap && <th className="num">Horas cap.</th>}</tr></thead>
          <tbody>{filas.map((f) => (
            <tr key={f.area}><td><b>{f.area}</b></td><td className="num">{f.trabajadores}</td>{subs.map((s) => <td key={s.clave} className="num">{f[s.clave]}</td>)}{conAccidentes && <td className="num">{f.diasIncap}</td>}{conAus && <td className="num">{f.diasAusencia}</td>}{conCap && <td className="num">{fmtNum(f.horasCap)}</td>}</tr>
          ))}</tbody>
          <tfoot><tr><td>Total</td><td className="num">{filas.reduce((s, f) => s + f.trabajadores, 0)}</td>{subs.map((s) => <td key={s.clave} className="num">{filas.reduce((x, f) => x + f[s.clave], 0)}</td>)}{conAccidentes && <td className="num">{filas.reduce((s, f) => s + f.diasIncap, 0)}</td>}{conAus && <td className="num">{filas.reduce((s, f) => s + f.diasAusencia, 0)}</td>}{conCap && <td className="num">{fmtNum(filas.reduce((s, f) => s + f.horasCap, 0))}</td>}</tr></tfoot>
        </table>
      </div>
      <Firmas />
    </>
  );
}

// ---------- 4. Informe general de trabajadores ----------
export function InformeGeneral() {
  const b = useBase();
  const nav = useNavigate();
  const [anio, setAnio] = useState(new Date().getFullYear());
  const [mes, setMes] = useState(0);
  const [area, setArea] = useState("");
  const [estado, setEstado] = useState("vigentes");
  if (!b.empresaId) return <SinEmpresa />;
  if (!b.puedeInforme("general")) return <SinPermiso />;

  const v = (mod, sub) => (!!getSubmodulo(mod, sub) && b.puedeVer(mod, sub)) || (["sgsst", "rrhh"].includes(mod) && b.puedeVer("sst", subVisible(sub)));
  const cols = [
    v("sgsst", "accidentes") && { k: "accidentes", e: "AT" },
    v("sgsst", "accidentes") && { k: "diasIncapacidad", e: "Días incap." },
    v("sgsst", "ausentismo") && { k: "diasAusencia", e: "Días ausencia" },
    v("sgsst", "capacitaciones") && { k: "horasCapacitacion", e: "Horas cap." },
    v("sgsst", "epp") && { k: "epp", e: "EPP" },
    v("rrhh", "vacaciones") && { k: "diasVacaciones", e: "Días vac." },
    v("rrhh", "permisos") && { k: "horasPermiso", e: "Horas permiso" },
    v("rrhh", "desempeno") && { k: "desempeno", e: "Desempeño" },
    v("pesv", "preoperacionales") && { k: "preoperacionales", e: "Preoperac." },
    v("pesv", "siniestros") && { k: "siniestros", e: "Siniestros" },
  ].filter(Boolean);
  const verExamen = v("sgsst", "examenes");

  const filas = b.trabajadores
    .filter((t) => (estado === "vigentes" ? t.estado !== "Retirado" : true))
    .filter((t) => !area || t.area === area)
    .sort((x, y) => (x.area || "").localeCompare(y.area || "") || nombreTrabajador(x).localeCompare(nombreTrabajador(y)))
    .map((t) => {
      const todos = b.registros.filter((r) => r.trabajadorId === t.id);
      return { t, R: resumenTrabajador(todos.filter((r) => enPeriodo(r.fecha, anio, mes))), examen: resumenTrabajador(todos).examen };
    });

  function excel() {
    exportarExcel(`informe_general_${anio}${mes ? "_" + MESES[mes - 1] : ""}`, [{
      nombre: "General",
      filas: filas.map(({ t, R, examen }) => ({ Trabajador: nombreTrabajador(t), Documento: t.documento, Cargo: t.cargo, Área: t.area, Estado: t.estado, ...Object.fromEntries(cols.map((c) => [c.e, R[c.k] === null ? "" : +Number(R[c.k]).toFixed(1)])), ...(verExamen ? { "Concepto médico": examen?.datos?.concepto || "", "Próximo examen": fmtFecha(examen?.datos?.proximoExamen) } : {}) })),
    }]);
  }

  return (
    <>
      <Volver />
      <div className="cabecera no-imprimir" style={{ marginTop: 8 }}><h1 className="titulo-grande">Informe general</h1><BotonesInforme onExcel={excel} /></div>
      <FiltroPeriodo anio={anio} mes={mes} onAnio={setAnio} onMes={setMes}>
        <div className="campo"><label>Área</label>
          <select className="select" value={area} onChange={(e) => setArea(e.target.value)}><option value="">Todas</option>{b.areas.map((a) => <option key={a}>{a}</option>)}</select>
        </div>
        <div className="campo"><label>Trabajadores</label>
          <select className="select" value={estado} onChange={(e) => setEstado(e.target.value)}><option value="vigentes">Solo vigentes</option><option value="todos">Incluir retirados</option></select>
        </div>
      </FiltroPeriodo>
      <EncabezadoInforme empresa={b.empresa} codigo="INF-GEN-01" titulo="Informe general de trabajadores" detalle={`${textoPeriodo(anio, mes)}${area ? ` · Área: ${area}` : ""} · ${filas.length} trabajadores`} />
      <div className="tabla-wrap">
        <table className="tabla">
          <thead><tr><th>Trabajador</th><th>Cargo</th><th>Área</th>{cols.map((c) => <th key={c.k} className="num">{c.e}</th>)}{verExamen && <th>Examen</th>}</tr></thead>
          <tbody>{filas.map(({ t, R, examen }) => (
            <tr key={t.id} className="clic" onClick={() => nav(`/informes/trabajador/${t.id}`)}>
              <td><b>{nombreTrabajador(t)}</b><div className="muted" style={{ fontSize: 12 }}>{t.documento}</div></td><td>{t.cargo}</td><td>{t.area}</td>
              {cols.map((c) => <td key={c.k} className="num">{R[c.k] === null ? "—" : fmtNum(R[c.k])}</td>)}
              {verExamen && <td>{examen?.datos?.concepto || "—"}{examen?.datos?.proximoExamen && <div className="muted" style={{ fontSize: 12 }}>Próx. {fmtFecha(examen.datos.proximoExamen)}</div>}</td>}
            </tr>
          ))}</tbody>
          <tfoot><tr><td colSpan={3}>Total</td>{cols.map((c) => <td key={c.k} className="num">{c.k === "desempeno" ? "" : fmtNum(filas.reduce((s, f) => s + (Number(f.R[c.k]) || 0), 0))}</td>)}{verExamen && <td />}</tr></tfoot>
        </table>
      </div>
      <p className="muted no-imprimir" style={{ fontSize: 13 }}>Toque un trabajador para abrir su informe ejecutivo.</p>
      <Firmas />
    </>
  );
}
