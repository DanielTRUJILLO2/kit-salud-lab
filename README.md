# Kit móvil de atención primaria en salud: laboratorio virtual de red (T04)

Infraestructura II · Proyecto Final 2026-2 · Universidad Icesi

Laboratorio en VirtualBox que reproduce la red del kit móvil diseñada en la primera entrega: cuatro VLAN con kit-edge como router, DHCPv4 y DHCPv6 sin estado, anuncios IPv6 con radvd, DNS con Unbound y BIND9 (`salud.movil`), firewall nftables según la matriz de flujos (Tabla 16), NAT44, NTP con chrony y Squid.

## Contenido

| Ruta | Qué hay |
|---|---|
| `Informe_Laboratorio_T04_con_capturas.docx` | Informe del laboratorio con 53 evidencias numeradas (capturas de pantalla) |
| `guia-laboratorio-T04.md` | Guía del laboratorio con las correcciones C1 a C5 (historial en la sección 17) |
| `guia-laboratorio-T04.original.md` | Guía tal como se recibió, antes de las correcciones |
| `cambios_informe_primera_entrega.md` | Cambios que hay que llevar al informe de la primera entrega |
| `Primera_Entrega_Infraestructura_II_Adri_Daniel_Angy.pdf` | Informe de la primera entrega (diseño de referencia) |
| `repo/` | Configuraciones finales de cada VM, sin contraseñas (entregable E7) |
| `lab/` | Scripts que ejecutan cada paso, las pruebas y las capturas |
| `evidencias/` | Registros de texto de cada paso y prueba, `RESUMEN.md` y `capturas/` |
| `informe/generar_informe.js` | Generador del informe en Word (`npm install docx` y `node informe/generar_informe.js`) |

## Máquinas virtuales

| VM | Rol | VLAN | SSH desde Windows |
|---|---|---|---|
| kit-edge | Router, DHCP, RA, DNS, firewall, NAT44, NTP, Squid | 10, 20, 30, 99 | 127.0.0.1:2222 |
| kit-srv | Zona DNS `salud.movil` y web de prueba | 20, 99 | 127.0.0.1:2223 |
| cliente-com | Comunidad | 30 | 127.0.0.1:2224 |
| cliente-cli | Clínica | 10 | 127.0.0.1:2225 |
| cliente-adm | Administración | 99 | 127.0.0.1:2226 |

## Estado

- **Aprobado:** P1, P2, P3, P4, P10, registro `FW-DROP-COM`, arranque automático (RD5), matriz de la Tabla 16 desde las VLAN 10, 30 y 99, NTP, DHCPv6 sin estado y Squid explícito.
- **Pendiente:** portal cautivo (nodogsplash) con la redirección de la comunidad a Squid, NUT y montaje en hardware (Raspberry Pi 5 y Mini PC).

El detalle está en `evidencias/RESUMEN.md` y en el informe.

## Seguridad

No hay contraseñas en el repositorio. La llave SSH privada y la contraseña de laboratorio están fuera del proyecto. El preseed (`lab/debian_preseed_kit.cfg`) solo tiene marcadores que VirtualBox reemplaza al instalar.
