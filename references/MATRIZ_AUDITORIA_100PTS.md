# Matriz de Auditoría Determinista Poka-Yoke (100 / 100 Puntos)

La auditoría evalúa **5 dimensiones** de igual peso (**20 puntos cada una = 100 puntos totales**) mediante **25 verificaciones deterministas** (`D1.1` a `D5.5`).

**Criterio estricto de certificación (Código de salida `0`):**
- `puntaje_total === 100`
- `fallos_criticos === 0`
- Cualquier puntaje `< 100` o fallo crítico devuelve código de salida `2` con la lista `observaciones_para_corregir[]` para que el agente corrija la pieza en bucle.

---

## Modo A: Auditoría Completa (PNG Renderizado + Telemetría DOM)

### D1. Dimensiones, Zonas Seguras y Recortes de Plataforma (20 pts)

| ID | Verificación | Pts | Severidad | Fórmula / Umbral Determinista |
|---|---|---|---|---|
| `D1.1` | Resolución exacta del formato | 5 | CRITICA | `png.width === fmt.width && png.height === fmt.height` |
| `D1.2` | Respeto estricto de zonas seguras | 6 | CRITICA | Todo elemento crítico (`headline`, `subheadline`, `body`, `cta`, `logo`, `badge`, `kicker`, `legal`) queda dentro de `[safeZone.left, W - safeZone.right] × [safeZone.top, H - safeZone.bottom]` |
| `D1.3` | Cero desbordamiento ni recorte de lienzo | 4 | CRITICA | `scrollWidth <= W && scrollHeight <= H` y ningún rectángulo crítico sale de `[0, W] × [0, H]` |
| `D1.4` | Seguridad en grilla 3:4 del perfil | 3 | ALTA | Si `fmt.gridCropBox` existe, los elementos críticos quedan dentro de `[gridCropBox.left, W - gridCropBox.right]` |
| `D1.5` | Peso de archivo y nitidez raster | 2 | MEDIA | `bytes <= maxFileSizeMB * 1024 * 1024` y ninguna `<img>` ampliada `> 1.5x` respecto a `naturalWidth`/`naturalHeight` |

### D2. Fidelidad de Línea Gráfica y Regla 60-30-10 (20 pts)

| ID | Verificación | Pts | Severidad | Fórmula / Umbral Determinista |
|---|---|---|---|---|
| `D2.1` | Adherencia cromática CIELAB al Brand Kit | 5 | CRITICA | Todo color explícito en elementos de texto/superficie/acento tiene distancia perceptual $\Delta E_{76} \le 12$ contra `brand_kit.palette.allowedHexList` |
| `D2.2` | Contención cromática 60-30-10 | 4 | ALTA | Porcentaje de píxeles de alta saturación/acento (`highSaturationPct`) $\le \text{perfil.maxAccentPct}$ |
| `D2.3` | Presencia, proporción y escala del logotipo | 4 | CRITICA | Existe `data-role="logo"`, distorsión de aspecto $\le 2\%$, ancho del logo entre `8%` y `26%` del ancho del lienzo |
| `D2.4` | Área de respeto (Clear Space) del logotipo | 4 | ALTA | Distancia mínima entre el bbox del logo y cualquier otro elemento crítico $\ge 0.25 \times \text{logo.height}$ |
| `D2.5` | Visibilidad real del logotipo sobre su fondo | 3 | ALTA | Contraste perceptual del perímetro/interior del logo frente a su fondo $\ge 2.5:1$ (or presencia de halo/placa de contraste) |

### D3. Tipografía, Jerarquía y Contraste WCAG 2.1 Real (20 pts)

| ID | Verificación | Pts | Severidad | Fórmula / Umbral Determinista |
|---|---|---|---|---|
| `D3.1` | Economía tipográfica (máx. 2 familias) | 4 | CRITICA | Cantidad de familias tipográficas primarias únicas $\le \text{perfil.maxFontFamilies}$ (máx. 2) |
| `D3.2` | Tamaños mínimos para lectura móvil | 4 | CRITICA | Escalado relativo a `1080px` (`scale = min(W, H) / 1080` acotado `[0.75, 1.25]`): `headline >= 52`, `subheadline >= 28`, `cta >= 26`, `body >= 24`, `kicker >= 22`, `legal >= 18` |
| `D3.3` | Jerarquía modular clara | 4 | ALTA | `headline / subheadline >= 1.45` (si existe subheadline), `headline > cta` y $\le 3$ niveles de tamaño no-legal |
| `D3.4` | Micro-tipografía (leading y tracking) | 3 | MEDIA | `headline` leading entre `0.95` y `1.25`; `subheadline/body` leading entre `1.20` y `1.55`; todo bloque `uppercase` con `letterSpacing >= 0.03em` |
| `D3.5` | Contraste WCAG 2.1 medido sobre píxeles reales | 5 | CRITICA | Muestreo real de píxeles en `png` detrás de cada texto: $\ge 4.5:1$ for texto normal (`< 36px` o `< 28px` bold) y $\ge 3.0:1$ para texto grande (`>= 36px` o `>= 28px` bold) |

### D4. Minimalismo, Espacio Negativo y Anti-Saturación (20 pts)

| ID | Verificación | Pts | Severidad | Fórmula / Umbral Determinista |
|---|---|---|---|---|
| `D4.1` | Cobertura máxima de área textual | 5 | CRITICA | Área de la unión de bounding boxes de texto $\le \text{perfil.maxTextCoveragePct}\%$ del área total del lienzo |
| `D4.2` | Presupuesto estricto de palabras | 4 | CRITICA | Palabras totales visibles (excl. logo) $\le \text{perfil.maxWords}$ y palabras del `headline` $\le \text{perfil.maxHeadlineWords}$ |
| `D4.3` | Límite de elementos activos y badges | 4 | ALTA | Elementos activos (`headline`, `subheadline`, `body`, `cta`, `badge`, `kicker`) $\le \text{perfil.maxElements}$ y `badges` $\le \text{perfil.maxBadges}$ |
| `D4.4` | Ratio mínimo de espacio negativo (píxeles) | 4 | ALTA | Porcentaje de celdas con baja varianza y pocos bordes (`negativeSpacePct`) $\ge \text{perfil.minNegativeSpacePct}$ |
| `D4.5` | Densidad máxima de bordes Sobel (ruido visual) | 3 | ALTA | Porcentaje de píxeles con gradiente Sobel $> 45$ (`edgeDensityPct`) $\le \text{perfil.maxEdgeDensityPct}$ |

### D5. Composición Gestalt, Cero Colisiones y Limpieza (20 pts)

| ID | Verificación | Pts | Severidad | Fórmula / Umbral Determinista |
|---|---|---|---|---|
| `D5.1` | Cero colisiones entre elementos críticos | 5 | CRITICA | Área de intersección por pares entre todo elemento crítico $= 0\text{ px}^2$ |
| `D5.2` | Proximidad Gestalt (separación mínima) | 4 | ALTA | Distancia mínima entre elementos críticos no anidados $\ge 12\text{ px}$ |
| `D5.3` | Consistencia de alineación narrativa | 4 | ALTA | Los bloques narrativos (`headline`, `subheadline`, `kicker`, `body`) usan un eje coherente (no mezclan `left`, `center` y `right` caóticamente) |
| `D5.4` | Punto focal único | 4 | ALTA | Exactamente `1` `headline`, máximo `1` `cta`, y al menos `1` elemento visual principal (`hero`) |
| `D5.5` | Higiene de composición tipográfica | 3 | MEDIA | Cero `text-align: justify`, cero bordes gruesos (`webkitTextStrokeWidth <= 1px`), rotación $\le 3^\circ$, máx. `42` caracteres por línea en `headline`/`subheadline` |

---

## Modo B: Auditoría de Imagen Plana (Solo PNG, sin Telemetría DOM)

Cuando se audita una imagen generada externamente (sin `--telemetry`), `auditar_pieza.mjs` redistribuye los **100 puntos** en métricas puras de píxel:

| ID | Verificación | Pts | Severidad | Criterio |
|---|---|---|---|---|
| `B1.1` | Resolución y relación de aspecto exactas | 15 | CRITICA | `width === fmt.width && height === fmt.height` |
| `B1.2` | Peso de archivo dentro del límite Meta | 5 | MEDIA | `bytes <= maxFileSizeMB * 1024 * 1024` |
| `B1.3` | Calma en zonas prohibidas de UI (Safe Zones) | 15 | CRITICA | Densidad de bordes Sobel dentro de márgenes prohibidos $\le \text{perfil.maxEdgeDensityPct} \times 0.85$ (sin texto ni detalles críticos en UI overlays) |
| `B2.1` | Adherencia cromática CIELAB al Brand Kit | 15 | CRITICA | Colores dominantes cuantizados coinciden con `brand_kit.palette.allowedHexList` ($\Delta E_{76} \le 18$) |
| `B2.2` | Contención cromática 60-30-10 | 10 | ALTA | Píxeles de alta saturación $\le \text{perfil.maxAccentPct}$ |
| `B4.4` | Ratio mínimo de espacio negativo | 15 | ALTA | `negativeSpacePct >= perfil.minNegativeSpacePct` |
| `B4.5` | Densidad máxima de bordes Sobel (anti-saturación) | 15 | ALTA | `edgeDensityPct <= perfil.maxEdgeDensityPct` |
| `B5.1` | Rango dinámico y contraste global suficiente | 10 | ALTA | Diferencia entre percentil 98 y percentil 2 de luminancia $\ge 0.28$ (evita piezas lavadas o ilegibles) |
