# Investigación Profunda: Buenas Prácticas de Diseño Gráfico Publicitario, Derivación de Línea Gráfica desde el Logotipo y Auditoría Determinista (100/100) para Redes Sociales

**Alcance:** Fundamentos científicos y perceptuales del diseño publicitario moderno aplicables a **cualquier giro de negocio** (servicios, salud, gastronomía, educación, comercio, tecnología, bienes raíces o automotriz), dirección de arte y "buen gusto" (ubicación del logotipo, eliminación de botones web falsos en imágenes estáticas, márgenes frente a sangrado completo), tipografía móvil de alta conversión, especificaciones exactas de píxeles y zonas seguras para **Instagram, Facebook, WhatsApp Status y TikTok**, y arquitectura de verificación **Poka-Yoke** en bucle cerrado hasta alcanzar **100/100**.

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

### 1.2 Reglas Geométricas y de "Buen Gusto" para el Logotipo (Dónde Sí, Dónde No y Cuándo Omitirlo)

En redes sociales el logotipo no es un sello burocrático ni un cartel gigante; es una **firma visual de marca**:

1. **Dónde colocar el logotipo (Jerarquía de ubicación):**
   - **Opción A — Cuadrante superior izquierdo alineado al eje del titular (Recomendada por defecto):** Sigue el patrón natural de lectura occidental (F/Z) y queda inmediatamente visible en los primeros milisegundos sin competir con el pie de la pantalla.
   - **Opción B — Superior centrado:** Ideal en piezas simétricas, retratos centrados o lanzamientos editoriales donde todo el bloque tipográfico también está centrado.
   - **Opción C — Superior derecha (Con precaución en vertical `9:16`):** Válida en Feed (`4:5`, `1:1`, `1.91:1`) siempre que se respeten los márgenes laterales; en Stories/Reels (`9:16`) se debe verificar que no choque con botones de cierre, menú `...` o nombre de cuenta arriba.
   - **¿Cuándo puede ir abajo?** Únicamente como **firma de cierre discreta (*sign-off*) en publicaciones de Feed (`4:5`, `3:4`, `1:1`, `1.91:1`)** debajo del mensaje principal. **En formato vertical `9:16` (Reels, TikTok, Stories, Estados de WhatsApp), colocar el logo abajo es mala práctica**, porque el tercio inferior pertenece al *caption*, barra de audio, botón de respuesta o barra de interacción de la app. Nunca debe quedar flotando a mitad del lienzo sin anclaje a eje.
2. **Cuándo omitir el logotipo intencionalmente:**
   - En **Stories orgánicas de Instagram/Facebook** y **Estados de WhatsApp** publicados desde la cuenta oficial de la empresa, la interfaz ya muestra el avatar y el nombre de la marca arriba a la izquierda. Repetir el logo grande encima puede sentirse rígido; omitirlo (`data-no-logo="true"`) o dejar una microfirma sutil resulta más natural y orgánico.
3. **Peso óptico por área (y no solo ancho):**
   - En un lienzo de `1080px` de ancho, un logo horizontal debe medir entre **`8%` y `25%`** de ancho (`86–270px`), **máximo `10%` de altura** (`<= 192px` en `9:16`, `<= 135px` en `4:5`) y **máximo `3.5%` del área total del lienzo**. Así un logo cuadrado o vertical nunca se ve desproporcionadamente gigante.
4. **Área de Respeto (*Clear Space*) y Contraste:**
   - Margen perimetral vacío mínimo de **$0.25 \times h_{\text{logo}}$**, distorsión de proporción $\le 2\%$ y contraste $\ge 2.5:1$ frente a su fondo inmediato.

---

### 1.3 El Anti-Patrón del "Botón Web Falso" en Imágenes Estáticas

Instagram, Facebook, TikTok y los Estados de WhatsApp **no son páginas web**. Un error frecuente heredado de plantillas genéricas es dibujar un rectángulo o píldora de color brillante que simula un botón web clickable (*"COMPRA AQUÍ"*, *"VER MÁS"*) dentro de una imagen plana `.png`/`.jpg`:

- **Fricción cognitiva:** El usuario ve un botón, intenta tocarlo y no ocurre nada (o abre el zoom de la foto), generando sensación de plantilla barata o *clickbait* visual.
- **Redundancia con la plataforma:** En pauta (Meta Ads, TikTok Ads), la propia red social ya superpone un botón nativo interactivo abajo; un botón dibujado dentro de la imagen compite con el botón real o queda tapado por él.
- **Qué hacer en su lugar (Buen gusto en cierres):**
  1. **Publicaciones orgánicas de marca o catálogo (Feed / Stories / WhatsApp):** **No necesitan ningún botón.** La imagen comunica emoción, producto y promesa; la invitación va en el *caption* o en el enlace/sticker nativo de la historia.
  2. **Cierre tipográfico editorial (`data-role="closing"`):** Si quieres incluir un llamado breve dentro de la pieza (ej. *"Agenda tu prueba"*, *"Disponible hoy en barra"*), preséntalo como **tipografía limpia sin caja pintada** (opcionalmente acompañada de una línea lateral sutil de `2–3px` en el color de acento o una flecha discreta `→`).
  3. **Excepción (`promo_comercial`):** Solo en campañas promocionales explícitas puede usarse una etiqueta contenida sin sombra pesada y con ancho $\le 50\%$ del lienzo.

---

### 1.4 Qué va Dentro de los Márgenes vs. Qué va "A Sangre" (*Full-Bleed*)

Confundir el margen de seguridad con un marco blanco alrededor de la foto produce composiciones encajonadas y amateurs:

| Tipo de Elemento | Regla de Margen vs. Sangrado | Explicación |
|---|---|---|
| **Texto (`headline`, `subheadline`, `kicker`, `closing`, `body`, `legal`), Logotipo y Badges** | **100% dentro de la Zona Segura** | Jamás deben tocar bordes, barras de estado, *captions* ni la columna lateral derecha de iconos de TikTok/Reels. |
| **Fondo, Fotografía Principal (`hero`), Degradados y *Scrims*** | **Siempre a Sangrado Completo (`0..W × 0..H`)** | Deben llegar exactamente hasta el borde del lienzo (`<= 1px`). Dejar un borde accidental de `2px` a `35px` (*sangrado incompleto*) se percibe como error de recorte. |
| **Atmósfera / Sujeto Principal** | **Sujeto clave en zona visible; bordes hacia sangrado** | En un carro, persona o platillo, los bordes del entorno o parte de la silueta pueden extenderse hacia los márgenes exteriores, pero el **punto focal principal** (rostro, faros, producto) debe quedar libre de obstáculos de UI. |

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
| **Bordes y efectos** | Tipografía nítida sin contornos artificiales ni sombras pesadas; sin párrafos en `ALL CAPS` ni `!!`. | Trazos gruesos (*strokes* de 3–5px), texto inclinado/justificado o todo en mayúsculas con `!!!`. | Aspecto anticuado, sensación de spam y vibración visual. |
| **Botones en imagen** | Sin botón falso: publicación pura o cierre tipográfico editorial (`data-role="closing"`). | Dibujar botones web rectangulares gigantes (*"HAZ CLIC AQUÍ"*) en un PNG estático. | Fricción cognitiva al no ser clickable; choca con el botón nativo de Meta/TikTok. |
| **Zonas seguras y sangrado** | Texto/logo en caja segura; foto/fondo a sangrado completo (`0..W × 0..H`). | Logo abajo en `9:16`, texto bajo los iconos de TikTok/Reels o fotos con margen huérfano de 10px. | Elementos cortados por la interfaz de la app o aspecto de recorte descuidado. |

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
| **Offer (Cifra / Descuento)** | **`34 px`** | `56 – 96 px` | Cifra arquitectónica de beneficio (`−20%`, `2×1`) con `tabular-nums`, sin borde de cupón ni rotación. |
| **Subheadline (Bajada)** | **`28 px`** | `30 – 40 px` | Contexto inmediato que respalda al titular. |
| **CTA / Cierre Editorial** | **`24 px`** | `24 – 32 px` | Cierre tipográfico breve (`closing`) sin botón falso en imagen estática. |
| **Body (Texto de apoyo)** | **`24 px`** | `24 – 30 px` | Dato puntual o especificación única (máx. 2 viñetas si aplica). |
| **Meta (Ubicación / Fecha)** | **`22 px`** | `22 – 28 px` | Dirección física, horario o fecha/sede de lanzamiento en bloque único. |
| **Kicker / Etiqueta** | **`20 px`** | `22 – 28 px` | Categoría breve sobre el titular (en mayúsculas espaciadas). |
| **Legal (Vigencia)** | **`18 px`** | `18 – 22 px` | Micro-aviso obligatorio acotado (`<= 12` palabras y `<= 3.5%` del lienzo). |

### 4.3 Micro-Tipografía y Ritmo de Lectura
- **Ratio de Jerarquía:** $\text{Tamaño}_{\text{Headline}} / \text{Tamaño}_{\text{Subheadline}} \ge 1.45$. Si ambos tienen tamaño similar, compiten por atención.
- **Interlineado (*Leading*):**
  - En **Titulares grandes** (`>= 52px`): interlineado compacto entre **`0.95` y `1.25`** para que las líneas formen un bloque sólido y unitario.
  - En **Subtítulos / Cuerpo**: interlineado aireado entre **`1.20` y `1.55`** para evitar colisión de ascendentes y descendentes en móvil.
- **Espaciado entre letras (*Tracking*):** Todo texto en **MAYÚSCULAS (`uppercase`)** debe llevar un *tracking* positivo mínimo de **`+0.03em` a `+0.18em`**; sin este aire, las letras mayúsculas se empastan a distancia móvil.
- **Longitud de línea y prohibiciones:** Máximo **42 caracteres por línea** en titulares/subtítulos; **prohibido** usar `text-align: justify` (genera huecos irregulares) y bordes gruesos (`text-stroke > 1px`).

---

## 5. Parámetros Técnicos y Zonas Seguras Multi-Plataforma (Instagram, Facebook, TikTok y WhatsApp)

### 5.1 Tabla Maestra de Formatos y Dimensiones Exactas

Hoy el formato dominante es el **vertical `9:16` (`1080 × 1920`)**, pero cada plataforma superpone controles distintos (en especial la **columna derecha de iconos de TikTok y Reels**, donde viven Like, Comentarios, Guardar y Compartir a partir de `x >= 880`, `y >= 780`):

| ID de Formato | Uso / Ubicación | Resolución | Márgenes Seguros (Top / Bottom / Lados) | Restricciones Adicionales de UI |
|---|---|---|---|---|
| `universal_9x16` | **Vertical Universal (IG/FB Reels + TikTok + WhatsApp Status + Stories)** | **`1080 × 1920`** | **270 / 680 / 90 px** | Protege columna derecha `x: 880..1080, y: 780..1920` (caja izq. `<= 790px` o centrado `<= 660px`). |
| `ig_fb_reel` | Instagram / Facebook Reels y Pauta Advantage+ | **`1080 × 1920`** | **269 / 672 / 65 px** | Protege columna derecha Reels `x: 935..1080, y: 960..1920`. *(Alias: `ig_reel_story`)* |
| `tiktok_9x16` | TikTok Video / Portada / Spark Ad | **`1080 × 1920`** | **240 / 660 / L:90 R:120 px** | Protege columna derecha de iconos TikTok `x: 880..1080, y: 780..1920`. |
| `whatsapp_status` | **Estados de WhatsApp** | **`1080 × 1920`** | **230 / 380 / 72 px** | Sin columna lateral; protege barra superior de contacto y respuesta inferior. Permite omitir logo. |
| `ig_fb_story` | Instagram / Facebook Story Orgánico | **`1080 × 1920`** | **250 / 384 / 65 px** | Sin overlay de Reels; permite omitir logo orgánicamente. *(Alias: `ig_story_organico`)* |
| `ig_feed_4x5` | **Instagram y Facebook Feed Vertical (Recomendado)** | **`1080 × 1350`** | **80 / 80 / 80 px** | Protege `34px` izq/der para la miniatura `3:4` del perfil. Permite logo como firma inferior. |
| `ig_grid_3x4` | Instagram Grilla Nativa de Perfil | **`1080 × 1440`** | **80 / 80 / 80 px** | Coincide 1:1 con las tarjetas verticales `3:4` de la grilla de perfil en Instagram. |
| `ig_fb_square` | Instagram / Facebook Cuadrado Tradicional | **`1080 × 1080`** | **80 / 80 / 80 px** | Protege `135px` laterales para que el centro `810px` sobreviva en la grilla `3:4`. |
| `fb_feed_landscape` | Facebook Feed Horizontal / Enlace | **`1200 × 628`** | **60 / 60 / 60 px** | Formato clásico horizontal de tarjetas de enlace y anuncios en Facebook. |

### 5.2 Regla de Escenarios Publicitarios y "Cambio de Atuendo" Estacional
- **Holidays y Temporadas (*Outfit Change, Not Costume Party*):** Las campañas navideñas, de invierno, verano o Black Friday deben adaptar únicamente la atmósfera cromática e iluminación (mediante cápsulas controladas como `navidad_invierno` o `black_friday`), manteniendo intactos el logotipo y la familia tipográfica para evitar el efecto "plantilla genérica de stock".
- **Descuentos y Promociones de Alto Gusto:** El descuento se presenta como cifra arquitectónica (`[data-role="offer"]`, `tabular-nums`), nunca como estrella recortada, borde discontinuo de cupón (`dashed`), sello inclinado o grito `50% OFF!! BUY NOW!!`. La vigencia (`[data-role="legal"]`) cuenta aparte (`<= 12` palabras, `<= 3.5%` área) para no expulsar el contexto del titular.
- **Lanzamientos, Servicios y Ubicaciones:** Los servicios intangibles sustituyen listas con 4–6 viñetas tipo PowerPoint por una metáfora visual limpia y 1 titular de resultado; las aperturas y direcciones agrupan calle, barrio, horario o fecha en un único bloque `[data-role="meta"]` (`>= 22px`, `<= 54` chars/línea) y delegan mapas largos al caption.

### 5.3 El Mito y la Realidad de la "Regla del 20% de Texto" de Meta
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