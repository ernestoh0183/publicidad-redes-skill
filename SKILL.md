---
name: publicidad-redes-skill
description: Use this skill when deriving a complete brand graphic line (color palette, 60-30-10 roles, WCAG pairs, typography scale) from any company logo, designing minimalist high-converting advertising or organic images for Reels, TikTok, WhatsApp Status, Instagram/Facebook Stories and Feed posts across any business or industry, or running the deterministic 100/100 Poka-Yoke art-direction and design audit loop until zero errors remain.
---

# Publicidad Redes Skill — Línea Gráfica, Buen Gusto Editorial y Auditoría Poka-Yoke 100/100 (v2.1)

Esta skill convierte cualquier logotipo (`.svg`, `.png`, `.jpg`, `.jpeg`, `.webp`) + escenario publicitario (producto nuevo, servicio intangible, lanzamiento con fecha, descuento, campaña *holiday* o estacional, descuento de temporada, ubicación física o historia orgánica) en una **línea gráfica formal** y en **piezas estáticas para redes sociales** certificadas mediante un **bucle determinista Poka-Yoke hasta alcanzar `100 / 100` puntos y `0` fallos críticos**.

> [!IMPORTANT]
> **Principio rector:** Una publicación para redes sociales **NO es una página web** ni un volante saturado. El buen gusto exige jerarquía clara, contención cromática 60-30-10, logo anclado con criterio (casi siempre arriba; nunca abajo en `9:16`), cero botones web falsos, cero listas PowerPoint de viñetas, cero cupones rotados/discontinuos y respeto estricto de márgenes y columnas de iconos.

---

## Flujo de Trabajo Obligatorio (4 Fases en Bucle Cerrado)

### Fase 1: Clasificar Escenario, Perfil y Formato
1. Si necesitas validar el criterio por tipo de campaña o parámetros exactos, lee:
   - [references/ARQUETIPOS_PUBLICITARIOS.md](references/ARQUETIPOS_PUBLICITARIOS.md) *(playbook de 8 escenarios)*
   - [references/INVESTIGACION_DISENO_GRAFICO.md](references/INVESTIGACION_DISENO_GRAFICO.md)
   - [references/MATRIZ_AUDITORIA_100PTS.md](references/MATRIZ_AUDITORIA_100PTS.md)
   - [references/PERFILES_SECTOR_Y_FORMATOS.json](references/PERFILES_SECTOR_Y_FORMATOS.json)
2. Clasifica el **arquetipo (`--arquetipo`)** entre los 8 soportados:
   - `nuevo_producto` | `nuevo_servicio` | `lanzamiento_evento` (exige `[data-role="meta"]`) | `descuento_oferta` (exige `offer` o `badge`) | `holiday_temporada` | `descuento_temporada` (exige `offer` o `badge`) | `ubicacion_local` (exige `[data-role="meta"]`) | `story_organico`.
3. Selecciona el **perfil de intensidad (`--perfil`)**:
   - **`estandar_universal`** *(default)*: Servicios, B2B, salud, educación, gastronomía, ubicaciones, lanzamientos (`<= 18` palabras editoriales, `<= 15%` acento, `>= 30%` espacio negativo).
   - **`minimalista_premium`**: Marca pura, alta gama, automotriz, arquitectura, moda, *holidays* editoriales (`<= 14` palabras editoriales, `<= 12%` acento, `>= 35%` espacio negativo).
   - **`promo_comercial`**: Ofertas directas o estacionales de retail/e-commerce con cifra promocional y fecha (`<= 24` palabras editoriales, `<= 18%` acento, `>= 24%` espacio negativo).
4. Selecciona el **formato (`--formato`)**:
   - **Verticales `9:16` (`1080×1920`):**
     - **`universal_9x16`** *(recomendado multi-vertical)*: Safe `top: 270`, `bottom: 680`, `L/R: 90` + bloquea columna derecha (`x: 880..1080, y: 780..1920`). En composiciones centradas, usa `max-width: 660px` para librar la columna derecha.
     - **`ig_fb_reel`** *(alias `ig_reel_story`)*: `top: 269`, `bottom: 672`, `L/R: 65` + columna derecha (`x: 935..1080, y: 960..1920`).
     - **`tiktok_9x16`**: `top: 240`, `bottom: 660`, `L: 90, R: 120` + columna derecha (`x: 880..1080, y: 780..1920`).
     - **`whatsapp_status`**: `top: 230`, `bottom: 380`, `L/R: 72` (permite `data-no-logo="true"`).
     - **`ig_fb_story`** *(alias `ig_story_organico`)*: `top: 250`, `bottom: 384`, `L/R: 65` (permite `data-no-logo="true"`).
   - **Feed / Grilla:**
     - **`ig_feed_4x5`** (`1080×1350`, protege `±34px` de grilla `3:4`, permite `data-logo-position="bottom-signoff"`).
     - **`ig_grid_3x4`** (`1080×1440`), **`ig_fb_square`** (`1080×1080`, protege `±135px`), **`fb_feed_landscape`** (`1200×628`). Todos permiten `bottom-signoff`.

---

### Fase 2: Extraer Línea Gráfica (y Cápsula Estacional si aplica)
1. Ejecuta `extraer_linea_grafica.mjs` desde el logotipo (`.svg`, `.png`, `.jpg`, `.jpeg`, `.webp`). En campañas de temporada/holidays, añade `--temporada <id>` (`navidad_invierno`, `black_friday`, `san_valentin`, `verano_calido`, `aniversario_gala`) para no romper la identidad ni usar colores neón ajenos a la marca:
   ```powershell
   node "<ruta_skill>\scripts\extraer_linea_grafica.mjs" `
     --logo "<ruta_al_logo>" `
     --empresa "<Nombre de la Empresa>" `
     --perfil estandar_universal `
     --temporada navidad_invierno `
     --out "<ruta_trabajo>\brand_kit.json"
   ```

---

### Fase 3: Componer con Roles Especializados y Renderizar
Parte de la plantilla en `plantillas/` que mejor corresponda al escenario:
- `plantillas/pieza_reel_9x16.html` — Vertical universal `9:16` editorial (producto, marca, servicio).
- `plantillas/pieza_promo_temporada_9x16.html` — Vertical universal `9:16` simétrico para descuentos y *holidays* (`offer` + `legal`).
- `plantillas/pieza_story_whatsapp_9x16.html` — Story / WhatsApp Status orgánico `9:16` (`data-no-logo="true"`).
- `plantillas/pieza_feed_4x5.html` — Feed `4:5` oscuro editorial.
- `plantillas/pieza_feed_4x5_light.html` — Feed `4:5` luminoso corporativo.
- `plantillas/pieza_lanzamiento_ubicacion_4x5.html` — Feed `4:5` para ubicaciones, horarios y lanzamientos fechados (`meta` + `closing`).

**Roles y reglas de buen gusto obligatorias:**
1. **Logo (`D2.3`, `D2.4`):** Anclado en cuarto superior (`ancho 8%–25%`, `alto <= 10%`, `área <= 3.5%`), salvo `data-logo-position="bottom-signoff"` **solo en Feed** (`4:5`, `3:4`, `1:1`, `1.91:1`) o `data-no-logo="true"` **solo en Stories/WhatsApp orgánicos** (coloca estos atributos sobre `.canvas` o `<body>`).
2. **Descuentos y Promos (`D5.4`, `D5.5`):** Pon la cifra arquitectónica en `[data-role="offer"]` con `font-variant-numeric: tabular-nums` y la vigencia corta en `[data-role="legal"]` (`<= 12` palabras, `<= 3.5%` del área). Prohibidos bordes discontinuos de cupón (`dashed`), stickers rotados `> 3°` y `!!`/`$$$`/`%%`.
3. **Servicios, Ubicaciones y Eventos (`D5.3`, `D5.5`):** Usa `[data-role="meta"]` (`>= 22px`, `<= 54` chars/línea) para dirección/horario/fecha. **Nunca uses listas de > 2 viñetas** (`•`, `✓`, `✔`) dentro de la gráfica.
4. **Cero botones web falsos en imágenes estáticas (`D5.4`):** Usa piezas puras o cierre tipográfico (`data-role="closing"`) alineado al eje del titular (`<= 28px` de deriva geométrica).
5. **Márgenes vs. Sangrado (`D1.2`, `D1.3`):** Críticos en `usableBox` y fuera de `forbiddenRects`; capas `hero`/`bg` a sangre (`<= 1px`) o enmarcadas (`>= 36px`).

Renderiza con:
```powershell
node "<ruta_skill>\scripts\renderizar_pieza.mjs" `
  --html "<ruta_trabajo>\pieza.html" `
  --formato universal_9x16 `
  --out "<ruta_trabajo>\pieza.png" `
  --telemetry "<ruta_trabajo>\telemetria.json" `
  --debug-safezone "<ruta_trabajo>\pieza_debug_safezone.png"
```

---

### Fase 4: Auditoría Poka-Yoke en Bucle Cerrado hasta 100 / 100
1. Ejecuta `auditar_pieza.mjs` pasando `--arquetipo` si corresponde:
   ```powershell
   node "<ruta_skill>\scripts\auditar_pieza.mjs" `
     --image "<ruta_trabajo>\pieza.png" `
     --telemetry "<ruta_trabajo>\telemetria.json" `
     --formato universal_9x16 `
     --brand "<ruta_trabajo>\brand_kit.json" `
     --perfil estandar_universal `
     --arquetipo descuento_temporada `
     --json "<ruta_trabajo>\auditoria.json"
   ```
   *(Omite `--telemetry` para auditar PNG/JPG/WebP externos en Modo B).*
2. Si código de salida != `0` (`< 100/100` o `fallos_criticos > 0`), corrige cada observación de `observaciones_para_corregir`, re-renderiza y re-audita hasta obtener **`100 / 100` (`exit 0`)**.
3. Haz **siempre** inspección visual final con `read_file` sobre la imagen (y su `--debug-safezone` en `9:16`) antes de entregar.