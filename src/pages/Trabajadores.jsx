import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { Plus, Upload, Download, ChevronLeft, Pencil, FileText, Trash2 } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { CAMPOS_TRABAJADOR, SISTEMAS, tiposDe, vistaRegistro, destinoRegistro, enSistema } from "@/lib/modules";
import { columnasDe, valorCampo, mapasDe } from "@/lib/registros";
import { normalizar, nombreTrabajador, fmtFecha, fmtNum, fmtDinero, uid, exportarExcel } from "@/lib/util";
import { Avatar, Buscador, Chevron, Tile, Vacio, Segmentado, useTrabajadores, useVehiculos, useAreas, useAviso, useDialogo } from "@/components/app/ui";
import TrabajadorForm from "@/components/app/TrabajadorForm";
import RegistroForm from "@/components/app/RegistroForm";
import { SinEmpresa } from "./Inicio";

const colorEstado = { Activo: "verde", Retirado: "gris", Incapacitado: "rojo", "En vacaciones": "azul" };

export default function Trabajadores() {
  const { empresaId, puedeEditar } = useAuth();
  const trabajadores = useTrabajadores(empresaId);
  const areas = useAreas(empresaId);
  const avisar = useAviso();
  const nav = useNavigate();
  const [q, setQ] = useState("");
  const [area, setArea] = useState("");
  const [estado, setEstado] = useState("vigentes");
  const [params, setParams] = useSearchParams();
  const [nuevo, setNuevoEstado] = useState(params.get("nuevo") === "1");
  const setNuevo = (v) => { setNuevoEstado(v); if (!v && params.get("nuevo")) setParams({}, { replace: true }); };
  useEffect(() => { if (params.get("nuevo") === "1") setNuevoEstado(true); }, [params]);

  const lista = useMemo(() => {
    const n = normalizar(q);
    return trabajadores
      .filter((t) => (estado === "vigentes" ? t.estado !== "Retirado" : estado === "retirados" ? t.estado === "Retirado" : true))
      .filter((t) => !area || t.area === area)
      .filter((t) => !n || normalizar(`${nombreTrabajador(t)} ${t.documento} ${t.cargo} ${t.area} ${t.sede}`).includes(n))
      .sort((a, b) => nombreTrabajador(a).localeCompare(nombreTrabajador(b)));
  }, [trabajadores, q, area, estado]);

  if (!empresaId) return <SinEmpresa />;

  const todosCampos = CAMPOS_TRABAJADOR.flatMap((g) => g.campos);

  async function plantilla() {
    await exportarExcel("plantilla_trabajadores", [{ nombre: "Trabajadores", filas: [Object.fromEntries(todosCampos.map((c) => [c.etiqueta, ""]))] }]);
  }
  async function exportar() {
    await exportarExcel("trabajadores", [{ nombre: "Trabajadores", filas: lista.map((t) => Object.fromEntries(todosCampos.map((c) => [c.etiqueta, c.tipo === "si_no" ? (t[c.clave] ? "Sí" : "No") : t[c.clave] ?? ""]))) }]);
  }
  async function importar(e) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    const XLSX = await import("xlsx");
    const libro = XLSX.read(await f.arrayBuffer(), { cellDates: true });
    const filas = XLSX.utils.sheet_to_json(libro.Sheets[libro.SheetNames[0]], { defval: "" });
    let creados = 0, actualizados = 0;
    for (const fila of filas) {
      const t = {};
      for (const c of todosCampos) {
        let v = fila[c.etiqueta];
        if (v === undefined || v === "") continue;
        if (v instanceof Date) v = v.toISOString().slice(0, 10);
        if (c.tipo === "numero") v = Number(v);
        if (c.tipo === "si_no") v = ["si", "sí", "x", "1", "true"].includes(normalizar(v));
        t[c.clave] = typeof v === "string" ? v.trim() : v;
      }
      if (!t.documento || !t.nombres) continue;
      t.documento = String(t.documento);
      const existente = trabajadores.find((x) => x.documento === t.documento);
      await db.trabajadores.put({ estado: "Activo", ...existente, ...t, id: existente?.id || uid(), empresaId, actualizado: new Date().toISOString() });
      existente ? actualizados++ : creados++;
    }
    avisar(`${creados} creados · ${actualizados} actualizados`);
  }

  return (
    <>
      <div className="cabecera">
        <div>
          <h1 className="titulo-grande">Trabajadores</h1>
          <div className="muted">{trabajadores.filter((t) => t.estado !== "Retirado").length} activos · {trabajadores.length} en total</div>
        </div>
        <div className="acciones">
          <button className="btn gris" onClick={exportar}><Download size={16} />Excel</button>
          {puedeEditar && <>
            <label className="btn gris"><Upload size={16} />Importar<input type="file" accept=".xlsx,.xls,.csv" hidden onChange={importar} /></label>
            <button className="btn" onClick={() => setNuevo(true)}><Plus size={18} />Nuevo</button>
          </>}
        </div>
      </div>

      <div className="filtros">
        <div className="campo" style={{ flex: 3, minWidth: 220 }}><label>Buscar</label><Buscador valor={q} onChange={setQ} placeholder="Nombre, documento, cargo o área" /></div>
        <div className="campo"><label>Área</label>
          <select className="select" value={area} onChange={(e) => setArea(e.target.value)}>
            <option value="">Todas</option>{areas.map((a) => <option key={a}>{a}</option>)}
          </select>
        </div>
      </div>
      <div style={{ marginBottom: 14 }}>
        <Segmentado valor={estado} onChange={setEstado} opciones={[{ valor: "vigentes", etiqueta: "Vigentes" }, { valor: "retirados", etiqueta: "Retirados" }, { valor: "todos", etiqueta: "Todos" }]} />
      </div>

      {lista.length === 0 ? (
        <div className="lista"><Vacio texto={trabajadores.length ? "No hay coincidencias." : "Aún no hay trabajadores registrados."}>
          {puedeEditar && !trabajadores.length && <div style={{ marginTop: 12 }} className="fila-flex" >
            <button className="btn" onClick={() => setNuevo(true)}><Plus size={16} />Agregar el primero</button>
            <button className="btn gris" onClick={plantilla}>Descargar plantilla Excel</button>
          </div>}
        </Vacio></div>
      ) : (
        <div className="lista">
          {lista.map((t) => (
            <Link key={t.id} to={`/trabajadores/${t.id}`} className="fila">
              <Avatar t={t} />
              <div className="cuerpo">
                <div className="t1">{nombreTrabajador(t)}</div>
                <div className="t2">{t.tipoDocumento} {t.documento} · {t.cargo} · {t.area}</div>
              </div>
              <span className={"pill " + (colorEstado[t.estado] || "gris")}>{t.estado}</span>
              <Chevron />
            </Link>
          ))}
        </div>
      )}
      {puedeEditar && trabajadores.length > 0 && <p className="muted" style={{ fontSize: 13, marginTop: 10 }}>¿Muchos trabajadores? <button className="btn texto peq" onClick={plantilla}>Descargue la plantilla Excel</button>, llénela y use «Importar».</p>}
      {nuevo && <TrabajadorForm onCerrar={() => setNuevo(false)} onGuardado={(t) => nav(`/trabajadores/${t.id}`)} />}
    </>
  );
}

export function TrabajadorDetalle() {
  const { id } = useParams();
  const nav = useNavigate();
  const { empresaId, puedeVer, puedeEditar, puedeInforme } = useAuth();
  const avisar = useAviso();
  const dialogo = useDialogo();
  const t = useLiveQuery(() => db.trabajadores.get(id), [id], null);
  const registros = useLiveQuery(() => db.registros.where("trabajadorId").equals(id).toArray(), [id], []);
  const trabajadores = useTrabajadores(empresaId);
  const vehiculos = useVehiculos(empresaId);
  const mapas = useMemo(() => mapasDe(trabajadores, vehiculos), [trabajadores, vehiculos]);
  const modulos = SISTEMAS.filter((m) => puedeVer(m.clave) && m.submodulos.some((s) => s.porTrabajador && puedeVer(m.clave, s.clave)));
  const [vista, setVista] = useState("datos");
  const [editar, setEditar] = useState(false);
  const [form, setForm] = useState(null);

  if (!t || t.empresaId !== empresaId) return <Vacio texto="Trabajador no encontrado." />;

  async function eliminar() {
    if (!(await dialogo.confirmar({ titulo: `¿Eliminar a ${nombreTrabajador(t)}?`, mensaje: "Se borrarán también todos sus registros y no se puede deshacer.\n\nSi el trabajador se fue de la empresa, es mejor cambiar su estado a «Retirado».", boton: "Eliminar", peligro: true }))) return;
    await db.registros.where("trabajadorId").equals(t.id).delete();
    await db.trabajadores.delete(t.id);
    avisar("Trabajador eliminado");
    nav("/trabajadores");
  }

  const mostrar = (c) => {
    const v = t[c.clave];
    if (v === undefined || v === "" || v === null) return "—";
    if (c.tipo === "fecha") return fmtFecha(v);
    if (c.tipo === "si_no") return v ? "Sí" : "No";
    if (c.clave === "salario") return fmtDinero(v);
    if (c.tipo === "numero") return fmtNum(v);
    return v;
  };
  const mod = modulos.find((m) => m.clave === vista);

  return (
    <>
      <button className="volver no-imprimir" onClick={() => nav(-1)}><ChevronLeft size={20} />Volver</button>
      <div className="tarjeta" style={{ display: "flex", gap: 18, alignItems: "center", flexWrap: "wrap", marginTop: 10 }}>
        <Avatar t={t} xl />
        <div style={{ flex: 1, minWidth: 200 }}>
          <h1 className="titulo-grande" style={{ fontSize: 28 }}>{nombreTrabajador(t)}</h1>
          <div className="muted">{t.cargo} · {t.area}</div>
          <div className="muted" style={{ fontSize: 14 }}>{t.tipoDocumento} {t.documento}</div>
          <div style={{ marginTop: 6 }}><span className={"pill " + (colorEstado[t.estado] || "gris")}>{t.estado}</span></div>
        </div>
        <div className="acciones fila-flex">
          {puedeInforme("trabajador") && <Link className="btn" to={`/informes/trabajador/${t.id}`}><FileText size={16} />Informe ejecutivo</Link>}
          {puedeEditar && <button className="btn gris" onClick={() => setEditar(true)}><Pencil size={16} />Editar</button>}
        </div>
      </div>

      <div style={{ margin: "18px 0", overflowX: "auto" }}>
        <Segmentado valor={vista} onChange={setVista} opciones={[{ valor: "datos", etiqueta: "Hoja de vida" }, ...modulos.map((m) => ({ valor: m.clave, etiqueta: m.nombre }))]} />
      </div>

      {vista === "datos" && (
        <div className="grilla-2">
          {CAMPOS_TRABAJADOR.map((g) => (
            <div key={g.grupo}>
              <div className="h-seccion">{g.grupo}</div>
              <div className="lista sin-icono">
                {g.campos.map((c) => (
                  <div key={c.clave} className="fila"><div className="cuerpo"><div className="t2">{c.etiqueta}</div></div><div className="valor" style={{ color: "var(--texto)", whiteSpace: "normal", textAlign: "right" }}>{mostrar(c)}</div></div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {mod && mod.submodulos.filter((s) => s.porTrabajador && puedeVer(mod.clave, s.clave)).map((s) => {
        const regs = registros.filter((r) => tiposDe(s).includes(r.tipo) && enSistema(r, mod.clave)).map((r) => vistaRegistro(s, r)).sort((a, b) => (b.fecha || "").localeCompare(a.fecha || ""));
        const cols = columnasDe(s).filter((c) => c.clave !== "trabajador");
        return (
          <div key={s.clave}>
            <div className="cabecera" style={{ marginTop: 22, marginBottom: 8 }}>
              <div className="fila-flex" style={{ fontSize: 18, fontWeight: 600 }}><Tile icono={s.icono} color={s.color} />{s.nombre} <span className="muted" style={{ fontWeight: 400 }}>({regs.length})</span></div>
              {puedeEditar && <button className="btn gris peq" onClick={() => setForm({ ...destinoRegistro(mod.clave, s, null, puedeVer) })}><Plus size={15} />Agregar</button>}
            </div>
            {regs.length === 0 ? <div className="lista sin-icono"><div className="fila"><span className="muted">Sin registros</span></div></div> : (
              <div className="tabla-wrap">
                <table className="tabla">
                  <thead><tr>{cols.map((c) => <th key={c.clave}>{c.etiqueta}</th>)}</tr></thead>
                  <tbody>{regs.map((r) => (
                    <tr key={r.id} className="clic" onClick={() => { const o = registros.find((x) => x.id === r.id) || r; setForm({ ...destinoRegistro(mod.clave, s, o, puedeVer), registro: o }); }}>
                      {cols.map((c) => <td key={c.clave} className={c.tipo === "numero" ? "num" : ""}>{valorCampo(c, r, mapas)}</td>)}
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            )}
          </div>
        );
      })}

      {puedeEditar && vista === "datos" && <div style={{ marginTop: 28 }}><button className="btn texto rojo" onClick={eliminar}><Trash2 size={16} />Eliminar trabajador</button></div>}
      {editar && <TrabajadorForm trabajador={t} onCerrar={() => setEditar(false)} />}
      {form && <RegistroForm modulo={form.modulo} sub={form.sub} registro={form.registro} trabajadorId={t.id} onCerrar={() => setForm(null)} />}
    </>
  );
}
