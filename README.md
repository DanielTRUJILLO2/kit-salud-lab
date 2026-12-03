# Kit móvil de atención primaria en salud · Infraestructura II

Infraestructura II · Proyecto Final 2026-2 · Universidad Icesi · Adri, Daniel y Angy

Kit de red para una brigada de salud en zona rural, donde Internet llega por satélite y va y viene. Tiene dos grupos de usuarios, **personal de salud** y **comunidad**. Cada uno tiene su propia red y su propio portal cautivo, con salida a Internet limitada por grupo. Un proxy local guarda lo que ya se descargó. Además, el kit sirve desde una Raspberry Pi guías de salud, una biblioteca médica y videos que siguen funcionando cuando no hay Internet.

## Entregables

| Entregable | Dónde |
|---|---|
| Informe final | [`docs/informe-final/`](docs/informe-final/) (PDF y Markdown, con figuras) |
| Video de sustentación | https://youtu.be/J700Pr16jac |
| Evidencias del kit montado | [`evidencias/final/`](evidencias/final/) |
| Configuración aplicada en el kit | [`implementacion/pi-hub/`](implementacion/pi-hub/) (Raspberry Pi) y [`implementacion/mikrotik-hub/`](implementacion/mikrotik-hub/) (MikroTik) |

## El kit

| Equipo | Función |
|---|---|
| Raspberry Pi 5 (8 GB), Ubuntu 24.04, disco USB 3 de 465,8 GB en LVM | Servidor: DHCP y DNS (dnsmasq), hora (chrony), proxy Squid, portal y contenido (nginx), biblioteca Kiwix, detección de Internet y purga de contenido |
| MikroTik CCR2004-16G-2S+ | Router: VLAN, Hotspot (portal cautivo) por grupo, firewall entre VLAN, relay DHCP hacia la Pi, colas de ancho de banda y desvío del tráfico web a Squid |
| TP-Link TL-WA801ND | Punto de acceso con una red Wi-Fi por grupo |
| Starlink Mini | Salida a Internet |

| Red | VLAN | Segmento | Acceso |
|---|---|---|---|
| Administración | 10 | `10.20.0.160/28` | PC de administración; SSH con llave |
| `Hub-Salud` | 20 | `10.20.0.128/27` | Usuario por persona; cola con prioridad (3/10 Mb/s) |
| `Hub-Publica` | 30 | `10.20.0.0/25` | Prueba gratis de 2 horas; 2 Mb/s de bajada por persona |

## Resultados

| Prueba | Resultado | Evidencia |
|---|---|---|
| Portal cautivo por grupo | Se abre solo en Android e iPhone, con y sin Internet | Video (4 pruebas), `evidencias/final/celular/` |
| DHCP y DNS por relay | Los celulares de las VLAN 20 y 30 reciben dirección de la Pi | `evidencias/final/red/` |
| Proxy Squid | Segunda petición servida desde la caché: MISS 296 ms → HIT 0 ms | `evidencias/final/squid/` |
| Modo sin Internet | Cambio automático: el DNS lleva al portal y Squid sirve lo guardado | `evidencias/final/squid/` |
| Biblioteca sin Internet | Tres libros Kiwix; "dengue" da 227 resultados | `evidencias/final/biblioteca/` |
| Ancho de banda de la red pública | 1,9 Mb/s medidos con el límite de 2 Mb/s | `evidencias/final/celular/` |
| Purga con cuotas | `kit-purga` por categoría con timer diario | `evidencias/final/almacenamiento/` |

## Estructura del repositorio

| Ruta | Qué hay |
|---|---|
| `docs/informe-final/` | Informe final (PDF y Markdown) y sus figuras |
| `docs/` | Primera entrega, cambios que salieron del laboratorio T04, guía e informe del laboratorio |
| `implementacion/pi-hub/` | Configuración de la Raspberry Pi, con la misma ruta que en el equipo (`etc/…`, `usr/local/sbin/…`) |
| `implementacion/mikrotik-hub/` | Páginas del Hotspot y registro de cambios del MikroTik |
| `implementacion/network`, `platform`, `apps` | Roles de Ansible adaptados de Plataformas I. Ver [`implementacion/README.md`](implementacion/README.md) |
| `interfaz/` | Portal por categorías (Salud, Educación, Ocio) con búsqueda local. Ver [`interfaz/README.md`](interfaz/README.md) |
| `contenido-ejemplo/` | PDF, índices por categoría, sitio educativo y videos de ejemplo |
| `evidencias/final/` | Evidencias del kit montado, por tema (Pi, red, MikroTik, Squid, portal, biblioteca, almacenamiento, celular) |
| `final/` | Documentos de trabajo de la entrega final: diagnóstico, especificación, guion del video y evaluación frente a la rúbrica. Ver [`final/README.md`](final/README.md) |
| `repo/`, `lab/`, `evidencias/` | Laboratorio virtual T04: configuraciones de cada VM, scripts, registros y capturas (`evidencias/RESUMEN.md`) |
| `informe/generar_informe.js` | Generador del informe del laboratorio T04 en Word |

## Laboratorio virtual T04

Antes del montaje físico validamos el diseño en VirtualBox con cinco máquinas Debian 12. Las pruebas aprobadas fueron P1, P2, P3, P4, P10, NAT44, NTP, DHCPv6 y Squid explícito. El detalle está en `evidencias/RESUMEN.md` y en `docs/Informe_Laboratorio_T04_con_capturas.docx`.

| VM | Rol | VLAN | SSH desde Windows |
|---|---|---|---|
| kit-edge | Router, DHCP, RA, DNS, firewall, NAT44, NTP, Squid | 10, 20, 30, 99 | 127.0.0.1:2222 |
| kit-srv | Zona DNS `salud.movil` y web de prueba | 20, 99 | 127.0.0.1:2223 |
| cliente-com | Comunidad | 30 | 127.0.0.1:2224 |
| cliente-cli | Clínica | 10 | 127.0.0.1:2225 |
| cliente-adm | Administración | 99 | 127.0.0.1:2226 |

## Seguridad

No hay contraseñas en el repositorio: las del Wi-Fi, las del Hotspot y las del laboratorio quedaron fuera. En la Pi, SSH solo acepta llave y solo desde la VLAN de administración. Las variables secretas de Ansible van en un vault fuera del repositorio; aquí solo están sus nombres (`implementacion/platform/ansible/vault.example.yml`). El preseed (`lab/debian_preseed_kit.cfg`) solo tiene marcadores que VirtualBox reemplaza al instalar.
