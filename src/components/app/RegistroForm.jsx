import { useState } from "react";
import { Trash2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { guardarRegistro } from "@/lib/registros";
import { hoyISO } from "@/lib/util";
import { Hoja, CampoForm, SelectorTrabajador, useTrabajadores, useVehiculos, useAreas, useAviso, useDialogo } from "./ui";

import { FormAusencia } from "@/pages/Ausentismo";

// Algunos submódulos tienen su propio formulario
export default function RegistroForm(props) {
  if (props.sub?.pantalla === "ausencias") return <FormAusencia registro={props.registro} trabajadorId={props.trabajadorId} onCerrar={props.onCerrar} />;
  return <RegistroFormGenerico {...props} />;
}

// Formulario genérico: se construye a partir de la definición del submódulo
function RegistroFormGenerico({ modulo, sub, registro, trabajadorId, onCerrar }) {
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
            {sub.campos.map((c) => (
              <CampoForm key={c.clave} def={c} valor={datos[c.clave]} onChange={(v) => setDatos((d) => ({ ...d, [c.clave]: v }))}
                trabajadores={trabajadores} vehiculos={vehiculos} areas={areas} />
            ))}
          </div>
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
