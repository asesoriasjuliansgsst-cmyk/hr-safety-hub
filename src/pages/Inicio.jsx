import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { useMemo } from "react";
import { Bell, Building2, FileChartColumn } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { db } from "@/lib/db";
import { SISTEMAS, enSistema } from "@/lib/modules";
import { calcularAlertas, sumar } from "@/lib/registros";
import { enPeriodo, fmtFecha, diasHasta, fmtDinero } from "@/lib/util";
import { Kpi, Tile, Chevron, useTrabajadores, Vacio, ModTile } from "@/components/app/ui";

export function SinEmpresa() {
  return (
    <div className="tarjeta" style={{ textAlign: "center", padding: 32 }}>
      <Building2 size={42} style={{ margin: "0 auto 10px", opacity: .5 }} />
      <h2 style={{ fontSize: 20, fontWeight: 600, margin: 0 }}>Elija una empresa</h2>
      <p className="muted">Seleccione una empresa en el menú o cree una nueva.</p>
      <Link className="btn" to="/admin/empresas">Ir a Empresas</Link>
    </div>
  );
}

export function useRegistrosEmpresa(empresaId) {
  return useLiveQuery(() => (empresaId ? db.registros.where("empresaId").equals(empresaId).toArray() : []), [empresaId], []);
}

export function ResumenAdmin() {
  const empresas = useLiveQuery(() => db.empresas.toArray(), [], []);
  const suspendidas = empresas.filter((e) => e.estado === "suspendida");
  const enMora = empresas.filter((e) => e.estado === "activa" && e.pago?.proximoPago && diasHasta(e.pago.proximoPago) < 0);
  const proximos = empresas.filter((e) => e.estado === "activa" && e.pago?.proximoPago && diasHasta(e.pago.proximoPago) >= 0 && diasHasta(e.pago.proximoPago) <= 7);
  return (
    <>
      <div className="h2">Panel del administrador</div>
      <div className="kpis">
        <Kpi etiqueta="Empresas" valor={empresas.length} />
        <Kpi etiqueta="Suspendidas" valor={suspendidas.length} color={suspendidas.length ? "var(--rojo)" : undefined} />
        <Kpi etiqueta="En mora" valor={enMora.length} color={enMora.length ? "var(--naranja)" : undefined} />
        <Kpi etiqueta="Pagos próximos (7 días)" valor={proximos.length} />
      </div>
      {(enMora.length > 0 || proximos.length > 0) && (
        <>
          <div className="h-seccion">Cartera</div>
          <div className="lista">
            {[...enMora, ...proximos].map((e) => (
              <Link key={e.id} to={`/admin/empresas/${e.id}`} className="fila">
                <Tile color={diasHasta(e.pago.proximoPago) < 0 ? "var(--naranja)" : "var(--azul)"}><Building2 size={16} /></Tile>
                <div className="cuerpo"><div className="t1">{e.nombre}</div><div className="t2">Pago {fmtFecha(e.pago.proximoPago)} · {fmtDinero(e.pago.valorMensual)}</div></div>
                <span className={"pill " + (diasHasta(e.pago.proximoPago) < 0 ? "naranja" : "azul")}>{diasHasta(e.pago.proximoPago) < 0 ? `${-diasHasta(e.pago.proximoPago)} días en mora` : `en ${diasHasta(e.pago.proximoPago)} días`}</span>
                <Chevron />
              </Link>
            ))}
          </div>
        </>
      )}
    </>
  );
}

export default function Inicio() {
  const { empresa, empresaId, esSuper, usuario, puedeVer } = useAuth();
  const trabajadores = useTrabajadores(empresaId);
  const registros = useRegistrosEmpresa(empresaId);
  const anio = new Date().getFullYear();
  const mes = new Date().getMonth() + 1;

  const alertas = useMemo(() => calcularAlertas({ registros, trabajadores, puedeVer }), [registros, trabajadores, puedeVer]);
  const activos = trabajadores.filter((t) => t.estado !== "Retirado").length;
  const delAnio = (tipo) => registros.filter((r) => r.tipo === tipo && enPeriodo(r.fecha, anio));
  const hora = new Date().getHours();
  const saludo = hora < 12 ? "Buenos días" : hora < 19 ? "Buenas tardes" : "Buenas noches";

  return (
    <>
      <div className="subtitulo" style={{ margin: 0 }}>{new Date().toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long" })}</div>
      <h1 className="titulo-grande">{saludo}, {(usuario?.nombre || "").split(" ")[0]}</h1>
      <p className="subtitulo">{empresa ? empresa.nombre : "Seleccione una empresa para comenzar"}</p>

      {esSuper && <ResumenAdmin />}
      {!empresaId ? (esSuper ? <><div className="espacio" /><SinEmpresa /></> : null) : (
        <>
          {esSuper && empresa?.estado === "suspendida" && <div className="banner rojo">Esta empresa está suspendida{empresa.motivoSuspension ? ` (${empresa.motivoSuspension})` : ""}. Sus usuarios no pueden ingresar.</div>}
          <div className="h2">Resumen {anio}</div>
          <div className="kpis">
            <Kpi etiqueta="Trabajadores activos" valor={activos} icono="Users" color="var(--azul)" />
            {puedeVer("sst", "accidentes") && <Kpi etiqueta="Accidentes de trabajo" valor={[...delAnio("accidentes"), ...delAnio("accidentesTrabajo")].filter((r) => r.datos.tipoEvento !== "Incidente").length} icono="Siren" color="var(--rojo)" pie="en el año" />}
            {puedeVer("sst", "ausencias") && <Kpi etiqueta="Días de ausentismo" valor={sumar(registros.filter((r) => ["ausentismo", "ausencias", "incapacidades"].includes(r.tipo) && enPeriodo(r.fecha, anio, mes)), "dias")} icono="CalendarX" color="var(--naranja)" pie="este mes" />}
            {puedeVer("sst", "formacion") && <Kpi etiqueta="Horas de formación" valor={sumar([...delAnio("capacitaciones"), ...delAnio("formacion"), ...delAnio("induccion")], "horas")} icono="GraduationCap" color="var(--verde)" pie="en el año" />}
            <Kpi etiqueta="Alertas" valor={alertas.length} icono="TriangleAlert" color={alertas.length ? "var(--naranja)" : undefined} pie="próximos 30 días" />
          </div>

          <div className="h2">Sistemas</div>
          <div className="mod-grilla">
            {SISTEMAS.filter((m) => puedeVer(m.clave)).map((m) => (
              <ModTile key={m.clave} to={`/m/${m.clave}`} icono={m.icono} color={m.color} titulo={m.nombre}
                desc={m.nombreLargo} dato={registros.filter((r) => enSistema(r, m.clave)).length} datoPie="registros" />
            ))}
            <ModTile to="/trabajadores" icono="Users" color="#5856D6" titulo="Trabajadores" desc="Hojas de vida y buscador" />
            <ModTile to="/informes" icono={<FileChartColumn size={30} />} color="#FF2D55" titulo="Informes" desc="Por módulo, trabajador y área" />
          </div>

          <div className="h2 fila-flex"><Bell size={20} />Alertas y vencimientos</div>
          {alertas.length === 0 ? <div className="lista"><Vacio texto="No hay vencimientos en los próximos 30 días." /></div> : (
            <div className="lista">
              {alertas.slice(0, 40).map((a) => (
                <Link key={a.id} to={a.trabajadorId ? `/trabajadores/${a.trabajadorId}` : `/m/${a.modulo}/${a.tipo}`} className="fila">
                  <Tile color={a.dias < 0 ? "var(--rojo)" : "var(--naranja)"} icono="TriangleAlert" />
                  <div className="cuerpo"><div className="t1">{a.titulo} · {a.detalle}</div><div className="t2">{a.sub} · {fmtFecha(a.fecha)}</div></div>
                  <span className={"pill " + (a.dias < 0 ? "rojo" : "naranja")}>{a.dias < 0 ? `Vencido hace ${-a.dias} d` : a.dias === 0 ? "Hoy" : `En ${a.dias} d`}</span>
                </Link>
              ))}
            </div>
          )}
        </>
      )}
    </>
  );
}
