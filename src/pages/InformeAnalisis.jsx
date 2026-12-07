// =====================================================================
//  INFORME GENERAL CON ANÁLISIS
//  Filtros por año, mes, área y trabajador. Muestra indicadores, gráficas,
//  una lectura redactada automáticamente y recomendaciones.
// =====================================================================
import { useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ResponsiveContainer, BarChart, Bar, Cell, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { ChevronLeft, BookOpenText, Lightbulb, Info, X, FileSpreadsheet } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { mapasDe, sumar } from "@/lib/registros";
import { calcularPeriodo, redactar } from "@/lib/analisis";
import { MESES, fmtNum, fmtFecha, nombreTrabajador, exportarExcel, fmtHorasMin } from "@/lib/util";
import { Kpi, Vacio, FiltroPeriodo, BotonesInforme, EncabezadoInforme, Firmas, SelectorTrabajador, TipoPill, useTrabajadores, useAreas, useVehiculos } from "@/components/app/ui";
import { SinEmpresa, useRegistrosEmpresa } from "./Inicio";
import { colorAusentismo } from "@/lib/modules";

const DIAS_CORTOS = ["Dom", "Lun", "Mar", "Mié", "Jue", "Vie", "Sáb"];
const f1 = (n) => fmtNum(Math.round(n * 10) / 10);
// Tiempo de ausencia en el indicador: las horas grandes y los minutos debajo («31 horas» / «con 58 minutos»)
function kpiTiempo(horas) {
  const t = Math.round((Number(horas) || 0) * 60), h = Math.floor(t / 60), m = t % 60;
  if (!h) return { valor: fmtHorasMin(t / 60), pie: "según jornada del trabajador" };
  return { valor: `${h} ${h === 1 ? "hora" : "horas"}`, pie: m ? `con ${m} ${m === 1 ? "minuto" : "minutos"}` : "según jornada del trabajador" };
}

function Barras({ datos, x, y, nombre, color = "var(--azul)", horizontal, colorDe }) {
  if (!datos.some((d) => d[y] > 0)) return <div className="muted" style={{ padding: 20, textAlign: "center" }}>Sin datos para graficar</div>;
  const tip = { cursor: { fill: "var(--relleno)" }, contentStyle: { background: "var(--fondo-2)", border: "0.5px solid var(--separador)", borderRadius: 10, color: "var(--texto)" }, labelStyle: { color: "var(--texto)", fontWeight: 600 }, formatter: (v) => [fmtNum(v), nombre] };
  const eje = { fill: "var(--texto-2)", fontSize: 12 };
  if (horizontal) {
    return (
      <div style={{ width: "100%", height: Math.max(140, datos.length * 34 + 30) }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={datos} layout="vertical" margin={{ top: 4, right: 16, left: 0, bottom: 0 }}>
            <CartesianGrid horizontal={false} stroke="var(--separador)" />
            <XAxis type="number" allowDecimals={false} tick={eje} axisLine={false} tickLine={false} />
            <YAxis type="category" dataKey={x} width={150} tick={eje} axisLine={false} tickLine={false} />
            <Tooltip {...tip} />
            <Bar dataKey={y} fill={color} radius={[0, 4, 4, 0]} maxBarSize={22} isAnimationActive={false}>
              {colorDe && datos.map((d) => <Cell key={d[x]} fill={colorDe(d[x])} />)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    );
  }
  return (
    <div className="chart-box">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={datos} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--separador)" />
          <XAxis dataKey={x} tick={eje} axisLine={false} tickLine={false} interval={0} />
          <YAxis allowDecimals={false} tick={eje} axisLine={false} tickLine={false} />
          <Tooltip {...tip} />
          <Bar dataKey={y} fill={color} radius={[4, 4, 0, 0]} maxBarSize={36} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function InformeAnalisis() {
  const { empresaId, empresa, puedeInforme, puedeVer } = useAuth();
  const todos = useRegistrosEmpresa(empresaId);
  const trabajadores = useTrabajadores(empresaId);
  const vehiculos = useVehiculos(empresaId);
  const areas = useAreas(empresaId);
  // Puede abrirse ya filtrado (por ejemplo, desde «Generar informe individual» en Control de Ausentismo)
  const [sp] = useSearchParams();
  const num = (k, d) => (sp.get(k) !== null && !isNaN(Number(sp.get(k))) ? Number(sp.get(k)) : d);
  const volver = sp.get("volver");
  const [anio, setAnio] = useState(() => num("anio", new Date().getFullYear()));
  const [mes, setMes] = useState(() => num("mes", new Date().getMonth() + 1));
  const [area, setArea] = useState(() => sp.get("area") || "");
  const deAusentismo = sp.get("tipo") === "ausentismo"; // abierto desde Control de Ausentismo
  const [trabajadorId, setTrabajadorId] = useState(() => sp.get("t") || "");
  const [notas, setNotas] = useState("");

  // Solo lo que la empresa tiene habilitado
  const registros = useMemo(() => todos.filter((r) => puedeVer(r.modulo, r.tipo)), [todos, puedeVer]);
  const mapas = useMemo(() => mapasDe(trabajadores, vehiculos), [trabajadores, vehiculos]);
  const trabajador = trabajadorId ? mapas.trabajadores.get(trabajadorId) : null;

  const res = useMemo(() => {
    const base = { registros, trabajadores, area: trabajadorId ? "" : area };
    const actual = calcularPeriodo({ ...base, anio, mes, trabajadorId });
    const prev = mes ? (mes === 1 ? { anio: anio - 1, mes: 12 } : { anio, mes: mes - 1 }) : { anio: anio - 1, mes: 0 };
    const previo = calcularPeriodo({ ...base, ...prev, trabajadorId });
    let empresaPromedio;
    if (trabajadorId) { const e = calcularPeriodo({ registros, trabajadores, anio, mes }); empresaPromedio = e.promTrab ? e.dias / e.promTrab : 0; }
    return { actual, previo, empresaPromedio, ...redactar({ actual, previo, anio, mes, trabajador, area: trabajadorId ? "" : area, empresaPromedio }) };
  }, [registros, trabajadores, anio, mes, area, trabajadorId, trabajador]);

  if (!empresaId) return <SinEmpresa />;
  if (!puedeInforme("general")) return <><Volver /><div className="lista" style={{ marginTop: 12 }}><Vacio texto="Este informe no está habilitado para su empresa." /></div></>;

  const A = res.actual;
  const titulo = `${mes ? MESES[mes - 1] + " de " : "Año "}${anio}`;
  const detalle = [titulo, trabajador ? nombreTrabajador(trabajador) : area ? `Área: ${area}` : "Todos los trabajadores"].join(" · ");
  const varDias = res.previo.dias ? ((A.dias - res.previo.dias) / res.previo.dias) * 100 : null;
  const graficaTiempo = mes ? DIAS_CORTOS.map((d, i) => ({ nombre: d, Eventos: A.porDia[i] })).slice(1).concat({ nombre: "Dom", Eventos: A.porDia[0] }) : A.porMes.map((m) => ({ nombre: m.mes, Días: m.Días }));

  function excel() {
    const lectura = [...res.lectura.map((t) => ({ Sección: "Lectura", Texto: t })), ...res.recomendaciones.map((t, i) => ({ Sección: `Recomendación ${i + 1}`, Texto: t }))];
    if (notas.trim()) lectura.push({ Sección: "Observaciones del responsable", Texto: notas.trim() });
    exportarExcel(`informe_general_${anio}${mes ? "_" + MESES[mes - 1] : ""}${trabajador ? "_" + nombreTrabajador(trabajador) : ""}`, [
      { nombre: "Lectura", filas: lectura },
      { nombre: "Por tipo", filas: A.porTipo.map((x) => ({ Tipo: x.nombre, Eventos: x.eventos, Días: x.dias, Horas: x.horas })) },
      { nombre: "Por trabajador", filas: A.porTrab.map((x) => ({ Trabajador: x.nombre, Área: x.t?.area || "", Eventos: x.eventos, Días: x.dias, Horas: x.horas })) },
      { nombre: "Sin ausentismo", filas: filasSinAusentismo(A.sinAusentismo) },
      { nombre: "Ausencias", filas: [...A.aus].sort((a, b) => (a.fecha || "").localeCompare(b.fecha || "")).map((r) => ({ Fecha: fmtFecha(r.fecha), Trabajador: nombreTrabajador(mapas.trabajadores.get(r.trabajadorId)), Área: r.area || "", Tipo: r.datos?.tipoAusencia || r.datos?.causa || "", Días: Number(r.datos?.dias) || 0, Horas: Number(r.datos?.horas) || 0 })) },
    ]);
  }

  return (
    <>
      <Volver a={volver} />
      <div className="cabecera no-imprimir" style={{ marginTop: 8 }}>
        <h1 className="titulo-grande">{trabajador ? "Informe individual de ausentismo" : deAusentismo ? "Informe general de ausentismo" : "Informe general con análisis"}</h1>
        <BotonesInforme onExcel={excel} />
      </div>

      <FiltroPeriodo anio={anio} mes={mes} onAnio={setAnio} onMes={setMes}>
        <div className="campo"><label>Área</label>
          <select className="select" value={area} disabled={!!trabajadorId} onChange={(e) => setArea(e.target.value)}><option value="">Todas</option>{areas.map((a) => <option key={a}>{a}</option>)}</select>
        </div>
        <div className="campo ia-trab"><label>Trabajador</label>
          <div className="fila-flex" style={{ gap: 8, alignItems: "flex-start" }}>
            <div style={{ flex: 1, minWidth: 0 }}><SelectorTrabajador valor={trabajadorId} onChange={setTrabajadorId} trabajadores={area ? trabajadores.filter((t) => t.area === area) : trabajadores} /></div>
            {trabajadorId && <button className="btn gris" onClick={() => setTrabajadorId("")} title="Ver todos los trabajadores"><X size={16} />Todos</button>}
          </div>
        </div>
      </FiltroPeriodo>

      <EncabezadoInforme empresa={empresa} codigo={trabajador ? "INF-AUS-IND" : deAusentismo ? "INF-AUS-GEN" : "INF-GEN-02"} titulo={trabajador ? "Informe individual de ausentismo" : deAusentismo ? "Informe general de ausentismo" : "Informe general de gestión con análisis"} detalle={detalle} />

      <div className="kpis">
        <Kpi etiqueta="Eventos de ausentismo" valor={fmtNum(A.eventos)} icono="CalendarX" color="#FF9500" pie={`${fmtNum(res.previo.eventos)} en el periodo anterior`} />
        <Kpi etiqueta="Días perdidos" valor={fmtNum(A.dias)} icono="CalendarX" color="#FF3B30" pie={varDias === null ? "Sin datos del periodo anterior" : `${varDias >= 0 ? "▲" : "▼"} ${f1(Math.abs(varDias))} % vs. periodo anterior`} />
        <Kpi etiqueta="Tiempo de ausencia" {...kpiTiempo(A.horas)} icono="Timer" color="#AF52DE" />
        {!trabajador && <Kpi etiqueta="Índice de ausentismo" valor={`${f1(A.indice)} %`} icono="ChartLine" color={A.indice >= 3 ? "#FF3B30" : A.indice >= 1.5 ? "#FF9500" : "#34C759"} pie={`${fmtNum(Math.round(A.promTrab))} trabajadores promedio`} />}
        {trabajador && <Kpi etiqueta="Promedio de la empresa" valor={`${f1(res.empresaPromedio)} días`} icono="UsersRound" color="#007AFF" pie="por trabajador en el periodo" />}
        <Kpi etiqueta="Incapacidades" valor={fmtNum(A.incapacidades.length)} icono="ClipboardPlus" color="#FF2D55" pie={`${fmtNum(A.diasIncapacidad)} días`} />
        <Kpi etiqueta="Accidentes de trabajo" valor={fmtNum(A.accidentes.length)} icono="TriangleAlert" color="#FF3B30" pie={`${fmtNum(A.diasAccidente)} días de incapacidad`} />
        <Kpi etiqueta="Horas extras" valor={fmtNum(A.horasExtras)} icono="Timer" color="#FF9500" pie="horas en el periodo" />
        <Kpi etiqueta="Capacitación" valor={fmtNum(A.horasFormacion)} icono="Presentation" color="#0A84FF" pie="horas de formación" />
      </div>

      <div className="tarjeta ia-lectura">
        <div className="ia-cab"><span className="ia-ico" style={{ background: "#007AFF" }}><BookOpenText size={20} /></span><h2>Lectura del informe</h2></div>
        {res.lectura.map((t, i) => <p key={i}>{t}</p>)}
      </div>

      <div className="tarjeta ia-lectura">
        <div className="ia-cab"><span className="ia-ico" style={{ background: "#34C759" }}><Lightbulb size={20} /></span><h2>Recomendaciones</h2></div>
        {res.recomendaciones.length ? <ol className="ia-recs">{res.recomendaciones.map((t, i) => <li key={i}>{t}</li>)}</ol> : <p className="muted">Sin recomendaciones para este periodo.</p>}
        <p className="ia-nota"><Info size={14} /> La lectura y las recomendaciones se generan automáticamente a partir de los datos registrados. Deben ser revisadas y validadas por el responsable del SG-SST o de Talento Humano.</p>
      </div>

      <div className="ia-grilla">
        <div>
          <div className="h2">{mes ? "Ausencias por día de la semana" : `Días perdidos por mes · ${anio}`}</div>
          <div className="tarjeta"><Barras datos={graficaTiempo} x="nombre" y={mes ? "Eventos" : "Días"} nombre={mes ? "Eventos" : "Días"} /></div>
        </div>
        <div>
          <div className="h2">Días perdidos por tipo</div>
          <div className="tarjeta"><Barras horizontal datos={A.porTipo.slice(0, 8).map((x) => ({ nombre: x.nombre, Días: x.dias }))} x="nombre" y="Días" nombre="Días" color="#FF9500" colorDe={colorAusentismo} /></div>
        </div>
        {!trabajador && !area && A.porArea.length > 0 && (
          <div>
            <div className="h2">Días perdidos por área</div>
            <div className="tarjeta"><Barras horizontal datos={A.porArea.slice(0, 8).map((x) => ({ nombre: x.nombre, Días: x.dias }))} x="nombre" y="Días" nombre="Días" color="#AF52DE" /></div>
          </div>
        )}
      </div>

      <div className="h2">Detalle por tipo de ausentismo</div>
      {A.porTipo.length === 0 ? <div className="lista sin-icono"><div className="fila muted">Sin ausencias en el periodo</div></div> : (
        <div className="tabla-wrap">
          <table className="tabla">
            <thead><tr><th>Tipo</th><th className="num">Eventos</th><th className="num">Días</th><th className="num">Horas</th><th className="num">% de días</th></tr></thead>
            <tbody>{A.porTipo.map((x) => <tr key={x.nombre}><td><TipoPill tipo={x.nombre} /></td><td className="num">{x.eventos}</td><td className="num">{fmtNum(x.dias)}</td><td className="num">{fmtHorasMin(x.horas)}</td><td className="num">{A.dias ? f1((x.dias / A.dias) * 100) : 0} %</td></tr>)}</tbody>
            <tfoot><tr><td>Total</td><td className="num">{A.eventos}</td><td className="num">{fmtNum(A.dias)}</td><td className="num">{fmtHorasMin(A.horas)}</td><td className="num">100 %</td></tr></tfoot>
          </table>
        </div>
      )}

      {!trabajador && A.porTrab.length > 0 && (
        <>
          <div className="h2">Trabajadores con más ausentismo</div>
          <div className="tabla-wrap">
            <table className="tabla">
              <thead><tr><th>Trabajador</th><th>Área</th><th className="num">Eventos</th><th className="num">Días</th><th className="num">Horas</th></tr></thead>
              <tbody>{A.porTrab.slice(0, 10).map((x, i) => (
                <tr key={i} className="ia-clic" onClick={() => x.t && setTrabajadorId(x.t.id)} title="Ver el análisis de este trabajador"><td>{x.nombre}</td><td>{x.t?.area || "—"}</td><td className="num">{x.eventos}</td><td className="num">{fmtNum(x.dias)}</td><td className="num">{fmtHorasMin(x.horas)}</td></tr>
              ))}</tbody>
            </table>
          </div>
        </>
      )}

      {!trabajador && <TablaSinAusentismo lista={A.sinAusentismo} total={A.activos.length} />}

      {trabajador && A.aus.length > 0 && (
        <>
          <div className="h2">Ausencias del trabajador</div>
          <div className="tabla-wrap">
            <table className="tabla">
              <thead><tr><th>Fecha</th><th>Tipo</th><th className="num">Días</th><th className="num">Horas</th></tr></thead>
              <tbody>{[...A.aus].sort((a, b) => (a.fecha || "").localeCompare(b.fecha || "")).map((r) => <tr key={r.id}><td>{fmtFecha(r.fecha)}</td><td><TipoPill tipo={r.datos?.tipoAusencia || r.datos?.causa} /></td><td className="num">{Number(r.datos?.dias) ? fmtNum(Number(r.datos.dias)) : "—"}</td><td className="num">{fmtHorasMin(Number(r.datos?.horas) || 0)}</td></tr>)}</tbody>
              <tfoot><tr><td>Total</td><td /><td className="num">{fmtNum(sumar(A.aus, "dias"))}</td><td className="num">{fmtHorasMin(sumar(A.aus, "horas"))}</td></tr></tfoot>
            </table>
          </div>
        </>
      )}

      <div className="h2">Observaciones del responsable</div>
      <textarea className="input ia-notas no-imprimir" rows={4} value={notas} onChange={(e) => setNotas(e.target.value)} placeholder="Escriba aquí sus conclusiones o compromisos. Se incluyen al imprimir y en el Excel." />
      <div className="tarjeta solo-impresion ia-notas-imp">{notas.trim() || " "}</div>
      <p className="muted" style={{ fontSize: 12 }}>Índice de ausentismo = días perdidos ÷ (trabajadores activos de cada mes × 30) × 100. En el año en curso se cuentan los meses hasta el actual.</p>

      <Firmas />
    </>
  );
}

export const filasSinAusentismo = (lista) => lista.map((t) => ({ Trabajador: nombreTrabajador(t), Documento: t.documento || "", Cargo: t.cargo || "", Área: t.area || "" }));

// Lista de trabajadores activos sin ninguna ausencia en el periodo
export function TablaSinAusentismo({ lista, total, onExcel }) {
  return (
    <>
      <div className="h2 fila-flex" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
        <span>Trabajadores sin ausentismo <span className="muted" style={{ fontWeight: 400, fontSize: 16 }}>({lista.length}{total ? ` de ${total}` : ""})</span></span>
        {onExcel && lista.length > 0 && <button className="btn gris no-imprimir" onClick={onExcel}><FileSpreadsheet size={16} />Excel</button>}
      </div>
      {lista.length === 0 ? <div className="lista sin-icono"><div className="fila muted">Todos los trabajadores activos tuvieron al menos una ausencia en el periodo.</div></div> : (
        <div className="tabla-wrap">
          <table className="tabla">
            <thead><tr><th>Trabajador</th><th>Documento</th><th>Cargo</th><th>Área</th><th>Estado</th></tr></thead>
            <tbody>{lista.map((t) => <tr key={t.id}><td>{nombreTrabajador(t)}</td><td>{t.documento || "—"}</td><td>{t.cargo || "—"}</td><td>{t.area || "—"}</td><td><span className="pill verde">Sin ausentismo</span></td></tr>)}</tbody>
          </table>
        </div>
      )}
    </>
  );
}

// Vuelve a donde se abrió el informe (solo rutas internas de la app)
const Volver = ({ a }) => {
  const destino = a && a.startsWith("/") && !a.startsWith("//") ? a : "/informes";
  return <Link className="volver no-imprimir" to={destino}><ChevronLeft size={20} />{destino === "/informes" ? "Informes" : "Volver"}</Link>;
};
