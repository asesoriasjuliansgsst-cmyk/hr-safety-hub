// =====================================================================
//  MARCA DEL SISTEMA · AVANZA PROSST
//  Logo y nombre propios del software. Aparecen en el ingreso, el menú,
//  los informes y el ícono de la app. Desde Ajustes se pueden cambiar.
// =====================================================================
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "./db";

export const LOGO_SISTEMA = `${import.meta.env.BASE_URL}marca/avanza-prosst.png`;
export const NOMBRE_SISTEMA = "AVANZA PROSST";
export const LEMA_SISTEMA = "Software de Seguridad y Salud en el Trabajo y Gestión de Recursos Humanos";

const NOMBRES_GENERICOS = ["", "SG-SST Hub"];

export function useMarca() {
  const guardada = useLiveQuery(() => db.config.get("marca").then((r) => r?.valor || null), [], null);
  return {
    nombre: guardada?.nombre && !NOMBRES_GENERICOS.includes(guardada.nombre) ? guardada.nombre : NOMBRE_SISTEMA,
    logo: guardada?.logo || LOGO_SISTEMA,
    personalizada: !!guardada?.logo,
  };
}
