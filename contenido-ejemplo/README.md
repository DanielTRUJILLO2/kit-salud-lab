# Contenido de ejemplo para el kit

Contenido propio, listo para subir al kit y probar el portal de punta a punta.
Las guías de salud son un borrador: deben ser revisadas por el equipo de salud antes de usarse con la comunidad.

## Qué trae

| Archivo | Va en el kit | Lo muestra |
|---|---|---|
| `documentos/salud/` (7 PDF, `index.html`, `videos/`) | `contenido/documentos/salud/` | `http://documentos.salud.movil/salud/` |
| `documentos/educacion/` (6 PDF, `index.html`) | `contenido/documentos/educacion/` | `http://documentos.salud.movil/educacion/` |
| `documentos/educacion/sitio-ciclo-del-agua/index.html` | `contenido/documentos/educacion/sitio-ciclo-del-agua/` | sitio web de ejemplo |
| `documentos/ocio/` (6 PDF, `index.html`, `videos/`) | `contenido/documentos/ocio/` | `http://documentos.salud.movil/ocio/` |
| `videos/salud/*.mp4` (3) | `contenido/videos/salud/` | Jellyfin `http://videos.salud.movil/` |
| `videos/comunidad/*.mp4` (2) | `contenido/videos/comunidad/` | Jellyfin |

Cada carpeta de `documentos/<categoria>/` trae un `index.html` y una carpeta `recursos/` (tipografía y miniaturas de cada PDF). Caddy muestra ese `index.html` en lugar del listado simple: portada con colores propios, reproductor de video con lista (salud y ocio), tarjetas con miniatura de cada guía, buscador y botones Leer y Descargar. Hay que subir la carpeta `recursos/` junto con el `index.html`. La carpeta `videos/` de cada una es una copia de los videos para verlos sin Jellyfin.

Totales: 19 guías PDF (7 salud, 6 educación, 6 ocio), 1 sitio interactivo y 5 videos.

## Cómo subirlo

1. Desde un equipo en la red Interna del kit, abra `\\archivos.salud.movil\contenido` (usuario `contenido`).
2. Copie cada carpeta a la ruta de la tabla.
3. En Jellyfin (usuario `comunidad`, sin contraseña) ejecute *Panel > Bibliotecas > Escanear todas las bibliotecas*.
4. Abra el portal y pruebe cada tarjeta.

## Lo que este contenido NO reemplaza

- Las enciclopedias (Wikipedia médica, Vikidia, PhET) son archivos ZIM de varios GB. Los descarga Ansible (rol `contenido_pi`) en el Pi.
- Los videos reales de salud y educación vienen del equipo de Plataformas.
- Los textos de salud necesitan revisión del personal de salud.
