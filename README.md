# `publicidad-redes-skill` (v2.1)

**Skill de dirección de arte, línea gráfica multi-escenario y auditoría determinista 100/100 (Poka-Yoke) para piezas estáticas de redes sociales** (Reels, TikTok, WhatsApp Status, Instagram/Facebook Stories y Feed) en **cualquier industria o tipo de campaña**.

Una pieza publicitaria para redes **no es una página web ni un folleto impreso**. Cada imagen atraviesa un bucle cerrado automatizado sobre píxeles reales + telemetría DOM hasta certificar **`100 / 100` puntos y `0` fallos críticos**.

---

## Capacidades v2.1 (Auditoría Integral Multi-Escenario)

1. **8 Arquetipos Publicitarios y Roles Especializados (`--arquetipo`, `offer`, `meta`, `legal`):**
   - Cubre `nuevo_producto`, `nuevo_servicio`, `lanzamiento_evento`, `descuento_oferta`, `holiday_temporada`, `descuento_temporada`, `ubicacion_local` y `story_organico` ([references/ARQUETIPOS_PUBLICITARIOS.md](references/ARQUETIPOS_PUBLICITARIOS.md)).
   - Añade `[data-role="offer"]` (cifra arquitectónica de beneficio con `tabular-nums`), `[data-role="meta"]` (dirección/horario/fecha ordenada) y separa el micro-aviso `[data-role="legal"]` (`<= 12` palabras, `<= 3.5%` del área) del presupuesto editorial del titular.
2. **Cápsulas Estacionales Controladas (`--temporada`, "Outfit Change"):**
   - Genera tokens oscuros y claros verificados por WCAG 2.1 para `navidad_invierno`, `black_friday`, `san_valentin`, `verano_calido` y `aniversario_gala` sin alterar el logotipo ni usar colores neón fuera de línea.
3. **Buen Gusto y Anti-Clichés Deterministas (`D2.3`–`D2.4`, `D3.5`, `D5.3`–`D5.5`):**
   - **Logo:** Anclado en cuarto superior con peso óptico acotado (`8–25%` ancho, `<= 10%` alto, `<= 3.5%` área); prohibido abajo en `9:16`; firma inferior opcional solo en Feed (`bottom-signoff`) y omisión orgánica solo en Stories/WhatsApp (`data-no-logo`).
   - **Cero botones web falsos ni estética de cupón barato:** Bloquea cajas/píldoras tipo botón en `estandar_universal` y `minimalista_premium`, bordes `dashed`/`dotted`, sellos rotados `> 3°`, listas PowerPoint (`> 2` viñetas) y spam (`!!`, `??`, `$$$`, `%%`).
   - **Alineación y contraste blindados:** Verifica deriva geométrica (`<= 28px`) del eje narrativo y protege `D3.5` contra texto invisible sobre fondo idéntico.
4. **9 Formatos + Zonas UI TikTok/Reels/WhatsApp + Soporte `.jpg` / `.webp`:**
   - Incluye `universal_9x16`, `tiktok_9x16`, `whatsapp_status`, `ig_fb_reel`, `ig_fb_story`, `ig_feed_4x5`, `ig_grid_3x4`, `ig_fb_square` y `fb_feed_landscape` (`0` dependencias `npm`: Node.js + Chrome/Edge CDP).

---

## Arquitectura del Repositorio

```text
publicidad-redes-skill/
├── SKILL.md                                   # Protocolo operativo v2.1
├── README.md                                  # Documentación principal
├── LICENSE                                    # Licencia MIT
├── scripts/
│   ├── extraer_linea_grafica.mjs              # Brand Kit + 60-30-10 + --temporada + WCAG (PNG/SVG/JPG/WebP)
│   ├── renderizar_pieza.mjs                   # Render HTML -> PNG CDP + telemetría DOM + --debug-safezone
│   ├── auditar_pieza.mjs                      # Auditor Poka-Yoke v2.1 (25 checks Modo A / 8 checks Modo B)
│   └── lib/
│       ├── color_utils.mjs                    # CIELAB ΔE76, HSV/HSL y contraste WCAG 2.1
│       ├── png_analyzer.mjs                   # PNG zlib + Sobel + espacio negativo + zonas UI + halo WCAG
│       └── rasterize_image.mjs                # Conversor nativo JPG/JPEG/WebP -> PNG sin npm
├── references/
│   ├── ARQUETIPOS_PUBLICITARIOS.md            # Playbook de 8 escenarios (descuentos, holidays, ubicación, servicios)
│   ├── INVESTIGACION_DISENO_GRAFICO.md        # Fundamentos de dirección de arte y márgenes multi-plataforma
│   ├── MATRIZ_AUDITORIA_100PTS.md             # Rúbrica exacta v2.1 de los 100 puntos
│   └── PERFILES_SECTOR_Y_FORMATOS.json        # 9 formatos, forbiddenRects, 5 temporadas, 8 arquetipos y 3 perfiles
├── plantillas/
│   ├── brand_kit.ejemplo.json                 # Brand Kit v2.1 base
│   ├── pieza_reel_9x16.html                   # Plantilla vertical universal 9:16
│   ├── pieza_promo_temporada_9x16.html        # Plantilla vertical 9:16 para descuentos y temporada
│   ├── pieza_story_whatsapp_9x16.html         # Plantilla Story / WhatsApp Status orgánico
│   ├── pieza_feed_4x5.html                    # Plantilla Feed 4:5 modo oscuro
│   ├── pieza_feed_4x5_light.html              # Plantilla Feed 4:5 luminoso
│   └── pieza_lanzamiento_ubicacion_4x5.html   # Plantilla Feed 4:5 ubicación / lanzamiento fechado
└── ejemplos/
    ├── ejemplo_automotriz/                    # Caso minimalista_premium + pieza saturada negativa
    ├── ejemplo_universal/                     # Caso estandar_universal luminoso (café de especialidad)
    └── escenarios/                            # Holiday descuento 9:16, ubicación 4:5 (bottom-signoff) y servicio B2B 4:5
```

---

## Uso Rápido (Ejemplo Holiday + Descuento de Temporada 9:16)

```powershell
# 1. Extraer línea gráfica desde el logo aplicando cápsula editorial de Navidad
node scripts/extraer_linea_grafica.mjs `
  --logo ejemplos/ejemplo_automotriz/logo_compania_a.svg `
  --empresa "Aura Motors" `
  --perfil minimalista_premium `
  --temporada navidad_invierno `
  --out ejemplos/escenarios/brand_kit_navidad.json

# 2. Renderizar HTML -> PNG + telemetría + mapa de zona segura y columna UI TikTok/Reels
node scripts/renderizar_pieza.mjs `
  --html ejemplos/escenarios/pieza_holiday_descuento_9x16.html `
  --formato universal_9x16 `
  --out ejemplos/escenarios/pieza_holiday_descuento_9x16.png `
  --telemetry ejemplos/escenarios/telemetria_holiday_descuento.json `
  --debug-safezone ejemplos/escenarios/pieza_holiday_debug_safezone.png

# 3. Auditar validando arquetipo descuento_temporada (exit 0 solo con 100/100 y 0 críticos)
node scripts/auditar_pieza.mjs `
  --image ejemplos/escenarios/pieza_holiday_descuento_9x16.png `
  --telemetry ejemplos/escenarios/telemetria_holiday_descuento.json `
  --formato universal_9x16 `
  --brand ejemplos/escenarios/brand_kit_navidad.json `
  --perfil minimalista_premium `
  --arquetipo descuento_temporada
```

---

## Licencia

Distribuido bajo licencia **MIT** ([LICENSE](LICENSE)).