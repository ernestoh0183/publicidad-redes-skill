# Playbook de Arquetipos Publicitarios y Buen Gusto por Escenario (v2.1)

No todas las piezas cumplen el mismo trabajo. Aplicar una plantilla genérica de "producto + botón" a un descuento navideño, a la apertura de una sucursal o a un servicio intangible suele producir ruido visual, saturación tipo *flyer* o clichés baratos.

Esta guía define cómo estructurar los **8 escenarios publicitarios** usando el vocabulario nativo (`[data-role]`), cápsulas estacionales (`--temporada`) y reglas deterministas de `scripts/auditar_pieza.mjs`.

---

## 1. Roles Especializados por Escenario

Además de los roles base (`logo`, `hero`, `scrim`, `kicker`, `headline`, `subheadline`, `closing`, `cta`, `badge`, `body`), la versión `v2.1` incorpora roles de primera clase para no deformar la jerarquía:

- **`[data-role="offer"]`**: Cifra arquitectónica de beneficio directo (`−25%`, `2×1`, `Bono $3,000`). Debe usar `font-variant-numeric: tabular-nums`, ser `<= 1.45×` el tamaño del `headline` y carecer de bordes discontinuos de cupón o inclinaciones tipo sticker (`> 3°`).
- **`[data-role="meta"]`**: Dato logístico o estructurado en un único bloque limpio (`Av. Reforma 240 · Lun–Dom 7:00–20:00` o `15 de octubre · 19:00 h · Transmisión en vivo`), mínimo `22px` y máximo `54` caracteres por línea.
- **`[data-role="legal"]`**: Micro-aviso de vigencia o condiciones (`<= 12` palabras y `<= 3.5%` del área del lienzo). Cuenta en un presupuesto separado para no sacrificar la claridad del titular ni convertirse en una "letra pequeña" saturada.

---

## 2. Reglas Editoriales para los 8 Escenarios (`--arquetipo`)

| Arquetipo | Perfil Recomendado | Roles Clave | Principio de Buen Gusto y Anti-Clichés |
| :--- | :--- | :--- | :--- |
| **`nuevo_producto`** | `minimalista_premium` | `hero`, `headline`, `subheadline` | Fotografía/escena a sangre como protagonista única. Titular centrado en el beneficio o colección; prohíbe tablas de especificaciones técnicas dentro de la gráfica. |
| **`nuevo_servicio`** | `estandar_universal` | `hero`, `kicker`, `headline`, `subheadline`, `meta` | Traduce lo intangible a una metáfora limpia o escena humana. Titular orientado al resultado; **prohibidas listas tipo PowerPoint con más de 2 viñetas** (`•`, `✓`, `✔`). |
| **`lanzamiento_evento`** | `estandar_universal` | `headline`, **`meta`**, `closing` | Fecha, hora y sede/modalidad viven ordenadas en un único `[data-role="meta"]`. Deja el registro extenso o la agenda completa para el caption del post. |
| **`descuento_oferta`** | `promo_comercial` | `headline`, **`offer`**, `legal` | Una sola cifra arquitectónica en `offer`. Sin múltiples `!!`, `??`, `$$$`, sin estrellas rotas, sin `border-style: dashed` ni sellos rotados `> 3°`. |
| **`holiday_temporada`** | `minimalista_premium` | `logo`, `hero`, `headline` | **Regla del cambio de atuendo (*Outfit Change*):** conserva logo y tipografía intactos; aplica una `--temporada` editorial (ej. `navidad_invierno`) y atmósfera de luz en lugar de gorros navideños o clipart literal. |
| **`descuento_temporada`** | `promo_comercial` | `headline`, **`offer`**, `legal` | Combina la cápsula cromática estacional con una cifra única de privilegio (`−20%`) y vigencia acotada (`legal`). En `9:16` centrado, restringe el texto a `max-width: 660px` para librar la columna de iconos (`x >= 880`). |
| **`ubicacion_local`** | `estandar_universal` | `headline`, **`meta`**, `logo` | Dirección clara, referencia de barrio y horario en `[data-role="meta"]` (`>= 22px`). En Feed (`4:5`, `1:1`) admite firma inferior con `data-logo-position="bottom-signoff"`. |
| **`story_organico`** | `minimalista_premium` | `hero`, `headline`, `subheadline` | Lectura instantánea; admite omitir logotipo con `data-no-logo="true"` en `whatsapp_status` o `ig_fb_story` y prescinde por completo de botones falsos. |

---

## 3. Cápsulas Estacionales Controladas (`--temporada`)

Usa `--temporada <id>` al ejecutar `scripts/extraer_linea_grafica.mjs` para generar automáticamente tokens oscuros y claros verificados por WCAG 2.1 dentro de `brand_kit.json` (`seasonal_capsule`):

- `navidad_invierno`: Pino editorial `#16382C` + oro champán `#C9A45C` sobre obsidiana `#0F1514` o marfil cálido `#F7F4EC`.
- `black_friday`: Negro carbón `#0B0D10` + grafito `#171B21` + oro sobrio `#D4AF6A`.
- `san_valentin`: Borgoña profundo `#26141B` + rosa empolvado editorial `#B5566A`.
- `verano_calido`: Azul océano `#17313E` + terracota cálido `#C86D44` + arena `#EFE4D6`.
- `aniversario_gala`: Pizarra nocturna `#1B1F26` + latón `#C5A059` + crema gala `#F6F4EE`.