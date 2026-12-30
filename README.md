# Momentum

**Menos pendientes en tu cabeza. Más objetivos cumplidos.**

Momentum es una aplicación de productividad personal que conecta metas, tareas, hábitos y recurrentes en un mismo espacio sereno. Está construida como **PWA** (instalable y con funcionamiento offline) y empaquetada como **app Android nativa** mediante Capacitor, con persistencia 100 % local en el dispositivo: sin cuentas, sin servidor y sin telemetría.

![Momentum en escritorio — Mi día](docs/capturas/escritorio-mi-dia.png)

| Escritorio · Estadísticas | Escritorio · Calendario |
| --- | --- |
| ![Estadísticas](docs/capturas/escritorio-estadisticas.png) | ![Calendario](docs/capturas/escritorio-calendario.png) |
| **Tablet · Mi día** | **Móvil · Mi día** |
| ![Tablet](docs/capturas/tablet-mi-dia.png) | ![Móvil](docs/capturas/movil-mi-dia.png) |
| **Móvil · Tareas** | **Escritorio · Modo oscuro** |
| ![Móvil Tareas](docs/capturas/movil-tareas.png) | ![Modo oscuro](docs/capturas/escritorio-modo-oscuro.png) |

---

## Índice

- [Funcionalidades](#funcionalidades)
- [Dirección visual](#dirección-visual)
- [Stack tecnológico](#stack-tecnológico)
- [Puesta en marcha](#puesta-en-marcha)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Diseño responsive y accesibilidad](#diseño-responsive-y-accesibilidad)
- [Datos y privacidad](#datos-y-privacidad)
- [App Android (APK)](#app-android-apk)
- [Verificación y QA](#verificación-y-qa)

---

## Funcionalidades

La app tiene **10 pantallas** navegables por rutas hash (`#/…`), con sidebar fija en escritorio y navegación inferior en tablet/móvil.

### 1. Mi día (`#/hoy`)
- Saludo contextual según la hora y el nombre configurado, fecha larga en español y resumen de progreso del día.
- Hero lavanda con foco del día: tareas para hoy, progreso y próxima acción.
- Panel de **hábitos de hoy** (salvia) con marcado rápido y racha.
- Panel de **metas en curso** (lavanda) con progreso visual y acceso al detalle.
- Lista de **tareas de hoy y atrasadas** con acción rápida, y panel lateral de próximos días.

### 2. Tareas (`#/tareas`)
- CRUD completo de tareas: título, notas, prioridad (alta/media/baja), fecha y hora límite, recordatorio, categoría, etiquetas, subtareas y vínculo a meta/hito.
- Vistas **Lista** y **Kanban** (Por hacer · En curso · Hechas) con cambio de estado desde cada tarjeta.
- Filtros por estado, prioridad y categoría, búsqueda por texto/etiqueta/meta y orden.
- Acciones por tarea: completar, editar, **posponer** (mañana, próxima semana, fecha personalizada), eliminar y deshacer.
- Creación rápida desde el botón superior, el FAB móvil o el atajo de teclado `N`.

### 3. Hábitos y recurrentes (`#/habitos`)
- Pestañas **Hábitos** y **Tareas recurrentes**.
- Hábitos con frecuencia semanal configurable, días activos, color, objetivo y notas.
- Marcado diario con **rachas actuales y máximas**, porcentaje de constancia, mini-mapa semanal y **heatmap de 12 semanas**.
- Tareas recurrentes con reglas de repetición (diaria, días laborables, semanal, mensual…) que generan instancias con un horizonte de 28 días; se pueden **pausar/reactivar**, editar o eliminar.

### 4. Metas (`#/metas` y `#/metas/:id`)
- Metas con horizonte temporal (corto/medio/largo plazo), fecha objetivo, color, descripción y estado.
- Detalle de meta con **progreso visual** (anillo/barras), hitos con tareas vinculadas, registro manual de avances e **historial de progreso**.
- Los hitos con tareas se completan solos al terminar sus tareas; las tareas vinculadas se conservan si se elimina la meta o un hito.
- Reconciliación automática del estado de metas según tareas e hitos completados.

### 5. Calendario (`#/calendario`)
- Vistas **Mes**, **Semana** y **Día** con navegación anterior/siguiente y botón «Hoy».
- Celdas de mes con puntos de tareas por prioridad y señal de hábitos; al pasar a móvil las celdas se compactan en indicadores.
- Panel de detalle del día seleccionado con tareas, hábitos y creación rápida.

### 6. Estadísticas (`#/estadisticas`)
- KPIs de productividad: tareas completadas, tasa de cumplimiento, racha de hábitos, metas en curso.
- **Gráficos 100 % CSS/SVG** (sin librerías de gráficos): barras de actividad por día, donut de distribución por categoría/estado, heatmap de hábitos, progreso por meta y comparativa semanal.
- Cifras tabulares y etiquetas claras para lectura rápida.

### 7. Bandeja de entrada (`#/bandeja`)
- Captura rápida de ideas y pendientes sin fricción.
- Procesamiento posterior: convertir en tarea (con formulario), asignar meta/hábito o descartar.
- Contador de elementos pendientes de procesar visible en la navegación.

### 8. Ajustes (`#/ajustes`)
- Nombre personalizado para el saludo.
- Tema **Claro / Oscuro / Sistema** (sin destello al cargar; paleta oscura ciruela/lavanda/salvia).
- Permiso de **notificaciones** y explicación del estado actual.
- **Descarga del APK de Android** desde la tarjeta «Lleva Momentum contigo» (botón «Descargar APK», disponible en la web/PWA; en la app nativa muestra el estado de la app instalada), con versión, requisitos y tamaño.
- Instalación como PWA (cuando el navegador lo permite).
- **Exportar/Importar copia** de seguridad en JSON con validación y migración de datos.
- Restaurar datos de demostración y borrar todos los datos del dispositivo.
- Atajos de teclado: `N` nueva tarea, `/` o `Ctrl/Cmd + K` paleta de comandos, `Esc` cerrar.

### Transversal
- **Recordatorios**: toast en la app + notificación del sistema en web/PWA; en Android se programan notificaciones locales nativas (AlarmManager) sincronizadas con las tareas pendientes y se abre la tarea al tocar el aviso.
- **Paleta de comandos** para navegar y ejecutar acciones.
- **Modo oscuro** completo en todas las pantallas.
- **PWA**: manifest, service worker con precacheo, instalación y funcionamiento offline; iconos maskable y accesos directos.
- **Persistencia local-first** con `localStorage` (clave `momentum:v1`) y datos de demostración en el primer arranque.

---

## Dirección visual

La propuesta elegida es **«Momentum Lavanda» (Soft Modern)**, derivada de la referencia `todolist-modern.png` y del brief de producto. Las cinco direcciones exploradas (minimalismo editorial, minimalismo moderno, SaaS premium, soft modern y suizo contemporáneo), su comparativa y la justificación de la elegida están en [`docs/propuestas-diseno.md`](docs/propuestas-diseno.md).

Resumen de tokens:

| Uso | Valor |
| --- | --- |
| Primario / tinta | `#69449E` / `#302342` |
| Fondo app / superficie | `#F9F6FC` / `#FFFFFF` |
| Hero lavanda / panel lavanda / panel salvia | `#EDE1F8` / `#F3EDF9` / `#F0F7EC` |
| Verde de avance | `#39724F` |
| Tipografía | Manrope variable servida en local (sin peticiones externas) |
| Radios | 12–28 px; tarjetas 20–28 px, botones y chips en píldora |
| Sombras | Multicapa muy difuminadas, baja opacidad |

---

## Stack tecnológico

- **Astro 5** con integración React y salida estática.
- **React 19** + **TypeScript** en una única isla cliente (`src/islands/App.tsx`).
- **CSS propio** con custom properties, sin framework de UI; estilos divididos por vista en `src/styles/`.
- **Gráficos CSS/SVG** propios: sin Chart.js ni librerías equivalentes.
- **@vite-pwa/astro** (Workbox) para manifest y service worker.
- **Fuentes locales** (Manrope variable en `public/fonts/`) e iconos SVG propios; cero peticiones a dominios externos en tiempo de ejecución.
- **lucide-react** para iconografía.
- **Capacitor 7** (`@capacitor/core`, `@capacitor/android`, `@capacitor/cli`) + `@capacitor/local-notifications` para la app Android.
- **Playwright** (`playwright-core` con Brave del sistema) usado en la QA de interacción y capturas.

---

## Puesta en marcha

Requisitos para la web: **Node.js 20+** y npm.

```bash
npm install
npm run dev       # servidor de desarrollo (Astro)
npm run build     # astro check + build de producción a dist/
npm run preview   # sirve dist/ en http://localhost:4321
npm run check     # solo comprobación de tipos (astro check)
```

> La primera visita carga datos de demostración para que todas las pantallas tengan contenido. Puedes borrarlos o restaurarlos desde **Ajustes**.

---

## Estructura del proyecto

```text
momentum/
├── astro.config.mjs          # Astro + React + PWA (manifest, Workbox)
├── capacitor.config.ts       # Configuración Capacitor (appId com.momentum.app)
├── package.json
├── public/
│   ├── downloads/            # APK descargable desde Ajustes (/downloads/momentum-android.apk)
│   ├── fonts/                # Manrope variable (woff2 local)
│   ├── icons/                # Iconos PWA, maskable, badges y splash
│   └── sw-notifications.js   # Manejo de clic en notificaciones del SW
├── src/
│   ├── pages/index.astro     # Shell HTML, fuentes, script anti-destello y montaje
│   ├── islands/App.tsx       # Router hash, proveedor de estado, modales y atajos
│   ├── components/           # Sidebar, Topbar, MobileNav, TaskForm, GoalForm,
│   │                         # HabitForm, SeriesForm, RecurrenceFields, Modal,
│   │                         # CommandPalette, ToastStack, ProgressRing, etc.
│   ├── views/                # 9 vistas (Today, Tasks, Habits, Goals, GoalDetail,
│   │                         # Calendar, Stats, Inbox, Settings)
│   ├── lib/                  # Dominio: types, storage, store, date, recurrence,
│   │                         # series, habits, goals, selectors, stats, notify,
│   │                         # routes, demo
│   ├── styles/               # global.css, shell.css y una hoja por vista +
│   │                         # responsive.css
│   └── scripts/pwa.ts        # Registro del service worker y ruta inicial
├── android/                  # Proyecto Android generado por Capacitor
│   └── app/src/main/res/     # Iconos adaptativos, splash y vector de notificación
├── release/
│   └── momentum-android.apk  # APK de depuración listo para instalar
├── docs/
│   ├── propuestas-diseno.md  # Las 5 direcciones visuales y la elegida
│   └── capturas/             # Capturas de la app (escritorio, tablet, móvil)
```

Rutas hash disponibles: `#/hoy`, `#/tareas`, `#/habitos`, `#/metas`, `#/metas/:id`, `#/calendario`, `#/estadisticas`, `#/bandeja`, `#/ajustes`.

---

## Diseño responsive y accesibilidad

Estrategia mobile-first en capas: los estilos base cubren escritorio y `responsive.css` (último en importarse) adapta progresivamente.

| Breakpoint | Cambios principales |
| --- | --- |
| `≤ 1180 px` | Contenido más compacto; grids de estadísticas y metas se ajustan. |
| `≤ 1024 px` | Sidebar oculta; aparece la navegación inferior con FAB central. Topbar compacta. Mini-indicadores de hábitos reducidos. |
| `≤ 920 px` | Grids de dos columnas pasan a una; paneles laterales se apilan. |
| `≤ 860 px` | Cabeceras y barras de herramientas reorganizadas; kanban en columnas más estrechas. |
| `≤ 720 px` | Tablas/calendario semanal con scroll horizontal controlado; estadísticas apiladas. |
| `≤ 680 px` | Modales pasan a **bottom sheet**; kanban se apila verticalmente; filas de tareas en formato tarjeta. |
| `≤ 640 px` | Calendario mensual compacto en puntos; topbar oculta la etiqueta «Nueva tarea» (queda icono); tipografías y espaciados móviles. |
| `≤ 380 px` | Ajustes finos para pantallas muy pequeñas (320–360 px sin desbordamiento). |
| `max-height: 520px` | Ajustes para móvil en horizontal. |
| `print` | Oculta navegación y simplifica sombras/fondos. |

Accesibilidad y detalles:

- HTML semántico (`aria-label`, `aria-labelledby`, `role="tablist"`, `role="dialog"`, `aria-live` en toasts).
- Foco visible, estados hover/focus/disabled y controles táctiles de al menos 40–44 px.
- `prefers-reduced-motion` respetado; transiciones de 140–220 ms.
- Modo oscuro con contraste revisado y aplicación del tema antes del primer pintado.
- Cero dependencias de gráficos; animaciones con CSS/SVG.

**QA de layout:** verificado con Playwright en 1440, 768, 390, 360 y 320 px en las 9 rutas (y detalle de meta): `scrollWidth === clientWidth` en todas, sin errores de consola.

---

## Datos y privacidad

- Todo se guarda en el dispositivo en `localStorage` bajo la clave `momentum:v1`; no hay backend ni envío de datos.
- Formato versionado (`version: 1`) con normalización/validación al cargar e importar copias JSON.
- El primer arranque genera datos de demostración coherentes con la fecha actual (tareas, hábitos con historial, metas con hitos y recurrentes activos).
- **Exportar copia** descarga `momentum-copia-AAAA-MM-DD.json`; **Importar copia** valida el archivo antes de reemplazar los datos.
- La app funciona offline tras la primera carga gracias al service worker.

---

## App Android (APK)

### Decisión y criterios

Se eligió **Capacitor** frente a alternativas como TWA (Trusted Web Activity), un WebView manual, Cordova o reescribir en React Native/Flutter, con estos criterios:

| Criterio | Por qué Capacitor |
| --- | --- |
| **Reutilización de la app web** | Empaqueta el `dist/` existente (Astro + React) sin duplicar la UI ni el dominio; una sola base de código para web, PWA y Android. |
| **Acceso nativo real** | Plugins oficiales como `@capacitor/local-notifications` permiten programar recordatorios nativos con AlarmManager, algo que una PWA en Android no garantiza en segundo plano. |
| **Control del proyecto nativo** | Genera un proyecto Gradle/Android Studio estándar (`android/`), personalizable (iconos, splash, tema, permisos) y depurable con herramientas Android. |
| **Compatibilidad con el entorno** | **Capacitor 7.6.11** es la versión adecuada para Node 20.20.2: Capacitor 8 exige Node ≥ 22 y Capacitor 9 exige Node ≥ 24. |
| **Madurez y mantenimiento** | Proyecto respaldado por Ionic, con CLI, sincronización declarativa (`cap sync`) y actualizaciones habituales. |
| **Coste y ligereza** | El APK resultante pesa ~6,3 MB y no requiere reescribir la lógica en otro lenguaje. |
| **Alternativas descartadas** | TWA depende de que la web esté publicada con HTTPS y de Digital Asset Links, y no da notificaciones locales programadas; Flutter/React Native supondrían reimplementar toda la app; Cordova está en declive frente a Capacitor. |

Configuración (`capacitor.config.ts`):

- `appId`: `com.momentum.app` · `appName`: `Momentum` · `webDir`: `dist`.
- `backgroundColor` y `android.backgroundColor`: `#F9F6FC` (sin destello blanco al arrancar).
- `android.adjustMarginsForEdgeToEdge: 'auto'` para respetar las barras del sistema en Android 15 (edge-to-edge obligatorio).
- Plugin `LocalNotifications` con icono vectorial `ic_stat_momentum` y color `#69449E`.

Android nativo:

- `minSdkVersion 23` (Android 6.0) · `compileSdkVersion 35` · `targetSdkVersion 35`.
- Gradle wrapper 8.11.1 (`-bin`), Android Gradle Plugin del proyecto generado por Capacitor 7.
- Iconos **adaptativos** (fondo `#69449E` + logo Momentum como foreground), iconos legacy y redondos en todas las densidades, y **splash** de marca (`#F9F6FC` + icono) en vertical/horizontal para mdpi–xxxhdpi.
- Permisos: `INTERNET`, `POST_NOTIFICATIONS`, `SCHEDULE_EXACT_ALARM`, `RECEIVE_BOOT_COMPLETED`, `WAKE_LOCK` (estos cuatro últimos aportados por el plugin de notificaciones locales).
- Tema nativo con `windowBackground` `#F9F6FC` y `windowLightStatusBar`.

### APK entregado

- Ruta: **`release/momentum-android.apk`** (6,3 MB).
- Descarga desde la app web: **`/downloads/momentum-android.apk`** (copia idéntica en `public/downloads/`, enlazada desde **Ajustes → Descargar APK**). El APK de Android no incluye esa copia dentro de sus assets para no duplicar su tamaño.
- Paquete: `com.momentum.app` · versión `1.0` (versionCode 1) · `Momentum`.
- Firma: **debug** (certificado Android Debug) — válido para instalar y probar; para publicar en Google Play hay que generar un keystore de release y firmar con `./gradlew assembleRelease` / `bundleRelease`.
- SHA-256: `72f656aef9a452741cc9e05a14f5bf61a005652e82e100972be45e2ce8de1121`.

Comprobaciones realizadas:

- `aapt dump badging`: paquete, etiqueta «Momentum», `sdkVersion 23`, `targetSdkVersion 35`, actividad lanzable `com.momentum.app.MainActivity`, permisos esperados.
- `apksigner verify --verbose`: firma v1 + v2 válida.
- Contenido: `assets/public/` incluye `index.html`, `manifest.webmanifest`, bundle JS/CSS y recursos PWA.

### Cómo reconstruir el APK

Requisitos: **JDK 21** y **Android SDK** con `platforms;android-35`, `build-tools;35.0.0` y `platform-tools`.

```bash
export JAVA_HOME=/ruta/al/jdk-21
export ANDROID_HOME=/ruta/al/Android/Sdk
export ANDROID_SDK_ROOT="$ANDROID_HOME"
export PATH="$JAVA_HOME/bin:$ANDROID_HOME/platform-tools:$PATH"

npm run android:sync   # build + cap sync + quita la copia descargable de los assets Android
npm run android:apk    # sync + assembleDebug + copia a release/, public/downloads/ y rebuild web
```

En este entorno las rutas usadas fueron:

```bash
export JAVA_HOME=/home/fliamartinez/Android/jdk21
export ANDROID_HOME=/home/fliamartinez/Android/Sdk
export ANDROID_SDK_ROOT="$ANDROID_HOME"
```

Para firmar una versión de producción:

```bash
cd android
./gradlew assembleRelease   # requiere configurar signingConfigs o usar keytool + zipalign + apksigner
```

---

## Verificación y QA

- `npm run check` (`astro check`) sin errores de tipos.
- `npm run build` completado; PWA con 25 entradas precacheadas (~1,0 MB) y service worker generado.
- **Interacción (Playwright/Brave)**: 34/34 comprobaciones superadas, cubriendo creación de tarea desde FAB móvil y persistencia tras recargar, menú de tarea/posponer, paleta de comandos (`/`, `Esc`, navegación con Enter), Kanban móvil/escritorio y cambio de estado, vistas Día/Semana del calendario, hitos de meta, marcar hábito, captura en bandeja, navegación desde «Más», cambio a modo oscuro, atajos de escritorio (`N`, `/`), edición de tarea, checkbox, formulario de meta y flujo en tablet.
- **Responsive**: sin desbordamiento horizontal ni errores de consola en 1440/768/390 (y 360/320) en todas las rutas; solo el desplazamiento horizontal intencional de chips de filtro.
- **Visual**: capturas revisadas en escritorio, tablet, móvil y modo oscuro (ver `docs/capturas/`).
- **Descarga APK**: botón de Ajustes verificado en escritorio (1440 px) y móvil (390 px), en tema claro y oscuro, sin desbordamiento ni errores de consola; el enlace `/downloads/momentum-android.apk` responde 200 y entrega `momentum-android.apk` (6,3 MB, SHA-256 `72f656ae…`).

---

## Licencia y créditos

Proyecto privado de uso personal. Tipografía **Manrope** (SIL Open Font License) servida localmente; iconos **Lucide** (ISC). Referencia visual de partida: `Escritorio/todolist-modern.png`.
