import { useState } from "react";
import { Camera } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { CAMPOS_TRABAJADOR } from "@/lib/modules";
import { uid, leerImagen } from "@/lib/util";
import { Hoja, CampoForm, Avatar, useAreas, useAviso } from "./ui";

export default function TrabajadorForm({ trabajador, onCerrar, onGuardado }) {
  const { empresaId } = useAuth();
  const areas = useAreas(empresaId);
  const avisar = useAviso();
  const [t, setT] = useState(() => trabajador ? { ...trabajador } : { estado: "Activo", tipoDocumento: "CC" });
  const [error, setError] = useState("");

  async function foto(e) {
    const f = e.target.files?.[0];
    if (f) setT({ ...t, foto: await leerImagen(f, 300, "image/jpeg") });
  }

  async function guardar(e) {
    e.preventDefault();
    const doc = String(t.documento || "").trim();
    const repetido = await db.trabajadores.where("documento").equals(doc).filter((x) => x.empresaId === empresaId && x.id !== t.id).first();
    if (repetido) return setError("Ya existe un trabajador con ese documento en esta empresa.");
    const reg = { ...t, documento: doc, id: t.id || uid(), empresaId, creado: t.creado || new Date().toISOString(), actualizado: new Date().toISOString() };
    await db.trabajadores.put(reg);
    avisar(trabajador ? "Trabajador actualizado" : "Trabajador creado");
    onGuardado?.(reg);
    onCerrar();
  }

  return (
    <Hoja titulo={trabajador ? "Editar trabajador" : "Nuevo trabajador"} onCerrar={onCerrar}
      acciones={<button className="btn texto" form="form-trab" style={{ fontWeight: 700 }}>Guardar</button>}>
      <form id="form-trab" onSubmit={guardar}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, marginBottom: 10 }}>
          <Avatar t={t} xl />
          <label className="btn texto"><Camera size={16} />{t.foto ? "Cambiar foto" : "Agregar foto"}
            <input type="file" accept="image/*" hidden onChange={foto} />
          </label>
        </div>
        {CAMPOS_TRABAJADOR.map((g) => (
          <div key={g.grupo}>
            <div className="h-seccion" style={{ marginLeft: 4 }}>{g.grupo}</div>
            <div className="form-grid">
              {g.campos.map((c) => (
                <CampoForm key={c.clave} def={c} valor={t[c.clave]} areas={areas} onChange={(v) => setT((x) => ({ ...x, [c.clave]: v }))} />
              ))}
            </div>
          </div>
        ))}
        {error && <div className="error" style={{ marginTop: 12 }}>{error}</div>}
        <button className="btn bloque" style={{ marginTop: 22 }}>Guardar</button>
      </form>
    </Hoja>
  );
}
