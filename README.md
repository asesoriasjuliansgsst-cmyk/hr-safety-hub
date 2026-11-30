# SG-SST Hub · SST, Recursos Humanos y PESV

Aplicación para manejar, desde **celular, iPad o computador**, el:

- **SG-SST** – Sistema de Gestión de la Seguridad y Salud en el Trabajo (Decreto 1072/2015, Res. 0312/2019)
- **Recursos Humanos** – contratos, vacaciones, permisos, desempeño, disciplinarios, dotación
- **PESV** – Plan Estratégico de Seguridad Vial (Res. 40595/2022): vehículos, preoperacionales, mantenimientos, siniestros, conductores

Diseño estilo Apple, **funciona sin internet**, maneja **varias empresas con su logo**, y usted decide **qué ve cada empresa** y puede **suspenderlas por mora**.

---

## 1. Qué incluye

| Función | Dónde está |
|---|---|
| Buscador de trabajadores (nombre, documento, cargo, área) | Trabajadores |
| Hoja de vida del trabajador + todos sus registros por módulo | Trabajadores → tocar un nombre |
| Importar trabajadores desde Excel (con plantilla) | Trabajadores → Importar |
| Registros de SG-SST, RRHH y PESV | Menú → SG-SST / Recursos Humanos / PESV |
| Alertas de vencimientos (exámenes, licencias, SOAT, contratos…) | Inicio |
| Informes por módulo con filtro de **mes, año y área** + indicadores Res. 0312 | Informes |
| Informe **ejecutivo por trabajador** (y versión completa) | Informes o ficha del trabajador |
| Informe por **áreas** e informe **general de trabajadores** | Informes |
| Imprimir / guardar en **PDF** y exportar a **Excel** | Botones en cada informe |
| Empresas, logos, permisos por módulo/submódulo/informe | Empresas y permisos (solo administrador) |
| Pagos, mora, suspensión manual o automática | Empresas → elegir empresa |
| Usuarios por empresa (editor o solo lectura) | Empresas → elegir empresa |
| Copias de seguridad | Ajustes |

---

## 2. Cómo publicarla (una sola vez, gratis)

No necesita programar. Elija **una** opción:

### Opción A – GitHub Pages (recomendada)
1. Entre a su repositorio en GitHub: `asesoriasjuliansgsst-cmyk/hr-safety-hub`.
2. Una los cambios de la rama `claude/sgsst-multiplatform-app-n5cv4j` con `main` (botón **Compare & pull request** → **Merge**).
3. Vaya a **Settings → Pages** y en **Source** elija **GitHub Actions**.
4. Vaya a la pestaña **Actions**, abra **Publicar app** y pulse **Run workflow** (o espere a que corra solo).
5. En 2–3 minutos su app queda en: `https://asesoriasjuliansgsst-cmyk.github.io/hr-safety-hub/`

> Nota: en planes gratuitos de GitHub, Pages solo funciona si el repositorio es **público**. El código queda visible, pero **los datos de sus empresas no**: esos viven solo en cada dispositivo.

### Opción B – Netlify (arrastrar y soltar)
1. En un computador con Node.js instalado: `npm install` y luego `npm run build`.
2. Entre a <https://app.netlify.com/drop> y arrastre la carpeta `dist`.

### Opción C – Lovable
Si sigue usando Lovable, abra el proyecto y pulse **Share → Publish** (Lovable toma la rama `main`).

---

## 3. Instalar la app en cada dispositivo

Abra el enlace de su app y:

- **iPhone / iPad (Safari):** botón **Compartir** (cuadro con flecha) → **Agregar a inicio**.
- **Android (Chrome):** menú **⋮** → **Instalar aplicación**.
- **Computador (Chrome o Edge):** ícono de instalar en la barra de dirección, o menú → **Instalar SG-SST Hub**.

Después de abrirla una vez con internet, **funciona sin conexión**.

---

## 4. Primeros pasos

1. La primera vez, la app le pide crear su **usuario administrador** (guárdelo bien).
   Puede marcar **"Cargar una empresa de ejemplo"** para practicar (usuario de la empresa demo: `demo` / `demo1234`).
2. **Empresas y permisos → Nueva empresa**: escriba la razón social, NIT y suba el logo.
3. Dentro de la empresa:
   - Active o desactive **SG-SST, RRHH, PESV**, cada submódulo y cada tipo de informe.
   - Configure **valor mensual, fecha de pago, días de gracia** y, si quiere, **suspensión automática por mora**.
   - Cree los **usuarios** de la empresa (Editor = registra; Solo lectura = consulta).
4. Elija la empresa en el selector del menú y cargue sus **trabajadores** (uno a uno o con la plantilla de Excel).
5. Registre actividades en cada módulo. Los informes se generan solos.

### Suspender una empresa por mora
- Manual: **Empresas → empresa → Suspender**. Sus usuarios verán "Cuenta suspendida".
- Automático: active **Suspender automáticamente por mora**.
- Al **Registrar pago** puede reactivarla y mover la próxima fecha de pago un mes.

---

## 5. Muy importante: dónde quedan los datos

- Los datos se guardan **dentro de cada dispositivo** (por eso funciona sin internet).
- **No se sincronizan solos** entre celular, iPad y computador. Para pasar datos de un equipo a otro:
  **Ajustes → Descargar copia** en uno, y **Ajustes → Restaurar / importar copia** en el otro.
- Por la misma razón, la suspensión y los permisos aplican **en el dispositivo donde se configuran**. Si una empresa usa la app en su propio equipo, envíele su copia (Empresas → empresa → Copia de seguridad) y restáurela allá; para controlar todo a distancia y en tiempo real se necesita la fase 2 (sincronización en la nube).
- **Haga copias de seguridad cada semana** y guárdelas en Drive o su correo. Si borra los datos del navegador, se pierde lo que no tenga respaldado.

---

## 6. Para quien programe (técnico)

- React + Vite (JavaScript), base de datos local IndexedDB (Dexie), PWA (vite-plugin-pwa), gráficas Recharts, Excel con SheetJS.
- Comandos: `npm install`, `npm run dev` (desarrollo en http://localhost:8080), `npm run build` (genera `dist/`).
- Los módulos y sus campos se configuran en **`src/lib/modules.js`**: agregar un campo es añadir una línea.
- Estructura: `src/lib` (datos, permisos, informes), `src/pages` (pantallas), `src/components/app` (componentes visuales), `src/index.css` (diseño).
- La carpeta `src/integrations/supabase` quedó de la versión anterior y no se usa todavía; sirve como base para la sincronización en la nube.
