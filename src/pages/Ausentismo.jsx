// =====================================================================
//  CONTROL DE AUSENTISMO (Recursos Humanos)
//  Registro, control y monitoreo de ausencias: permisos por días o por
//  horas, incapacidades, citas, vacaciones, etc. Incluye calendario con
//  festivos de Colombia, indicadores, exportación a PDF y Excel.
// =====================================================================
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, Plus, FileText, FileSpreadsheet, Search, X, Clock, Info, Check, CalendarDays, List, CalendarX } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { useAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { getSubmodulo, TIPOS_AUSENCIA, COLOR_AUSENCIA } from "@/lib/modules";
import { guardarRegistro, filasExcel, mapasDe } from "@/lib/registros";
import {
  hoyISO, fmtFecha, fmtDuracion, fmtHora, minutosEntre, diasEntre, fechasEntre, nombreDia, esFestivo, festivosColombia,
  enPeriodo, normalizar, nombreTrabajador, exportarExcel, MESES, MESES_CORTOS,
} from "@/lib/util";
import { Hoja, Kpi, Vacio, EncabezadoInforme, Firmas, aniosDisponibles, useTrabajadores, useAviso, useDialogo } from "@/components/app/ui";
import { SinEmpresa, useRegistrosEmpresa } from "./Inicio";

const SUB = () => getSubmodulo("rrhh", "ausencias");
const colorTipo = (t) => COLOR_AUSENCIA[t] || "#8E8E93";
const abreviar = (t) => { const p = `${t?.nombres || ""}`.trim().split(" ")[0]; const a = `${t?.apellidos || ""}`.trim(); return `${p} ${a ? a[0] + "." : ""}`.trim(); };

// "El Viernes 13/11/2026" o "Del Lunes 10/11/2026 al Miércoles 12/11/2026"
export function textoPeriodo(d) {
  if (!d?.fecha) return "—";
  if (!d.fechaFin || d.fechaFin === d.fecha) return `El ${nombreDia(d.fecha)} ${fmtFecha(d.fecha)}`;
  return `Del ${nombreDia(d.fecha)} ${fmtFecha(d.fecha)} al ${nombreDia(d.fechaFin)} ${fmtFecha(d.fechaFin)}`;
}

// Resalta en el texto lo que la persona escribió en el buscador
function Resaltar({ texto, q }) {
  const t = String(texto || "");
  if (!q) return t;
  const i = normalizar(t).indexOf(normalizar(q));
  if (i < 0) return t;
  return <>{t.slice(0, i)}<mark>{t.slice(i, i + q.length)}</mark>{t.slice(i + q.length)}</>;
}

function BuscadorTrabajador({ trabajadores, valor, onChange }) {
  const [q, setQ] = useState("");
  const [abierto, setAbierto] = useState(false);
  const elegido = trabajadores.find((t) => t.id === valor);
  const lista = useMemo(() => {
    const n = normalizar(q);
    if (!n) return trabajadores.filter((t) => t.estado !== "Retirado").slice(0, 8);
    return trabajadores.filter((t) => normalizar(`${nombreTrabajador(t)} ${t.documento}`).includes(n)).slice(0, 12);
  }, [q, trabajadores]);

  if (elegido) {
    return (
      <div className="aus-elegido">
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="aus-elegido-nombre">{nombreTrabajador(elegido).toUpperCase()} <span className={"pill " + (elegido.estado === "Retirado" ? "gris" : "verde")}>{elegido.estado || "Activo"}</span></div>
          <div className="aus-elegido-dato">{elegido.tipoDocumento || "CC"} {elegido.documento} · {String(elegido.cargo || "").toUpperCase()} - {String(elegido.area || "").toUpperCase()}</div>
        </div>
        <button type="button" className="aus-quitar" aria-label="Cambiar trabajador" onClick={() => { onChange(""); setQ(""); }}><X size={18} /></button>
      </div>
    );
  }
  return (
    <div className="aus-buscador">
      <div className="buscador"><Search size={16} />
        <input id="aus-trab" className="input" autoComplete="off" placeholder="Buscar por nombre o documento" value={q}
          onChange={(e) => { setQ(e.target.value); setAbierto(true); }} onFocus={() => setAbierto(true)} />
      </div>
      {abierto && (
        <div className="aus-sugerencias">
          {lista.length === 0 && <div className="aus-sug muted">Sin coincidencias</div>}
          {lista.map((t) => (
            <button type="button" key={t.id} className="aus-sug" onMouseDown={(e) => e.preventDefault()} onClick={() => { onChange(t.id); setAbierto(false); }}>
              <div><b><Resaltar texto={nombreTrabajador(t).toUpperCase()} q={q} /></b> <span className="aus-doc">{t.tipoDocumento || "CC"} <Resaltar texto={t.documento} q={q} /></span> <span className={"pill " + (t.estado === "Retirado" ? "gris" : "verde")}>{t.estado || "Activo"}</span></div>
              <div className="aus-cargo">{String(t.cargo || "").toUpperCase()} - {String(t.area || "").toUpperCase()}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// Formulario "Nueva ausencia"
export function FormAusencia({ registro, trabajadorId, onCerrar }) {
  const { empresaId, usuario, puedeEditar } = useAuth();
  const trabajadores = useTrabajadores(empresaId);
  const avisar = useAviso();
  const dialogo = useDialogo();
  const [tId, setTId] = useState(registro?.trabajadorId || trabajadorId || "");
  const [d, setD] = useState(() => ({ estado: "Pendiente", ...(registro?.datos || {}) }));
  const [error, setError] = useState("");
  const set = (k) => (e) => setD((x) => ({ ...x, [k]: e.target.value }));

  const minutos = minutosEntre(d.horaSalida, d.horaEntrada);
  const porHoras = minutos > 0 && (!d.fechaFin || d.fechaFin === d.fecha);
  const dias = porHoras ? 0 : diasEntre(d.fecha, d.fechaFin || d.fecha);
  const festivo = esFestivo(d.fecha);

  async function guardar(e) {
    e.preventDefault();
    setError("");
    if (!tId) return setError("Seleccione el trabajador.");
    if (!d.tipoAusencia) return setError("Seleccione el tipo de ausentismo.");
    if (!d.fecha || !d.fechaFin) return setError("Indique la fecha de inicio y de fin.");
    if (d.fechaFin < d.fecha) return setError("La fecha de fin no puede ser anterior a la de inicio.");
    if ((d.horaSalida || d.horaEntrada) && !minutos) return setError("La hora de entrada debe ser posterior a la hora de salida.");
    await guardarRegistro({ id: registro?.id, empresaId, modulo: "rrhh", tipo: "ausencias", trabajadorId: tId, usuarioId: usuario.id,
      datos: { ...d, dias, minutos, registrado: d.registrado || hoyISO() } });
    avisar(registro ? "Ausencia actualizada" : "Ausencia registrada");
    onCerrar();
  }
  async function eliminar() {
    if (!(await dialogo.confirmar({ titulo: "¿Eliminar esta ausencia?", mensaje: "Esta acción no se puede deshacer.", boton: "Eliminar", peligro: true }))) return;
    await db.registros.delete(registro.id);
    avisar("Ausencia eliminada");
    onCerrar();
  }

  return (
    <Hoja titulo={registro ? "Editar ausencia" : "Nueva ausencia"} onCerrar={onCerrar}
      acciones={puedeEditar && <button className="btn texto" form="f-aus" style={{ fontWeight: 700 }}>Guardar</button>}>
      <form id="f-aus" className="aus-form" onSubmit={guardar}>
        <fieldset disabled={!puedeEditar} style={{ border: 0, padding: 0, margin: 0, display: "grid", gap: 16 }}>
          <div className="campo"><label htmlFor="aus-trab">Trabajador <span className="req">*</span></label>
            <BuscadorTrabajador trabajadores={trabajadores} valor={tId} onChange={setTId} />
          </div>
          <div className="campo"><label htmlFor="aus-tipo">Tipo de ausentismo <span className="req">*</span></label>
            <select id="aus-tipo" className="select" value={d.tipoAusencia || ""} onChange={set("tipoAusencia")}>
              <option value="">— Seleccionar —</option>
              {TIPOS_AUSENCIA.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div className="form-grid">
            <div className="campo"><label htmlFor="aus-ini">Fecha de inicio <span className="req">*</span></label>
              <input id="aus-ini" className="input" type="date" value={d.fecha || ""} onChange={(e) => setD((x) => ({ ...x, fecha: e.target.value, fechaFin: !x.fechaFin || x.fechaFin < e.target.value ? e.target.value : x.fechaFin }))} />
            </div>
            <div className="campo"><label htmlFor="aus-fin">Fecha de fin <span className="req">*</span></label>
              <input id="aus-fin" className="input" type="date" min={d.fecha} value={d.fechaFin || ""} onChange={set("fechaFin")} />
            </div>
          </div>
          {festivo && <div className="banner naranja"><Info size={16} />El {fmtFecha(d.fecha)} es festivo en Colombia ({festivo}).</div>}
          {d.fecha && (porHoras
            ? <div className="aus-resumen"><Clock size={18} />Permiso por horas · <b>{fmtDuracion(minutos)}</b> — no cuenta día completo.</div>
            : <div className="aus-resumen"><CalendarX size={18} />Ausencia de <b>{dias} {dias === 1 ? "día" : "días"}</b> · {textoPeriodo({ fecha: d.fecha, fechaFin: d.fechaFin })}</div>)}

          <div className="aus-horario">
            <div className="aus-horario-tit"><Clock size={18} />Horario del permiso</div>
            <div className="aus-horario-ayuda"><Info size={14} />Complete estos campos si el permiso fue por horas y no por día completo.</div>
          </div>
          <div className="form-grid">
            <div className="campo"><label htmlFor="aus-sal">Hora de salida</label><input id="aus-sal" className="input" type="time" value={d.horaSalida || ""} onChange={set("horaSalida")} /></div>
            <div className="campo"><label htmlFor="aus-ent">Hora de entrada</label><input id="aus-ent" className="input" type="time" value={d.horaEntrada || ""} onChange={set("horaEntrada")} /></div>
          </div>
          <div className="campo"><label htmlFor="aus-tiempo">Tiempo ausente</label>
            <input id="aus-tiempo" className="input" readOnly value={minutos ? fmtDuracion(minutos) : ""} placeholder="Automático" />
          </div>
          <div className="form-grid">
            <div className="campo"><label htmlFor="aus-acta">Acta / soporte</label><input id="aus-acta" className="input" placeholder="N.º de acta, incapacidad o soporte" value={d.acta || ""} onChange={set("acta")} /></div>
            <div className="campo"><label htmlFor="aus-est">Estado</label>
              <select id="aus-est" className="select" value={d.estado || "Pendiente"} onChange={set("estado")}><option>Pendiente</option><option>Aprobado</option></select>
            </div>
          </div>
          <div className="campo"><label htmlFor="aus-obs">Observaciones</label><textarea id="aus-obs" className="textarea" value={d.observaciones || ""} onChange={set("observaciones")} /></div>
        </fieldset>
        {error && <div className="error">{error}</div>}
        {puedeEditar && (
          <div className="aus-botones">
            {registro && <button type="button" className="btn texto rojo" onClick={eliminar}>Eliminar</button>}
            <span style={{ flex: 1 }} />
            <button type="button" className="btn gris" onClick={onCerrar}>Cancelar</button>
            <button className="btn">Guardar</button>
          </div>
        )}
      </form>
    </Hoja>
  );
}

// Calendario mensual con las ausencias y los festivos
function Calendario({ registros, mapaT, onAbrir }) {
  const hoy = new Date();
  const [mes, setMes] = useState({ y: hoy.getFullYear(), m: hoy.getMonth() });
  const primero = new Date(mes.y, mes.m, 1);
  const inicioSemana = (primero.getDay() + 6) % 7; // lunes primero
  const diasMes = new Date(mes.y, mes.m + 1, 0).getDate();
  const festivos = festivosColombia(mes.y);
  const porDia = useMemo(() => {
    const r = {};
    for (const reg of registros) for (const f of fechasEntre(reg.datos?.fecha || reg.fecha, reg.datos?.fechaFin)) (r[f] = r[f] || []).push(reg);
    return r;
  }, [registros]);
  const mover = (n) => setMes(({ y, m }) => { const f = new Date(y, m + n, 1); return { y: f.getFullYear(), m: f.getMonth() }; });
  const celdas = [...Array(inicioSemana).fill(null), ...Array.from({ length: diasMes }, (_, i) => i + 1)];
  const hoyISOv = hoyISO();

  return (
    <div className="tarjeta aus-cal">
      <div className="aus-cal-cab">
        <div className="aus-leyenda"><span className="ley ley-aus" />Ausencias <span className="ley ley-hora" />Permiso por horas <span className="ley ley-fest" />Festivo Colombia</div>
        <div className="fila-flex">
          <button className="btn gris peq" onClick={() => mover(-1)} aria-label="Mes anterior"><ChevronLeft size={18} /></button>
          <b className="aus-cal-mes">{MESES[mes.m]} {mes.y}</b>
          <button className="btn gris peq" onClick={() => mover(1)} aria-label="Mes siguiente"><ChevronRight size={18} /></button>
        </div>
      </div>
      <div className="aus-cal-grilla">
        {["LUN", "MAR", "MIÉ", "JUE", "VIE", "SÁB", "DOM"].map((d) => <div key={d} className="aus-cal-dia-sem">{d}</div>)}
        {celdas.map((n, i) => {
          if (!n) return <div key={"v" + i} />;
          const iso = `${mes.y}-${String(mes.m + 1).padStart(2, "0")}-${String(n).padStart(2, "0")}`;
          const fest = festivos[iso];
          const regs = porDia[iso] || [];
          return (
            <div key={iso} className={"aus-cal-celda" + (fest ? " festivo" : "") + (iso === hoyISOv ? " hoy" : "")} title={fest || undefined}>
              <div className="aus-cal-num">{n}{fest && <span className="aus-cal-fest">{fest}</span>}</div>
              {regs.slice(0, 3).map((r) => (
                <button key={r.id} className={"aus-chip" + (r.datos?.minutos && !r.datos?.dias ? " horas" : "")} style={{ "--c": colorTipo(r.datos?.tipoAusencia) }} onClick={() => onAbrir(r)} title={`${nombreTrabajador(mapaT.get(r.trabajadorId))} · ${r.datos?.tipoAusencia}`}>
                  {abreviar(mapaT.get(r.trabajadorId))}
                </button>
              ))}
              {regs.length > 3 && <div className="aus-mas">+{regs.length - 3} más</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function Ausentismo() {
  const { empresaId, empresa, puedeEditar } = useAuth();
  const registros = useRegistrosEmpresa(empresaId);
  const trabajadores = useTrabajadores(empresaId);
  const mapas = useMemo(() => mapasDe(trabajadores, []), [trabajadores]);
  const avisar = useAviso();
  const [vista, setVista] = useState("lista");
  const [q, setQ] = useState("");
  const [tipo, setTipo] = useState("");
  const [mes, setMes] = useState(0);
  const [anio, setAnio] = useState(new Date().getFullYear());
  const [form, setForm] = useState(null);

  const todas = useMemo(() => registros.filter((r) => r.tipo === "ausencias"), [registros]);
  const lista = useMemo(() => {
    const n = normalizar(q);
    return todas
      .filter((r) => enPeriodo(r.fecha, anio, mes))
      .filter((r) => !tipo || r.datos?.tipoAusencia === tipo)
      .filter((r) => !n || normalizar(`${nombreTrabajador(mapas.trabajadores.get(r.trabajadorId))} ${mapas.trabajadores.get(r.trabajadorId)?.documento || ""}`).includes(n))
      .sort((a, b) => (b.fecha || "").localeCompare(a.fecha || ""));
  }, [todas, q, tipo, mes, anio, mapas]);

  const totDias = lista.reduce((s, r) => s + (Number(r.datos?.dias) || 0), 0);
  const totMin = lista.reduce((s, r) => s + (Number(r.datos?.minutos) || 0), 0);
  const ultimos6 = useMemo(() => {
    const h = new Date();
    return Array.from({ length: 6 }, (_, i) => {
      const f = new Date(h.getFullYear(), h.getMonth() - 5 + i, 1);
      const regs = todas.filter((r) => enPeriodo(r.fecha, f.getFullYear(), f.getMonth() + 1));
      return { mes: `${MESES_CORTOS[f.getMonth()]} ${String(f.getFullYear()).slice(2)}`, dias: regs.reduce((s, r) => s + (Number(r.datos?.dias) || 0), 0) };
    });
  }, [todas]);

  if (!empresaId) return <SinEmpresa />;

  async function alternarEstado(r) {
    if (!puedeEditar) return;
    const estado = r.datos?.estado === "Aprobado" ? "Pendiente" : "Aprobado";
    await db.registros.update(r.id, { datos: { ...r.datos, estado }, actualizado: new Date().toISOString() });
    avisar(estado === "Aprobado" ? "Ausencia aprobada" : "Marcada como pendiente");
  }
  const excel = () => exportarExcel(`ausentismo_${anio}${mes ? "_" + MESES[mes - 1] : ""}`, [{ nombre: "Ausentismo", filas: filasExcel(SUB(), lista, mapas) }]);
  const periodo = mes ? `${MESES[mes - 1]} de ${anio}` : `Año ${anio}`;

  return (
    <>
      <Link className="volver no-imprimir" to="/m/rrhh"><ChevronLeft size={20} />Recursos Humanos</Link>
      <div className="cabecera no-imprimir" style={{ marginTop: 8 }}>
        <div>
          <h1 className="titulo-grande" style={{ fontSize: 30 }}>Control de Ausentismo</h1>
          <div className="muted">Registro, control y monitoreo de ausencias</div>
        </div>
        <div className="segmentado">
          <button className={vista === "lista" ? "activo" : ""} onClick={() => setVista("lista")}><List size={15} style={{ verticalAlign: -2 }} /> Registros</button>
          <button className={vista === "calendario" ? "activo" : ""} onClick={() => setVista("calendario")}><CalendarDays size={15} style={{ verticalAlign: -2 }} /> Calendario</button>
        </div>
      </div>

      {vista === "calendario" ? (
        <>
          <Calendario registros={todas} mapaT={mapas.trabajadores} onAbrir={(r) => setForm({ registro: r })} />
          <div className="h2">Días de ausencia (últimos 6 meses)</div>
          <div className="tarjeta"><div className="chart-box">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ultimos6} margin={{ top: 10, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--separador)" />
                <XAxis dataKey="mes" tick={{ fill: "var(--texto-2)", fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: "var(--texto-2)", fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: "var(--relleno)" }} contentStyle={{ background: "var(--fondo-2)", border: "0.5px solid var(--separador)", borderRadius: 10, color: "var(--texto)" }} formatter={(v) => [v, "Días ausentes"]} />
                <Bar dataKey="dias" fill="var(--azul)" radius={[4, 4, 0, 0]} maxBarSize={44} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div></div>
        </>
      ) : (
        <>
          <div className="aus-filtros no-imprimir">
            <div className="buscador aus-filtro-q"><Search size={16} /><input className="input" placeholder="Buscar por nombre o documento…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <select className="select" value={tipo} onChange={(e) => setTipo(e.target.value)} aria-label="Tipo"><option value="">Todos los tipos</option>{TIPOS_AUSENCIA.map((t) => <option key={t}>{t}</option>)}</select>
            <select className="select" value={mes} onChange={(e) => setMes(Number(e.target.value))} aria-label="Mes"><option value={0}>Todos los meses</option>{MESES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}</select>
            <select className="select" value={anio} onChange={(e) => setAnio(Number(e.target.value))} aria-label="Año">{aniosDisponibles().map((a) => <option key={a}>{a}</option>)}</select>
          </div>
          <div className="aus-acciones no-imprimir">
            <button className="btn gris" onClick={() => window.print()}><FileText size={16} />Exportar PDF</button>
            <button className="btn gris" onClick={excel}><FileSpreadsheet size={16} />Excel</button>
            {puedeEditar && <button className="btn" onClick={() => setForm({})}><Plus size={18} />Nueva ausencia</button>}
          </div>

          <div className="solo-impresion"><EncabezadoInforme empresa={empresa} codigo="RH-AUS-01" titulo="Control de ausentismo" detalle={`${periodo}${tipo ? " · " + tipo : ""}`} /></div>

          <div className="kpis aus-kpis">
            <Kpi etiqueta="Registros" valor={lista.length} icono="ClipboardList" color="var(--marino-2)" />
            <Kpi etiqueta="Días ausentes" valor={totDias} icono="CalendarX" color="var(--azul)" />
            <Kpi etiqueta="Horas ausentes" valor={fmtDuracion(totMin)} icono="Clock" color="var(--naranja)" />
          </div>
          <div className="espacio" />

          {lista.length === 0 ? <div className="lista"><Vacio texto="No hay ausencias para este filtro." /></div> : (
            <div className="tabla-wrap">
              <table className="tabla aus-tabla">
                <thead><tr><th style={{ width: 70 }}>✓</th><th>Trabajador</th><th>Tipo</th><th>Período ausente</th><th className="num">Días</th><th className="num">Horas</th><th>Acta</th><th>Registrado</th></tr></thead>
                <tbody>
                  {lista.map((r) => {
                    const t = mapas.trabajadores.get(r.trabajadorId);
                    const ok = r.datos?.estado === "Aprobado";
                    return (
                      <tr key={r.id} className="clic" onClick={() => setForm({ registro: r })}>
                        <td onClick={(e) => { e.stopPropagation(); alternarEstado(r); }}>
                          <div className={"aus-estado" + (ok ? " ok" : "")} title={ok ? "Aprobado" : "Pendiente"}>{ok ? <Check size={16} /> : null}</div>
                          <div className="aus-estado-txt">{ok ? "Aprobado" : "Pendiente"}</div>
                        </td>
                        <td><b>{nombreTrabajador(t)}</b><div className="muted" style={{ fontSize: 12 }}>{t?.documento}</div></td>
                        <td><span className="aus-tipo" style={{ background: colorTipo(r.datos?.tipoAusencia) }}>{r.datos?.tipoAusencia}</span></td>
                        <td><b>{textoPeriodo(r.datos)}</b>{r.datos?.horaSalida && <div className="muted" style={{ fontSize: 12 }}>{fmtHora(r.datos.horaSalida)} – {fmtHora(r.datos.horaEntrada)}</div>}</td>
                        <td className="num"><b>{r.datos?.dias || (r.datos?.minutos ? "—" : 0)}</b></td>
                        <td className="num">{r.datos?.minutos ? fmtDuracion(r.datos.minutos) : "—"}</td>
                        <td>{r.datos?.acta || "—"}</td>
                        <td>{fmtFecha(r.datos?.registrado || r.creado?.slice(0, 10))}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <p className="muted no-imprimir" style={{ fontSize: 13 }}>Toque el círculo para aprobar una ausencia. Toque la fila para ver o editar.</p>
          <Firmas roles={["Elaboró (Talento Humano)", "Revisó", "Aprobó"]} />
        </>
      )}
      {form && <FormAusencia registro={form.registro} onCerrar={() => setForm(null)} />}
    </>
  );
}
