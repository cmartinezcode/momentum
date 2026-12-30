# Momentum — Propuestas de dirección visual

> **Reto de diseño:** convertir una app de productividad personal completa (tareas, hábitos, metas, calendario, estadísticas, bandeja y ajustes) en una experiencia serena, clara y con personalidad propia, sin caer en la frialdad de un panel corporativo ni en la sobrecarga visual de los gestores de tareas tradicionales.
>
> **Punto de partida:** la referencia `/Escritorio/todolist-modern.png`, el brief de producto y el lema **«Menos pendientes en tu cabeza. Más objetivos cumplidos.»**

---

## 1. Criterios de evaluación

Antes de explorar direcciones, fijamos los criterios con los que compararlas:

| Criterio | Qué exige |
| --- | --- |
| **Fidelidad al brief** | Lavanda suave + verde salvia, tarjetas redondeadas, sombras sutiles, `#69449E` como primario, `#302342` como tinta, fondos `#F9F6FC` / `#EDE1F8` / `#F0F7EC` / `#F3EDF9`, verde `#39724F` y tipografía tipo Manrope. |
| **Calidez y confianza** | La app debe sentirse como un espacio personal tranquilo, no como una herramienta de presión o vigilancia. |
| **Legibilidad y densidad** | Debe soportar 10 pantallas distintas con datos densos (listas, kanban, heatmaps, gráficos, calendario) sin volverse ruidosa. |
| **Escalabilidad del sistema** | Estados (hover, focus, activo, completado, atrasado), modo oscuro, gráficos y formularios deben derivarse de un mismo lenguaje visual. |
| **Adaptación móvil** | La misma personalidad tiene que funcionar en 390 px con navegación inferior y hojas modales. |
| **Accesibilidad** | Contraste AA en texto y controles, foco visible, objetivos táctiles cómodos y no depender solo del color. |
| **Diferenciación** | Debe recordarse como Momentum, no como «otro todoist/clone con tarjetas». |
| **Esfuerzo y consistencia** | Implementable con CSS/SVG propios, sin librerías de gráficos ni kits de UI pesados. |

---

## 2. Las cinco propuestas

### Propuesta A — «Cuaderno sereno» (minimalismo editorial)

**Concepto:** una libreta de papel digital. El contenido es el protagonista y la interfaz casi desaparece; se usan líneas finas, mucho aire y una tipografía con carácter editorial (serif de display + sans neutra) para los títulos.

- **Paleta:** papel cálido `#FBF9F6`, tinta `#2B2622`, un único acento ciruela `#6E4B8E` para acciones primarias y salvia muy diluida para estados completados.
- **Tipografía:** serif expresiva en titulares (p. ej. *Fraunces*) y sans humanista en cuerpo y datos.
- **Layout:** una sola columna generosa, separadores de 1 px, sin tarjetas con sombra; las secciones se separan con aire y filetes.
- **Componentes:** checkboxes circulares finos, etiquetas en texto plano, gráficos de líneas muy limpios, sin fondos de color.
- **Sensación:** calma, oficio, revista de diseño.
- **Fortalezas:** muy elegante en escritorio, excelente jerarquía tipográfica, fácil de leer.
- **Riesgos:** se aleja de la paleta pastel y de las tarjetas redondeadas del brief; en móvil y en vistas densas (kanban, calendario, hábitos) pierde calidez y puede sentirse más «blog» que app de productividad. El modo oscuro exige reinventar todo el papel cálido.

### Propuesta B — «Foco nítido» (minimalismo moderno)

**Concepto:** reducción radical. Fondo blanco puro, negro tinta y un acento intenso; jerarquía construida con tamaño y espacio, no con color ni sombras.

- **Paleta:** blanco `#FFFFFF`, gris niebla `#F4F4F5`, tinta `#111114`, acento índigo `#5B4BE8` y verde semántico `#0E9F6E`.
- **Tipografía:** sans geométrica en pesos 400–700, cifras tabulares grandes para estadísticas.
- **Layout:** retícula estricta de 12 columnas, tarjetas de radio pequeño (8–12 px), bordes de 1 px y sombras casi inexistentes.
- **Componentes:** iconografía gruesa, botones rectangulares, chips contundentes, microinteracciones rápidas.
- **Sensación:** velocidad, precisión, herramienta afilada.
- **Fortalezas:** claridad inmediata, gran rendimiento visual, fácil de adaptar a móvil.
- **Riesgos:** contradice el brief pastel lavanda/salvia; transmite más «herramienta de rendimiento» que bienestar; los degradados suaves y la calidez de la referencia desaparecen, y el modo oscuro pierde la riqueza cromática del resto del sistema.

### Propuesta C — «Panel de impulso» (SaaS premium)

**Concepto:** dashboard de producto SaaS de gama alta: tarjetas elevadas, degradados contenidos, brillos suaves, datos grandes y una sensación de «centro de control personal».

- **Paleta:** lavanda intenso `#69449E` con degradados a violeta `#8E6AD6`, gris azulado `#F4F5FA`, joya verde `#2FA37A`, ámbar para alertas.
- **Tipografía:** sans geométrica (tipo Plus Jakarta / Inter) con titulares semibold y etiquetas en mayúsculas espaciadas.
- **Layout:** cuadrícula de tarjetas con glassmorphism muy contenido, bordes luminosos, sombras multicapa y fondos con halos radiales.
- **Componentes:** KPIs con sparklines, anillos degradados, botones con brillo, navegación lateral oscura o con acento.
- **Sensación:** potencia, confianza empresarial, «estoy en control».
- **Fortalezas:** las estadísticas y metas lucen espectaculares; transmite solidez y modernidad.
- **Riesgos:** riesgo de resultar frío o aspiracional en exceso para una app íntima; los degradados y sombras múltiples compiten con la paleta suave pedida y cansan en el uso diario. Más difícil de mantener coherente en móvil y en modo oscuro.

### Propuesta D — «Momentum Lavanda» (Soft Modern) — **ELEGIDA**

**Concepto:** la síntesis directa de la referencia y el brief. Una interfaz **Soft Modern** donde la lavanda y la salvia construyen un ambiente amable, las tarjetas de radio amplio agrupan la información con suavidad y las sombras son apenas una caricia de profundidad. La estructura es firme y reconocible (sidebar + topbar + paneles), pero el tono emocional es cálido y pausado.

- **Paleta:** exactamente la del brief, usada con disciplina:
  - Primario lavanda `#69449E`, hover `#5B388D`, tinta `#302342`.
  - Fondo general `#F9F6FC`; superficies blancas `#FFFFFF`.
  - Paneles de acento: hero lavanda `#EDE1F8`, panel lavanda `#F3EDF9`, panel salvia `#F0F7EC`.
  - Verde de acción/avance `#39724F`; ámbar, rosa y azul suaves solo como semántica de prioridad/estado.
- **Tipografía:** **Manrope** variable (local, sin peticiones externas), titulares 700–800 con tracking negativo ligero, cuerpo 400–600, cifras tabulares en estadísticas.
- **Layout:** sidebar fijo de 248 px en escritorio, topbar translúcido con buscador, contenido máximo ~1160 px centrado; en tablet y móvil la sidebar se convierte en navegación inferior con botón central de acción rápida.
- **Componentes:** tarjetas `border-radius` 20–28 px, bordes de 1 px en lavanda grisácea, sombras multicapa muy difuminadas (`0 18px 40px -30px`), chips en píldora, barras y anillos de progreso, heatmaps en CSS grid, gráficos de barras y donut en CSS/SVG puro.
- **Movimiento:** transiciones de 140–220 ms, entrada suave de modales y hojas inferiores en móvil, respeto a `prefers-reduced-motion`.
- **Modo oscuro:** ciruela profundo `#16121f` con superficies `#20172e`, lavanda luminosa `#C7A8F5` y salvia `#9BD3B1` para mantener la calidez sin deslumbrar.
- **Sensación:** cercana, ordenada, optimista; «un lugar donde quiero estar».
- **Fortalezas:** máxima fidelidad al brief y a `todolist-modern.png`; el color codifica módulos (lavanda para metas/primario, salvia para hábitos/progreso) sin romper la unidad; escala muy bien a las 10 pantallas, al modo oscuro y al móvil; transmite exactamente el mensaje «menos presión, más avance».
- **Riesgos:** exige disciplina para no abusar de los pasteles; se resuelve reservando los fondos de color para paneles protagonistas (hero, hábitos, metas) y manteniendo el blanco como base del contenido denso.

### Propuesta E — «Retícula Momentum» (suizo contemporáneo)

**Concepto:** escuela suiza aplicada al software: retícula visible, tipografía enorme, asimetría controlada, colores planos y esquinas rectas o mínimamente redondeadas.

- **Paleta:** lavanda plano `#69449E`, salvia `#39724F`, crema `#F9F6FC`, negro `#1A1523` y un amarillo mostaza como acento puntual.
- **Tipografía:** una única sans neo-grotesca (tipo Inter/Archivo) en tamaños extremos (display 56/64 px) y etiquetas monoespaciadas.
- **Layout:** retícula de 12 columnas visible mediante líneas finas, bloques que rompen la cuadrícula, numeración de secciones (`01 — Hoy`).
- **Componentes:** áreas de color plano sin sombras, radios de 2–6 px, botones rectangulares, gráficos monocromos.
- **Sensación:** editorial, audaz, intelectual.
- **Fortalezas:** mucha personalidad y gran jerarquía; excelente para estadísticas y calendario.
- **Riesgos:** la dureza geométrica y la ausencia de sombras/radios chocan con «soft lavender + rounded cards + subtle shadows»; en móvil exige simplificar mucho la retícula y los formularios largos (tareas, metas) se vuelven más exigentes de recorrer.

---

## 3. Comparativa

Valoración de 1 a 5 (5 = mejor):

| Criterio | A · Cuaderno sereno | B · Foco nítido | C · Panel de impulso | **D · Momentum Lavanda** | E · Retícula |
| --- | :---: | :---: | :---: | :---: | :---: |
| Fidelidad al brief y referencia | 2 | 2 | 3 | **5** | 3 |
| Calidez y confianza | 4 | 2 | 3 | **5** | 3 |
| Legibilidad y densidad | 4 | 5 | 4 | **4** | 4 |
| Escalabilidad del sistema | 4 | 5 | 4 | **5** | 4 |
| Adaptación móvil | 3 | 5 | 4 | **5** | 3 |
| Accesibilidad | 4 | 5 | 3 | **4** | 4 |
| Diferenciación | 5 | 3 | 3 | **4** | 5 |
| Encaje con el lema | 3 | 3 | 3 | **5** | 3 |
| **Total** | 29 | 30 | 27 | **37** | 29 |

---

## 4. Dirección elegida e implementación

Se elige **D · «Momentum Lavanda» (Soft Modern)** porque es la única dirección que cumple simultáneamente el brief cromático, la calidez de la referencia y las exigencias funcionales de una app con 10 pantallas, modo oscuro y uso móvil intensivo. Las demás aportan ideas valiosas: de la A se toma la jerarquía tipográfica; de la B, la claridad de estados y las cifras tabulares; de la C, el tratamiento de datos y anillos; de la E, la estructura de retícula y las etiquetas de sección.

### Decisiones concretas aplicadas

| Token / decisión | Valor |
| --- | --- |
| Primario / tinta | `#69449E` / `#302342` |
| Fondo app · superficie · borde | `#F9F6FC` · `#FFFFFF` · `#E7E0F0` |
| Hero lavanda · panel lavanda · panel salvia | `#EDE1F8` · `#F3EDF9` · `#F0F7EC` |
| Verde de avance | `#39724F` (con variantes suaves para fondos) |
| Tipografía | Manrope variable servida en local (`/fonts/manrope-latin-wght-normal.woff2`) |
| Radios | 12–28 px según tamaño de componente; píldora para botones y chips |
| Sombras | Multicapa muy difuminadas y de baja opacidad; nunca sombras duras |
| Densidad | 1160 px de ancho máximo de contenido; sidebar 248 px; topbar 72 px |
| Navegación | Sidebar fija ≥ 1025 px → navegación inferior con FAB central < 1025 px |
| Modales | Centrados en escritorio; **bottom sheet** a pantalla completa en ≤ 640 px |
| Gráficos | 100 % CSS/SVG: barras, donut con `conic-gradient`, anillos SVG, heatmaps en grid |
| Modo oscuro | Ciruela profundo con lavanda y salvia luminosas; se aplica antes del primer pintado para evitar destellos |
| Movimiento | 140–220 ms, `cubic-bezier` suave, hojas inferiores en móvil y respeto a `prefers-reduced-motion` |

### Mapa de color por módulo

- **Mi día:** hero lavanda (`#EDE1F8`) + tarjeta de hábitos salvia (`#F0F7EC`) + tarjeta de metas lavanda suave (`#F3EDF9`) + lista blanca.
- **Tareas:** lienzo blanco con chips de prioridad (rosa/ámbar/verde) y kanban en columnas claras.
- **Hábitos y recurrentes:** identidad salvia/verde con heatmaps multicolor por hábito.
- **Metas:** acento lavanda y color propio de cada meta (violeta, verde, ámbar, rosa, azul).
- **Calendario:** celdas limpias con señales de hábitos en verde y puntos de tareas por prioridad.
- **Estadísticas:** KPIs con fondos pastel alternos y gráficos planos de alto contraste.
- **Bandeja:** captura rápida con foco lavanda y acciones mínimas.
- **Ajustes:** tarjetas blancas, zona de peligro en rosa y tarjeta de marca en lavanda.

El detalle completo de tokens, componentes y estructura de archivos está en el [`README.md`](../README.md).
