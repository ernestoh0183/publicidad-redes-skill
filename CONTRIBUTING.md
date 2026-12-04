# Guía de Contribución — `publicidad-redes-skill`

¡Gracias por tu interés en mejorar **publicidad-redes-skill**! Este proyecto busca mantener un estándar abierto, determinista y libre de dependencias para crear publicidad visual de alta calidad en redes sociales.

---

## ¿Cómo puedes contribuir?

1. **Nuevos formatos o actualización de Zonas Seguras:**
   - Si Instagram, Facebook, TikTok o LinkedIn cambian sus márgenes de interfaz, actualiza [references/PERFILES_SECTOR_Y_FORMATOS.json](./references/PERFILES_SECTOR_Y_FORMATOS.json) documentando la fuente oficial o mediciones exactas en píxeles.
2. **Nuevas verificaciones deterministas (Poka-Yoke):**
   - Las verificaciones de [scripts/auditar_pieza.mjs](./scripts/auditar_pieza.mjs) deben ser **100% deterministas** (sin `Math.random()` ni criterios ambiguos) y mantener la suma exacta de **100 puntos** (`5 dimensiones × 20 puntos` en Modo A; `100 puntos` en Modo B).
   - Documenta cualquier ajuste en [references/MATRIZ_AUDITORIA_100PTS.md](./references/MATRIZ_AUDITORIA_100PTS.md).
3. **Nuevas plantillas HTML/CSS:**
   - Deben funcionar sin CDNs ni pasos de compilación, incluir atributos `data-role` en todos los elementos clave y certificar **`100 / 100`** en el auditor.
4. **Cero dependencias externas en `scripts/`:**
   - Todo el código de análisis, renderizado CDP y auditoría debe ejecutarse con **Node.js 24+** puro (sin paquetes npm).

---

## Lista de Verificación antes de abrir un Pull Request

Ejecuta los 4 escenarios de prueba desde la raíz del repositorio y confirma los códigos de salida esperados:

```bash
# 1. Prueba negativa (debe reprobar con exit code 2)
node scripts/auditar_pieza.mjs \
  --image ejemplos/ejemplo_automotriz/pieza_mala_saturada.png \
  --telemetry ejemplos/ejemplo_automotriz/pieza_mala_saturada.telemetry.json \
  --formato ig_reel_story \
  --sector automotriz_lujo \
  --brand ejemplos/ejemplo_automotriz/brand_kit.json

# 2. Prueba positiva Modo Oscuro Reel 9:16 (debe certificar 100/100, exit code 0)
node scripts/auditar_pieza.mjs \
  --image ejemplos/ejemplo_automotriz/pieza_reel_automotriz.png \
  --telemetry ejemplos/ejemplo_automotriz/pieza_reel_automotriz.telemetry.json \
  --formato ig_reel_story \
  --sector automotriz_lujo \
  --brand ejemplos/ejemplo_automotriz/brand_kit.json

# 3. Prueba positiva Modo Oscuro Feed 4:5 (debe certificar 100/100, exit code 0)
node scripts/auditar_pieza.mjs \
  --image ejemplos/ejemplo_automotriz/pieza_feed_automotriz.png \
  --telemetry ejemplos/ejemplo_automotriz/pieza_feed_automotriz.telemetry.json \
  --formato ig_feed_4x5 \
  --sector automotriz_lujo \
  --brand ejemplos/ejemplo_automotriz/brand_kit.json

# 4. Prueba positiva Universal Modo Claro Feed 4:5 (debe certificar 100/100, exit code 0)
node scripts/auditar_pieza.mjs \
  --image ejemplos/ejemplo_universal/pieza_feed_light.png \
  --telemetry ejemplos/ejemplo_universal/pieza_feed_light.telemetry.json \
  --formato ig_feed_4x5 \
  --brand ejemplos/ejemplo_universal/brand_kit.json
```

Asegúrate de no incluir rutas locales absolutas ni archivos temporales en tu commit.
