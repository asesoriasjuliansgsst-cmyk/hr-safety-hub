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

## 5. Dónde quedan los datos

La app tiene dos modos:

| | Modo local (por defecto) | Modo Google Cloud |
|---|---|---|
| Dónde se guardan | En cada dispositivo | En Google Cloud (Firebase) y copia en cada dispositivo |
| Varios dispositivos | Se pasan con archivos de copia | Se sincronizan solos |
| Sin internet | Sí | Sí: los cambios se suben al volver la conexión |
| Suspensión y permisos | Solo en el dispositivo donde se configuran | Los aplica el servidor de Google en todos los equipos |

### Activar Google Cloud (una sola vez, ~15 minutos)

1. Entre a <https://console.firebase.google.com> con su cuenta de Google y toque **Crear un proyecto**. Nombre sugerido: `sgsst-hub`. Puede desactivar Google Analytics.
2. **Authentication** → **Comenzar** → pestaña **Método de acceso** → **Correo electrónico/contraseña** → **Habilitar** → Guardar.
3. En **Authentication** → **Configuración** → **Dominios autorizados** → **Agregar dominio**: `asesoriasjuliansgsst-cmyk.github.io`
4. **Firestore Database** → **Crear base de datos** → ubicación `southamerica-east1` (São Paulo) o `us-east1` → **Modo de producción**.
5. En Firestore → pestaña **Reglas**: borre todo, pegue el contenido del archivo [`firestore.rules`](firestore.rules) de este repositorio y toque **Publicar**.
6. **Configuración del proyecto** (engranaje) → **Tus apps** → ícono **`</>`** (Web) → nombre `SG-SST Hub` → **Registrar app**. Copie el bloque `firebaseConfig`.
7. Pegue esos datos en [`src/lib/firebase-config.js`](src/lib/firebase-config.js) (o envíeselos a quien le ayuda con la app). Al publicarse, la app pasa sola a modo nube.
8. Abra la app: le pedirá crear la cuenta de **administrador**. Después cree empresas y usuarios como siempre.
9. Si tenía datos en modo local: antes del paso 7 descargue una **copia completa** (Ajustes). Luego, ya en la nube, use **Ajustes → Subir una copia a la nube**. Los usuarios de empresa se vuelven a crear (por seguridad no se copian).

**Costos:** el plan gratuito de Firebase (Spark) alcanza para empezar: 1 GB de datos, 50.000 lecturas y 20.000 escrituras por día. Si crece mucho, Google le pedirá pasar al plan de pago por uso (Blaze).

**Usuarios y contraseñas:** el administrador los gestiona en **Administración → Usuarios y contraseñas**: crear usuarios (Administrador, Editor o Solo lectura), cambiar nombre, empresa y permiso, activar o desactivar, **asignar una contraseña nueva** y eliminar. Al asignar una contraseña, la app muestra los datos de ingreso para entregarlos a la persona. Cada persona también puede cambiar la suya en **Ajustes**.

> Cada vez que cambie el archivo `firestore.rules`, vuelva a copiarlo en Firebase → Firestore Database → Reglas → **Publicar**.

En modo local, haga **copias de seguridad cada semana** (Ajustes) y guárdelas en Drive o su correo.

---

## 6. Para quien programe (técnico)

- React + Vite (JavaScript), base de datos local IndexedDB (Dexie), PWA (vite-plugin-pwa), gráficas Recharts, Excel con SheetJS.
- Nube: Firebase Auth + Firestore (`src/lib/nube.js`). La UI trabaja siempre sobre Dexie; unos ganchos suben cada cambio a Firestore y unos listeners bajan los cambios remotos. Las reglas de `firestore.rules` aplican permisos, módulos y suspensión en el servidor.
- Pruebas con el simulador: `VITE_FIREBASE_EMULADOR=1 npm run build` usa los emuladores de Auth (9099) y Firestore (8085).
- Comandos: `npm install`, `npm run dev` (desarrollo en http://localhost:8080), `npm run build` (genera `dist/`).
- Los módulos y sus campos se configuran en **`src/lib/modules.js`**: agregar un campo es añadir una línea.
- Estructura: `src/lib` (datos, permisos, informes), `src/pages` (pantallas), `src/components/app` (componentes visuales), `src/index.css` (diseño).
- La carpeta `src/integrations/supabase` quedó de la versión anterior y no se usa.
