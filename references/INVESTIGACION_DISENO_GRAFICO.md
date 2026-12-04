# Investigación Profunda: Buenas Prácticas de Diseño Gráfico Publicitario, Derivación de Línea Gráfica desde el Logotipo y Auditoría Determinista (100/100) para Redes Sociales

**Alcance:** Fundamentos científicos y perceptuales del diseño publicitario moderno aplicables a **cualquier giro de negocio** (servicios, salud, gastronomía, educación, comercio, tecnología, bienes raíces o automotriz), protocolo técnico para derivar una línea gráfica completa desde el logotipo de una empresa, filosofía "Menos es Más", tipografía móvil de alta conversión, especificaciones exactas de píxeles y zonas seguras para Instagram y Facebook (Reels, Stories y Feed), y arquitectura de verificación **Poka-Yoke** en bucle cerrado hasta alcanzar **100/100**.

---

## 1. Arquitectura de Línea Gráfica (Brand Identity System) derivada desde el Logotipo

Uno de los errores más frecuentes al diseñar piezas publicitarias para una empresa ("Compañía A") es tomar el logotipo de forma aislada, colocarlo en una esquina y elegir colores o tipografías "al gusto" para cada publicación. Un logotipo **no es** una línea gráfica; es apenas la **semilla genética** del sistema visual.

### 1.1 Protocolo Técnico de Derivación desde el Logotipo

Cuando únicamente se dispone del logotipo de la Compañía A (idealmente en `.svg`, o en `.png` transparente de alta resolución), la línea gráfica se construye en **5 pasos deterministas**:

#### Paso 1: Extracción del ADN Cromático del Logotipo
1. **Separar tintas cromáticas de acromáticas:** Se identifican los píxeles o nodos vectoriales con saturación significativa ($S \ge 18\%$ en espacio HSL) frente a neutros puros (negros, blancos, grises).
2. **Jerarquizar por peso visual y área:**
   - **Color Primario ($P$):** El color dominante del isotipo o imagotipo (el que aporta el carácter institucional de la marca).
   - **Color Secundario o Acento ($A$):** Si el logo tiene un segundo tono cromático, se asigna como acento. Si el logo es monocromático, el acento se calcula geométricamente sobre la rueda cromática (ver 1.2).

#### Paso 2: Selección de Armonía Cromática según el Posicionamiento del Sector
El mismo color primario $P$ (ángulo de tono $H^\circ$ en HSL) produce sistemas radicalmente distintos según la armonía elegida:

| Armonía | Fórmula Geométrica en Rueda ($H^\circ$) | Psicología y Efecto | Sectores Recomendados |
|---|---|---|---|
| **Monocromática** | $H^\circ$ fijo; variación en Luminancia ($L$) y Saturación ($S$) | Cohesión máxima, sofisticación, silencio visual | Lujo extremo, arquitectura, automotriz flagship |
| **Análoga** | $H^\circ$ y $H^\circ \pm 30^\circ$ (con menor saturación) | Elegancia armónica, baja fricción ocular, confianza | Automotriz premium, finanzas, consultoría |
| **Complementaria Dividida** | $H^\circ$ + $(H^\circ + 150^\circ)$ y $(H^\circ + 210^\circ)$ | Dinamismo moderno sin choque agresivo | Tecnología, SaaS, movilidad eléctrica |
| **Complementaria Directa** | $H^\circ$ y $(H^\circ + 180^\circ)$ | Tensión máxima, urgencia, llamada inmediata a la acción | Retail promocional, e-commerce, ofertas flash |

#### Paso 3: Construcción de Neutros Armónicos (El Secreto de la Cohesión Editorial)
Un error de principiante es usar `#000000` (negro puro) y `#FFFFFF` (blanco puro) junto a un logotipo azul marino o dorado. El negro puro absorbe luz artificialmente y el blanco puro genera deslumbramiento en pantallas OLED.
- **Regla del Subtono (Undertone):** Los neutros del sistema deben heredar el ángulo de tono $H^\circ$ del color primario $P$ con una saturación mínima controlada ($S \in [6\%, 14\%]$):
  - *Lienzo Oscuro (Dark Surface):* $H^\circ$ de $P$, $S \approx 12\%$, $L \approx 7\%$ (ej. `#0F141A` en lugar de `#000000`).
  - *Superficie Oscura Elevada:* $H^\circ$ de $P$, $S \approx 11\%$, $L \approx 12\%$.
  - *Lienzo Claro (Off-White / Chalk):* $H^\circ$ de $P$, $S \approx 10\%$, $L \approx 96\%$ (ej. `#F3F5F8` en lugar de `#FFFFFF`).
  - *Texto Neutro sobre Claro:* $H^\circ$ de $P$, $S \approx 12\%$, $L \approx 11\%$.

#### Paso 4: Aplicación Estricta de la Regla 60-30-10
Para evitar piezas visualmente caóticas, los colores derivados no se reparten en partes iguales:
- **60% — Color Dominante (Lienzo / Espacio Negativo):** Neutro oscuro o claro derivado del subtono de marca. Crea el escenario respirable donde descansa la vista.
- **30% — Color Estructural / Secundario:** Tono primario de marca o superficie tonal intermedia. Da soporte a tarjetas, degradados suaves, encabezados o encuadres del producto.
- **10% — Color de Acento / Conversión:** El color de mayor contraste o brillo del logotipo. **Reservado exclusivamente** para el CTA (*Call to Action*), una palabra clave del titular o un indicador puntual. Nunca debe invadir más del 12%–15% de la composición en marcas premium.

#### Paso 5: Verificación Matemática WCAG 2.1 de Pares Cromáticos
Ningún par texto/fondo entra al Brand Kit si no supera la razón de contraste mínima de luminancia relativa:
$$CR = \frac{L_1 + 0.05}{L_2 + 0.05}$$
donde $L_1 \ge L_2$ es la luminancia relativa sRGB linealizada:
- **Texto normal:** $CR \ge 4.5:1$ (estándar WCAG AA).
- **Texto grande / Display ($\ge 36\text{ px}$ regular o $\ge 28\text{ px}$ bold en lienzo móvil de 1080px):** $CR \ge 3.0:1$.

### 1.2 Reglas Geométricas de Protección del Logotipo

En una línea gráfica profesional, el logotipo tiene reglas inviolables:
1. **Área de Respeto (*Clear Space*):** Margen perimetral vacío mínimo equivalente a **$0.25 \times h_{\text{logo}}$** (o la altura de la letra "x" / isotipo). Ningún titular, borde de tarjeta, badge o foto clave puede invadir esa zona.
2. **Proporción e Integridad:** Prohibido estirar o comprimir desproporcionadamente el logo (distorsión de relación de aspecto $\le 2\%$).
3. **Escala en Redes Sociales:** En un lienzo de `1080px` de ancho, el logotipo debe medir entre **`8%` (`86px`) y `26%` (`280px`)** de ancho. Más pequeño pierde legibilidad en miniatura móvil; más grande convierte la pieza en un anuncio egocéntrico sin espacio para el producto.
4. **Contraste de Fondo:** El logo debe mantener al menos `2.5:1` de contraste perceptual frente a su fondo inmediato. Si la fotografía es compleja, se aplica la versión monocromática blanca/clara sobre un *scrim* oscuro o viceversa.

---

## 2. Filosofía "Menos es Más", Psicología Perceptual y Anti-Saturación

### 2.1 La Ventana de 1.7 Segundos y el *Thumb-Stop Rate*
En los feeds verticales de Instagram y Facebook, el usuario promedio evalúa una publicación en **menos de 2 segundos** (referencia industrial: **~1.7 segundos**) antes de deslizar el pulgar. La métrica clave de retención inicial es el *Thumb-Stop Rate* (TSR).

Un diseño sobrecargado falla en esta ventana por tres leyes cognitivas:
1. **Carga Cognitiva y Ley de Hick:** El tiempo que tarda una persona en procesar un mensaje o tomar una decisión crece logarítmicamente con el número de estímulos competidores. Si una imagen tiene precio, 4 beneficios en viñetas, 3 sellos ("NUEVO", "0% INTERÉS", "GARANTÍA"), teléfono, dirección, web y logotipo gigante, el cerebro descarta la pieza por fatiga perceptiva antes de leer el segundo bloque.
2. **Difusión de la Mirada (*Gaze Diffusion*):** Estudios de *eye-tracking* en cartelería y anuncios digitales demuestran que la saturación dispersa las fijaciones oculares. Cuando hay múltiples puntos de alto contraste compitiendo, aumenta drásticamente el *Time to First Fixation* (tiempo hasta fijar la vista en el producto o mensaje central).
3. **Efecto de Distracción Irrelevante:** En publicidad automotriz se ha comprobado mediante *heatmaps* que incluir elementos emocionales secundarios (personas sonriendo en primer plano, mascotas, fondos urbanos caóticos con carteles) secuestra la fijación visual hacia los rostros u objetos del fondo y reduce el recuerdo del vehículo y de la marca.

### 2.2 Principios de Gestalt Aplicados a la Composición Publicitaria
Para dirigir la mirada siguiendo la ruta óptima **Héroe Visual $\rightarrow$ Titular $\rightarrow$ CTA / Marca**, el diseño debe obedecer la psicología de la Gestalt:
- **Figura-Fondo (*Figure-Ground*):** El sujeto principal (ej. el vehículo o producto) debe separarse inequívocamente del fondo mediante contraste tonal, desenfoque atmosférico o iluminación dirigida, nunca fusionarse con texturas ruidosas.
- **Proximidad:** Los elementos conceptualmente ligados (ej. *Kicker* + *Titular* + *Subtítulo*) deben agruparse con distancias cortas y coherentes, mientras se dejan amplias pausas respecto al sujeto principal o al logotipo.
- **Simplicidad (*Prägnanz*):** El ojo humano prefiere e interpreta más rápido formas limpias, ejes de alineación alineados (izquierda o centro consistente) y geometrías ordenadas.
- **Espacio Negativo como Indicador de Valor:** El espacio vacío no es "espacio desperdiciado"; actúa como un **embudo visual** que acelera la fijación en el objeto heroico y transmite estatus, precisión e ingeniería (razón por la cual marcas automotrices de lujo y tecnología reservan **$\ge 35\%$ a $60\%$** de área visual libre de texto y ruido).

### 2.3 El Principio Universal Aplicado: De lo Complejo a Un Solo Mensaje
Aunque la industria automotriz ofrece el ejemplo más visible —donde un vehículo complejo pierde fuerza si se rodea de sellos y especificaciones—, **la misma ley rige en cualquier negocio**:
- En una **clínica u odontología**, el usuario busca confianza y limpieza visual (1 beneficio claro + 1 botón de cita), no una lista de 12 tratamientos saturando la foto.
- En un **restaurante o cafetería**, el producto gastronómico debe dominar sobre un fondo respirable con 1 frase breve, no 5 precios compitiendo en neón.
- En **servicios profesionales, educación o SaaS**, la propuesta de valor se resume en **una sola idea central**; los detalles técnicos, planes o requisitos pertenecen al *copy* de la publicación o a diapositivas secundarias de un carrusel, **no** saturando la imagen principal.

### 2.4 Tres Perfiles Universales de Intensidad Comunicativa
Las buenas prácticas son transversales a cualquier industria; lo único que varía levemente según el objetivo de la campaña es la **intensidad comunicativa**:
1. **`estandar_universal` (Default para todo negocio):** Balance óptimo entre claridad visual (`>= 30%` espacio negativo) y espacio para propuesta de valor (`<= 18` palabras totales, `<= 18%` cobertura textual).
2. **`minimalista_premium`:** Para posicionamiento de marca, alta gama, arquitectura, moda o automotriz (`>= 35%` espacio negativo, `<= 14` palabras, densidad Sobel `<= 18%`).
3. **`promo_comercial`:** Para ofertas puntuales o retail con precio/descuento, manteniendo orden visual sin caer en saturación (`>= 24%` espacio negativo, `<= 24` palabras, máx. `2` badges).

---

## 3. Buenas Prácticas vs. Malas Prácticas (Matriz Comparativa)

| Dimensión | Buena Práctica (Estándar Profesional) | Mala Práctica (Error Frecuente) | Impacto en el Usuario / Algoritmo |
|---|---|---|---|
| **Cantidad de mensajes** | 1 idea central + máximo 1 CTA breve (ej. 10–18 palabras totales según perfil). | 4–6 ideas simultáneas, párrafos largos, teléfono + dirección + 3 promociones (> 30 palabras). | Saturación cognitiva; abandono antes de 1.7s; menor entrega en Meta Ads. |
| **Jerarquía visual** | Ruta clara: 1 héroe dominante $\rightarrow$ 1 titular grande $\rightarrow$ 1 subtítulo/CTA discreto. | Todo grita al mismo tamaño; 3+ badges flotantes ("HOY", "TOP", "-20%"). | *Gaze diffusion*: el ojo no sabe dónde empezar y pasa de largo. |
| **Color y marca** | Paleta derivada del logo con regla 60-30-10 y neutros con subtono armónico. | Colores ajenos al logo (rojos/amarillos estridentes sobre una marca azul/plata). | Pérdida inmediata de identidad y percepción de baja calidad ("plantilla genérica"). |
| **Tipografía** | 1 o máximo 2 familias tipográficas; ratio Titular/Subtítulo $\ge 1.45\times$. | 3 o más fuentes distintas (script + display + condensada + serif). | Ruido estilístico, fragmentación de la lectura y amateurismo. |
| **Contraste sobre foto** | *Scrim* (degradado oscuro/claro sutil de 0% a 75% opacidad) detrás del texto; WCAG $\ge 4.5:1$. | Texto colocado directo sobre reflejos, cielo brillante o carrocería sin protección. | Ilegibilidad en brillo medio de celular; texto "invisible". |
| **Bordes y efectos** | Tipografía nítida sin contornos artificiales ni sombras pesadas. | Trazos gruesos (*strokes* de 3–5px), sombras duras de colores o texto inclinado/justificado. | Aspecto anticuado, vibración visual y ríos blancos entre palabras. |
| **Zonas seguras** | Contenido crítico centrado dentro del área visible libre de UI de Reels/Stories. | Logo o CTA pegado al borde inferior/superior o tapado por botones de Like/Caption. | El botón "Ver más", el usuario o la barra de audio tapan el mensaje y el CTA. |

---

## 4. Tipografía Publicitaria de Alta Conversión para Móvil

Más del **90% del consumo en Instagram y Facebook ocurre en pantallas móviles** de entre 5.5" y 6.7". Las reglas tipográficas heredadas de impresos o escritorio fracasan en este medio.

### 4.1 Selección y Economía Tipográfica
- **Límite estricto:** **Máximo 2 familias tipográficas** por pieza (idealmente 1 familia versátil con distintos pesos —ej. Light/Regular vs Bold/SemiBold—, o 1 *Display/Serif* refinada para titular + 1 *Sans-Serif* geométrica/humanista para soporte).
- **Alta *x-height*:** Para subtítulos y CTAs en pantalla pequeña, priorizar tipografías *sans-serif* con altura de "x" generosa y contraformas abiertas. Evitar tipografías *script* o cursivas decorativas en textos informativos.

### 4.2 Escala Mínima en Lienzo de Referencia (`1080px` de ancho)
Cualquier texto por debajo de estos umbrales resulta ilegible en la prueba del entrecerrado (*Squint Test* — reducir la pieza al 33% del tamaño de pantalla):

| Rol Tipográfico | Mínimo Estricto (`1080px`) | Rango Recomendado | Función |
|---|---|---|---|
| **Headline (Titular)** | **`52 px`** | `64 – 104 px` | Gancho emocional o promesa única (máx. 3–5 palabras en lujo). |
| **Subheadline (Bajada)** | **`28 px`** | `30 – 40 px` | Contexto inmediato que respalda al titular. |
| **CTA (Botón / Acción)** | **`26 px`** | `26 – 34 px` | Acción concreta y breve (ej. *"Agenda tu prueba"*). |
| **Body (Texto de apoyo)** | **`24 px`** | `24 – 30 px` | Dato puntual o especificación única (si es imprescindible). |
| **Kicker / Etiqueta** | **`22 px`** | `22 – 28 px` | Categoría breve sobre el titular (en mayúsculas espaciadas). |
| **Legal (Letra chica)** | **`18 px`** | `18 – 20 px` | Solo si es obligatorio por regulación; nunca menor a 18px. |

### 4.3 Micro-Tipografía y Ritmo de Lectura
- **Ratio de Jerarquía:** $\text{Tamaño}_{\text{Headline}} / \text{Tamaño}_{\text{Subheadline}} \ge 1.45$. Si ambos tienen tamaño similar, compiten por atención.
- **Interlineado (*Leading*):**
  - En **Titulares grandes** (`>= 52px`): interlineado compacto entre **`0.95` y `1.25`** para que las líneas formen un bloque sólido y unitario.
  - En **Subtítulos / Cuerpo**: interlineado aireado entre **`1.20` y `1.55`** para evitar colisión de ascendentes y descendentes en móvil.
- **Espaciado entre letras (*Tracking*):** Todo texto en **MAYÚSCULAS (`uppercase`)** debe llevar un *tracking* positivo mínimo de **`+0.03em` a `+0.18em`**; sin este aire, las letras mayúsculas se empastan a distancia móvil.
- **Longitud de línea y prohibiciones:** Máximo **42 caracteres por línea** en titulares/subtítulos; **prohibido** usar `text-align: justify` (genera huecos irregulares) y bordes gruesos (`text-stroke > 1px`).

---

## 5. Parámetros Técnicos y Zonas Seguras para Redes Sociales (Instagram y Facebook)

### 5.1 Tabla Maestra de Formatos y Dimensiones Exactas

| ID de Formato | Uso / Ubicación | Resolución (px) | Relación | Margen Seguro (Top / Bottom / Lados) | Caja Útil Segura (px) | Notas Críticas de Plataforma |
|---|---|---|---|---|---|---|
| `ig_reel_story` | **Reels y Stories (Estándar Unificado Meta Ads)** | **`1080 × 1920`** | `9:16` | **269 / 672 / 65 px** (`14%` / `35%` / `6%`) | **`950 × 979 px`** | Obligatorio si la pieza puede correr en Reels o pauta Advantage+; el 35% inferior lo cubren caption, audio y botón CTA. |
| `ig_story_organico` | Stories Orgánico (sin overlay de Reels) | **`1080 × 1920`** | `9:16` | **250 / 384 / 65 px** (`13%` / `20%` / `6%`) | **`950 × 1286 px`** | Solo válido cuando NO se publicará ni promocionará en Reels. |
| `ig_feed_4x5` | **Instagram y Facebook Feed Vertical (Recomendado)** | **`1080 × 1350`** | `4:5` | **80 / 80 / 80 px** + `34px` laterales grilla | **`920 × 1190 px`** (centro `1012px`) | Ocupa el máximo espacio vertical en el feed móvil. Proteger `34px` izq/der para la miniatura `3:4` del perfil. |
| `ig_grid_3x4` | Instagram Grilla Nativa de Perfil | **`1080 × 1440`** | `3:4` | **80 / 80 / 80 px** | **`920 × 1280 px`** | Coincide 1:1 con las tarjetas verticales `3:4` de la grilla de perfil en Instagram. |
| `ig_fb_square` | Instagram / Facebook Cuadrado Tradicional | **`1080 × 1080`** | `1:1` | **80 / 80 / 80 px** + `135px` laterales grilla | **`920 × 920 px`** (centro `810px`) | En la grilla `3:4` del perfil de IG se recortan ~135px de cada lado; mantener texto y logo dentro de los `810px` centrales. |
| `fb_feed_landscape` | Facebook Feed Horizontal / Enlace | **`1200 × 628`** | `1.91:1` | **60 / 60 / 60 px** | **`1080 × 508 px`** | Formato estándar de tarjetas de enlace y anuncios horizontales en Facebook. |

### 5.2 El Mito y la Realidad de la "Regla del 20% de Texto" de Meta
Aunque Meta eliminó el rechazo automático rígido de anuncios que superaban el 20% de texto sobre la imagen, sus sistemas de subasta y métricas empíricas de rendimiento mantienen una **penalización algorítmica real**: las imágenes densas en texto obtienen menor alcance orgánico, mayor CPM y menor *Thumb-Stop Rate*. Por ello, la auditoría determinista impone límites estrictos de cobertura textual (`≤ 18%` en `estandar_universal`, `≤ 15%` en `minimalista_premium` y `≤ 20%` máximo absoluto en `promo_comercial`).

---

## 6. De Principios Estéticos a Auditoría Determinista (Bucle Poka-Yoke 100/100)

El diseño suele evaluarse de forma subjetiva ("me gusta / no me gusta"). Para que un agente autónomo produzca piezas consistentemente impecables sin depender de la suerte, cada buena práctica se traduce a una **medición matemática determinista** sobre el archivo final renderizado y su árbol de composición:

1. **Adherencia al Brand Kit ($\Delta E_{76}$ en espacio CIELAB):** Cada color utilizado en textos, botones o fondos se convierte a espacio perceptual $L^*a^*b^*$ y se verifica su distancia euclidiana $\Delta E_{76} = \sqrt{(L_1-L_2)^2 + (a_1-a_2)^2 + (b_1-b_2)^2} \le 12$ frente a los tokens oficiales derivados del logotipo.
2. **Contraste Real sobre Píxeles Renderizados:** No basta con revisar el CSS; el auditor decodifica el PNG final, extrae los píxeles reales dentro y alrededor de la caja de cada texto (filtrando el color de trazo de la letra), calcula la mediana del fondo real (incluyendo degradados o fotos debajo) y exige contraste WCAG $\ge 4.5:1$ o $\ge 3.0:1$ según tamaño.
3. **Saturación Visual y Ruido por Operador Sobel:** Se aplica un filtro convolucional Sobel $3 \times 3$ sobre la luminancia de la imagen para medir la **Densidad de Bordes (`edgeDensityPct`)**. Una pieza limpia mantiene densidad de bordes $\le 22\%$ (`<= 18%` en modo minimalista), mientras una pieza saturada dispara este indicador.
4. **Ratio de Espacio Negativo por Cuadrícula:** Se divide el lienzo en celdas y se contabiliza el porcentaje de celdas de baja varianza lumínica ($\sigma_L < 18$) y baja actividad de bordes (`< 10%`), garantizando al menos `30%` de aire limpio (`>= 35%` en modo minimalista).
5. **Cero Colisiones y Zonas Seguras Exactas:** Se verifica geométricamente la intersección de todos los rectángulos delimitadores (`intersectionArea === 0`), la distancia mínima de separación ($\ge 12\text{ px}$), el área de respeto del logo ($\ge 0.25 \times h_{\text{logo}}$) y el confinamiento estricto dentro de la caja segura del formato.

### Flujo de Trabajo en Bucle Cerrado (Poka-Yoke)

```
[Logotipo Empresa A]
         │
         ▼
1. extraer_linea_grafica.mjs  ──▶  brand_kit.json (60-30-10 + WCAG >= 4.5:1)
         │
         ▼
2. Componer / Corregir Pieza (HTML/SVG/CSS o Imagen + Formato + Sector)
         │
         ▼
3. renderizar_pieza.mjs       ──▶  pieza.png + pieza.telemetry.json
         │
         ▼
4. auditar_pieza.mjs          ──▶  Puntaje 0–100 + 25 Checks Deterministas
         │
         ├── ¿Puntaje === 100 Y 0 Fallos Críticos? ──▶ [NO] ──▶ Leer observaciones_para_corregir[]
         │                                                           │
         │                                                           └──▶ Corregir causa raíz y volver al paso 3
         ▼
       [SÍ] (exit code 0)
         │
         ▼
   Pieza Certificada 100/100 Lista para Publicación
```
