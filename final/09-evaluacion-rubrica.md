# Evaluación frente a la rúbrica (03/12/2026)

Qué hicimos en el kit montado (Raspberry Pi 5 de 8 GB detrás del MikroTik del hub) para cada criterio de la entrega final, y dónde está la evidencia. Las rutas de evidencia son relativas a `evidencias/final/`. El detalle completo está en el informe final (`informe-final/`) y en el video de sustentación: https://youtu.be/J700Pr16jac.

## Fase 1 · Plan de proyecto

Se evaluó con la primera entrega (arquitectura L2/L3, estrategia de caché con HTTPS, jerarquía de almacenamiento, cronograma con ruta crítica y riesgos). En el informe final explicamos cómo evolucionó el diseño: de la Pi 5 con un Mini PC i5 al montaje real, con la Pi 5 como servidor y el MikroTik como router con Hotspot.

## Fase 2 · Prototipo

| Criterio | Qué hicimos | Evidencia |
|---|---|---|
| **Instalación y SO** | Ubuntu 24.04.5 en la Pi 5 (8 GB). Disco de datos en LVM (`kitvg`) con un volumen por uso (medios, caché, base de datos), ext4 con `-m 1`, `noatime` y `nofail`, y 125 GB libres para crecer sin reinstalar. Servicios habilitados al arranque. Seguridad: SSH solo con llave y solo desde la VLAN 10, ufw con reglas por servicio, sin el usuario ni la CA del otro grupo | `pi/20261123-1338-pi-estado.txt` |
| **Caché de contenido estático** | 20 PDF, un sitio educativo con índices por categoría y la biblioteca Kiwix, servidos sin Internet. Squid transparente (3128/3129) con desvío desde el MikroTik; con Internet real la segunda petición se sirvió desde la caché (MISS 296 ms → HIT 0 ms) | `squid/20261123-1634-squid-miss-hit-starlink.txt`, `portal/20261123-1338-portal-pruebas.txt` |
| **Conectividad local** | DHCP de la Pi por relay en las VLAN 20 y 30, DNS del kit y portal cautivo que se abre solo en Android e iPhone, sin Internet. El iPhone en `Hub-Publica` recibió `10.20.0.20/25` con puerta de enlace `10.20.0.1` | `red/20261123-1338-dhcp-dns-hora.txt`, `celular/01` a `03`, video (partes 1 y 2) |

## Fase 3 · Sistema plenamente operativo

| Criterio | Qué hicimos | Evidencia |
|---|---|---|
| **Streaming de video** | Videos MP4 en H.264 servidos por nginx con rangos de bytes: cualquier celular los reproduce y adelanta sin descargarlos completos ni transcodificar | Página de videos del portal (Figura 6 del informe) |
| **Gestión del almacenamiento** | Volúmenes separados por uso (medios 300 GB, caché 20 GB, base de datos 20 GB), carpetas por categoría y `kit-purga` con cuotas por categoría, antigüedad máxima y timer diario, probado en simulación y en borrado real | `almacenamiento/`, `pi/20261123-1338-pi-estado.txt` |
| **Interfaz del portal** | Menú por categorías (Salud, Educación, Ocio) con búsqueda local, índices con miniaturas y búsqueda de texto completo en la biblioteca ("dengue": 227 resultados) | `celular/02-hub-publica-menu-portal.png`, `biblioteca/` |
| **Rendimiento y modo desconectado** | `kit-internet` detecta la salida con una consulta DNS real e histéresis; sin Internet el DNS lleva al portal y Squid pasa a `offline_mode`, y al volver la conexión regresa solo al modo normal. Los registros muestran los cambios con la Starlink intermitente | `squid/` (cambios de modo), video (partes 1 a 4) |

## Requisitos del enunciado de Infraestructura II

| Requisito | Cómo lo cumplimos |
|---|---|
| Portal cautivo para diferentes grupos de interés | `Hub-Publica` con prueba gratis de 2 horas para la comunidad; `Hub-Salud` con usuario por persona para el personal, también sin Internet (video, partes 2 y 4) |
| Cada grupo como red independiente, con Internet | VLAN 20 (salud) y VLAN 30 (pública), cada una con su rango, puerta de enlace y firewall entre VLAN. Con Internet, la red pública queda limitada a 2 Mb/s de bajada por persona (fast.com midió 1,9 Mb/s) y la de salud tiene prioridad |
| Proxy local | Squid en la Pi con desvío transparente desde el MikroTik |
| Servidor en Mini PC o Raspberry Pi | Raspberry Pi 5 |
| Montaje y demostración | Kit montado físicamente y demostrado en el video, con y sin Internet |

## Hallazgo resuelto: inicio de sesión en la red de salud

Al principio el *walled garden* del MikroTik dejaba ver el contenido de la Pi sin iniciar sesión en las dos redes, así que en `Hub-Salud` nunca aparecía el inicio de sesión cuando no había Internet. Lo limitamos a `hotspot-publica` (un cambio reversible) y en el video se ve que el personal de salud inicia sesión con y sin Internet.
