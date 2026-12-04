# `publicidad-redes-skill`

**Sistema universal de línea gráfica, diseño publicitario minimalista y auditoría determinista Poka-Yoke (`100 / 100`) para Instagram y Facebook.**

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)
[![Node.js 24+](https://img.shields.io/badge/Node.js-24%2B-339933.svg)](https://nodejs.org/)
[![Zero Dependencies](https://img.shields.io/badge/Dependencies-Zero-brightgreen.svg)](#requisitos)
[![Audit Standard](https://img.shields.io/badge/Poka--Yoke-100%2F100-gold.svg)](#los-25-puntos-que-audita)

---

## ¿Qué es y para qué sirve?

`publicidad-redes-skill` es una **skill abierta para agentes de IA (Antigravity)** y una **suite CLI sin dependencias externas** que resuelve un problema clásico al crear publicidad con IA o plantillas rápidas: la generación de anuncios saturados, fuera de marca, ilegibles en móvil o tapados por la interfaz de Instagram y Facebook.

Sirve para **cualquier tipo de negocio o giro comercial** (servicios profesionales, salud, gastronomía, educación, tecnología, bienes raíces, comercio, marca personal o automotriz), aplicando principios universales de diseño gráfico:

1. **Deriva automáticamente la línea gráfica desde el logotipo** de la empresa (paleta 60-30-10, neutros con subtono armónico, detección automática de modo claro/oscuro y pares de contraste WCAG 2.1 $\ge 4.5:1$).
2. **Aplica la filosofía *"Menos es Más"*** (regla de un solo mensaje, ventana de lectura móvil de 1.7 segundos, espacio negativo amplio, máximo 2 tipografías).
3. **Renderiza en resolución exacta de plataforma** protegiendo las **Zonas Seguras reales** de Meta (Reels, Stories, Feed `4:5`, Grilla `3:4`, Cuadrado `1:1` y Facebook `1.91:1`).
4. **Audita cada pieza en bucle cerrado** hasta alcanzar exactamente **`100 / 100` puntos y `0` fallos críticos**: si falta algo, el auditor devuelve observaciones matemáticas precisas para que el agente o diseñador corrija y re-audite.

---

## Galería Comparativa: Mala Práctica vs. Piezas Certificadas `100 / 100`

| ❌ Mala Práctica Saturada (`32 / 100` · 9 críticos) | ✅ Minimalista Oscuro Reel `9:16` (`100 / 100`) | 🛡️ Zonas Seguras Meta `9:16` | ✅ Universal Claro Feed `4:5` (`100 / 100`) |
| :---: | :---: | :---: | :---: |
| <img src="./ejemplos/ejemplo_automotriz/pieza_mala_saturada.png" width="210" alt="Ejemplo mala práctica 32/100" /> | <img src="./ejemplos/ejemplo_automotriz/pieza_reel_automotriz.png" width="210" alt="Ejemplo Reel certificado 100/100" /> | <img src="./ejemplos/ejemplo_automotriz/pieza_reel_debug_safezone.png" width="210" alt="Overlay de zonas seguras Meta" /> | <img src="./ejemplos/ejemplo_universal/pieza_feed_light.png" width="210" alt="Ejemplo modo claro universal 100/100" /> |
| 63 palabras, 4 fuentes, 3 badges, colores fuera de marca, colisiones e invasión de UI. | 14 palabras, paleta 60-30-10 derivada del logo, `82.37%` espacio negativo, WCAG $\ge 4.5:1$. | Muestra las franjas prohibidas por Meta (`269px` sup / `672px` inf / `65px` lados). | Modo claro auto-detectado desde el logo, `74.06%` espacio negativo, grilla `3:4` segura. |

---

## Cómo Funciona el Bucle de Trabajo y Auditoría (Poka-Yoke `100 / 100`)

El sistema opera como un circuito cerrado **Poka-Yoke** (a prueba de errores). Ninguna pieza se considera terminada si `auditar_pieza.mjs` no responde con **`100 / 100`** y **código de salida `0`**:

```text
  [Logotipo de la Empresa (.svg / .png)]
                    │
                    ▼
  1. extraer_linea_grafica.mjs
     Extrae colores dominantes, calcula armonía, neutros con subtono,
     regla 60-30-10, modo claro/oscuro óptimo y pares WCAG >= 4.5:1
                    │
                    ▼
          [ brand_kit.json ]
                    │
                    ▼
  2. Componer / Corregir Pieza (HTML + CSS + SVG + Foto de producto)
     Usando atributos semánticos data-role="logo|kicker|headline|subheadline|cta|hero|scrim"
                    │
                    ▼
  3. renderizar_pieza.mjs (Chrome/Edge Headless vía CDP nativo)
     Exporta PNG a resolución exacta + telemetría DOM + overlay SafeZone opcional
                    │
                    ▼
  4. auditar_pieza.mjs (25 checks deterministas en 5 dimensiones)
                    │
         ¿Puntaje === 100 Y 0 Fallos Críticos?
               /                        \
            [NO] (exit 2)              [SÍ] (exit 0)
             /                            \
            ▼                              ▼
  5. Leer observaciones_para_corregir[]  6. Pieza Certificada 100/100
     Aplicar accion_correctiva exacta       Lista para publicar en IG / FB
     y regresar al Paso 2
```

---

## Los 25 Puntos que Audita

La rúbrica completa se documenta en [references/MATRIZ_AUDITORIA_100PTS.md](./references/MATRIZ_AUDITORIA_100PTS.md).

### Modo A: Auditoría Completa (`PNG + Telemetría DOM`, 100 pts)

| Dimensión (20 pts c/u) | Puntos Auditados (IDs y Criterios) |
|---|---|
| **D1. Dimensiones, Zonas Seguras y Recortes** | `D1.1` Resolución exacta del formato (5 pts, **CRÍTICA**) · `D1.2` Cero invasión de márgenes prohibidos de UI (6 pts, **CRÍTICA**) · `D1.3` Cero desbordamiento/recorte de lienzo (4 pts, **CRÍTICA**) · `D1.4` Seguridad ante recorte `3:4` de grilla IG (3 pts) · `D1.5` Peso $\le 8\text{ MB}$ y cero `<img>` pixelada $> 1.5\times$ (2 pts). |
| **D2. Línea Gráfica y Regla 60-30-10** | `D2.1` Adherencia CIELAB $\Delta E_{76} \le 12$ contra `brand_kit.json` (5 pts, **CRÍTICA**) · `D2.2` Contención de píxeles muy saturados (4 pts) · `D2.3` Presencia, escala `8%–26%` y distorsión $\le 2\%$ del logo (4 pts, **CRÍTICA**) · `D2.4` Área de respeto del logo $\ge 0.25 \times h_{\text{logo}}$ (4 pts) · `D2.5` Contraste real del logo $\ge 2.5:1$ sobre su fondo (3 pts). |
| **D3. Tipografía, Jerarquía y WCAG Real** | `D3.1` Máximo 2 familias tipográficas (4 pts, **CRÍTICA**) · `D3.2` Tamaños mínimos móviles (`headline >= 52px`, `sub >= 28px`, `cta >= 26px`, `body >= 24px`) (4 pts, **CRÍTICA**) · `D3.3` Jerarquía modular $\ge 1.45\times$ y máx. 3 niveles (4 pts) · `D3.4` Micro-tipografía (*leading* y *tracking* en mayúsculas) (3 pts) · `D3.5` **Contraste WCAG 2.1 medido sobre los píxeles reales del PNG** ($\ge 4.5:1$ normal / $\ge 3.0:1$ grande) (5 pts, **CRÍTICA**). |
| **D4. Minimalismo y Anti-Saturación** | `D4.1` Cobertura máxima del área textual (5 pts, **CRÍTICA**) · `D4.2` Presupuesto estricto de palabras totales y en titular (4 pts, **CRÍTICA**) · `D4.3` Límite de elementos activos y badges (4 pts) · `D4.4` Ratio mínimo de espacio negativo medido por cuadrícula (4 pts) · `D4.5` Densidad máxima de bordes Sobel $3\times 3$ para detectar ruido visual (3 pts). |
| **D5. Composición Gestalt y Limpieza** | `D5.1` Cero colisiones entre elementos críticos (5 pts, **CRÍTICA**) · `D5.2` Separación Gestalt mínima $\ge 12\text{ px}$ (4 pts) · `D5.3` Consistencia de alineación narrativa (4 pts) · `D5.4` Punto focal único (`1` headline, $\le 1$ cta, $\ge 1$ hero) (4 pts) · `D5.5` Cero `justify`, cero `text-stroke > 1px`, cero texto rotado $> 3^\circ$ y $\le 42$ chars/línea (3 pts). |

### Modo B: Auditoría de Imagen Plana (`Solo PNG`, 100 pts)
Si deseas auditar una imagen externa o generada por otro modelo sin HTML/telemetría, omite `--telemetry`: el auditor evalúa **8 métricas puras de píxel** (resolución exacta, peso, calma Sobel dentro de zonas prohibidas de UI, adherencia CIELAB al `brand_kit.json`, contención de saturación, espacio negativo, densidad Sobel global y rango dinámico $P_{98} - P_2$).

---

## Formatos Soportados y Perfiles Universales

### Formatos de Instagram y Facebook ([PERFILES_SECTOR_Y_FORMATOS.json](./references/PERFILES_SECTOR_Y_FORMATOS.json))

| ID de Formato | Uso | Resolución | Zona Segura (Top / Bottom / Lados) |
|---|---|---|---|
| `ig_reel_story` | Reels y Stories (Estándar unificado Meta Ads) | `1080 × 1920` (`9:16`) | `269 / 672 / 65 px` (Caja útil `950 × 979`) |
| `ig_story_organico` | Stories Orgánico | `1080 × 1920` (`9:16`) | `250 / 384 / 65 px` (Caja útil `950 × 1286`) |
| `ig_feed_4x5` | Feed Vertical Instagram / Facebook | `1080 × 1350` (`4:5`) | `80 / 80 / 80 px` + `34px` recorte grilla `3:4` |
| `ig_grid_3x4` | Grilla Nativa de Perfil Instagram | `1080 × 1440` (`3:4`) | `80 / 80 / 80 px` |
| `ig_fb_square` | Post Cuadrado Clásico | `1080 × 1080` (`1:1`) | `80 / 80 / 80 px` + `135px` recorte grilla `3:4` |
| `fb_feed_landscape` | Facebook Horizontal / Anuncio de enlace | `1200 × 628` (`1.91:1`) | `60 / 60 / 60 px` |

### 3 Perfiles Universales de Intensidad Comunicativa

| Perfil | Cuándo usarlo | Palabras Máx. | Cobertura Textual | Espacio Negativo Mín. | Sobel Máx. |
|---|---|---|---|---|---|
| `estandar_universal` *(Default)* | Todo negocio (servicios, salud, gastronomía, educación, B2B, tecnología, comercio) | `18` (`6` en titular) | `≤ 18%` | `≥ 30%` | `≤ 22%` |
| `minimalista_premium` | Imagen de marca, lujo, automotriz, arquitectura, moda, bienes raíces | `14` (`5` en titular) | `≤ 15%` | `≥ 35%` | `≤ 18%` |
| `promo_comercial` | Ofertas puntuales, e-commerce o eventos con precio/descuento sin saturar | `24` (`7` en titular) | `≤ 20%` | `≥ 24%` | `≤ 25%` |

*(Incluye `alias_sectores` retrocompatibles como `automotriz_lujo`, `tecnologia_saas`, `servicios_corporativos` y `retail_promo`.)*

---

## Estructura del Repositorio

```text
publicidad-redes-skill/
├── SKILL.md                               # Definición oficial de la skill para Antigravity
├── README.md                              # Documentación principal del proyecto
├── LICENSE                                # Licencia MIT
├── CONTRIBUTING.md                       # Guía de contribución y pruebas
├── .gitignore
├── scripts/
│   ├── extraer_linea_grafica.mjs          # Derivación de brand_kit.json desde logo (.svg / .png)
│   ├── renderizar_pieza.mjs               # Renderizado headless CDP + telemetría DOM + overlay SafeZone
│   ├── auditar_pieza.mjs                  # Motor determinista Poka-Yoke 100/100 (Modo A y Modo B)
│   └── lib/
│       └── png_analyzer.mjs               # Decodificador PNG puro (zlib), CIELAB, WCAG 2.1, Sobel y k-means
├── references/
│   ├── INVESTIGACION_DISENO_GRAFICO.md    # Investigación completa sobre diseño gráfico publicitario
│   ├── MATRIZ_AUDITORIA_100PTS.md         # Especificación matemática de los 25 checks
│   └── PERFILES_SECTOR_Y_FORMATOS.json    # Formatos IG/FB, zonas seguras y umbrales por perfil
├── plantillas/
│   ├── brand_kit.ejemplo.json             # Brand Kit de referencia
│   ├── pieza_reel_9x16.html               # Plantilla universal 9:16 (modo oscuro)
│   ├── pieza_feed_4x5.html                # Plantilla universal 4:5 (modo oscuro)
│   └── pieza_feed_4x5_light.html          # Plantilla universal 4:5 (modo claro)
└── ejemplos/
    ├── ejemplo_automotriz/                # Demo comparativo: pieza mala (32/100) vs Reel y Feed (100/100)
    └── ejemplo_universal/                 # Demo modo claro universal ("Verbena Café", 100/100)
```

---

## Requisitos

- **Node.js 24 o superior** (utiliza `fetch`, `WebSocket` y `node:zlib` nativos; cero paquetes `npm`).
- **Google Chrome** o **Microsoft Edge** instalado en el sistema (usado en modo headless para renderizado exacto).

---

## Instalación y Uso Rápido

### 1. Instalar como Skill global en Antigravity

Clona este repositorio directamente dentro de tu carpeta de skills:

**Windows (PowerShell):**
```powershell
git clone https://github.com/ernestoh0183/publicidad-redes-skill.git "$env:USERPROFILE\.gemini\config\skills\publicidad-redes-skill"
```

**macOS / Linux (Bash):**
```bash
git clone https://github.com/ernestoh0183/publicidad-redes-skill.git "$HOME/.gemini/config/skills/publicidad-redes-skill"
```

### 2. Uso por línea de comandos (CLI)

```bash
# Paso 1: Extraer línea gráfica desde el logotipo
node scripts/extraer_linea_grafica.mjs \
  --logo ejemplos/ejemplo_universal/logo_cafe_verbena.svg \
  --empresa "Verbena Café" \
  --out brand_kit.json

# Paso 2: Renderizar pieza HTML a PNG exacto + telemetría DOM + overlay SafeZone
node scripts/renderizar_pieza.mjs \
  --html ejemplos/ejemplo_universal/pieza_feed_light.html \
  --formato ig_feed_4x5 \
  --out salida.png \
  --telemetry salida.telemetry.json \
  --debug-safezone salida_safezone.png

# Paso 3: Auditar (Modo A completo). Sale con código 0 solo si alcanza 100/100
node scripts/auditar_pieza.mjs \
  --image salida.png \
  --telemetry salida.telemetry.json \
  --formato ig_feed_4x5 \
  --brand brand_kit.json \
  --json auditoria.json
```

---

## Documentación Técnica Completa

- [SKILL.md](./SKILL.md) — Protocolo de ejecución paso a paso para agentes de IA.
- [Investigación Profunda de Diseño Gráfico Publicitario](./references/INVESTIGACION_DISENO_GRAFICO.md) — Fundamentos de identidad visual, psicología de la percepción (1.7s, Gestalt, Ley de Hick), tipografía móvil y matemáticas de auditoría.
- [Matriz de Auditoría de 100 Puntos](./references/MATRIZ_AUDITORIA_100PTS.md) — Detalle de fórmulas, severidades y criterios de Modo A y Modo B.
- [Perfiles y Formatos JSON](./references/PERFILES_SECTOR_Y_FORMATOS.json) — Parámetros configurables en píxeles y umbrales.

---

## Licencia y Contribución

Este proyecto se distribuye bajo la **Licencia MIT** — consulta el archivo [LICENSE](./LICENSE).
Las contribuciones son bienvenidas; revisa [CONTRIBUTING.md](./CONTRIBUTING.md) antes de enviar un Pull Request.
