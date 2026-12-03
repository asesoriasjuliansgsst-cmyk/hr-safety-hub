import { useEffect, useState } from "react";
import { Trash2, ClipboardCheck, MessageSquareText, CircleCheck } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { guardarRegistro } from "@/lib/registros";
import { hoyISO, diasEntre, diasHabilesEntre, minutosEntre, horasAusencia, JORNADA_DEFECTO, calcularVacaciones, esFestivo, fechasEntre, fmtFecha, nombreDia } from "@/lib/util";
import { Hoja, CampoForm, Switch, SelectorTrabajador, useTrabajadores, useVehiculos, useAreas, useAviso, useDialogo } from "./ui";

// Formulario genérico: se construye a partir de la definición del submódulo
export default function RegistroForm({ modulo, sub, registro, trabajadorId, onCerrar }) {
  const { empresaId, usuario, puedeEditar } = useAuth();
  const trabajadores = useTrabajadores(empresaId);
  const vehiculos = useVehiculos(empresaId);
  const areas = useAreas(empresaId);
  const avisar = useAviso();
  const dialogo = useDialogo();
  const [datos, setDatos] = useState(() => registro?.datos ? { ...registro.datos } : { fecha: hoyISO() });
  const [tId, setTId] = useState(registro?.trabajadorId || trabajadorId || "");
  const [error, setError] = useState("");
  const soloLectura = !puedeEditar;

  // Cambia un campo y recalcula los que dependen de él (días u horas)
  function cambiar(clave, v) {
    setDatos((d) => {
      const n = { ...d, [clave]: v };
      for (const c of sub.campos) {
        const [a, b] = c.diasDe || c.diasHabiles || c.horasDe || [];
        if (!a || (clave !== a && clave !== b)) continue;
        if (c.horasDe) {
          if (n[a] && n[b]) { const m = minutosEntre(n[a], n[b]); if (m > 0) n[c.clave] = Math.round((m / 60) * 100) / 100; }
        } else if (n[a] && (n[b] || c.diasDe)) {
          if (!n[b] || n[b] >= n[a]) n[c.clave] = c.diasHabiles ? diasHabilesEntre(n[a], n[b]) : diasEntre(n[a], n[b]);
        }
      }
      return recalcular(n);
    });
  }

  // Campos calculados con fórmula (por ejemplo, horas de ausencia según la jornada)
  function recalcular(n) {
    for (const c of sub.campos) {
      if (c.calculo === "horasAusencia") { const h = horasAusencia(n); if (h !== null) n[c.clave] = h; }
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
              <CampoForm key={c.clave} def={c} valor={datos[c.clave]} onChange={(v) => cambiar(c.clave, v)}
                trabajadores={trabajadores} vehiculos={vehiculos} areas={areas} />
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
