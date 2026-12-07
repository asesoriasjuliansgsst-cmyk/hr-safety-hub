import { Fragment, useEffect, useState } from "react";
import { Trash2, ClipboardCheck, MessageSquareText, CircleCheck, CalendarDays, Flag, Clock, Info, TriangleAlert } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { guardarRegistro } from "@/lib/registros";
import { hoyISO, diasEntre, diasHabilesEntre, minutosEntre, horasAusencia, JORNADA_DEFECTO, calcularVacaciones, esFestivo, fechasEntre, fmtFecha, nombreDia, sumarDias, fmtHorasMin, esPermisoPorHoras } from "@/lib/util";
import { Hoja, CampoForm, Switch, SelectorTrabajador, useTrabajadores, useVehiculos, useAreas, useAviso, useDialogo } from "./ui";

// Formulario genérico: se construye a partir de la definición del submódulo
export default function RegistroForm({ modulo, sub, registro, trabajadorId, onCerrar }) {
  const { empresaId, usuario, puedeEditar } = useAuth();
  const trabajadores = useTrabajadores(empresaId);
  const vehiculos = useVehiculos(empresaId);
  const areas = useAreas(empresaId);
  const avisar = useAviso();
  const dialogo = useDialogo();
  const [datos, setDatos] = useState(() => (registro?.datos ? completarFin(sub, { ...registro.datos }) : calcularDias(sub, completarFin(sub, { fecha: hoyISO() }))));
  const [tId, setTId] = useState(registro?.trabajadorId || trabajadorId || "");
  const [error, setError] = useState("");
  const soloLectura = !puedeEditar;

  // Cambia un campo y recalcula los que dependen de él (días u horas)
  function cambiar(clave, v) {
    setDatos((d) => {
      const n = { ...d, [clave]: v };
      // La fecha de fin no puede quedar antes de la de inicio; si era el mismo día, se mueve con ella
      for (const c of sub.campos) {
        if (c.noAntesDe === clave && n[clave] && (!n[c.clave] || n[c.clave] < n[clave] || d[c.clave] === d[clave])) n[c.clave] = n[clave];
      }
      for (const c of sub.campos) {
        const [a, b] = c.diasDe || c.diasHabiles || c.horasDe || [];
        if (!a || (clave !== a && clave !== b)) continue;
        if (c.horasDe) {
          if (n[a] && n[b]) { const m = minutosEntre(n[a], n[b]); if (m > 0) n[c.clave] = Math.round((m / 60) * 100) / 100; }
        } else if (n[a] && (n[b] || c.diasDe)) {
          if (!n[b] || n[b] >= n[a]) n[c.clave] = c.diasHabiles ? diasHabilesEntre(n[a], n[b]) : diasEntre(n[a], n[b]);
          else if (c.auto) n[c.clave] = "";
        }
      }
      return recalcular(n);
    });
  }

  // Al tocar un campo automático (ej. «Tiempo ausente») se recalculan días y horas con lo que haya en el formulario
  function calcularAhora() {
    setDatos((d) => {
      const n = completarFin(sub, { ...d });
      const t = trabajadores.find((x) => x.id === tId);
      for (const c of camposJornada) if (!n[c.clave]) n[c.clave] = t?.[c.clave] || JORNADA_DEFECTO[c.clave] || "";
      return recalcular(calcularDias(sub, n));
    });
  }

  // Campos calculados con fórmula (por ejemplo, horas de ausencia según la jornada)
  function recalcular(n) {
    for (const c of sub.campos) {
      if (c.calculo === "horasAusencia") { const h = horasAusencia(n); if (h !== null) n[c.clave] = h; }
      // Días automáticos: un permiso por horas no lleva días, solo tiempo ausente
      if (c.auto && c.diasDe) {
        const [a, b] = c.diasDe;
        n[c.clave] = !n[a] || (n[b] && n[b] < n[a]) || esPermisoPorHoras(n) ? "" : diasEntre(n[a], n[b]);
      }
    }
    if (sub.campos.some((c) => c.calculo === "vacaciones")) {
      const v = calcularVacaciones(n.fecha, n.dias, opcionesVacaciones(n));
      if (v) { n.fechaFin = v.fin; n.fechaRegreso = v.regreso; }
    }
    return n;
  }

  // Al elegir el trabajador se copia su jornada (ingreso, salida y almuerzo) de la hoja de vida
  const camposJornada = sub.campos.filter((c) => c.jornada);
  useEffect(() => {
    if (!camposJornada.length || soloLectura) return;
    const t = trabajadores.find((x) => x.id === tId);
    if (!t && trabajadores.length === 0) return;
    setDatos((d) => {
      const n = { ...d };
      for (const c of camposJornada) {
        if (registro && d[c.clave]) continue; // al editar se respeta lo guardado
        n[c.clave] = t?.[c.clave] || (registro ? d[c.clave] : "") || JORNADA_DEFECTO[c.clave] || "";
      }
      return recalcular(n);
    });
  }, [tId, trabajadores.length]); // eslint-disable-line react-hooks/exhaustive-deps

  async function guardar(e) {
    e.preventDefault();
    if (sub.porTrabajador && !tId) return setError("Seleccione el trabajador.");
    const malFin = sub.campos.find((c) => c.noAntesDe && datos[c.clave] && datos[c.noAntesDe] && datos[c.clave] < datos[c.noAntesDe]);
    if (malFin) return setError(`La ${malFin.etiqueta.toLowerCase()} no puede ser anterior a la fecha de inicio.`);
    await guardarRegistro({ id: registro?.id, empresaId, modulo, tipo: sub.clave, trabajadorId: sub.porTrabajador ? tId : null, datos, usuarioId: usuario.id });
    avisar(registro ? "Cambios guardados" : "Registro guardado");
    onCerrar();
  }

  async function eliminar() {
    if (!(await dialogo.confirmar({ titulo: "¿Eliminar este registro?", mensaje: "Esta acción no se puede deshacer.", boton: "Eliminar", peligro: true }))) return;
    await db.registros.delete(registro.id);
    avisar("Registro eliminado");
    onCerrar();
  }

  return (
    <Hoja
      titulo={(registro ? "Editar · " : "Nuevo · ") + sub.nombre}
      onCerrar={onCerrar}
      acciones={!soloLectura && <button className="btn texto" form="form-registro" style={{ fontWeight: 700 }}>Guardar</button>}
    >
      <form id="form-registro" onSubmit={guardar}>
        <fieldset disabled={soloLectura} style={{ border: 0, padding: 0, margin: 0 }}>
          <div className="form-grid">
            {sub.porTrabajador && (
              <div className="campo ancho">
                <label>Trabajador *</label>
                <SelectorTrabajador valor={tId} onChange={setTId} trabajadores={trabajadores} requerido soloActivos />
              </div>
            )}
            {sub.campos.filter((c) => !c.revision).map((c) => (
              <Fragment key={c.clave}>
                {c.encabezado && (
                  <div className="ancho form-seccion">
                    <div className="form-seccion-titulo"><Clock size={17} />{c.encabezado.titulo}</div>
                    {c.encabezado.ayuda && <div className="form-seccion-ayuda"><Info size={14} />{c.encabezado.ayuda}</div>}
                  </div>
                )}
                {!(c.auto && c.diasDe && esPermisoPorHoras(datos)) && <CampoForm def={c} valor={datos[c.clave]} onChange={(v) => cambiar(c.clave, v)}
                  onCalcular={c.calculo && !soloLectura ? calcularAhora : undefined}
                  trabajadores={trabajadores} vehiculos={vehiculos} areas={areas} />}
                {c.resumen === "ausencia" && <ResumenAusencia datos={datos} inicio={c.noAntesDe} fin={c.clave} />}
              </Fragment>
            ))}
          </div>
          {sub.campos.some((c) => c.calculo === "vacaciones") && <ResumenVacaciones datos={datos} />}
          {sub.campos.some((c) => c.revision) && <Revision datos={datos} setDatos={setDatos} usuario={usuario} />}
        </fieldset>
        {error && <div className="error" style={{ marginTop: 12 }}>{error}</div>}
        {!soloLectura && (
          <div style={{ marginTop: 20, display: "grid", gap: 10 }}>
            <button className="btn bloque">Guardar</button>
            {registro && <button type="button" className="btn texto rojo" onClick={eliminar}><Trash2 size={16} />Eliminar registro</button>}
          </div>
        )}
      </form>
    </Hoja>
  );
}

// Al abrir un registro sin fecha de fin (guardado antes), se deduce de los días que tenía
function completarFin(sub, n) {
  for (const c of sub.campos) {
    if (c.noAntesDe && !n[c.clave] && n[c.noAntesDe]) n[c.clave] = sumarDias(n[c.noAntesDe], Math.max(1, Math.round(Number(n.dias) || 1)) - 1);
  }
  return n;
}
// Días calculados al crear un registro nuevo (ya viene con la fecha de hoy)
function calcularDias(sub, n) {
  for (const c of sub.campos) if (c.diasDe && n[c.diasDe[0]]) n[c.clave] = diasEntre(n[c.diasDe[0]], n[c.diasDe[1]]);
  return n;
}

// Recuadro bajo las fechas de una ausencia: días calendario, festivos y domingos del periodo, y tiempo ausente
function ResumenAusencia({ datos, inicio, fin }) {
  const a = datos[inicio], b = datos[fin];
  if (!a) return null;
  if (b && b < a) return <div className="ancho ausr error-fechas"><TriangleAlert size={17} />La fecha de fin es anterior a la fecha de inicio.</div>;
  const dias = fechasEntre(a, b);
  const festivos = dias.filter((f) => esFestivo(f));
  const domingos = dias.filter((f) => new Date(f + "T12:00").getDay() === 0 && !esFestivo(f));
  const horas = Number(datos.horas);
  return (
    <div className="ancho ausr" aria-live="polite">
      {esPermisoPorHoras(datos) ? (
        <div className="ausr-dias"><Clock size={19} /><span><b className="ausr-txt">Permiso por horas</b> <span className="muted">· {nombreDia(a).toLowerCase()} {fmtFecha(a)} · no se cuentan días</span></span></div>
      ) : (
        <div className="ausr-dias"><CalendarDays size={19} /><b>{dias.length}</b> {dias.length === 1 ? "día calendario" : "días calendario"}
          <span className="muted"> · {fmtFecha(a)}{dias.length > 1 ? " al " + fmtFecha(dias[dias.length - 1]) : ""}</span>
        </div>
      )}
      {festivos.length > 0 && (
        <div className="ausr-linea"><Flag size={15} />{festivos.length} {festivos.length === 1 ? "festivo" : "festivos"} en el periodo: {festivos.map((f) => `${esFestivo(f)} (${fmtFecha(f)})`).join(" · ")}</div>
      )}
      {domingos.length > 0 && <div className="ausr-linea muted"><CalendarDays size={15} />{domingos.length} {domingos.length === 1 ? "domingo" : "domingos"} (no suman horas)</div>}
      {Number.isFinite(horas) && datos.horas !== "" && datos.horas !== undefined && (
        <div className="ausr-linea ausr-horas"><Clock size={15} />Tiempo ausente: <b>{fmtHorasMin(horas)}</b></div>
      )}
    </div>
  );
}

const opcionesVacaciones = (d) => ({ sinSabado: !!d.noLaboraSabado, descansos: Array.isArray(d.diasDescanso) ? d.diasDescanso : [] });
const diaCorto = (iso) => `${nombreDia(iso).slice(0, 3)} ${fmtFecha(iso).slice(0, 5)}`;

// Muestra qué días se cuentan como vacaciones y cuáles no (domingos, festivos, descansos)
function ResumenVacaciones({ datos }) {
  const op = opcionesVacaciones(datos);
  const v = calcularVacaciones(datos.fecha, datos.dias, op);
  if (!v) return null;
  const noCuentan = fechasEntre(datos.fecha, v.regreso).filter((f) => f !== v.regreso && !v.habiles.includes(f)).map((f) => {
    const motivo = op.descansos.includes(f) ? "descanso" : esFestivo(f) ? "festivo" : new Date(f + "T12:00").getDay() === 0 ? "domingo" : "sábado no laboral";
    return `${diaCorto(f)} (${motivo})`;
  });
  return (
    <div className="vac-resumen">
      <div><b>Días de vacaciones ({v.habiles.length}):</b> {v.habiles.map(diaCorto).join(" · ")}</div>
      {noCuentan.length > 0 && <div className="muted"><b>No se cuentan:</b> {noCuentan.join(" · ")}</div>}
      <div className="vac-regreso">Regresa a trabajar el <b>{nombreDia(v.regreso).toLowerCase()} {fmtFecha(v.regreso)}</b></div>
    </div>
  );
}

// Recuadro de revisión del permiso: al marcarlo como revisado se elige
// "Con observaciones" (y se escriben) o "Sin observaciones".
function Revision({ datos, setDatos, usuario }) {
  const revisado = !!datos.revisado;
  const sinObs = !!datos.revisionSinObs;
  const poner = (cambios) => setDatos((d) => ({ ...d, ...cambios }));
  function marcar(v) {
    if (v) poner({ revisado: true, revisadoPor: datos.revisadoPor || usuario?.nombre || "", fechaRevision: datos.fechaRevision || hoyISO() });
    else poner({ revisado: false, revisionSinObs: false, revisionObs: "", revisadoPor: "", fechaRevision: "" });
  }
  return (
    <div className={"revision" + (revisado ? " hecha" : "")}>
      <div className="revision-cab">
        <span className="revision-ico"><ClipboardCheck size={20} /></span>
        <div style={{ flex: 1 }}>
          <b>Revisión del permiso</b>
          <div className="muted">{revisado ? `Revisado por ${datos.revisadoPor || "—"}${datos.fechaRevision ? " el " + datos.fechaRevision.split("-").reverse().join("/") : ""}` : "Pendiente de revisión"}</div>
        </div>
        <label className="fila-flex" style={{ gap: 8, fontWeight: 600 }}>Revisado <Switch checked={revisado} onChange={marcar} /></label>
      </div>
      {revisado && (
        <div className="revision-cuerpo">
          <div className="segmentado revision-opciones" role="radiogroup" aria-label="Resultado de la revisión">
            <button type="button" role="radio" aria-checked={!sinObs} className={!sinObs ? "activo" : ""} onClick={() => poner({ revisionSinObs: false })}>
              <MessageSquareText size={16} />Con observaciones
            </button>
            <button type="button" role="radio" aria-checked={sinObs} className={sinObs ? "activo" : ""} onClick={() => poner({ revisionSinObs: true, revisionObs: "" })}>
              <CircleCheck size={16} />Sin observaciones
            </button>
          </div>
          {sinObs ? (
            <div className="revision-ok"><CircleCheck size={18} />El permiso se revisó sin observaciones.</div>
          ) : (
            <div className="campo ancho">
              <label htmlFor="c_revisionObs">Observaciones de la revisión *</label>
              <textarea id="c_revisionObs" className="textarea" required value={datos.revisionObs || ""} placeholder="Escriba las observaciones de la revisión…"
                onChange={(e) => poner({ revisionObs: e.target.value })} />
            </div>
          )}
          <div className="form-grid">
            <div className="campo"><label htmlFor="c_revisadoPor">Revisado por</label>
              <input id="c_revisadoPor" className="input" value={datos.revisadoPor || ""} onChange={(e) => poner({ revisadoPor: e.target.value })} /></div>
            <div className="campo"><label htmlFor="c_fechaRevision">Fecha de revisión</label>
              <input id="c_fechaRevision" className="input" type="date" value={datos.fechaRevision || ""} onChange={(e) => poner({ fechaRevision: e.target.value })} /></div>
          </div>
        </div>
      )}
    </div>
  );
}
