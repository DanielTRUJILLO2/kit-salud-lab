# Kit móvil de atención primaria en salud · Infraestructura II

Infraestructura II · Proyecto Final 2026-2 · Universidad Icesi

Repositorio de Infraestructura II del kit móvil de atención primaria: la primera entrega (diseño), el laboratorio virtual T04 y la **entrega final**, en la que el kit se monta sobre una **Raspberry Pi 5 con un disco de 1 TB**, con el switch MikroTik CCR2004 y el punto de acceso TP-Link TL-WA801ND. La plataforma que se despliega es la del proyecto de Plataformas I (repositorios `network`, `platform`, `apps`, `observability` y `docs`).

## Estructura

| Ruta | Qué hay |
|---|---|
| **`informe-final/`** | **Informe final entregado** (Word y Markdown, con figuras). Video de sustentación: https://youtu.be/J700Pr16jac |
| **`final/`** | **Entrega final**: diagnóstico, especificación de despliegue en la Raspberry Pi, implementación, encargos. Empezar por [`final/README.md`](final/README.md) |
| **`implementacion/`** | Archivos de configuración, Ansible y pruebas creados o cambiados para la entrega final, con la misma ruta que en los repositorios del kit, y `aplicar.sh` para copiarlos. Ver [`implementacion/README.md`](implementacion/README.md) |
| **`interfaz/`** | **Espacio para la interfaz del portal** (actividad 5): punto de partida con las páginas actuales y carpeta de capturas. Ver [`interfaz/README.md`](interfaz/README.md) |
| `evidencias/final/` | Evidencias de la entrega final, por tema (Raspberry Pi, Squid, documentos, portal, pruebas) |
| `Primera_Entrega_Infraestructura_II_Adri_Daniel_Angy.pdf` | Informe de la primera entrega (diseño de referencia) |
| `cambios_informe_primera_entrega.md` | Cambios a la primera entrega que salieron del laboratorio T04 |
| `Informe_Laboratorio_T04_con_capturas.docx` | Informe del laboratorio T04 con 53 evidencias |
| `guia-laboratorio-T04.md` | Guía del laboratorio con las correcciones C1 a C5 (`.original.md`: como se recibió) |
| `repo/` | Configuraciones finales de cada VM del laboratorio T04, sin contraseñas |
| `lab/` | Scripts del laboratorio T04 (pasos, pruebas y capturas) |
| `evidencias/` | Registros y capturas del laboratorio T04 (`RESUMEN.md`, `capturas/`) |
| `informe/generar_informe.js` | Generador del informe del laboratorio en Word |

## Estado (03/12/2026)

| Tema | Estado |
|---|---|
| Primera entrega y laboratorio T04 | ✅ Entregados. T04 aprobó P1, P2, P3, P4, P10, NAT44, NTP, DHCPv6 y Squid explícito en máquinas virtuales |
| Montaje físico: Raspberry Pi 5 detrás del MikroTik del hub, TP-Link y Starlink | ✅ Montado el 23/11 (`implementacion/pi-hub/`, `implementacion/mikrotik-hub/`) |
| DHCP, DNS y hora en la Pi para las tres VLAN | ✅ Probado con celulares |
| Portal cautivo por grupo (Hotspot del MikroTik) | ✅ Probado: prueba gratis en `Hub-Publica` y usuario en `Hub-Salud`, con y sin Internet (video y `evidencias/final/celular/`) |
| Proxy Squid transparente con modo sin Internet | ✅ MISS → HIT con la Starlink real; cambio de modo automático |
| Portal por categorías con búsqueda, documentos y biblioteca Kiwix | ✅ Sin Internet |
| Videos | ✅ MP4 en H.264 servidos por nginx con rangos de bytes; Jellyfin queda como mejora |
| Purga con cuotas | ✅ `kit-purga` con timer diario |
| Prerregistro (PostgreSQL y formularios) | ⬜ Pendiente (necesita Internet) |
| Informe final y sustentación | ✅ `informe-final/` y video |

## Laboratorio virtual T04 (referencia)

| VM | Rol | VLAN | SSH desde Windows |
|---|---|---|---|
| kit-edge | Router, DHCP, RA, DNS, firewall, NAT44, NTP, Squid | 10, 20, 30, 99 | 127.0.0.1:2222 |
| kit-srv | Zona DNS `salud.movil` y web de prueba | 20, 99 | 127.0.0.1:2223 |
| cliente-com | Comunidad | 30 | 127.0.0.1:2224 |
| cliente-cli | Clínica | 10 | 127.0.0.1:2225 |
| cliente-adm | Administración | 99 | 127.0.0.1:2226 |

El detalle está en `evidencias/RESUMEN.md` y en el informe.

## Seguridad

No hay contraseñas en el repositorio. Las credenciales del kit van en el vault de Ansible (`ansible-vault`), fuera de este repositorio; aquí solo están los nombres de las variables (`implementacion/platform/ansible/vault.example.yml`). La llave SSH privada y la contraseña del laboratorio están fuera del proyecto. El preseed (`lab/debian_preseed_kit.cfg`) solo tiene marcadores que VirtualBox reemplaza al instalar.
