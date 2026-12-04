---
name: publicidad-redes-skill
description: >-
  Use this skill when deriving a complete brand graphic line (color palette, 60-30-10 roles, WCAG pairs, typography scale) from any company logo, designing minimalist high-converting advertising images for Instagram/Facebook Reels, Stories, and Feed posts across any business or industry, or running the deterministic 100/100 Poka-Yoke design audit loop until zero errors remain.
---

# Skill: Diseño Gráfico Publicitario Universal para Redes Sociales y Auditoría Determinista (100/100)

Esta skill aplica los principios universales del diseño gráfico publicitario para **cualquier giro de negocio** (servicios, salud, gastronomía, educación, tecnología, bienes raíces, comercio, automotriz, marca personal) en **Instagram y Facebook** (Reels/Stories `9:16`, Feed `4:5`, Grilla `3:4`, Cuadrado `1:1` y Landscape `1.91:1`), derivando la línea gráfica desde el logotipo de la marca y exigiendo certificación **100/100 con 0 fallos críticos** mediante un bucle **Poka-Yoke** determinista.

---

## 1. Principios Universales No Negociables

1. **Línea Gráfica Derivada del Logotipo:** Nunca elegir colores o fuentes arbitrarios. Ejecutar `extraer_linea_grafica.mjs` sobre el logotipo para generar `brand_kit.json` con paleta 60-30-10, neutros con subtono armónico, modo claro/oscuro recomendado automáticamente y pares WCAG 2.1 ($\ge 4.5:1$).
2. **Filosofía "Menos es Más" (Anti-Saturación):** Las buenas prácticas de legibilidad, jerarquía y espacio negativo aplican a todo negocio. Por defecto se aplica `estandar_universal` (máx. **18 palabras**, máx. **6 palabras en titular**, máx. **18% cobertura textual**, mín. **30% espacio negativo**, densidad de bordes Sobel $\le 22\%$, máx. **1 badge**).
3. **Zonas Seguras Exactas de Plataforma:** Todo elemento crítico (`headline`, `subheadline`, `body`, `cta`, `logo`, `badge`, `kicker`, `legal`) debe permanecer dentro de la caja útil libre de overlays de Meta UI (`269px` superior, `672px` inferior, `65px` laterales en `ig_reel_story`).
4. **Cero Dependencias Externas:** Todos los scripts corren nativamente en **Node.js 24+** (`fetch`, `WebSocket`, `node:zlib` y Chrome/Edge headless vía CDP).
5. **Certificación Estricta 100/100:** Ninguna pieza se entrega si `auditar_pieza.mjs` no devuelve **`100 / 100`** y **código de salida `0`**.

---

## 2. Bucle de Trabajo Poka-Yoke (Hasta 100/100)

```
┌─────────────────────────────────────────────────────────────┐
│  1. Extraer Línea Gráfica: extraer_linea_grafica.mjs        │
│     (Logo .svg/.png + Perfil ──▶ brand_kit.json)            │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│  2. Componer Pieza HTML/CSS/SVG (plantillas/ + data-role)   │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│  3. Renderizar PNG + Telemetría: renderizar_pieza.mjs       │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│  4. Auditar Deterministamente: auditar_pieza.mjs            │
└─────────────────────────────────────────────────────────────┘
                              │
                ¿Puntaje === 100 y 0 Críticos?
                    /                    \
                 [NO]                    [SÍ] (exit 0)
                  /                        \
                 ▼                          ▼
┌──────────────────────────────┐  ┌───────────────────────────┐
│ 5. Leer observaciones_para_  │  │ 6. Pieza Certificada      │
│    corregir[], ajustar pieza │  │    100/100 Lista          │
│    y volver al Paso 3        │  └───────────────────────────┘
└──────────────────────────────┘
```

---

## 3. Protocolo de Ejecución Paso a Paso

### Paso 1: Generar el `brand_kit.json` desde el Logotipo
```bash
node "<skill_dir>/scripts/extraer_linea_grafica.mjs" \
  --logo ./logo.svg \
  --empresa "Nombre de Empresa" \
  --out ./brand_kit.json
```
*(El perfil por defecto es `estandar_universal` y el modo `dark`/`light` se deduce de la luminancia del logo; puedes ajustar con `--perfil` o `--modo`)*

Perfiles universales de intensidad comunicativa en [PERFILES_SECTOR_Y_FORMATOS.json](./references/PERFILES_SECTOR_Y_FORMATOS.json):
- `estandar_universal` *(Default)*: cualquier negocio (servicios, salud, educación, gastronomía, B2B, tecnología, comercio).
- `minimalista_premium`: campañas de imagen, lujo, automotriz, arquitectura, moda o bienes raíces de alto valor.
- `promo_comercial`: ofertas puntuales, e-commerce o eventos con precio/descuento manteniendo orden visual.

### Paso 2: Maquetar la Pieza con Atributos `data-role`
Partir de la plantilla adecuada según formato y modo (`dark` o `light` indicado en `brand_kit.json`):
- [pieza_reel_9x16.html](./plantillas/pieza_reel_9x16.html) (Reels / Stories `1080×1920`)
- [pieza_feed_4x5.html](./plantillas/pieza_feed_4x5.html) (Feed Vertical `1080×1350`, modo oscuro)
- [pieza_feed_4x5_light.html](./plantillas/pieza_feed_4x5_light.html) (Feed Vertical `1080×1350`, modo claro)

Aplicar los tokens de `brand_kit.json` (`roles_60_30_10`, `typography`, `wcag_verified_pairs`) y marcar cada elemento con su `data-role` (`logo`, `kicker`, `headline`, `subheadline`, `body`, `cta`, `badge`, `legal`, `hero`, `scrim`).

### Paso 3: Renderizar PNG Exacto y Telemetría DOM
```bash
node "<skill_dir>/scripts/renderizar_pieza.mjs" \
  --html ./pieza.html \
  --formato ig_reel_story \
  --out ./pieza.png \
  --telemetry ./pieza.telemetry.json \
  --debug-safezone ./pieza_debug_safezone.png
```
Formatos disponibles: `ig_reel_story` (`1080×1920`), `ig_story_organico` (`1080×1920`), `ig_feed_4x5` (`1080×1350`), `ig_grid_3x4` (`1080×1440`), `ig_fb_square` (`1080×1080`), `fb_feed_landscape` (`1200×628`).

### Paso 4: Ejecutar la Auditoría Determinista (Modo A o Modo B)
- **Modo A (HTML/SVG renderizado con telemetría DOM — 25 checks / 100 pts):**
```bash
node "<skill_dir>/scripts/auditar_pieza.mjs" \
  --image ./pieza.png \
  --telemetry ./pieza.telemetry.json \
  --formato ig_reel_story \
  --brand ./brand_kit.json \
  --json ./auditoria.json
```
*(Si no se especifica `--perfil`, el auditor usa automáticamente el perfil guardado en `brand_kit.json` o `estandar_universal`)*

- **Modo B (Imagen plana generada externamente sin `--telemetry` — 8 checks de píxel / 100 pts):**
```bash
node "<skill_dir>/scripts/auditar_pieza.mjs" \
  --image ./imagen_externa.png \
  --formato ig_reel_story \
  --brand ./brand_kit.json
```

### Paso 5: Corregir en Bucle hasta `100 / 100`
Si el comando termina con código `2`, leer `observaciones_para_corregir[]`, aplicar exactamente cada `accion_correctiva`, volver a ejecutar el **Paso 3** y el **Paso 4**, y detenerse **únicamente** cuando `puntaje_total === 100` y `fallos_criticos === 0`.

Finalmente, inspeccionar visualmente el PNG resultante con `read_file` para confirmar estética y nitidez.

---

## 4. Documentación de Referencia

- [Investigación Profunda de Diseño Gráfico y Redes](./references/INVESTIGACION_DISENO_GRAFICO.md)
- [Matriz de Auditoría de 100 Puntos](./references/MATRIZ_AUDITORIA_100PTS.md)
- [Perfiles de Intensidad y Formatos](./references/PERFILES_SECTOR_Y_FORMATOS.json)
