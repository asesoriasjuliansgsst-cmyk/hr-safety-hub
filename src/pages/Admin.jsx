// =====================================================================
//  ADMINISTRACIÓN (solo el administrador principal)
//  Crear empresas, subir logos, decidir qué ve cada empresa, registrar
//  pagos y suspender/reactivar por mora.
// =====================================================================
import { useState } from "react";
import { Link, useNavigate, useParams, Navigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { Plus, ChevronLeft, ImagePlus, Lock, Unlock, Trash2, KeyRound, Download, CircleDollarSign } from "lucide-react";
import { useAuth, crearEmpresa, crearUsuario, cambiarClave, empresaBloqueada } from "@/lib/auth";
import { modoNube, enviarCorreoClave } from "@/lib/nube";
import { db, exportarTodo } from "@/lib/db";
import { MODULOS, TIPOS_INFORME } from "@/lib/modules";
import { leerImagen, fmtFecha, fmtDinero, diasHasta, sumarMeses, hoyISO, uid, descargar } from "@/lib/util";
import { Chevron, Hoja, Switch, Tile, Vacio, Buscador, useAviso, useDialogo } from "@/components/app/ui";
import { LogoEmpresa } from "@/components/app/Shell";

function EstadoEmpresa({ e }) {
  if (e.estado === "suspendida") return <span className="pill rojo"><Lock size={11} />Suspendida</span>;
  if (empresaBloqueada(e)) return <span className="pill rojo"><Lock size={11} />Bloqueada por mora</span>;
  const d = diasHasta(e.pago?.proximoPago);
  if (d !== null && d < 0) return <span className="pill naranja">En mora</span>;
  return <span className="pill verde">Activa</span>;
}

export default function Empresas() {
  const { esSuper, elegirEmpresa } = useAuth();
  const empresas = useLiveQuery(() => db.empresas.orderBy("nombre").toArray(), [], []);
  const conteos = useLiveQuery(async () => {
    const t = await db.trabajadores.toArray();
    return t.reduce((m, x) => ({ ...m, [x.empresaId]: (m[x.empresaId] || 0) + (x.estado !== "Retirado" ? 1 : 0) }), {});
  }, [], {});
  const [nueva, setNueva] = useState(false);
  const [q, setQ] = useState("");
  const nav = useNavigate();
  if (!esSuper) return <Navigate to="/" replace />;
  const lista = empresas.filter((e) => !q || (e.nombre + " " + e.nit).toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <div className="cabecera">
        <div><h1 className="titulo-grande">Empresas</h1><div className="muted">Logos, permisos, pagos y usuarios</div></div>
        <button className="btn" onClick={() => setNueva(true)}><Plus size={18} />Nueva empresa</button>
      </div>
      {empresas.length > 5 && <div style={{ marginBottom: 14 }}><Buscador valor={q} onChange={setQ} placeholder="Buscar empresa" /></div>}
      {lista.length === 0 ? <div className="lista"><Vacio texto="Aún no hay empresas." /></div> : (
        <div className="lista">
          {lista.map((e) => (
            <Link key={e.id} to={`/admin/empresas/${e.id}`} className="fila">
              <LogoEmpresa empresa={e} size={36} />
              <div className="cuerpo"><div className="t1">{e.nombre}</div><div className="t2">NIT {e.nit || "—"} · {conteos[e.id] || 0} trabajadores · Próximo pago {fmtFecha(e.pago?.proximoPago)}</div></div>
              <EstadoEmpresa e={e} />
              <Chevron />
            </Link>
          ))}
        </div>
      )}
      {nueva && <NuevaEmpresa onCerrar={() => setNueva(false)} onCreada={(e) => { elegirEmpresa(e.id); nav(`/admin/empresas/${e.id}`); }} />}
    </>
  );
}

function NuevaEmpresa({ onCerrar, onCreada }) {
  const [f, setF] = useState({ nombre: "", nit: "", logo: null });
  async function guardar(ev) {
    ev.preventDefault();
    const e = await crearEmpresa(f);
    onCerrar();
    onCreada(e);
  }
  return (
    <Hoja titulo="Nueva empresa" onCerrar={onCerrar} acciones={<button className="btn texto" form="f-emp" style={{ fontWeight: 700 }}>Crear</button>}>
      <form id="f-emp" onSubmit={guardar} style={{ display: "grid", gap: 14 }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
          <LogoEmpresa empresa={f} size={88} />
          <label className="btn texto"><ImagePlus size={16} />Subir logo<input hidden type="file" accept="image/*" onChange={async (e) => e.target.files[0] && setF({ ...f, logo: await leerImagen(e.target.files[0]) })} /></label>
        </div>
        <div className="campo"><label>Razón social *</label><input className="input" required value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} /></div>
        <div className="campo"><label>NIT</label><input className="input" value={f.nit} onChange={(e) => setF({ ...f, nit: e.target.value })} /></div>
        <button className="btn bloque">Crear empresa</button>
      </form>
    </Hoja>
  );
}

export function EmpresaDetalle() {
  const { id } = useParams();
  const { esSuper, elegirEmpresa, empresaId } = useAuth();
  const avisar = useAviso();
  const dialogo = useDialogo();
  const nav = useNavigate();
  const e = useLiveQuery(() => db.empresas.get(id), [id], null);
  const usuarios = useLiveQuery(() => db.usuarios.where("empresaId").equals(id).toArray(), [id], []);
  const pagos = useLiveQuery(() => db.pagos.where("empresaId").equals(id).reverse().sortBy("fecha"), [id], []);
  const [nuevoUsuario, setNuevoUsuario] = useState(false);
  const [hojaPago, setHojaPago] = useState(false);
  const [claveDe, setClaveDe] = useState(null);

  if (!esSuper) return <Navigate to="/" replace />;
  if (!e) return <Vacio texto="Empresa no encontrada" />;

  const upd = (cambios) => db.empresas.update(id, cambios);
  const setPermMod = (mod, activo) => upd({ permisos: { ...e.permisos, modulos: { ...e.permisos.modulos, [mod]: { ...e.permisos.modulos[mod], activo } } } });
  const setPermSub = (mod, sub, v) => upd({ permisos: { ...e.permisos, modulos: { ...e.permisos.modulos, [mod]: { ...e.permisos.modulos[mod], subs: { ...e.permisos.modulos[mod].subs, [sub]: v } } } } });
  const setPermInf = (k, v) => upd({ permisos: { ...e.permisos, informes: { ...e.permisos.informes, [k]: v } } });
  const setPago = (k, v) => upd({ pago: { ...e.pago, [k]: v } });

  async function suspender() {
    const motivo = await dialogo.pedirTexto({ titulo: "Suspender empresa", mensaje: "Escriba el motivo. La empresa lo verá al intentar ingresar.", valor: "Mora en el pago", boton: "Suspender", peligro: true });
    if (motivo === null) return;
    await upd({ estado: "suspendida", motivoSuspension: motivo, suspendidaEl: new Date().toISOString() });
    avisar("Empresa suspendida");
  }
  async function reactivar() {
    await upd({ estado: "activa", motivoSuspension: "" });
    avisar("Empresa reactivada");
  }
  async function eliminar() {
    const txt = await dialogo.pedirTexto({ titulo: "Eliminar empresa", mensaje: "Se borrarán la empresa, sus trabajadores, registros y usuarios.\nEscriba ELIMINAR para confirmar.", placeholder: "ELIMINAR", boton: "Eliminar", peligro: true });
    if (txt !== "ELIMINAR") return;
    await db.transaction("rw", db.empresas, db.trabajadores, db.registros, db.usuarios, db.pagos, async () => {
      await db.trabajadores.where("empresaId").equals(id).delete();
      await db.registros.where("empresaId").equals(id).delete();
      await db.usuarios.where("empresaId").equals(id).delete();
      await db.pagos.where("empresaId").equals(id).delete();
      await db.empresas.delete(id);
    });
    if (empresaId === id) elegirEmpresa(null);
    nav("/admin/empresas");
  }
  async function exportarEmpresa() {
    const json = await exportarTodo(id);
    descargar(`copia_${e.nombre.replace(/\W+/g, "_")}_${hoyISO()}.json`, JSON.stringify(json));
  }

  return (
    <>
      <Link className="volver" to="/admin/empresas"><ChevronLeft size={20} />Empresas</Link>
      <div className="tarjeta" style={{ display: "flex", gap: 18, alignItems: "center", flexWrap: "wrap", marginTop: 10 }}>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
          <LogoEmpresa empresa={e} size={88} />
          <label className="btn texto peq"><ImagePlus size={15} />{e.logo ? "Cambiar logo" : "Subir logo"}<input hidden type="file" accept="image/*" onChange={async (ev) => ev.target.files[0] && upd({ logo: await leerImagen(ev.target.files[0]) })} /></label>
          {e.logo && <button className="btn texto rojo peq" onClick={() => upd({ logo: null })}>Quitar logo</button>}
        </div>
        <div style={{ flex: 1, minWidth: 220, display: "grid", gap: 10 }}>
          <div className="campo"><label>Razón social</label><input className="input" defaultValue={e.nombre} onBlur={(ev) => ev.target.value.trim() && upd({ nombre: ev.target.value.trim() })} /></div>
          <div className="campo"><label>NIT</label><input className="input" defaultValue={e.nit} onBlur={(ev) => upd({ nit: ev.target.value })} /></div>
          <div className="campo"><label>Color corporativo</label>
            <div className="fila-flex">
              {["#0A5CC2", "#0E7C66", "#1D3557", "#B42318", "#C2410C", "#6D28D9", "#334155"].map((c) => (
                <button key={c} type="button" aria-label={`Color ${c}`} onClick={() => upd({ color: c })}
                  style={{ width: 30, height: 30, borderRadius: "50%", border: (e.color || "#0A5CC2") === c ? "3px solid var(--texto)" : "2px solid var(--fondo-2)", background: c, boxShadow: "0 0 0 1px var(--separador)" }} />
              ))}
              <input type="color" aria-label="Otro color" value={e.color || "#0A5CC2"} onChange={(ev) => upd({ color: ev.target.value })} style={{ width: 36, height: 32, border: 0, background: "none", padding: 0 }} />
            </div>
          </div>
          <div className="fila-flex"><EstadoEmpresa e={e} />{e.estado === "suspendida" && <span className="muted" style={{ fontSize: 14 }}>{e.motivoSuspension}</span>}</div>
        </div>
      </div>
      <div className="fila-flex" style={{ marginTop: 12 }}>
        <button className="btn gris" onClick={() => { elegirEmpresa(id); nav("/"); }}>Abrir esta empresa</button>
        {e.estado === "suspendida"
          ? <button className="btn verde" onClick={reactivar}><Unlock size={16} />Reactivar</button>
          : <button className="btn rojo" onClick={suspender}><Lock size={16} />Suspender</button>}
      </div>

      {/* ---------- Pagos ---------- */}
      <div className="h2 fila-flex"><CircleDollarSign size={22} />Pagos y mora</div>
      <div className="lista sin-icono">
        <div className="fila"><div className="cuerpo">Valor mensual</div><input className="input" style={{ maxWidth: 180 }} type="number" defaultValue={e.pago?.valorMensual || ""} onBlur={(ev) => setPago("valorMensual", Number(ev.target.value) || 0)} /></div>
        <div className="fila"><div className="cuerpo">Próxima fecha de pago</div><input className="input" style={{ maxWidth: 180 }} type="date" value={e.pago?.proximoPago || ""} onChange={(ev) => setPago("proximoPago", ev.target.value)} /></div>
        <div className="fila"><div className="cuerpo">Días de gracia</div><input className="input" style={{ maxWidth: 180 }} type="number" defaultValue={e.pago?.diasGracia ?? 5} onBlur={(ev) => setPago("diasGracia", Number(ev.target.value) || 0)} /></div>
        <div className="fila"><div className="cuerpo"><div className="t1">Suspender automáticamente por mora</div><div className="t2" style={{ whiteSpace: "normal" }}>Si pasa la fecha de pago más los días de gracia, la empresa queda suspendida sola.</div></div><Switch checked={e.pago?.autoSuspender} onChange={(v) => setPago("autoSuspender", v)} /></div>
      </div>
      <div style={{ marginTop: 10 }}><button className="btn" onClick={() => setHojaPago(true)}><Plus size={16} />Registrar pago</button></div>
      {pagos.length > 0 && (
        <div className="tabla-wrap" style={{ marginTop: 12 }}>
          <table className="tabla"><thead><tr><th>Fecha</th><th>Periodo</th><th className="num">Valor</th><th>Nota</th><th /></tr></thead>
            <tbody>{pagos.map((p) => <tr key={p.id}><td>{fmtFecha(p.fecha)}</td><td>{p.periodo}</td><td className="num">{fmtDinero(p.valor)}</td><td>{p.nota}</td><td><button className="btn texto rojo peq" onClick={async () => (await dialogo.confirmar({ titulo: "¿Eliminar este pago?", boton: "Eliminar", peligro: true })) && db.pagos.delete(p.id)}><Trash2 size={14} /></button></td></tr>)}</tbody>
          </table>
        </div>
      )}

      {/* ---------- Permisos ---------- */}
      <div className="h2">¿Qué puede ver esta empresa?</div>
      <p className="muted" style={{ marginTop: -4 }}>Active o desactive sistemas, submódulos e informes. Los cambios se aplican de inmediato.</p>
      <div className="grilla-2">
        {MODULOS.map((m) => {
          const pm = e.permisos?.modulos?.[m.clave] || { activo: false, subs: {} };
          return (
            <div key={m.clave}>
              <div className="lista">
                <div className="fila"><Tile icono={m.icono} color={m.color} /><div className="cuerpo"><div className="t1" style={{ fontWeight: 600 }}>{m.nombre}</div><div className="t2">{m.nombreLargo}</div></div><Switch checked={pm.activo} onChange={(v) => setPermMod(m.clave, v)} /></div>
                {m.submodulos.map((s) => (
                  <div key={s.clave} className="fila" style={{ opacity: pm.activo ? 1 : 0.45 }}>
                    <Tile icono={s.icono} color={s.color} /><div className="cuerpo"><div className="t1" style={{ fontSize: 15 }}>{s.nombre}</div></div>
                    <Switch disabled={!pm.activo} checked={pm.subs?.[s.clave] !== false} onChange={(v) => setPermSub(m.clave, s.clave, v)} />
                  </div>
                ))}
              </div>
            </div>
          );
        })}
        <div>
          <div className="lista sin-icono">
            <div className="fila"><div className="cuerpo"><div className="t1" style={{ fontWeight: 600 }}>Informes</div></div></div>
            {TIPOS_INFORME.map((t) => <div key={t.clave} className="fila"><div className="cuerpo">{t.nombre}</div><Switch checked={e.permisos?.informes?.[t.clave] !== false} onChange={(v) => setPermInf(t.clave, v)} /></div>)}
          </div>
        </div>
      </div>

      {/* ---------- Usuarios ---------- */}
      <div className="cabecera" style={{ marginTop: 28 }}>
        <div className="h2" style={{ margin: 0 }}>Usuarios de la empresa</div>
        <button className="btn gris" onClick={() => setNuevoUsuario(true)}><Plus size={16} />Nuevo usuario</button>
      </div>
      <div className="lista sin-icono">
        {usuarios.length === 0 && <div className="fila muted">Esta empresa aún no tiene usuarios para ingresar.</div>}
        {modoNube && usuarios.length > 0 && <div className="fila muted" style={{ fontSize: 13, whiteSpace: "normal" }}>Si un usuario olvida su contraseña: si se creó con un correo real, toque la llave para enviarle un correo de recuperación; si no, desactívelo y créele uno nuevo.</div>}
        {usuarios.map((u) => (
          <div key={u.id} className="fila" style={{ flexWrap: "wrap" }}>
            <div className="cuerpo"><div className="t1">{u.nombre}</div><div className="t2">Usuario: <b>{u.usuario}</b> · {u.rol === "editor" ? "Puede registrar y editar" : "Solo consulta"}</div></div>
            <select className="select" style={{ maxWidth: 150 }} value={u.rol} onChange={(ev) => db.usuarios.update(u.id, { rol: ev.target.value })}><option value="editor">Editor</option><option value="lector">Solo lectura</option></select>
            <Switch checked={u.activo !== false} onChange={(v) => db.usuarios.update(u.id, { activo: v })} />
            {!modoNube && <button className="btn texto peq" onClick={() => setClaveDe(u)} title="Cambiar contraseña"><KeyRound size={16} /></button>}
            {modoNube && u.usuario.includes("@") && <button className="btn texto peq" title="Enviar correo para restablecer la contraseña" onClick={async () => { try { await enviarCorreoClave(u.usuario); avisar("Correo enviado a " + u.usuario); } catch (err) { dialogo.informar({ titulo: "No se pudo enviar", mensaje: err.message }); } }}><KeyRound size={16} /></button>}
            <button className="btn texto rojo peq" onClick={async () => (await dialogo.confirmar({ titulo: `¿Eliminar el usuario ${u.usuario}?`, mensaje: "Esa persona ya no podrá ingresar.", boton: "Eliminar", peligro: true })) && db.usuarios.delete(u.id)}><Trash2 size={16} /></button>
          </div>
        ))}
      </div>

      <div className="h2">Datos</div>
      <div className="fila-flex">
        <button className="btn gris" onClick={exportarEmpresa}><Download size={16} />Copia de seguridad de esta empresa</button>
        <button className="btn texto rojo" onClick={eliminar}><Trash2 size={16} />Eliminar empresa</button>
      </div>

      {nuevoUsuario && <NuevoUsuario empresaId={id} onCerrar={() => setNuevoUsuario(false)} />}
      {hojaPago && <RegistrarPago empresa={e} onCerrar={() => setHojaPago(false)} />}
      {claveDe && <CambiarClave usuario={claveDe} onCerrar={() => setClaveDe(null)} />}
    </>
  );
}

function NuevoUsuario({ empresaId, onCerrar }) {
  const avisar = useAviso();
  const [f, setF] = useState({ nombre: "", usuario: "", clave: "", rol: "editor" });
  const [error, setError] = useState("");
  async function guardar(ev) {
    ev.preventDefault();
    if (f.clave.length < 6) return setError("La contraseña debe tener al menos 6 caracteres.");
    try { await crearUsuario({ ...f, empresaId }); avisar("Usuario creado"); onCerrar(); } catch (err) { setError(err.message); }
  }
  return (
    <Hoja titulo="Nuevo usuario" onCerrar={onCerrar}>
      <form onSubmit={guardar} style={{ display: "grid", gap: 14 }}>
        <div className="campo"><label>Nombre de la persona</label><input className="input" required value={f.nombre} onChange={(e) => setF({ ...f, nombre: e.target.value })} /></div>
        <div className="campo"><label>Usuario (para ingresar){modoNube ? " o correo electrónico" : ""}</label><input className="input" required autoCapitalize="none" value={f.usuario} onChange={(e) => setF({ ...f, usuario: e.target.value })} /></div>
        <div className="campo"><label>Contraseña</label><input className="input" required value={f.clave} onChange={(e) => setF({ ...f, clave: e.target.value })} /></div>
        <div className="campo"><label>Permiso</label><select className="select" value={f.rol} onChange={(e) => setF({ ...f, rol: e.target.value })}><option value="editor">Editor (registra y edita)</option><option value="lector">Solo lectura</option></select></div>
        {error && <div className="error">{error}</div>}
        <button className="btn bloque">Crear usuario</button>
      </form>
    </Hoja>
  );
}

export function CambiarClave({ usuario, onCerrar }) {
  const avisar = useAviso();
  const [c, setC] = useState("");
  async function guardar(ev) {
    ev.preventDefault();
    if (c.length < 6) return;
    await cambiarClave(usuario.id, c);
    avisar("Contraseña actualizada");
    onCerrar();
  }
  return (
    <Hoja titulo={`Contraseña · ${usuario.usuario}`} onCerrar={onCerrar}>
      <form onSubmit={guardar} style={{ display: "grid", gap: 14 }}>
        <div className="campo"><label>Nueva contraseña (mínimo 6 caracteres)</label><input className="input" type="password" minLength={6} required value={c} onChange={(e) => setC(e.target.value)} /></div>
        <button className="btn bloque">Guardar</button>
      </form>
    </Hoja>
  );
}

function RegistrarPago({ empresa, onCerrar }) {
  const avisar = useAviso();
  const [f, setF] = useState({ fecha: hoyISO(), valor: empresa.pago?.valorMensual || "", periodo: "", nota: "", avanzar: true, reactivar: empresa.estado === "suspendida" });
  async function guardar(ev) {
    ev.preventDefault();
    await db.pagos.add({ id: uid(), empresaId: empresa.id, fecha: f.fecha, valor: Number(f.valor) || 0, periodo: f.periodo, nota: f.nota });
    const cambios = {};
    if (f.avanzar) cambios.pago = { ...empresa.pago, proximoPago: sumarMeses(empresa.pago?.proximoPago || f.fecha, 1) };
    if (f.reactivar) { cambios.estado = "activa"; cambios.motivoSuspension = ""; }
    await db.empresas.update(empresa.id, cambios);
    avisar("Pago registrado");
    onCerrar();
  }
  return (
    <Hoja titulo="Registrar pago" onCerrar={onCerrar}>
      <form onSubmit={guardar} style={{ display: "grid", gap: 14 }}>
        <div className="campo"><label>Fecha del pago</label><input className="input" type="date" required value={f.fecha} onChange={(e) => setF({ ...f, fecha: e.target.value })} /></div>
        <div className="campo"><label>Valor</label><input className="input" type="number" value={f.valor} onChange={(e) => setF({ ...f, valor: e.target.value })} /></div>
        <div className="campo"><label>Periodo que paga</label><input className="input" placeholder="Ej: Diciembre 2026" value={f.periodo} onChange={(e) => setF({ ...f, periodo: e.target.value })} /></div>
        <div className="campo"><label>Nota</label><input className="input" value={f.nota} onChange={(e) => setF({ ...f, nota: e.target.value })} /></div>
        <div className="lista sin-icono">
          <div className="fila"><div className="cuerpo">Mover la próxima fecha de pago un mes</div><Switch checked={f.avanzar} onChange={(v) => setF({ ...f, avanzar: v })} /></div>
          <div className="fila"><div className="cuerpo">Reactivar la empresa</div><Switch checked={f.reactivar} onChange={(v) => setF({ ...f, reactivar: v })} /></div>
        </div>
        <button className="btn bloque">Guardar pago</button>
      </form>
    </Hoja>
  );
}
