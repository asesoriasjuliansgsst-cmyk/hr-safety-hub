// =====================================================================
//  NOTIFICACIONES (campana de la barra superior)
//  Reúne vencimientos de todos los módulos y los cumpleaños cercanos.
//  "Subsanar" oculta la alerta en este equipo hasta que cambie la fecha.
// =====================================================================
import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, X, ChevronDown, Clock, CircleAlert, Cake, ClipboardList } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { calcularAlertas } from "@/lib/registros";
import { getSubmodulo } from "@/lib/modules";
import { diasParaCumple, edad, fmtFecha, nombreDia, nombreTrabajador } from "@/lib/util";
import { Icono, useTrabajadores } from "./ui";
import { useRegistrosEmpresa } from "@/pages/Inicio";

const claveSubsanadas = (uid) => "subsanadas:" + (uid || "");
function leerSubsanadas(uid) { try { return new Set(JSON.parse(localStorage.getItem(claveSubsanadas(uid)) || "[]")); } catch { return new Set(); } }

export function useNotificaciones() {
  const { empresaId, puedeVer, usuario } = useAuth();
  const registros = useRegistrosEmpresa(empresaId);
  const trabajadores = useTrabajadores(empresaId);
  const [subsanadas, setSubsanadas] = useState(() => leerSubsanadas(usuario?.id));
  useEffect(() => { setSubsanadas(leerSubsanadas(usuario?.id)); }, [usuario?.id]);

  const todas = useMemo(() => {
    if (!empresaId) return [];
    const lista = calcularAlertas({ registros, trabajadores, puedeVer }).map((a) => ({ ...a, clave: `${a.id}|${a.fecha}`, tipoAviso: "vence" }));
    for (const t of trabajadores) {
      if (t.estado === "Retirado" || !t.fechaNacimiento) continue;
      const d = diasParaCumple(t.fechaNacimiento);
      if (d > 7) continue;
      const f = new Date(); f.setDate(f.getDate() + d);
      const iso = `${f.getFullYear()}-${String(f.getMonth() + 1).padStart(2, "0")}-${String(f.getDate()).padStart(2, "0")}`;
      lista.push({ id: "cumple" + t.id, clave: `cumple${t.id}|${iso}`, tipoAviso: "cumple", dias: d, fecha: iso, trabajadorId: t.id, t, anios: (edad(t.fechaNacimiento) ?? 0) + (d === 0 ? 0 : 1) });
    }
    return lista.sort((a, b) => a.dias - b.dias);
  }, [empresaId, registros, trabajadores, puedeVer]);

  const visibles = todas.filter((a) => !subsanadas.has(a.clave));
  const mapaT = useMemo(() => new Map(trabajadores.map((t) => [t.id, t])), [trabajadores]);
  const subsanar = useCallback((clave) => {
    setSubsanadas((s) => {
      const n = new Set(s); n.add(clave);
      try { localStorage.setItem(claveSubsanadas(usuario?.id), JSON.stringify([...n].slice(-500))); } catch { /* sin almacenamiento */ }
      return n;
    });
  }, [usuario?.id]);
  return { alertas: visibles, subsanar, mapaT };
}

export function Notificaciones({ datos, onCerrar }) {
  const { alertas, subsanar, mapaT } = datos;
  const nav = useNavigate();
  const [abiertos, setAbiertos] = useState({ vencidos: true, proximos: true });
  useEffect(() => {
    const k = (e) => e.key === "Escape" && onCerrar();
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [onCerrar]);

  const grupos = [
    { k: "vencidos", titulo: "Vencidos", icono: <CircleAlert size={20} />, color: "var(--rojo)", items: alertas.filter((a) => a.dias < 0) },
    { k: "proximos", titulo: "Próximos a vencer", icono: <Clock size={20} />, color: "var(--naranja)", items: alertas.filter((a) => a.dias >= 0) },
  ];

  function accion(a) {
    onCerrar();
    if (a.tipoAviso === "cumple" || (!a.tipo && a.trabajadorId)) nav(`/trabajadores/${a.trabajadorId}`);
    else nav(`/m/${a.modulo}/${a.tipo}`);
  }

  return (
    <div className="velo notif-fondo" onClick={onCerrar}>
      <div className="notif" role="dialog" aria-modal="true" aria-labelledby="notif-titulo" onClick={(e) => e.stopPropagation()}>
        <div className="notif-cab">
          <span className="notif-campana"><Bell size={22} /></span>
          <h2 id="notif-titulo">Notificaciones</h2>
          <button className="notif-x" onClick={onCerrar} aria-label="Cerrar"><X size={20} /></button>
        </div>
        <div className="notif-cuerpo">
          <p className="muted">Toma acción o marca la alerta como subsanada.</p>
          {alertas.length === 0 && <div className="notif-vacio"><Bell size={36} />No hay notificaciones pendientes.</div>}
          {grupos.filter((g) => g.items.length).map((g) => (
            <div key={g.k} className="notif-grupo">
              <button className="notif-grupo-cab" onClick={() => setAbiertos((x) => ({ ...x, [g.k]: !x[g.k] }))} aria-expanded={abiertos[g.k]}>
                <span className="notif-grupo-ico" style={{ color: g.color }}>{g.icono}</span>
                <b>{g.titulo}</b><span className="muted">({g.items.length})</span>
                <ChevronDown size={20} className={"notif-flecha" + (abiertos[g.k] ? " abierta" : "")} />
              </button>
              {abiertos[g.k] && g.items.map((a) => {
                const t = a.t || mapaT.get(a.trabajadorId);
                const sub = a.tipo ? getSubmodulo(a.modulo, a.tipo) : null;
                const cuando = a.dias < 0 ? `Venció hace ${-a.dias} ${-a.dias === 1 ? "día" : "días"}` : a.dias === 0 ? (a.tipoAviso === "cumple" ? "¡Cumple hoy!" : "Vence hoy") : `${a.tipoAviso === "cumple" ? "Cumple" : "Vence"} en ${a.dias} ${a.dias === 1 ? "día" : "días"}`;
                return (
                  <div key={a.clave} className="notif-item" style={{ "--c": a.dias < 0 ? "var(--rojo)" : "var(--naranja)" }}>
                    <span className="notif-item-ico" style={{ "--ic": a.tipoAviso === "cumple" ? "#AF52DE" : sub?.color || "var(--azul)" }}>
                      {a.tipoAviso === "cumple" ? <Cake size={22} /> : sub ? <Icono nombre={sub.icono} size={22} /> : <ClipboardList size={22} />}
                    </span>
                    <div className="notif-item-txt">
                      <div className="notif-nombre">{t ? <>{nombreTrabajador(t).toUpperCase()} <span className="muted">· {t.tipoDocumento || "CC"} {t.documento}</span></> : a.detalle}</div>
                      <div className="notif-detalle">
                        <span className="notif-pill" style={{ background: a.tipoAviso === "cumple" ? "#AF52DE" : sub?.color || "var(--azul)" }}>{a.tipoAviso === "cumple" ? "Cumpleaños" : a.sub}</span>
                        {a.tipoAviso === "cumple"
                          ? <> · {t?.cargo || "—"} · Cumple <b>{a.anios} años</b> el {nombreDia(a.fecha)} {fmtFecha(a.fecha)}</>
                          : <> · {a.titulo} {fmtFecha(a.fecha)}</>}
                      </div>
                      <div className="notif-cuando">{cuando}</div>
                    </div>
                    <div className="notif-botones">
                      <button className="btn notif-btn" onClick={() => accion(a)}>Tomar acción</button>
                      <button className="btn gris notif-btn" onClick={() => subsanar(a.clave)}>Subsanar</button>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <div className="notif-pie">
          <span className="notif-total-ico"><ClipboardList size={20} /></span>
          <div><div className="notif-total-et">Total de notificaciones</div><div className="notif-total">{alertas.length}</div></div>
          <button className="btn notif-cerrar" onClick={onCerrar}>Cerrar</button>
        </div>
      </div>
    </div>
  );
}
