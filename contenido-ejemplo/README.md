# Contenido de ejemplo para el kit

Contenido propio, listo para subir al kit y probar el portal de punta a punta.
Las guías de salud son un borrador: deben ser revisadas por el equipo de salud antes de usarse con la comunidad.

## Qué trae

| Archivo | Va en el kit | Lo muestra |
|---|---|---|
| `documentos/salud/*.pdf` (3) | `contenido/documentos/salud/` | `http://documentos.salud.movil/salud/` |
| `documentos/educacion/*.pdf` (2) | `contenido/documentos/educacion/` | `http://documentos.salud.movil/educacion/` |
| `documentos/educacion/sitio-ciclo-del-agua/index.html` | `contenido/documentos/educacion/ciclo-del-agua/` | sitio web de ejemplo |
| `documentos/ocio/*.pdf` (2) | `contenido/documentos/ocio/` | `http://documentos.salud.movil/ocio/` |
| `videos/salud/lavado-de-manos.mp4` | `contenido/videos/salud/` | Jellyfin `http://videos.salud.movil/` |
| `videos/comunidad/cuento-la-tortuga-y-la-liebre.mp4` | `contenido/videos/comunidad/` | Jellyfin |

## Cómo subirlo

1. Desde un equipo en la red Interna del kit, abra `\\archivos.salud.movil\contenido` (usuario `contenido`).
2. Copie cada carpeta a la ruta de la tabla.
3. En Jellyfin (usuario `comunidad`, sin contraseña) ejecute *Panel > Bibliotecas > Escanear todas las bibliotecas*.
4. Abra el portal y pruebe cada tarjeta.

## Lo que este contenido NO reemplaza

- Las enciclopedias (Wikipedia médica, Vikidia, PhET) son archivos ZIM de varios GB. Los descarga Ansible (rol `contenido_pi`) en el Pi.
- Los videos reales de salud y educación vienen del equipo de Plataformas.
- Los textos de salud necesitan revisión del personal de salud.
