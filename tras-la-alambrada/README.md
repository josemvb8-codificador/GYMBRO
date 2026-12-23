# Tras la alambrada

Juego de sigilo y táctica en tiempo real, en 3D con cámara isométrica, inspirado en los clásicos del género. Personajes, mapas, texturas y sonido son originales y se generan por código: no hay archivos de imagen ni de audio.

Se abre con cualquier servidor estático (usa módulos de JavaScript, así que no funciona con `file://`):

```bash
python3 -m http.server 8000
```

| Archivo | Qué contiene |
| --- | --- |
| `js/missions.js` | Las tres misiones: mapa, enemigos, rutas y objetivos |
| `js/game.js` | Reglas: órdenes, visión, ruido, alarma, IA enemiga, guardado |
| `js/world.js` | Terreno, agua, vegetación, clima y luces |
| `js/models.js`, `js/soldier.js`, `js/textures.js` | Edificios y vehículos, personajes animados, texturas |
| `js/grid.js` | Rejilla, línea de visión y búsqueda de caminos |
| `js/render.js`, `js/fx.js`, `js/audio.js` | Imagen final, partículas y sonido |
| `js/main.js` | Cámara, controles e interfaz |
| `lib/` | Three.js 0.170 (licencia MIT) |

Para crear otra misión, añade una entrada a `MISSIONS` en `js/missions.js`.
