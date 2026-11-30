// =====================================================================
//  BASE DE DATOS LOCAL (funciona sin internet)
//  Los datos se guardan en el propio dispositivo (IndexedDB) mediante
//  la librería Dexie. Por eso la app funciona aunque no haya conexión.
//  IMPORTANTE: haga copias de seguridad desde "Ajustes".
// =====================================================================
import Dexie from "dexie";

export const db = new Dexie("sgsst_hub");

db.version(1).stores({
  empresas: "id, nombre, estado",
  usuarios: "id, &usuario, empresaId, rol",
  trabajadores: "id, empresaId, documento, area, estado",
  registros: "id, empresaId, modulo, tipo, trabajadorId, fecha, [empresaId+tipo], [empresaId+modulo]",
  pagos: "id, empresaId, fecha",
  config: "clave",
});

export const TABLAS = ["empresas", "usuarios", "trabajadores", "registros", "pagos", "config"];

export async function getConfig(clave, porDefecto = null) {
  const r = await db.config.get(clave);
  return r ? r.valor : porDefecto;
}
export async function setConfig(clave, valor) {
  await db.config.put({ clave, valor });
}

// ---------- Copias de seguridad ----------
export async function exportarTodo(empresaId = null) {
  const datos = {};
  for (const t of TABLAS) {
    let filas = await db.table(t).toArray();
    if (empresaId) {
      if (t === "empresas") filas = filas.filter((f) => f.id === empresaId);
      else if (t === "config") filas = filas.filter((f) => f.clave === "marca"); // conserva su logo de marca
      else filas = filas.filter((f) => f.empresaId === empresaId);
    }
    datos[t] = filas;
  }
  return { app: "sgsst-hub", version: 1, fecha: new Date().toISOString(), empresaId, datos };
}

export async function importarTodo(json) {
  if (!json || json.app !== "sgsst-hub" || !json.datos) {
    throw new Error("El archivo no es una copia de seguridad válida de esta aplicación.");
  }
  await db.transaction("rw", TABLAS.map((t) => db.table(t)), async () => {
    for (const t of TABLAS) {
      const filas = json.datos[t];
      if (Array.isArray(filas) && filas.length) {
        if (t === "usuarios") {
          // Evita choques por nombre de usuario repetido con otro id
          for (const u of filas) {
            const existente = await db.usuarios.where("usuario").equals(u.usuario).first();
            if (existente && existente.id !== u.id) await db.usuarios.delete(existente.id);
          }
        }
        await db.table(t).bulkPut(filas);
      }
    }
  });
}
