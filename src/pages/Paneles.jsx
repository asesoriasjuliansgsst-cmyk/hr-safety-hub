// =====================================================================
//  PANELES DE LA SECCIÓN "PRINCIPAL" DE CADA SISTEMA
//  Estado general, Historial / Monitoreo, Indicadores,
//  Perfil sociodemográfico y Cumpleaños.
// =====================================================================
import { useCallback, useMemo, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ResponsiveContainer, LineChart, Line, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from "recharts";
import { ChevronLeft, ChevronRight, Cake, FileChartColumn, X, Clock, CalendarDays, UserRound } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { getModulo, getSubmodulo, COLORES_AUSENTISMO, enSistema, tiposDe } from "@/lib/modules";
import { calcularAlertas, sumar, mapasDe, indicadoresSST, trabajadoresEnMes } from "@/lib/registros";
import {
  MESES, MESES_CORTOS, enPeriodo, fmtFecha, fmtNum, hoyISO, nombreTrabajador, normalizar, fechasEntre, festivosColombia,
  edad, diasParaCumple, nombreDia, exportarExcel, horasAusencia, JORNADA_DEFECTO, fmtHora, esFestivo, esPermisoPorHoras, fmtHorasMin,
} from "@/lib/util";
import { Kpi, Tile, Vacio, ModTile, Buscador, FiltroPeriodo, Avatar, BotonesInforme, Icono, TipoPill, useTrabajadores, useVehiculos } from "@/components/app/ui";
import RegistroForm from "@/components/app/RegistroForm";
import { SinEmpresa, useRegistrosEmpresa, ResumenAdmin } from "./Inicio";

const estiloTooltip = { background: "var(--fondo-2)", border: "0.5px solid var(--separador)", borderRadius: 10, color: "var(--texto)" };
const eje = { fill: "var(--texto-2)", fontSize: 12 };
const PALETA = ["#0A5CC2", "#34C759", "#FF9500", "#FF3B30", "#AF52DE", "#5AC8FA", "#FFCC00", "#FF2D55", "#5856D6", "#30B0C7", "#8E8E93"];

// Datos comunes de un sistema
function useSistema() {
  const { mod } = useParams();
  const { empresaId, puedeVer } = useAuth();
  const m = getModulo(mod);
  const todos = useRegistrosEmpresa(empresaId);
  const trabajadores = useTrabajadores(empresaId);
  const vehiculos = useVehiculos(empresaId);
  const subs = useMemo(() => (m ? m.submodulos.filter((s) => puedeVer(mod, s.clave)) : []), [m, mod, puedeVer]);
  const registros = useMemo(() => {
    const claves = new Set(subs.flatMap(tiposDe));
    return todos.filter((r) => enSistema(r, mod) && claves.has(r.tipo));
  }, [todos, subs, mod]);
  const mapas = useMemo(() => mapasDe(trabajadores, vehiculos), [trabajadores, vehiculos]);
  // Submódulo que muestra un tipo de registro (los de módulos repetidos van al que los reúne)
  const subDe = useCallback((tipo) => subs.find((s) => tiposDe(s).includes(tipo)), [subs]);
  return { mod, m, subs, subDe, registros, todos, trabajadores, mapas, empresaId, puedeVer };
}

const nombreSistema = (m) => m.nombre;
const primerNombre = (t) => (t?.nombres || "").split(" ")[0] || "—";
const de = (regs, ...tipos) => regs.filter((r) => tipos.includes(r.tipo));
// Días de ausentismo: ausencias (de SG-SST y RRHH) + incapacidades
const diasAusentismo = (regs) => sumar(de(regs, "ausencias", "ausentismo", "incapacidades"), "dias");
// Sistema con ausentismo (Recursos Humanos o el integrado SST y Talento Humano)
const conTalento = (mod) => mod === "rrhh" || mod === "sst";

function Guardia({ children }) {
  const { mod } = useParams();
  const { empresaId, puedeVer } = useAuth();
  if (!getModulo(mod) || !puedeVer(mod)) return <Navigate to="/" replace />;
  if (!empresaId) return <SinEmpresa />;
  return children;
}

// Tarjeta con título
function Panel({ titulo, children, acciones, className = "" }) {
  return (
    <section className={"panel " + className}>
      <div className="panel-cab"><h2><span className="panel-punto" />{titulo}</h2>{acciones}</div>
      {children}
    </section>
  );
}

// =====================================================================
//  ESTADO GENERAL
// =====================================================================
export function EstadoGeneral() { return <Guardia><EstadoGeneralIn /></Guardia>; }

function EstadoGeneralIn() {
  const { mod, m, subs, subDe, registros, trabajadores, mapas, puedeVer } = useSistema();
  const { esSuper, empresa } = useAuth();
  const hoy = new Date();
  const anio = hoy.getFullYear(), mes = hoy.getMonth() + 1;
  const hoyS = hoyISO();
  const activos = trabajadores.filter((t) => t.estado !== "Retirado");
  const alertas = useMemo(() => calcularAlertas({ registros, trabajadores, puedeVer }), [registros, trabajadores, puedeVer]);
  const delMes = registros.filter((r) => enPeriodo(r.fecha, anio, mes));
  const cumplesMes = activos.filter((t) => t.fechaNacimiento && Number(t.fechaNacimiento.slice(5, 7)) === mes);

  // Indicadores principales según el sistema
  let kpis;
  if (mod === "sst") {
    // SST y Talento Humano: lo más importante de los dos sistemas en un solo tablero
    const enVacaciones = de(registros, "vacaciones").filter((r) => r.fecha <= hoyS && (r.datos.fechaFin || r.fecha) >= hoyS).length;
    const incapacitados = de(registros, "incapacidades").filter((r) => r.fecha <= hoyS && (r.datos.fechaFin || r.fecha) >= hoyS).length;
    const accAnio = de(registros, "accidentes", "accidentesTrabajo").filter((r) => enPeriodo(r.fecha, anio) && !["Incidente", "Enfermedad laboral"].includes(r.datos.tipoEvento)).length;
    const n = trabajadoresEnMes(trabajadores, anio, mes) || activos.length;
    const indice = n ? (diasAusentismo(delMes) / (n * 30)) * 100 : 0;
    kpis = [
      <Kpi key="a" etiqueta="Trabajadores activos" valor={activos.length} icono="Users" color="var(--azul)" />,
      <Kpi key="b" etiqueta="Días de ausentismo" valor={fmtNum(diasAusentismo(delMes))} icono="CalendarX" color="var(--naranja)" pie={`en ${MESES[mes - 1].toLowerCase()} · índice ${fmtNum(Math.round(indice * 10) / 10)} %`} />,
      <Kpi key="c" etiqueta="Accidentes de trabajo" valor={accAnio} icono="Siren" color="var(--rojo)" pie="en el año" />,
      <Kpi key="d" etiqueta="Incapacitados hoy" valor={incapacitados} icono="ClipboardPlus" color="#FF2D55" />,
      <Kpi key="e" etiqueta="En vacaciones hoy" valor={enVacaciones} icono="Plane" color="var(--verde)" />,
      <Kpi key="f" etiqueta="Horas de formación" valor={fmtNum(sumar(de(registros, "formacion", "capacitaciones", "induccion").filter((r) => enPeriodo(r.fecha, anio)), "horas"))} icono="GraduationCap" color="#0A84FF" pie="en el año" />,
      <Kpi key="g" etiqueta="Cumpleaños del mes" valor={cumplesMes.length} icono="Cake" color="#AF52DE" />,
      <Kpi key="h" etiqueta="Alertas" valor={alertas.length} icono="TriangleAlert" color={alertas.length ? "var(--naranja)" : undefined} pie="próximos 30 días" />,
    ];
  } else if (mod === "rrhh") {
    const enVacaciones = de(registros, "vacaciones").filter((r) => r.fecha <= hoyS && (r.datos.fechaFin || r.fecha) >= hoyS).length;
    const incapacitados = de(registros, "incapacidades").filter((r) => r.fecha <= hoyS && (r.datos.fechaFin || r.fecha) >= hoyS).length;
    kpis = [
      <Kpi key="a" etiqueta="Trabajadores activos" valor={activos.length} icono="Users" color="var(--azul)" />,
      <Kpi key="b" etiqueta="Días de ausentismo" valor={fmtNum(diasAusentismo(delMes))} icono="CalendarX" color="var(--naranja)" pie={`en ${MESES[mes - 1].toLowerCase()}`} />,
      <Kpi key="c" etiqueta="Incapacitados hoy" valor={incapacitados} icono="ClipboardPlus" color="var(--rojo)" />,
      <Kpi key="d" etiqueta="En vacaciones hoy" valor={enVacaciones} icono="Plane" color="var(--verde)" />,
      <Kpi key="e" etiqueta="Cumpleaños del mes" valor={cumplesMes.length} icono="Cake" color="#AF52DE" />,
      <Kpi key="f" etiqueta="Alertas" valor={alertas.length} icono="TriangleAlert" color={alertas.length ? "var(--naranja)" : undefined} pie="próximos 30 días" />,
    ];
  } else if (mod === "sgsst") {
    kpis = [
      <Kpi key="a" etiqueta="Trabajadores activos" valor={activos.length} icono="Users" color="var(--azul)" />,
      <Kpi key="b" etiqueta="Accidentes de trabajo" valor={de(registros, "accidentes").filter((r) => enPeriodo(r.fecha, anio) && r.datos.tipoEvento !== "Incidente").length} icono="Siren" color="var(--rojo)" pie="en el año" />,
      <Kpi key="c" etiqueta="Días de ausentismo" valor={sumar(de(delMes, "ausentismo"), "dias")} icono="CalendarX" color="var(--naranja)" pie="este mes" />,
      <Kpi key="d" etiqueta="Horas de capacitación" valor={sumar(de(registros, "capacitaciones").filter((r) => enPeriodo(r.fecha, anio)), "horas")} icono="GraduationCap" color="var(--verde)" pie="en el año" />,
      <Kpi key="e" etiqueta="Alertas" valor={alertas.length} icono="TriangleAlert" color={alertas.length ? "var(--naranja)" : undefined} pie="próximos 30 días" />,
    ];
  } else {
    kpis = [
      <Kpi key="a" etiqueta="Trabajadores activos" valor={activos.length} icono="Users" color="var(--azul)" />,
      <Kpi key="b" etiqueta="Registros del mes" valor={delMes.length} icono="ClipboardList" color={m.color} />,
      <Kpi key="c" etiqueta="Alertas" valor={alertas.length} icono="TriangleAlert" color={alertas.length ? "var(--naranja)" : undefined} pie="próximos 30 días" />,
    ];
  }

  // Tendencia de 6 meses
  const tendencia = Array.from({ length: 6 }, (_, i) => {
    const f = new Date(anio, mes - 6 + i, 1);
    const y = f.getFullYear(), mm = f.getMonth() + 1;
    const rr = registros.filter((r) => enPeriodo(r.fecha, y, mm));
    return conTalento(mod)
      ? { mes: `${MESES_CORTOS[mm - 1]} ${String(y).slice(2)}`, "Días de ausentismo": diasAusentismo(rr), "Horas de ausencia": Math.round((sumar(de(rr, "ausencias", "ausentismo"), "horas") + sumar(de(rr, "citasMedicas"), "horasAusencia")) * 100) / 100 }
      : { mes: `${MESES_CORTOS[mm - 1]} ${String(y).slice(2)}`, Registros: rr.length };
  });
  const series = conTalento(mod) ? ["Días de ausentismo", "Horas de ausencia"] : ["Registros"];

  // Distribución
  let dona;
  if (conTalento(mod)) {
    const mapa = new Map();
    for (const r of de(registros, "ausencias", "ausentismo", "incapacidades").filter((r) => enPeriodo(r.fecha, anio))) {
      const k = r.datos.tipoAusencia || r.datos.causa || r.datos.tipoIncapacidad || "Otro";
      mapa.set(k, (mapa.get(k) || 0) + (Number(r.datos.dias) || 0));
    }
    dona = { titulo: `Días perdidos por tipo de ausencia (${anio})`, datos: [...mapa].map(([name, value]) => ({ name, value, color: COLORES_AUSENTISMO[name] })).filter((d) => d.value > 0) };
  } else {
    dona = { titulo: `Registros por módulo (${anio})`, datos: subs.map((s) => ({ name: s.nombre, value: registros.filter((r) => tiposDe(s).includes(r.tipo) && enPeriodo(r.fecha, anio)).length, color: s.color })).filter((d) => d.value > 0) };
  }

  return (
    <>
      {esSuper && <ResumenAdmin />}
      {esSuper && empresa?.estado === "suspendida" && <div className="banner rojo">Esta empresa está suspendida{empresa.motivoSuspension ? ` (${empresa.motivoSuspension})` : ""}. Sus usuarios no pueden ingresar.</div>}
      <div className="kpis">{kpis}</div>

      <Calendario registros={registros} subDe={subDe} trabajadores={activos} mapas={mapas} />

      <div className="paneles-2">
        <Panel titulo={conTalento(mod) ? "Tendencia de ausentismo (6 meses)" : "Actividad de los últimos 6 meses"}>
          <div style={{ height: 260 }}>
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={tendencia} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--separador)" />
                <XAxis dataKey="mes" tick={eje} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={eje} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={estiloTooltip} formatter={(v, n) => [fmtNum(v), n]} />
                {series.length > 1 && <Legend wrapperStyle={{ fontSize: 12 }} />}
                {series.map((s, i) => <Line key={s} type="monotone" dataKey={s} stroke={i ? "#34C759" : "var(--azul)"} strokeWidth={3} dot={{ r: 3 }} isAnimationActive={false} />)}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel titulo={dona.titulo}>
          {dona.datos.length === 0 ? <div className="sin-datos"><span className="dona-vacia" />Sin datos</div> : (
            <div style={{ height: 260 }}>
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={dona.datos} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="85%" paddingAngle={2} isAnimationActive={false}>
                    {dona.datos.map((d, i) => <Cell key={d.name} fill={d.color || PALETA[i % PALETA.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={estiloTooltip} formatter={(v, n) => [fmtNum(v), n]} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </Panel>
      </div>

      <div className="h2">Módulos de {nombreSistema(m)}</div>
      {subs.length === 0 ? (
        <div className="tarjeta vacio-sistema">
          <span className="mod-tile-icono" style={{ "--c": m.color }}><Icono nombre={m.icono} size={30} /></span>
          <div><b>Este sistema aún no tiene módulos</b><div className="muted">Los módulos de {nombreSistema(m)} se agregarán próximamente.</div></div>
        </div>
      ) : (
        <div className="mod-grilla">
          {subs.map((s) => (
            <ModTile key={s.clave} to={`/m/${mod}/${s.clave}`} icono={s.icono} color={s.color} titulo={s.nombre}
              dato={registros.filter((r) => r.tipo === s.clave && enPeriodo(r.fecha, anio)).length} datoPie={`registros en ${anio}`} />
          ))}
          <ModTile to={`/informes/modulo?m=${mod}`} icono={<FileChartColumn size={30} />} color="#FF2D55" titulo={`Informe de ${nombreSistema(m)}`} desc="Indicadores, gráficas, PDF y Excel" />
        </div>
      )}
    </>
  );
}

const CON_RANGO = ["vacaciones", "ausencias", "incapacidades", "ausentismo"];

// Horas que el trabajador faltó en un día concreto de su ausencia (según su jornada).
// En ausencias de varios días, los domingos y festivos no suman horas.
function horasDelDia(r, f) {
  const d = r.datos || {};
  const fin = d.fechaFin && d.fechaFin >= r.fecha ? d.fechaFin : r.fecha;
  if (fin !== r.fecha && (new Date(f + "T12:00").getDay() === 0 || esFestivo(f))) return 0;
  // Si el registro no tiene jornada (vacaciones, incapacidades), se usa la jornada por defecto con almuerzo
  const jornada = d.jornadaEntrada ? {} : JORNADA_DEFECTO;
  return horasAusencia({ ...jornada, ...d, fecha: f, fechaFin: f, horaInicio: f === r.fecha ? d.horaInicio : "", horaFin: f === fin ? d.horaFin : "" }) || 0;
}

// Ventana emergente del calendario: quiénes faltaron ese día, cuántas horas y cuántos días
function VentanaDia({ fecha, festivo, ausencias, arriba, derecha, onCerrar }) {
  const diasCompletos = ausencias.filter((a) => !a.porHoras).length;
  const horas = ausencias.reduce((s, a) => s + a.horas, 0);
  const personas = new Set(ausencias.map((a) => a.trabajadorId)).size;
  return (
    <div className={"cal-pop" + (arriba ? " arriba" : "") + (derecha ? " derecha" : "")} role="dialog" aria-label={`Ausencias del ${fmtFecha(fecha)}`} onClick={(e) => e.stopPropagation()}>
      <div className="cal-pop-cab">
        <div>
          <b>{nombreDia(fecha)} {fmtFecha(fecha)}</b>
          {festivo && <div className="cal-pop-fest">Festivo: {festivo}</div>}
        </div>
        <button type="button" className="cal-pop-cerrar" onClick={onCerrar} aria-label="Cerrar"><X size={16} /></button>
      </div>
      <div className="cal-pop-totales">
        <div><UserRound size={15} /><b>{personas}</b> {personas === 1 ? "trabajador ausente" : "trabajadores ausentes"}</div>
        <div><CalendarDays size={15} /><b>{diasCompletos}</b> {diasCompletos === 1 ? "día perdido" : "días perdidos"}</div>
        <div><Clock size={15} /><b>{horas ? fmtHorasMin(horas) : "0 horas"}</b> de ausencia</div>
      </div>
      <div className="cal-pop-lista">
        {ausencias.map((a) => (
          <div key={a.id} className="cal-pop-item">
            <div className="cal-pop-nombre">{a.nombre}</div>
            <div className="cal-pop-fila"><TipoPill tipo={a.tipo} /></div>
            <div className="cal-pop-dato">
              <span>{a.porHoras ? "Permiso por horas" : a.total > 1 ? `1 día · día ${a.n} de ${a.total}` : "1 día"}</span>
              <b>{a.horas ? fmtHorasMin(a.horas) : "sin horas laborales"}</b>
            </div>
            {a.rango && <div className="cal-pop-rango">{a.rango}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}

// Calendario mensual con festivos, cumpleaños y novedades
function Calendario({ registros, subDe, trabajadores, mapas }) {
  const hoy = new Date();
  const [ref, setRef] = useState({ y: hoy.getFullYear(), m: hoy.getMonth() + 1 });
  const { y, m } = ref;
  const mover = (d) => setRef(({ y, m }) => { const f = new Date(y, m - 1 + d, 1); return { y: f.getFullYear(), m: f.getMonth() + 1 }; });
  const festivos = festivosColombia(y);
  const pref = `${y}-${String(m).padStart(2, "0")}`;

  // Eventos por día
  const eventos = useMemo(() => {
    const ev = {};
    const add = (dia, e) => { (ev[dia] ||= []).push(e); };
    const aus = {};
    for (const r of registros) {
      const s = subDe(r.tipo);
      if (!s || !r.fecha) continue;
      // Vacaciones, ausencias e incapacidades se pintan en todos los días que duran
      const fin = CON_RANGO.includes(r.tipo) && r.datos.fechaFin >= r.fecha ? r.datos.fechaFin : r.fecha;
      const todas = fechasEntre(r.fecha, fin);
      const esAus = CON_RANGO.includes(r.tipo) && s.porTrabajador;
      const tipo = r.datos.tipoAusencia || r.datos.causa || (r.tipo === "incapacidades" ? r.datos.tipoIncapacidad || "Incapacidad" : s.nombre);
      const porHoras = esAus && esPermisoPorHoras({ ...r.datos, fecha: r.fecha });
      todas.forEach((f, k) => {
        if (!f.startsWith(pref)) return;
        add(f, { id: r.id + f, color: s.color, aus: esAus, texto: s.porTrabajador ? primerNombre(mapas.trabajadores.get(r.trabajadorId)) : s.nombre, titulo: `${s.nombre}${s.porTrabajador ? " · " + nombreTrabajador(mapas.trabajadores.get(r.trabajadorId)) : ""}` });
        if (esAus) (aus[f] ||= []).push({
          id: r.id + f, trabajadorId: r.trabajadorId, nombre: nombreTrabajador(mapas.trabajadores.get(r.trabajadorId)), tipo, porHoras,
          horas: horasDelDia(r, f), n: k + 1, total: todas.length,
          rango: porHoras ? `${r.datos.horaInicio ? fmtHora(r.datos.horaInicio) : "Ingreso"} – ${r.datos.horaFin ? fmtHora(r.datos.horaFin) : "Salida"}` : "",
        });
      });
    }
    for (const t of trabajadores) {
      if (!t.fechaNacimiento || Number(t.fechaNacimiento.slice(5, 7)) !== m) continue;
      add(`${pref}-${t.fechaNacimiento.slice(8, 10)}`, { id: "c" + t.id, cumple: true, texto: primerNombre(t), titulo: `Cumpleaños de ${nombreTrabajador(t)}` });
    }
    return { ev, aus };
  }, [registros, trabajadores, pref, m, mapas, subDe]); // eslint-disable-line react-hooks/exhaustive-deps
  // Día con la ventana emergente abierta (al pasar el cursor, o al tocar en el celular)
  const [abierto, setAbierto] = useState(null);
  const [fijo, setFijo] = useState(false);

  const primero = new Date(y, m - 1, 1);
  const offset = (primero.getDay() + 6) % 7; // semana inicia el lunes
  const diasMes = new Date(y, m, 0).getDate();
  const celdas = [...Array(offset).fill(null), ...Array.from({ length: diasMes }, (_, i) => i + 1)];
  const hoyS = hoyISO();

  return (
    <Panel titulo={`Calendario · ${MESES[m - 1]} ${y}`} acciones={
      <div className="cal-nav">
        <button className="btn-icono" onClick={() => mover(-1)} aria-label="Mes anterior"><ChevronLeft size={18} /></button>
        <button className="btn texto" onClick={() => setRef({ y: hoy.getFullYear(), m: hoy.getMonth() + 1 })}>Hoy</button>
        <button className="btn-icono" onClick={() => mover(1)} aria-label="Mes siguiente"><ChevronRight size={18} /></button>
      </div>
    }>
      <div className="cal">
        {["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"].map((d) => <div key={d} className="cal-dsem">{d}</div>)}
        {celdas.map((d, i) => {
          if (!d) return <div key={"v" + i} className="cal-dia vacio" />;
          const f = `${pref}-${String(d).padStart(2, "0")}`;
          const fest = festivos[f];
          const ev = eventos.ev[f] || [];
          const ausDia = eventos.aus[f] || [];
          const con = ausDia.length > 0;
          const fila = Math.floor(i / 7), filas = Math.ceil(celdas.length / 7);
          return (
            <div key={f} className={"cal-dia" + (fest ? " festivo" : "") + (f === hoyS ? " hoy" : "") + (i % 7 === 6 ? " domingo" : "") + (con ? " con-aus" : "") + (abierto === f ? " activo" : "")}
              tabIndex={con ? 0 : undefined} aria-haspopup={con ? "dialog" : undefined}
              onMouseEnter={con ? () => { if (!fijo) setAbierto(f); } : undefined}
              onMouseLeave={con ? () => { if (!fijo) setAbierto(null); } : undefined}
              onFocus={con ? () => setAbierto(f) : undefined}
              onBlur={con ? (e) => { if (!e.currentTarget.contains(e.relatedTarget)) { setAbierto(null); setFijo(false); } } : undefined}
              onClick={con ? () => { if (abierto === f && fijo) { setAbierto(null); setFijo(false); } else { setAbierto(f); setFijo(true); } } : undefined}
              onKeyDown={con ? (e) => { if (e.key === "Escape") { setAbierto(null); setFijo(false); } } : undefined}>
              {con && <span className="cal-aus-cifra" aria-hidden="true">{ausDia.length}</span>}
              <div className="cal-num">{d}</div>
              {fest && <div className="cal-fest" title={fest}>{fest}</div>}
              {ev.slice(0, 3).map((e) => (
                <div key={e.id} className={"cal-ev" + (e.cumple ? " cumple" : "")} style={e.color ? { "--c": e.color } : undefined} title={e.aus ? undefined : e.titulo}>
                  {e.cumple && <Cake size={11} />}{e.texto}
                </div>
              ))}
              {ev.length > 3 && <div className="cal-mas" title={con ? undefined : ev.slice(3).map((e) => e.titulo).join("\n")}>+{ev.length - 3} más</div>}
              {abierto === f && con && (
                <VentanaDia fecha={f} festivo={fest} ausencias={ausDia} arriba={fila >= filas - 2 && filas > 3} derecha={i % 7 >= 4}
                  onCerrar={() => { setAbierto(null); setFijo(false); }} />
              )}
            </div>
          );
        })}
      </div>
    </Panel>
  );
}

// =====================================================================
//  HISTORIAL / MONITOREO
// =====================================================================
export function Historial() { return <Guardia><HistorialIn /></Guardia>; }

function HistorialIn() {
  const { mod, subs, subDe, registros, mapas } = useSistema();
  const [anio, setAnio] = useState(new Date().getFullYear());
  const [mes, setMes] = useState(0);
  const [tipo, setTipo] = useState("");
  const [q, setQ] = useState("");
  const [form, setForm] = useState(null);
  const esDe = (r) => !tipo || tiposDe(subDe(r.tipo)).includes(tipo);

  const lista = useMemo(() => {
    const n = normalizar(q);
    return registros
      .filter((r) => enPeriodo(r.fecha, anio, mes) && esDe(r))
      .filter((r) => !n || normalizar(nombreTrabajador(mapas.trabajadores.get(r.trabajadorId)) + " " + (mapas.trabajadores.get(r.trabajadorId)?.documento || "") + " " + Object.values(r.datos || {}).join(" ")).includes(n))
      .sort((a, b) => (b.actualizado || b.fecha || "").localeCompare(a.actualizado || a.fecha || ""));
  }, [registros, anio, mes, tipo, q, mapas]); // eslint-disable-line react-hooks/exhaustive-deps

  const porMes = Array.from({ length: 12 }, (_, i) => ({ mes: MESES_CORTOS[i], Registros: registros.filter((r) => enPeriodo(r.fecha, anio, i + 1) && esDe(r)).length }));

  return (
    <>
      <FiltroPeriodo anio={anio} mes={mes} onAnio={setAnio} onMes={setMes}>
        <div className="campo"><label>Módulo</label>
          <select className="select" value={tipo} onChange={(e) => setTipo(e.target.value)}><option value="">Todos</option>{subs.map((s) => <option key={s.clave} value={s.clave}>{s.nombre}</option>)}</select>
        </div>
      </FiltroPeriodo>
      <Panel titulo={`Monitoreo de registros ${anio}`}>
        <div style={{ height: 220 }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={porMes} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--separador)" />
              <XAxis dataKey="mes" tick={eje} axisLine={false} tickLine={false} interval={0} />
              <YAxis allowDecimals={false} tick={eje} axisLine={false} tickLine={false} />
              <Tooltip cursor={{ fill: "var(--relleno)" }} contentStyle={estiloTooltip} />
              <Bar dataKey="Registros" fill="var(--azul)" radius={[4, 4, 0, 0]} maxBarSize={36} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Panel>
      <div style={{ margin: "16px 0 14px" }}><Buscador valor={q} onChange={setQ} placeholder="Buscar por trabajador, documento o texto" /></div>
      {lista.length === 0 ? <div className="lista"><Vacio texto="No hay movimientos para este periodo." /></div> : (
        <div className="lista">
          {lista.slice(0, 300).map((r) => {
            const s = subDe(r.tipo);
            const t = mapas.trabajadores.get(r.trabajadorId);
            if (!s) return null;
            return (
              <button key={r.id} className="fila" onClick={() => setForm({ registro: r, sub: getSubmodulo(r.modulo, r.tipo) || s })}>
                <Tile icono={s.icono} color={s.color} />
                <div className="cuerpo">
                  <div className="t1">{s.nombre}{t ? ` · ${nombreTrabajador(t)}` : ""}</div>
                  <div className="t2">{fmtFecha(r.fecha)}{r.area ? ` · ${r.area}` : ""}{r.actualizado ? ` · actualizado ${new Date(r.actualizado).toLocaleString("es-CO", { dateStyle: "short", timeStyle: "short" })}` : ""}</div>
                </div>
                <ChevronRight size={18} className="chevron" />
              </button>
            );
          })}
        </div>
      )}
      <p className="muted" style={{ fontSize: 13 }}>{lista.length} movimientos{lista.length > 300 ? " (se muestran los 300 más recientes)" : ""}.</p>
      {form && <RegistroForm modulo={form.registro?.modulo || mod} sub={form.sub} registro={form.registro} onCerrar={() => setForm(null)} />}
    </>
  );
}

// =====================================================================
//  INDICADORES
// =====================================================================
export function Indicadores() { return <Guardia><IndicadoresIn /></Guardia>; }

function IndicadoresIn() {
  const { mod, m, subs, registros, trabajadores } = useSistema();
  const [anio, setAnio] = useState(new Date().getFullYear());
  const [mes, setMes] = useState(0);
  const meses = mes ? [mes] : Array.from({ length: 12 }, (_, i) => i + 1);
  const tiene = (c) => subs.some((s) => s.clave === c);

  let filas, columnas, grafico, kpis;
  if (mod === "sst") {
    // Indicadores integrados: mínimos de SST (Res. 0312 de 2019) + ausentismo y talento humano
    const sst = indicadoresSST(registros, trabajadores, anio, mes);
    filas = sst.map((i) => {
      const rr = registros.filter((r) => enPeriodo(r.fecha, anio, i.mes));
      const eventos = de(rr, "ausencias", "ausentismo", "incapacidades").length;
      return {
        Mes: MESES[i.mes - 1], Trabajadores: i.trabajadores, "Eventos de ausencia": eventos, "Días de ausencia": i.diasAusencia, "% Ausentismo": i.ausentismo,
        "Accidentes de trabajo": i.accidentes, "Días perdidos por AT": i.diasAT, "Frecuencia AT": i.frecuencia, "Severidad AT": i.severidad, "Mortalidad AT": i.mortalidad,
        "Enfermedad laboral": i.enfermedades, "Horas extras": sumar(de(rr, "horasExtras"), "cantidad"), "Horas de formación": sumar(de(rr, "formacion", "capacitaciones", "induccion"), "horas"),
      };
    });
    grafico = "% Ausentismo";
    const tot = (k) => filas.reduce((x, f) => x + f[k], 0);
    const prom = (k) => (filas.length ? tot(k) / filas.length : 0);
    kpis = [
      ["% Ausentismo promedio", fmtNum(prom("% Ausentismo")) + " %", "CalendarX", "var(--naranja)"],
      ["Días de ausencia", fmtNum(tot("Días de ausencia")), "ClipboardPlus", "#FF2D55"],
      ["Accidentes de trabajo", tot("Accidentes de trabajo"), "Siren", "var(--rojo)"],
      ["Frecuencia AT promedio", fmtNum(prom("Frecuencia AT")), "ChartLine", "var(--azul)"],
      ["Severidad AT promedio", fmtNum(prom("Severidad AT")), "ChartColumn", "#AF52DE"],
      ["Horas de formación", fmtNum(tot("Horas de formación")), "Presentation", "var(--verde)"],
    ];
  } else if (mod === "rrhh") {
    filas = meses.map((mm) => {
      const n = trabajadoresEnMes(trabajadores, anio, mm) || 0;
      const rr = registros.filter((r) => enPeriodo(r.fecha, anio, mm));
      const diasAus = sumar(de(rr, "ausencias"), "dias"), diasInc = sumar(de(rr, "incapacidades"), "dias");
      const eventos = de(rr, "ausencias", "incapacidades").length;
      return {
        Mes: MESES[mm - 1], Trabajadores: n, "Eventos de ausencia": eventos, "Días ausencia": diasAus, "Días incapacidad": diasInc,
        "% Ausentismo": n ? ((diasAus + diasInc) / (n * 30)) * 100 : 0,
        "Frecuencia (eventos x 100 trab.)": n ? (eventos / n) * 100 : 0,
        "Accidentes": de(rr, "accidentesTrabajo").filter((r) => r.datos.tipoEvento !== "Incidente").length,
        "Horas extras": sumar(de(rr, "horasExtras"), "cantidad"),
        "Horas de formación": sumar(de(rr, "formacion", "induccion"), "horas"),
      };
    });
    grafico = "% Ausentismo";
    const tot = (k) => filas.reduce((s, f) => s + f[k], 0);
    const prom = filas.length ? filas.reduce((s, f) => s + f["% Ausentismo"], 0) / filas.length : 0;
    kpis = [
      ["% Ausentismo promedio", fmtNum(prom) + " %", "CalendarX", "var(--naranja)"],
      ["Días perdidos", fmtNum(tot("Días ausencia") + tot("Días incapacidad")), "ClipboardPlus", "var(--rojo)"],
      ["Accidentes de trabajo", tot("Accidentes"), "TriangleAlert", "#FF2D55"],
      ["Horas extras", fmtNum(tot("Horas extras")), "Timer", "var(--azul)"],
      ["Horas de formación", fmtNum(tot("Horas de formación")), "Presentation", "var(--verde)"],
    ];
  } else if (mod === "sgsst") {
    filas = indicadoresSST(registros, trabajadores, anio, mes).map((i) => ({
      Mes: MESES[i.mes - 1], Trabajadores: i.trabajadores, Accidentes: i.accidentes, "Días perdidos": i.diasAT,
      "Frecuencia AT": i.frecuencia, "Severidad AT": i.severidad, "Mortalidad AT": i.mortalidad, "% Ausentismo": i.ausentismo,
    }));
    grafico = "Frecuencia AT";
    const tot = (k) => filas.reduce((s, f) => s + f[k], 0);
    kpis = [
      ["Accidentes de trabajo", tot("Accidentes"), "Siren", "var(--rojo)"],
      ["Días perdidos por AT", tot("Días perdidos"), "CalendarX", "var(--naranja)"],
      ["Frecuencia promedio", fmtNum(filas.length ? tot("Frecuencia AT") / filas.length : 0), "ChartLine", "var(--azul)"],
      ["Severidad promedio", fmtNum(filas.length ? tot("Severidad AT") / filas.length : 0), "ChartColumn", "#AF52DE"],
    ];
  } else {
    filas = meses.map((mm) => Object.fromEntries([["Mes", MESES[mm - 1]], ...subs.map((s) => [s.nombre, registros.filter((r) => tiposDe(s).includes(r.tipo) && enPeriodo(r.fecha, anio, mm)).length])]));
    grafico = subs[0]?.nombre;
    kpis = subs.slice(0, 5).map((s) => [s.nombre, filas.reduce((t, f) => t + f[s.nombre], 0), s.icono, s.color]);
  }
  columnas = filas[0] ? Object.keys(filas[0]) : [];

  if (mod === "pesv" && !subs.length) return <div className="lista"><Vacio texto={`${nombreSistema(m)} aún no tiene módulos con indicadores.`} /></div>;

  return (
    <>
      <div className="cabecera no-imprimir">
        <p className="subtitulo" style={{ margin: 0 }}>{mod === "sst" ? "Indicadores mínimos de SST (Resolución 0312 de 2019), ausentismo, horas extras y formación" : mod === "sgsst" ? "Indicadores mínimos (Resolución 0312 de 2019)" : mod === "rrhh" ? "Ausentismo, accidentalidad, horas extras y formación" : "Registros por módulo"}</p>
        <BotonesInforme onExcel={() => exportarExcel(`indicadores_${mod}_${anio}`, [{ nombre: "Indicadores", filas: filas.map((f) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, typeof v === "number" ? Math.round(v * 100) / 100 : v]))) }])} />
      </div>
      <FiltroPeriodo anio={anio} mes={mes} onAnio={setAnio} onMes={setMes} />
      <div className="kpis">{kpis.map(([e, v, i, c]) => <Kpi key={e} etiqueta={e} valor={v} icono={i} color={c} />)}</div>
      {grafico && (
        <Panel titulo={`${grafico} por mes`}>
          <div style={{ height: 240 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={filas} margin={{ top: 10, right: 8, left: -14, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--separador)" />
                <XAxis dataKey="Mes" tick={eje} axisLine={false} tickLine={false} interval={0} tickFormatter={(v) => v.slice(0, 3)} />
                <YAxis tick={eje} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: "var(--relleno)" }} contentStyle={estiloTooltip} formatter={(v) => [fmtNum(v), grafico]} />
                <Bar dataKey={grafico} fill="var(--azul)" radius={[4, 4, 0, 0]} maxBarSize={36} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      )}
      <div className="tabla-wrap" style={{ marginTop: 16 }}>
        <table className="tabla">
          <thead><tr>{columnas.map((c) => <th key={c} className={c === "Mes" ? "" : "num"}>{c}</th>)}</tr></thead>
          <tbody>{filas.map((f) => <tr key={f.Mes}>{columnas.map((c) => <td key={c} className={c === "Mes" ? "" : "num"}>{typeof f[c] === "number" ? fmtNum(f[c]) : f[c]}</td>)}</tr>)}</tbody>
        </table>
      </div>
      {mod === "sst" && <p className="muted" style={{ fontSize: 12.5 }}>% Ausentismo = días de ausencia (ausencias e incapacidades) ÷ (trabajadores × 30 días) × 100. Frecuencia AT = accidentes ÷ trabajadores × 100. Severidad AT = días perdidos por AT ÷ trabajadores × 100 (Resolución 0312 de 2019).</p>}
      {mod === "rrhh" && <p className="muted" style={{ fontSize: 12.5 }}>% Ausentismo = (días de ausencia + días de incapacidad) ÷ (trabajadores × 30 días) × 100. {!tiene("ausencias") && "El módulo de ausentismo no está habilitado."}</p>}
    </>
  );
}

// =====================================================================
//  PERFIL SOCIODEMOGRÁFICO
// =====================================================================
export function PerfilSociodemografico() { return <Guardia><PerfilIn /></Guardia>; }

function rango(v, cortes) {
  if (v === null || v === undefined) return "Sin dato";
  for (const [hasta, et] of cortes) if (v <= hasta) return et;
  return cortes[cortes.length - 1][1];
}

function PerfilIn() {
  const { trabajadores } = useSistema();
  const [area, setArea] = useState("");
  const areas = [...new Set(trabajadores.map((t) => t.area).filter(Boolean))].sort();
  const lista = trabajadores.filter((t) => t.estado !== "Retirado" && (!area || t.area === area));
  const antig = (t) => (t.fechaIngreso ? edad(t.fechaIngreso) : null);

  const variables = [
    ["Género", (t) => t.genero],
    ["Rango de edad", (t) => rango(edad(t.fechaNacimiento), [[17, "Menor de 18"], [25, "18 a 25 años"], [35, "26 a 35 años"], [45, "36 a 45 años"], [55, "46 a 55 años"], [200, "Más de 55 años"]])],
    ["Antigüedad en la empresa", (t) => rango(antig(t), [[0, "Menos de 1 año"], [2, "1 a 2 años"], [5, "3 a 5 años"], [10, "6 a 10 años"], [200, "Más de 10 años"]])],
    ["Área", (t) => t.area],
    ["Cargo", (t) => t.cargo],
    ["Tipo de contrato", (t) => t.tipoContrato],
    ["Estado civil", (t) => t.estadoCivil],
    ["Nivel de escolaridad", (t) => t.escolaridad],
    ["Estrato", (t) => (t.estrato ? "Estrato " + t.estrato : "")],
    ["Vivienda", (t) => t.tipoVivienda],
    ["Personas a cargo", (t) => (t.personasACargo === undefined || t.personasACargo === "" ? "" : Number(t.personasACargo) >= 4 ? "4 o más" : String(t.personasACargo))],
    ["EPS", (t) => t.eps],
    ["Fondo de pensiones", (t) => t.afp],
    ["Nivel de riesgo ARL", (t) => (t.nivelRiesgo ? "Riesgo " + t.nivelRiesgo : "")],
    ["Grupo sanguíneo", (t) => t.grupoSanguineo],
  ];
  const tablas = variables.map(([nombre, f]) => {
    const c = new Map();
    for (const t of lista) { const k = f(t) || "Sin dato"; c.set(k, (c.get(k) || 0) + 1); }
    return { nombre, filas: [...c].sort((a, b) => (a[0] === "Sin dato") - (b[0] === "Sin dato") || b[1] - a[1]) };
  });
  const edades = lista.map((t) => edad(t.fechaNacimiento)).filter((x) => x !== null);
  const antigs = lista.map(antig).filter((x) => x !== null);
  const mujeres = lista.filter((t) => t.genero === "Femenino").length;

  function excel() {
    exportarExcel("perfil_sociodemografico", [
      { nombre: "Resumen", filas: tablas.flatMap((tb) => tb.filas.map(([k, v]) => ({ Variable: tb.nombre, Categoría: k, Trabajadores: v, Porcentaje: lista.length ? Math.round((v / lista.length) * 1000) / 10 : 0 }))) },
      { nombre: "Trabajadores", filas: lista.map((t) => ({ Nombre: nombreTrabajador(t), Documento: t.documento, Edad: edad(t.fechaNacimiento) ?? "", ...Object.fromEntries(variables.map(([n, f]) => [n, f(t) || ""])) })) },
    ]);
  }

  return (
    <>
      <div className="cabecera no-imprimir">
        <div className="filtros" style={{ margin: 0 }}>
          <div className="campo"><label>Área</label>
            <select className="select" value={area} onChange={(e) => setArea(e.target.value)}><option value="">Todas</option>{areas.map((a) => <option key={a}>{a}</option>)}</select>
          </div>
        </div>
        <BotonesInforme onExcel={excel} />
      </div>
      <div className="kpis">
        <Kpi etiqueta="Trabajadores activos" valor={lista.length} icono="Users" color="var(--azul)" />
        <Kpi etiqueta="Edad promedio" valor={edades.length ? fmtNum(Math.round(edades.reduce((a, b) => a + b, 0) / edades.length)) + " años" : "—"} icono="Cake" color="#AF52DE" />
        <Kpi etiqueta="Mujeres" valor={lista.length ? fmtNum(Math.round((mujeres / lista.length) * 100)) + " %" : "—"} icono="UsersRound" color="#FF2D55" />
        <Kpi etiqueta="Antigüedad promedio" valor={antigs.length ? fmtNum(Math.round((antigs.reduce((a, b) => a + b, 0) / antigs.length) * 10) / 10) + " años" : "—"} icono="Clock" color="var(--verde)" />
      </div>
      {lista.length === 0 ? <div className="lista"><Vacio texto="No hay trabajadores activos." /></div> : (
        <div className="perfil-grilla">
          {tablas.map((tb, i) => (
            <Panel key={tb.nombre} titulo={tb.nombre}>
              <div className="barras">
                {tb.filas.map(([k, v]) => (
                  <div key={k} className={"barra-fila" + (k === "Sin dato" ? " tenue" : "")}>
                    <div className="barra-et"><span>{k}</span><b>{v} · {Math.round((v / lista.length) * 100)} %</b></div>
                    <div className="barra-fondo"><div className="barra" style={{ width: `${(v / lista.length) * 100}%`, background: PALETA[i % PALETA.length] }} /></div>
                  </div>
                ))}
              </div>
            </Panel>
          ))}
        </div>
      )}
      <p className="muted" style={{ fontSize: 12.5 }}>Los datos salen de la hoja de vida de cada trabajador (sección "Perfil sociodemográfico").</p>
    </>
  );
}

// =====================================================================
//  CUMPLEAÑOS
// =====================================================================
export function Cumpleanos() { return <Guardia><CumpleanosIn /></Guardia>; }

function CumpleanosIn() {
  const { trabajadores } = useSistema();
  const hoy = new Date();
  const [mes, setMes] = useState(hoy.getMonth() + 1);
  const activos = trabajadores.filter((t) => t.estado !== "Retirado" && t.fechaNacimiento);
  const proximos = activos.filter((t) => diasParaCumple(t.fechaNacimiento) <= 7).sort((a, b) => diasParaCumple(a.fechaNacimiento) - diasParaCumple(b.fechaNacimiento));
  const delMes = activos.filter((t) => Number(t.fechaNacimiento.slice(5, 7)) === mes).sort((a, b) => a.fechaNacimiento.slice(8).localeCompare(b.fechaNacimiento.slice(8)));
  const sinFecha = trabajadores.filter((t) => t.estado !== "Retirado" && !t.fechaNacimiento).length;

  const Fila = ({ t }) => {
    const d = diasParaCumple(t.fechaNacimiento);
    const fc = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + d);
    const fechaCumple = `${fc.getFullYear()}-${String(fc.getMonth() + 1).padStart(2, "0")}-${String(fc.getDate()).padStart(2, "0")}`;
    const cumplira = (edad(t.fechaNacimiento) ?? 0) + (d === 0 ? 0 : 1);
    return (
      <Link to={`/trabajadores/${t.id}`} className="fila">
        <Avatar t={t} />
        <div className="cuerpo">
          <div className="t1">{nombreTrabajador(t)}</div>
          <div className="t2">{t.cargo || "—"} · {t.area || "—"} · {d === 0 ? `cumple ${edad(t.fechaNacimiento)} años hoy` : `cumple ${cumplira} años el ${nombreDia(fechaCumple).toLowerCase()} ${fmtFecha(fechaCumple)}`}</div>
        </div>
        <span className={"pill " + (d === 0 ? "verde" : d <= 7 ? "naranja" : "gris")}>{d === 0 ? "¡Hoy!" : d === 1 ? "Mañana" : `En ${d} días`}</span>
      </Link>
    );
  };

  return (
    <>
      <div className="kpis">
        <Kpi etiqueta="Cumpleaños hoy" valor={activos.filter((t) => diasParaCumple(t.fechaNacimiento) === 0).length} icono="Cake" color="var(--verde)" />
        <Kpi etiqueta="Próximos 7 días" valor={proximos.length} icono="Cake" color="var(--naranja)" />
        <Kpi etiqueta={`En ${MESES[mes - 1].toLowerCase()}`} valor={delMes.length} icono="Cake" color="#AF52DE" />
      </div>
      {proximos.length > 0 && (<>
        <div className="h-seccion">Próximos 7 días</div>
        <div className="lista">{proximos.map((t) => <Fila key={t.id} t={t} />)}</div>
      </>)}
      <div className="meses-chips no-imprimir">
        {MESES.map((n, i) => <button key={n} className={"chip" + (mes === i + 1 ? " activo" : "")} onClick={() => setMes(i + 1)}>{n.slice(0, 3)}</button>)}
      </div>
      <div className="h-seccion">Cumpleaños de {MESES[mes - 1].toLowerCase()}</div>
      {delMes.length === 0 ? <div className="lista"><Vacio texto="Nadie cumple años en este mes." /></div> : <div className="lista">{delMes.map((t) => <Fila key={t.id} t={t} />)}</div>}
      {sinFecha > 0 && <p className="muted" style={{ fontSize: 13 }}>{sinFecha} trabajadores no tienen fecha de nacimiento en su hoja de vida.</p>}
    </>
  );
}
