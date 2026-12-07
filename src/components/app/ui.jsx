// Componentes visuales reutilizables con estilo Apple.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import {
  ShieldCheck, Siren, CalendarX, GraduationCap, Stethoscope, HardHat, ClipboardCheck, TriangleAlert, ListChecks,
  Wrench, Users, FilePenLine, TreePalm, Clock, Star, Gavel, Shirt, CarFront, Car, ClipboardList, OctagonAlert,
  X, ChevronRight, Search, Plane, ClipboardPlus, ShieldPlus, HandHeart, MoveDiagonal, Heart, FileHeart, Package, Presentation, NotebookPen, Scale, Wallet, Timer, ShieldHalf, FilePen, Cake, LayoutGrid, ChartLine, ChartColumn, UsersRound, FileText, Lock,
  Printer, FileSpreadsheet, CheckCircle2, Inbox, Calculator,
} from "lucide-react";
import { db } from "@/lib/db";
import { useMarca } from "@/lib/marca";
import { MESES, normalizar, nombreTrabajador, iniciales, fmtFecha, nombreDia, fmtNum, fmtHorasMin, fmtHora } from "@/lib/util";
import { colorAusentismo } from "@/lib/modules";

const ICONOS = {
  ShieldCheck, Siren, CalendarX, GraduationCap, Stethoscope, HardHat, ClipboardCheck, TriangleAlert, ListChecks,
  Wrench, Users, FilePenLine, TreePalm, Clock, Star, Gavel, Shirt, CarFront, Car, ClipboardList, OctagonAlert,
  Plane, ClipboardPlus, ShieldPlus, HandHeart, MoveDiagonal, Heart, FileHeart, Package, Presentation, NotebookPen, Scale, Wallet, Timer, ShieldHalf, FilePen, Cake, LayoutGrid, ChartLine, ChartColumn, UsersRound, FileText, Lock,
};

export function Icono({ nombre, size = 18, ...p }) {
  const C = ICONOS[nombre] || Inbox;
  return <C size={size} {...p} />;
}

export function Tile({ icono, color, grande = false, children }) {
  return (
    <span className={"icono-tile" + (grande ? " grande" : "")} style={{ background: color }}>
      {children || <Icono nombre={icono} size={grande ? 28 : 17} strokeWidth={2.2} />}
    </span>
  );
}

export const Chevron = () => <ChevronRight size={18} className="chevron" />;

export function Hoja({ titulo, onCerrar, children, acciones }) {
  useEffect(() => {
    const f = (e) => e.key === "Escape" && onCerrar();
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [onCerrar]);
  return (
    <div className="velo" onMouseDown={(e) => e.target === e.currentTarget && onCerrar()}>
      <div className="hoja" role="dialog" aria-label={titulo}>
        <div className="hoja-cab">
          <button className="btn texto" onClick={onCerrar}>Cancelar</button>
          <h3>{titulo}</h3>
          <div>{acciones || <button className="btn texto" onClick={onCerrar} aria-label="Cerrar"><X size={18} /></button>}</div>
        </div>
        <div className="hoja-cuerpo">{children}</div>
      </div>
    </div>
  );
}

export function Switch({ checked, onChange, disabled }) {
  return (
    <label className="switch">
      <input type="checkbox" checked={!!checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span />
    </label>
  );
}

export function Segmentado({ opciones, valor, onChange }) {
  return (
    <div className="segmentado">
      {opciones.map((o) => (
        <button key={o.valor} type="button" className={valor === o.valor ? "activo" : ""} onClick={() => onChange(o.valor)}>{o.etiqueta}</button>
      ))}
    </div>
  );
}

export function Kpi({ etiqueta, valor, pie, color, icono }) {
  return (
    <div className="kpi">
      <div className="k-et">{icono && <Icono nombre={icono} size={15} color={color} />}{etiqueta}</div>
      <div className="k-val" style={color ? { color } : undefined}>{valor}</div>
      {pie && <div className="k-pie">{pie}</div>}
    </div>
  );
}

export function Vacio({ texto, children }) {
  return <div className="vacio"><Inbox size={40} /><div>{texto}</div>{children}</div>;
}

export function Avatar({ t, xl }) {
  if (t?.foto) return <img src={t.foto} alt="" className={"avatar" + (xl ? " xl" : "")} />;
  return <span className={"avatar" + (xl ? " xl" : "")}>{iniciales(t)}</span>;
}

export function Buscador({ valor, onChange, placeholder = "Buscar" }) {
  return (
    <div className="buscador">
      <Search size={16} />
      <input className="input" type="search" value={valor} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

// ---------- Avisos (toast) ----------
const ToastCtx = createContext(() => {});
export function ToastProvider({ children }) {
  const [msg, setMsg] = useState(null);
  const avisar = useCallback((m) => { setMsg(m); setTimeout(() => setMsg(null), 2600); }, []);
  return (
    <ToastCtx.Provider value={avisar}>
      {children}
      {msg && <div className="toast" role="status"><CheckCircle2 size={18} color="var(--verde)" />{msg}</div>}
    </ToastCtx.Provider>
  );
}
export const useAviso = () => useContext(ToastCtx);

// ---------- Filtro de periodo (año / mes) ----------
export function aniosDisponibles() {
  const a = new Date().getFullYear();
  return [a + 1, a, a - 1, a - 2, a - 3, a - 4];
}
export function FiltroPeriodo({ anio, mes, onAnio, onMes, children }) {
  return (
    <div className="filtros no-imprimir">
      <div className="campo">
        <label>Año</label>
        <select className="select" value={anio} onChange={(e) => onAnio(Number(e.target.value))}>
          {aniosDisponibles().map((a) => <option key={a} value={a}>{a}</option>)}
        </select>
      </div>
      <div className="campo">
        <label>Mes</label>
        <select className="select" value={mes} onChange={(e) => onMes(Number(e.target.value))}>
          <option value={0}>Todo el año</option>
          {MESES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
        </select>
      </div>
      {children}
    </div>
  );
}

export function BotonesInforme({ onExcel }) {
  return (
    <div className="acciones no-imprimir">
      <button className="btn gris" onClick={() => window.print()}><Printer size={16} />Imprimir / PDF</button>
      {onExcel && <button className="btn gris" onClick={onExcel}><FileSpreadsheet size={16} />Excel</button>}
    </div>
  );
}

// Encabezado formal (formato de documento controlado) con logo de la empresa
export function EncabezadoInforme({ empresa, titulo, detalle, codigo = "INF-01" }) {
  const marca = useMarca();
  return (
    <>
      <table className="formato">
        <tbody>
          <tr>
            <td className="f-logo" rowSpan={2}>{empresa?.logo ? <img src={empresa.logo} alt="Logo" /> : <b>{empresa?.nombre}</b>}</td>
            <td className="f-titulo"><b>{titulo}</b></td>
            <td className="f-meta" rowSpan={2}>
              <div><b>Código:</b> {codigo}</div>
              <div><b>Versión:</b> 01</div>
              <div><b>Fecha:</b> {new Date().toLocaleDateString("es-CO")}</div>
            </td>
          </tr>
          <tr>
            <td className="f-titulo">{empresa?.nombre}{empresa?.nit ? ` · NIT ${empresa.nit}` : ""}{detalle && <div className="muted" style={{ fontSize: 12, marginTop: 2 }}>{detalle}</div>}</td>
          </tr>
        </tbody>
      </table>
      <div className="pie-impresion">{empresa?.nombre} · {titulo} · {codigo} · Generado con el software de {marca.nombre} el {new Date().toLocaleString("es-CO")} · Documento confidencial</div>
    </>
  );
}

export function Firmas({ roles = ["Elaboró", "Revisó", "Aprobó"] }) {
  return <div className="firmas solo-impresion">{roles.map((r) => <div key={r}>{r}<br /><span className="muted">Nombre y cargo</span></div>)}</div>;
}

// ---------- Campos de formulario generados desde la definición ----------
export function useTrabajadores(empresaId) {
  return useLiveQuery(() => (empresaId ? db.trabajadores.where("empresaId").equals(empresaId).toArray() : []), [empresaId], []);
}
export function useVehiculos(empresaId) {
  return useLiveQuery(
    () => (empresaId ? db.registros.where("[empresaId+tipo]").equals([empresaId, "vehiculos"]).toArray() : []),
    [empresaId], [],
  );
}

// Buscador de trabajadores: filtra mientras se escribe (nombre, documento, cargo o área).
// Las palabras pueden ir en cualquier orden y sin tildes.
export function SelectorTrabajador({ valor, onChange, trabajadores, requerido, soloActivos = false }) {
  const [q, setQ] = useState("");
  const [abierto, setAbierto] = useState(false);
  const [activo, setActivo] = useState(0);
  const [editando, setEditando] = useState(false);
  const idLista = useMemo(() => "lt" + Math.random().toString(36).slice(2, 8), []);
  const elegido = trabajadores.find((t) => t.id === valor);
  const palabras = normalizar(q).split(/\s+/).filter(Boolean);

  const lista = useMemo(() => trabajadores
    .filter((t) => !soloActivos || t.estado !== "Retirado" || t.id === valor)
    .filter((t) => {
      const texto = normalizar(`${nombreTrabajador(t)} ${t.documento} ${t.cargo} ${t.area}`);
      return palabras.every((p) => texto.includes(p));
    })
    // Primero los que tienen un nombre o apellido que empieza con lo escrito
    .map((t) => [t, palabras.length && normalizar(nombreTrabajador(t)).split(/\s+/).some((w) => w.startsWith(palabras[0])) ? 0 : 1])
    .sort((a, b) => a[1] - b[1] || nombreTrabajador(a[0]).localeCompare(nombreTrabajador(b[0])))
    .map(([t]) => t), [palabras.join(" "), trabajadores, valor, soloActivos]); // eslint-disable-line react-hooks/exhaustive-deps
  const visibles = lista.slice(0, 60);

  useEffect(() => { setActivo(0); }, [q]);

  function elegir(t) { onChange(t.id); setQ(""); setAbierto(false); setEditando(false); }
  function teclas(e) {
    if (e.key === "ArrowDown") { e.preventDefault(); setAbierto(true); setActivo((a) => Math.min(a + 1, visibles.length - 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActivo((a) => Math.max(a - 1, 0)); }
    else if (e.key === "Enter") { if (abierto && visibles[activo]) { e.preventDefault(); elegir(visibles[activo]); } }
    else if (e.key === "Escape") { if (abierto) { e.stopPropagation(); setAbierto(false); if (elegido) setEditando(false); } }
  }
  useEffect(() => { document.getElementById(`${idLista}-${activo}`)?.scrollIntoView({ block: "nearest" }); }, [activo, idLista]);

  // Resalta en negrilla lo que coincide con la búsqueda
  function resaltar(texto) {
    if (!palabras.length) return texto;
    const norm = normalizar(texto);
    const marca = new Array(texto.length).fill(false);
    for (const p of palabras) { let k = norm.indexOf(p); while (k >= 0) { for (let x = k; x < k + p.length; x++) marca[x] = true; k = norm.indexOf(p, k + 1); } }
    const partes = []; let ini = 0;
    for (let x = 1; x <= texto.length; x++) if (x === texto.length || marca[x] !== marca[ini]) { partes.push([texto.slice(ini, x), marca[ini]]); ini = x; }
    return partes.map(([t, m], k) => (m ? <mark key={k}>{t}</mark> : t));
  }

  if (elegido && !editando) {
    return (
      <div className="bt-elegido">
        <Avatar t={elegido} />
        <div className="bt-txt"><b>{nombreTrabajador(elegido)}</b><span>{elegido.tipoDocumento || "CC"} {elegido.documento}{elegido.cargo ? ` · ${elegido.cargo}` : ""}{elegido.area ? ` · ${elegido.area}` : ""}</span></div>
        <button type="button" className="btn texto peq" onClick={() => { setEditando(true); setAbierto(true); }}>Cambiar</button>
      </div>
    );
  }

  return (
    <div className="bt" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) { setAbierto(false); if (elegido && !q) setEditando(false); } }}>
      <div className="bt-caja">
        <Search size={17} />
        <input className="input bt-input" role="combobox" aria-expanded={abierto} aria-controls={idLista} aria-autocomplete="list"
          aria-activedescendant={abierto && visibles[activo] ? `${idLista}-${activo}` : undefined}
          placeholder="Escriba nombre, documento, cargo o área…" value={q} autoFocus={editando} autoComplete="off"
          onChange={(e) => { setQ(e.target.value); setAbierto(true); }} onFocus={() => setAbierto(true)} onKeyDown={teclas} />
        {q && <button type="button" className="bt-limpiar" onClick={() => setQ("")} aria-label="Borrar búsqueda"><X size={16} /></button>}
      </div>
      {/* Campo oculto para que el formulario exija elegir un trabajador */}
      {requerido && <input className="bt-requerido" tabIndex={-1} aria-hidden="true" required value={valor || ""} onChange={() => {}} />}
      {abierto && (
        <div className="bt-lista" id={idLista} role="listbox">
          <div className="bt-cuenta">{lista.length} {lista.length === 1 ? "trabajador" : "trabajadores"}{lista.length > visibles.length ? ` · se muestran ${visibles.length}, siga escribiendo para filtrar` : ""}</div>
          {visibles.map((t, k) => (
            <button type="button" key={t.id} id={`${idLista}-${k}`} role="option" aria-selected={k === activo}
              className={"bt-op" + (k === activo ? " activa" : "")} onMouseEnter={() => setActivo(k)} onMouseDown={(e) => e.preventDefault()} onClick={() => elegir(t)}>
              <Avatar t={t} />
              <div className="bt-txt">
                <b>{resaltar(nombreTrabajador(t))}</b>
                <span>{t.tipoDocumento || "CC"} {resaltar(String(t.documento || ""))}{t.cargo ? <> · {resaltar(t.cargo)}</> : null}{t.area ? <> · {resaltar(t.area)}</> : null}</span>
              </div>
              {t.estado === "Retirado" && <span className="pill gris">Retirado</span>}
            </button>
          ))}
          {lista.length === 0 && <div className="bt-vacio">No se encontró ningún trabajador con «{q}».</div>}
        </div>
      )}
    </div>
  );
}

// Varias fechas (por ejemplo, días de descanso): se agregan con el calendario y se quitan con la ×
function ListaFechas({ id, valor, onChange }) {
  const [f, setF] = useState("");
  const agregar = (v) => { if (v && !valor.includes(v)) onChange([...valor, v].sort()); setF(""); };
  return (
    <div className="lf">
      <div className="lf-chips">
        {valor.length === 0 && <span className="muted">Ninguno</span>}
        {valor.map((d) => (
          <span key={d} className="lf-chip">{nombreDia(d).slice(0, 3)} {fmtFecha(d)}
            <button type="button" onClick={() => onChange(valor.filter((x) => x !== d))} aria-label={"Quitar " + fmtFecha(d)}><X size={14} /></button>
          </span>
        ))}
      </div>
      <div className="fila-flex" style={{ gap: 8 }}>
        <input id={id} className="input" type="date" value={f} onChange={(e) => setF(e.target.value)} style={{ flex: 1 }} />
        <button type="button" className="btn gris" disabled={!f} onClick={() => agregar(f)}>Agregar</button>
      </div>
    </div>
  );
}

export function CampoForm({ def, valor, onChange, onCalcular, trabajadores = [], vehiculos = [], areas = [] }) {
  const id = "c_" + def.clave;
  let control;
  switch (def.tipo) {
    case "lista":
      control = (
        <select id={id} className={"select" + (def.colores && valor ? " con-color" : "")} value={valor ?? ""} required={def.requerido} onChange={(e) => onChange(e.target.value)}
          style={def.colores && valor ? { "--c": colorAusentismo(valor) } : undefined}>
          <option value="">— Seleccione —</option>
          {def.opciones.map((o) => <option key={o} value={o}>{o}</option>)}
          {valor && !def.opciones.includes(valor) && <option value={valor}>{valor} (anterior)</option>}
        </select>
      );
      break;
    case "si_no":
      control = (
        <div className="fila-flex" style={{ minHeight: 44 }}>
          <Switch checked={!!valor} onChange={onChange} /> <span className="muted">{valor ? "Sí" : "No"}</span>
        </div>
      );
      break;
    case "trabajador":
      control = <SelectorTrabajador valor={valor} onChange={onChange} trabajadores={trabajadores} requerido={def.requerido} />;
      break;
    case "vehiculo":
      control = (
        <select id={id} className="select" value={valor ?? ""} required={def.requerido} onChange={(e) => onChange(e.target.value)}>
          <option value="">— Seleccione —</option>
          {vehiculos.map((v) => <option key={v.id} value={v.id}>{v.datos?.placa} {v.datos?.marca ? `· ${v.datos.marca}` : ""}</option>)}
        </select>
      );
      break;
    case "area":
      control = (
        <>
          <input id={id} className="input" list={id + "_l"} value={valor ?? ""} required={def.requerido} onChange={(e) => onChange(e.target.value)} />
          <datalist id={id + "_l"}>{areas.map((a) => <option key={a} value={a} />)}</datalist>
        </>
      );
      break;
    case "numero":
      control = def.auto
        ? <CampoAuto id={id} def={def} valor={valor} onCalcular={onCalcular} />
        : <input id={id} className="input" type="number" step="any" inputMode="decimal" value={valor ?? ""} required={def.requerido} onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))} />;
      break;
    case "hora":
      control = <input id={id} className="input" type="time" value={valor ?? ""} required={def.requerido} onChange={(e) => onChange(e.target.value)} />;
      break;
    case "fecha":
      control = <input id={id} className="input" type="date" value={valor ?? ""} required={def.requerido} onChange={(e) => onChange(e.target.value)} />;
      break;
    case "fechas":
      control = <ListaFechas id={id} valor={Array.isArray(valor) ? valor : []} onChange={onChange} />;
      break;
    default:
      control = def.largo
        ? <textarea id={id} className="textarea" value={valor ?? ""} required={def.requerido} onChange={(e) => onChange(e.target.value)} />
        : <input id={id} className="input" value={valor ?? ""} required={def.requerido} onChange={(e) => onChange(e.target.value)} />;
  }
  return (
    <div className={"campo" + (def.largo || def.ancho || def.tipo === "trabajador" ? " ancho" : "")}>
      <label htmlFor={id}>{def.etiqueta}{def.requerido ? " *" : ""}</label>
      {control}
      {def.ayuda && <div className="campo-ayuda">{def.ayuda}</div>}
    </div>
  );
}

// Número calculado: no se escribe; al tocarlo se vuelve a calcular (por ejemplo, horas y minutos ausente)
function CampoAuto({ id, def, valor, onCalcular }) {
  const [brillo, setBrillo] = useState(false);
  const vacio = valor === "" || valor == null;
  const texto = vacio ? "" : def.formato === "horasMin" ? fmtHorasMin(valor) : fmtNum(Number(valor));
  function calcular() {
    if (!onCalcular) return;
    onCalcular();
    setBrillo(true); setTimeout(() => setBrillo(false), 700);
  }
  if (!onCalcular || !def.calculo) return <input id={id} className="input auto" type="text" readOnly tabIndex={-1} value={texto} placeholder="Automático" />;
  return (
    <button id={id} type="button" className={"input auto calcular" + (brillo ? " brillo" : "")} onClick={calcular} title="Toque para calcular">
      <span className={vacio ? "muted" : ""}>{vacio ? "Automático · toque para calcular" : texto}</span>
      <Calculator size={17} aria-hidden="true" />
    </button>
  );
}

// Etiqueta de color de un tipo de ausentismo
export function TipoPill({ tipo }) {
  if (!tipo) return "—";
  return <span className="pill tipo" style={{ "--c": colorAusentismo(tipo) }}><i aria-hidden="true" />{tipo}</span>;
}

// Tiempo ausente con el horario del permiso debajo (ej. «1 h 14 min» y «2:46 p. m. – 4:00 p. m.»)
export function TiempoAusente({ datos }) {
  const h = datos?.horas;
  if (h === "" || h == null) return "—";
  const rango = datos.horaInicio || datos.horaFin;
  return (
    <span className="tiempo-aus">
      <b>{fmtHorasMin(h)}</b>
      {rango && <small>{datos.horaInicio ? fmtHora(datos.horaInicio) : "Ingreso"} – {datos.horaFin ? fmtHora(datos.horaFin) : "Salida"}</small>}
    </span>
  );
}

// Áreas existentes en la empresa (para sugerencias y filtros)
export function useAreas(empresaId) {
  const trabajadores = useTrabajadores(empresaId);
  const registros = useLiveQuery(() => (empresaId ? db.registros.where("empresaId").equals(empresaId).toArray() : []), [empresaId], []);
  return useMemo(() => {
    const s = new Set();
    trabajadores.forEach((t) => t.area && s.add(t.area.trim()));
    registros.forEach((r) => r.area && s.add(r.area.trim()));
    return [...s].sort((a, b) => a.localeCompare(b));
  }, [trabajadores, registros]);
}

// ---------- Diálogos estilo iOS (reemplazan confirm/prompt/alert del navegador) ----------
const DialogoCtx = createContext(null);
export function DialogoProvider({ children }) {
  const [d, setD] = useState(null);
  const [texto, setTexto] = useState("");
  const abrir = useCallback((op) => new Promise((resolve) => { setTexto(op.valor ?? ""); setD({ ...op, resolve }); }), []);
  const api = useMemo(() => ({
    confirmar: (op) => abrir({ tipo: "confirmar", ...op }),
    pedirTexto: (op) => abrir({ tipo: "texto", ...op }),
    informar: (op) => abrir({ tipo: "info", ...op }),
  }), [abrir]);
  const cerrar = (valor) => { d?.resolve(valor); setD(null); };
  return (
    <DialogoCtx.Provider value={api}>
      {children}
      {d && (
        <div className="velo" style={{ alignItems: "center", padding: 20, zIndex: 80 }}>
          <form className="alerta" role="alertdialog" aria-label={d.titulo} onSubmit={(e) => { e.preventDefault(); cerrar(d.tipo === "texto" ? texto : true); }}>
            <div className="alerta-cuerpo">
              <div className="alerta-titulo">{d.titulo}</div>
              {d.mensaje && <div className="alerta-msg">{d.mensaje}</div>}
              {d.tipo === "texto" && <input className="input" autoFocus value={texto} onChange={(e) => setTexto(e.target.value)} placeholder={d.placeholder} style={{ marginTop: 12, fontSize: 15, padding: "8px 10px" }} />}
            </div>
            <div className="alerta-botones">
              {d.tipo !== "info" && <button type="button" onClick={() => cerrar(d.tipo === "texto" ? null : false)}>Cancelar</button>}
              <button type="submit" className={d.peligro ? "peligro" : "fuerte"}>{d.boton || "Aceptar"}</button>
            </div>
          </form>
        </div>
      )}
    </DialogoCtx.Provider>
  );
}
export const useDialogo = () => useContext(DialogoCtx);


// Círculo de carga con el logo de la marca
export function CargandoMarca({ texto = "Cargando…", superpuesto = false, children }) {
  const marca = useMarca();
  return (
    <div className={"cargando" + (superpuesto ? " superpuesto" : "")} role="status" aria-live="polite">
      <div className="cargando-anillo"><img src={marca.logo} alt="" /></div>
      <b>{texto}</b>
      {children}
    </div>
  );
}

// ---------- Bienvenida / despedida con frase motivacional ----------
// Aparece unos segundos y se cierra sola, o al tocar "Continuar".
export function PantallaSaludo({ saludo, onCerrar }) {
  const marca = useMarca();
  const bienvenida = saludo.tipo === "bienvenida";
  const duracion = bienvenida ? 3500 : 3000;
  const [saliendo, setSaliendo] = useState(false);
  const cerrar = useCallback(() => { setSaliendo(true); setTimeout(onCerrar, 350); }, [onCerrar]);
  useEffect(() => { const t = setTimeout(cerrar, duracion); return () => clearTimeout(t); }, [cerrar, duracion]);
  useEffect(() => {
    const k = (e) => { if (e.key === "Escape" || e.key === "Enter") cerrar(); };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [cerrar]);
  const nombre = (saludo.nombre || "").split(" ")[0];
  const h = new Date().getHours();
  const momento = h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches";
  return (
    <div className={"saludo " + saludo.tipo + (saliendo ? " saliendo" : "")} role="dialog" aria-modal="true" aria-labelledby="saludo-titulo" onClick={cerrar}>
      <div className="saludo-tarjeta" onClick={(e) => e.stopPropagation()}>
        <img src={marca.logo} alt={marca.nombre} className="saludo-logo" />
        <div className="saludo-momento">{bienvenida ? momento : "Sesión cerrada"}</div>
        <h1 id="saludo-titulo" className="saludo-titulo">{bienvenida ? <>¡Bienvenido(a), {nombre}!</> : <>¡Hasta pronto, {nombre}!</>}</h1>
        <blockquote className="saludo-frase">“{saludo.frase}”</blockquote>
        <button className="saludo-btn" onClick={cerrar} autoFocus>{bienvenida ? "Comenzar" : "Continuar"}</button>
        <div className="saludo-barra" style={{ animationDuration: duracion + "ms" }} />
      </div>
    </div>
  );
}

// ---------- Tarjeta de módulo con ícono animado ----------
// Se mueve al pasar el cursor (computador) o al tocarla (celular / iPad).
export function ModTile({ to, icono, color = "var(--azul)", titulo, desc, dato, datoPie, onClick }) {
  const nav = useNavigate();
  const [tocado, setTocado] = useState(false);
  const ir = (e) => {
    e.preventDefault();
    setTocado(true);
    // Deja ver la animación un instante antes de abrir
    setTimeout(() => { setTocado(false); onClick ? onClick() : nav(to); }, 260);
  };
  return (
    <a href={to ? `#${to}` : "#"} className={"mod-tile" + (tocado ? " tocado" : "")} style={{ "--c": color }} onClick={ir}>
      <span className="mod-tile-brillo" aria-hidden="true" />
      <span className="mod-tile-icono">{typeof icono === "string" ? <Icono nombre={icono} size={30} strokeWidth={2.1} /> : icono}</span>
      <span className="mod-tile-titulo">{titulo}</span>
      {desc && <span className="mod-tile-desc">{desc}</span>}
      {dato !== undefined && <span className="mod-tile-dato"><b>{dato}</b>{datoPie && <span> {datoPie}</span>}</span>}
    </a>
  );
}
