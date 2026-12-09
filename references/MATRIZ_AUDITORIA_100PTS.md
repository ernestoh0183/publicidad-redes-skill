# Matriz Determinista de Auditoría Poka-Yoke (100 Puntos) — v2.1

La herramienta `scripts/auditar_pieza.mjs` evalúa cada pieza gráfica sobre una escala exacta de **100 puntos** distribuidos en **5 dimensiones (20 puntos cada una)** y exige **cero fallos de severidad `CRITICA`** para emitir el certificado (`puntaje_total === 100 && fallos_criticos === 0`, código de salida `0`).

> **Meta de certificación:** Si el resultado es `< 100/100` o existe al menos `1` fallo crítico, el código de salida es `2` y el auditor emite un JSON estructurado (`observaciones_para_corregir`) indicando el parámetro exacto a corregir en la siguiente iteración.

---

## Modo A: Auditoría Completa (PNG + Telemetría DOM + Análisis de Píxeles)

Se activa cuando se entrega `--image <png>` junto con `--telemetry <json>` generados por `scripts/renderizar_pieza.mjs`. Admite `--arquetipo <id>` (o `data-arquetipo` en el HTML) para validar el cumplimiento estructural de cualquiera de los 8 escenarios publicitarios.

### Dimensión 1 — Dimensiones, Zonas Seguras y Sangrado (`D1_dimensiones_zonas`: 20 pts)

| ID | Punto Auditado | Severidad | Pts | Umbral / Fórmula Exacta |
| :--- | :--- | :---: | :---: | :--- |
| `D1.1` | Resolución exacta del formato | `CRITICA` | 4 | `png.width === fmt.width && png.height === fmt.height` (`1080×1920`, `1080×1350`, `1080×1440`, `1080×1080`, `1200×628`). |
| `D1.2` | Respeto estricto de zonas seguras y columna de iconos UI | `CRITICA` | 6 | Todo `[data-role]` crítico (`headline`, `offer`, `subheadline`, `meta`, `kicker`, `closing`, `cta`, `body`, `legal`, `logo`, `badge`) dentro de `usableBox` (`x:[left, W-right]`, `y:[top, H-bottom]`) y **0 px² de intersección** con `fmt.forbiddenRects`. |
| `D1.3` | Cero desbordamiento e higiene de sangrado (*Full-Bleed*) | `CRITICA` | 4 | `scrollWidth <= fmt.width`, `scrollHeight <= fmt.height`, críticos dentro del lienzo y capas `hero`/`bg` a sangre (`<= 1px`) o enmarcadas (`>= 36px`), prohibidas rendijas de `2–35px`. |
| `D1.4` | Seguridad en grilla 3:4 del perfil | `ALTA` | 3 | Si aplica `fmt.gridCropBox` (`±34px` en `4:5`, `±135px` en `1:1`), ningún elemento crítico invade el recorte del perfil. |
| `D1.5` | Peso de archivo y nitidez raster | `MEDIA` | 3 | Tamaño `<= fmt.maxFileSizeMB` (`8 MB`) y ninguna imagen `<img>` con `upscaleFactor > 1.5x`. |

### Dimensión 2 — Línea Gráfica, Ubicación y Peso del Logo (`D2_linea_grafica`: 20 pts)

| ID | Punto Auditado | Severidad | Pts | Umbral / Fórmula Exacta |
| :--- | :--- | :---: | :---: | :--- |
| `D2.1` | Adherencia cromática CIELAB al Brand Kit | `CRITICA` | 5 | Toda muestra visible (`color`, `backgroundColor` de `.canvas`/`body`/bloques, `borderColor` con alfa `>= 0.15`) debe tener `ΔE76 <= 12` contra `brand_kit.palette.allowedHexList` (incluye cápsula estacional si `--temporada` fue usada). |
| `D2.2` | Contención cromática 60-30-10 | `ALTA` | 4 | Píxeles de alta saturación cromática (`s >= 0.58 && l >= 0.26 && l <= 0.82`) `<= maxAccentPct` (`15%` universal, `12%` minimalista_premium, `18%` promo_comercial). Los fondos oscuros profundos de temporada no se penalizan falsamente como neón. |
| `D2.3` | Presencia, proporción y peso óptico del logotipo | `CRITICA` | 4 | `[data-role="logo"]` visible con `ancho` `8%–25%`, `alto <= 10%`, `área <= 3.5%` y distorsión `<= 2%`. Exención: `fmt.allowOrganicNoLogo && data-no-logo="true"`. |
| `D2.4` | Ubicación de buen gusto, eje y área de respeto del logotipo | `ALTA` | 4 | Clear space `>= 0.25 × alto del logo`; anclado en cuarto superior (`y <= sz.top + usableH × 0.25`) salvo firma inferior explícita (`data-logo-position="bottom-signoff"`) solo en Feed (`allowBottomLogoSignoff: true`); alineado a eje horizontal (`±20px`). |
| `D2.5` | Visibilidad real del logotipo sobre su fondo | `ALTA` | 3 | Contraste de luminancia medido en píxeles perimetrales del logotipo `>= 2.5:1`. |

### Dimensión 3 — Tipografía, Jerarquía y Contraste WCAG Real (`D3_tipografia_wcag`: 20 pts)

| ID | Punto Auditado | Severidad | Pts | Umbral / Fórmula Exacta |
| :--- | :--- | :---: | :---: | :--- |
| `D3.1` | Economía tipográfica | `CRITICA` | 4 | Familias tipográficas computadas activas entre `1` y `maxFontFamilies` (`<= 2`). |
| `D3.2` | Tamaños mínimos para lectura móvil | `CRITICA` | 4 | Escalado base `1080px`: `headline >= 52px`, `offer >= 34px`, `subheadline >= 28px`, `closing/cta/body >= 24px`, `meta >= 22px`, `kicker/badge >= 20px`, `legal >= 18px`. |
| `D3.3` | Jerarquía modular clara | `ALTA` | 4 | Ratio `headline / subheadline >= 1.45x`, `headline > closing/cta`, `headline > meta`, si hay `offer`: `offer <= 1.45 × headline`, y máx. `3` niveles ópticos de tamaño (agrupando a `±2px`, excluyendo `legal` y `offer`). |
| `D3.4` | Micro-tipografía (leading, tracking y tono sin gritos) | `MEDIA` | 3 | `headline` leading `[0.95, 1.25]`; `subheadline`/`body` leading `[1.20, 1.55]`; `uppercase` con `letter-spacing >= 0.03em`; prohibidos bloques `subheadline`/`body`/`meta`/`legal` de `> 4` palabras en `ALL CAPS`. |
| `D3.5` | Contraste WCAG 2.1 medido sobre píxeles reales | `CRITICA` | 5 | Contraste en píxeles reales `>= 4.5:1` texto normal y `>= 3.0:1` texto grande. Con protección anti punto-ciego: si `fg ≈ bg` y `< 35%` de píxeles difieren de `fg`, usa el halo externo para evitar falsos positivos en texto invisible. |

### Dimensión 4 — Minimalismo, Espacio Negativo y Anti-Saturación (`D4_minimalismo`: 20 pts)

| ID | Punto Auditado | Severidad | Pts | Umbral / Fórmula Exacta |
| :--- | :--- | :---: | :---: | :--- |
| `D4.1` | Cobertura máxima de área textual | `CRITICA` | 5 | Unión de cajas de texto / área total `<= maxTextCoveragePct` (`18%` universal, `15%` minimalista_premium, `20%` promo_comercial). |
| `D4.2` | Presupuesto estricto de palabras y micro-aviso legal | `CRITICA` | 4 | Palabras editoriales (excluyendo `legal`) `<= maxWords` (`18` / `14` / `24`), `headline <= maxHeadlineWords` (`6` / `5` / `7`), y el micro-aviso `[data-role="legal"]` acotado (`<= 1` bloque, `<= 12` palabras y `<= 3.5%` área). |
| `D4.3` | Límite de elementos activos y badges | `ALTA` | 4 | Bloques activos (`logo`, `hero` excluidos de texto; cuenta `headline`, `offer`, `subheadline`, `meta`, `kicker`, `closing`, `cta`, `badge`, `body`) `<= maxElements` (`5` / `5` / `6`) y `badges <= maxBadges` (`1` / `1` / `2`). |
| `D4.4` | Ratio mínimo de espacio negativo (píxeles) | `ALTA` | 4 | Celdas `16×16` limpias `>= minNegativeSpacePct` (`30%` / `35%` / `24%`). |
| `D4.5` | Densidad máxima de bordes Sobel (ruido visual) | `ALTA` | 3 | Píxeles con gradiente Sobel significativo `<= maxEdgeDensityPct` (`22%` / `18%` / `25%`). |

### Dimensión 5 — Buen Gusto Editorial, Gestalt y Cero Botones Falsos (`D5_composicion_gestalt`: 20 pts)

| ID | Punto Auditado | Severidad | Pts | Umbral / Fórmula Exacta |
| :--- | :--- | :---: | :---: | :--- |
| `D5.1` | Cero colisiones entre elementos críticos | `CRITICA` | 5 | Intersección entre bounding boxes críticos `= 0 px²`. |
| `D5.2` | Proximidad Gestalt (separación mínima) | `ALTA` | 3 | Distancia mínima entre cualquier par de elementos críticos `>= 12 px`. |
| `D5.3` | Consistencia de alineación narrativa | `ALTA` | 4 | Un único `text-align` entre bloques narrativos (`kicker`, `headline`, `subheadline`, `closing`, `meta`, `body`) **y** coherencia geométrica del eje (`<= 28px` de deriva en bordes izq., centros o bordes der.). |
| `D5.4` | Punto focal único, arquetipo y cero botones/cupones falsos | `ALTA` | 5 | `1` `headline`, `>= 1` `hero`, `0..1` cierre, `0..1` `offer`, `0..1` `meta`; si hay `--arquetipo`, verifica roles requeridos (ej. `offer`/`badge` en promos, `meta` en ubicaciones/eventos). En `estandar_universal` y `minimalista_premium` prohíbe botones web falsos (`isFakeButtonBox`) y bordes tipo cupón (`dashed`, `dotted`, `double`, etc.). |
| `D5.5` | Higiene tipográfica, cero viñetas y cero rotación clipart | `MEDIA` | 3 | Sin `justify`, sin `stroke > 1px`, sin rotación `> 3°` en **ningún elemento crítico** (incluyendo badges, logo y oferta), máx. `2` viñetas (`• ✓ ✔ ☑ ★` o ítems de lista), sin spam (`!!`, `??`, `$$$`, `%%`), y `<= 42` chars/línea (`headline`/`subheadline`) o `<= 54` (`meta`/`legal`). |

---

## Modo B: Auditoría Solo Raster (PNG / JPG / WebP externos — 100 Puntos)

Cuando se audita una imagen plana sin telemetría DOM (`--image` en `.png`, `.jpg`, `.jpeg` o `.webp`), `auditar_pieza.mjs` evalúa **8 checks sobre píxeles reales**: `B1.1` resolución (`15`), `B1.2` peso (`5`), `B1.3` calma en márgenes UI y `forbiddenRects` (`15`), `B2.1` adherencia `ΔE76 <= 18` (`15`), `B2.2` contención 60-30-10 (`10`), `B4.4` espacio negativo (`15`), `B4.5` densidad Sobel (`15`) y `B5.1` rango dinámico `>= 0.28` (`10`).