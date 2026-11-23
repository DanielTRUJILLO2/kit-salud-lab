# Infraestructura II · Entrega final: diagnóstico, arquitectura y plan

> **Cambio del 23/11/2026.** El kit ya no usa el Mini PC: lo reemplaza una **Raspberry Pi 5 con un disco de 1 TB**. El diagnóstico, la rúbrica y las actividades siguen vigentes, pero el hardware, las VMs y el firewall de este documento están reemplazados por `05-especificacion-despliegue-raspberry-pi.md`.

Kit móvil de atención primaria en salud · 2026-2 · Fases 1 a 3 del trabajo final (antes de implementar).

> **Estado de este documento.** Es un análisis y una propuesta. Nada de lo que aparece en la sección 4 como "por implementar" está hecho todavía. Lo marcado como "verificado" lo está según la evidencia de los repositorios (`workspace-main/contexto/estado.md`, `docs-main/evidencias/` y `kit-salud-lab-t04/evidencias/`), no por una prueba nueva hecha hoy.

---

## 1. Qué tenemos (inventario verificado)

### 1.1 Las nueve fuentes revisadas

| Carpeta | Qué es | Relación con Infra II |
|---|---|---|
| `kit-salud-lab-t04` | Repositorio de **Infra II**: primera entrega (PDF, 38 páginas), laboratorio virtual **T04** (guía, 5 VMs en VirtualBox, 44 registros y 53 capturas, informe DOCX) | Diseño de referencia y prueba de concepto de red, firewall, NAT, NTP y **Squid** |
| `docs-main` | Documento de arquitectura de Plataformas (fuente de la verdad), diagramas draw.io, guías de despliegue y operación, pruebas P01–P13 con scripts y evidencias, plan de respaldo, matriz de seguridad, guion de sustentación | La documentación del kit real; la reutilizamos y la citamos |
| `network-main` | Red de kit01: netplan, nftables, Kea DHCPv4/v6, radvd, **portal cautivo propio**, `kit-vecinos`, configuración de sw01 (MikroTik) y ap01 (TP-Link) | Es la parte de "red y borde" que la primera entrega asignaba a Infra II |
| `platform-main` | Ansible (inventario `kit` y `lab`, 22 playbooks), libvirt, BIND9 (con RPZ sin Internet), Chrony, NUT, CA interna, Samba AD, backups restic, publicación de contenido | Base del servidor y automatización; aquí van los playbooks nuevos |
| `apps-main` | Compose de clinica01 (DHIS2 + PostgreSQL, consulta de prerregistros, Caddy) y comunidad01 (Kiwix, Jellyfin, formularios, Caddy) | La plataforma que se despliega |
| `observability-main` | Prometheus, blackbox (37 sondas), node_exporter, Grafana con login AD, rsyslog central | Monitoreo y logs |
| `workspace-main` | Reglas de trabajo, `contexto/estado.md` (estado de cada componente), fichas de los equipos, problemas conocidos, laboratorio virtual libvirt | Lo que dice qué está hecho y probado |
| `github-main` | Perfil de la organización y plantillas de issues y PR | Solo organización |
| `Rúbrica Proyecto Redes Rurales.xlsx` | Tres pestañas: Fase 1 (plan), Fase 2 (prototipo), Fase 3 (sistema plenamente operativo) | Criterios de evaluación |

**Cómo se relacionan las siete carpetas de Plataformas.** No son proyectos independientes: son los siete repositorios de una sola solución. `platform-main/ansible` es el punto de entrada; sus playbooks usan los roles de `network-main`, `apps-main` y `observability-main` por `roles_path` (por eso deben estar en carpetas hermanas). `docs-main` describe el diseño y guarda las pruebas, `workspace-main` el estado y las reglas, y `github-main` la organización. Las aplicaciones de `apps-main` corren en Docker **dentro de las VMs**, no en el host.

### 1.2 El Mini PC de la foto es `kit01`

La etiqueta (`EQi12-D4-L-16500SD0W64PRO`, i3-1220P, 16 GB, 500 GB) coincide con la ficha `workspace-main/contexto/equipos/kit01-beelink-eqi12.md`. Es el mismo equipo que ya opera el proyecto de Plataformas.

| Recurso | Valor real | Lo que implica |
|---|---|---|
| CPU | Intel Core i3-1220P, 10 núcleos (2 P + 8 E), 12 hilos, hasta 4,4 GHz, VT-x | Sobra para router + 2 VMs. La primera entrega asumía un i5; el i3 alcanza (prueba de humo de DHIS2: pico de ~2 GB y CPU baja con 5 usuarios) |
| GPU integrada | Intel UHD (Quick Sync) | Podría transcodificar video, pero las apps corren en una VM y pasarle la GPU es complejo y arriesgado (ver 3.6) |
| RAM | 16 GB DDR4 (2 × 8 GB, ampliable a 64 GB) | clinica01 7 GB + comunidad01 2,5 GB + host. Margen real de unos 3–4 GB: Squid debe ir con una caché de memoria moderada (512 MB) |
| Disco | NVMe de 500 GB; LVM con `/` de 100 GiB, LV `vms` de 320 GiB y **unos 54 GiB libres** en el VG | No hay volumen de 2–4 TB. Hay espacio para un LV de caché de Squid (20 GiB) |
| Red | **Dos** puertos 1 GbE Realtek (`enp170s0` = WAN, `enp171s0` = trunk a sw01); Wi-Fi y Bluetooth sin uso | La etiqueta dice "LAN 1GbE" pero el equipo tiene dos NIC, lo que permite WAN física separada (sin adaptador USB) |
| SO | Ubuntu Server 24.04.5 LTS | Compatible con todo lo propuesto; Squid 6 está en los repositorios |
| Energía | Fuente interna 85 W; ~20 W en reposo | Sin UPS física; NUT con `dummy-ups` |

### 1.3 Qué funciona hoy en el kit (según la evidencia)

Todo esto está **implementado y verificado en el kit real** por Plataformas (P1–P13 aprobadas, IPv4 e IPv6):

- **Segmentación**: VLAN 10 Interna (clínica + administración por IP), VLAN 40 Comunidad, red de Servidores `br-srv` (virtual) y plano de gestión (IPs `.10–.29` y NetBird). Todo el tráfico entre redes pasa por nftables de kit01; además hay filtro entre las dos VMs (tabla `bridge`).
- **Wi-Fi**: ap01 en Multi-SSID, `SaludMovil-Clinica` (VLAN 10, WPA2) y `SaludMovil-Comunidad` (VLAN 40, abierta + portal).
- **Servicios de red**: Kea DHCPv4/DHCPv6, radvd, BIND9 (zona `salud.movil`, RPZ sin Internet), Chrony, NAT44.
- **Portal cautivo real**: nginx + servicio `kitsalud-portal` que agrega la MAC al set `portal_ok` de nftables por 8 h. Sin aceptar, el HTTP va al portal y el HTTPS se rechaza; aceptado, la Comunidad llega a comunidad01 y a Internet (solo IPv4). Nunca llega a la Interna ni a clinica01.
- **Modo sin Internet**: `kit-internet.timer` (cada 30 s) detecta la caída y activa la RPZ para que los celulares abran el portal solos. P9 aprobada (51 de 51).
- **Aplicaciones**: DHIS2, prerregistro, consulta, Kiwix (Wikipedia médica, Vikidia, PhET), Jellyfin (8 ítems en H.264/MP4 480p), Samba AD + SMB, CA interna.
- **Operación**: Prometheus + Grafana, rsyslog central, backups restic, NUT, actualización con instantáneas.

### 1.4 El laboratorio T04 (el que ya hicimos en Infra II)

Es la tarea **T04 del cronograma** ("Laboratorio virtual: VLAN, DHCPv4/RA, Unbound y zona de prueba", hito H5 del 11/11). Se hizo y se amplió el 12/11.

| Aprobado en T04 | Pendiente en T04 |
|---|---|
| VLAN 802.1Q, DHCPv4/DHCPv6 sin estado, radvd, Unbound → BIND9, nftables con la matriz de la Tabla 16, registro `FW-DROP-COM`, NAT44, chrony, arranque automático (RD5) con 5 VMs, **Squid explícito con MISS → HIT** y apt por el proxy | Portal cautivo (nodogsplash no está en Debian 12), Squid en modo intercept para la comunidad, NUT, montaje en hardware |

**Qué reutilizamos de T04**: la configuración de Squid (`repo/kit-edge/etc/squid/squid.conf`, basada en el Anexo A.2) y su prueba MISS/HIT; la técnica de aplicar el firewall con reversión automática a los 120 s; el aprendizaje de que el contador de log con límite subestima los intentos (O5); y la conclusión de que el NTP va en el borde. **Qué no reutilizamos tal cual**: el direccionamiento `10.77.x` y las VLAN 10/20/30/99, porque el kit real ya usa el plan acordado con Plataformas (`10.20.x`, VLAN 10 y 40, `br-srv`).

---

## 2. Diagnóstico

### 2.1 De la primera entrega al kit real: qué cambió y por qué

La primera entrega ya preveía este escenario: la **alternativa A** (un solo Mini PC con borde y aplicaciones) como plan de respaldo, y un "autorizador mínimo que agregue clientes a un conjunto de nftables" si nodogsplash no convivía con nuestro firewall (sección 10.4). Eso es exactamente lo que quedó implementado.

| Primera entrega (diseño) | Kit real | Justificación del cambio |
|---|---|---|
| Dos nodos: Raspberry Pi 5 (borde) + Mini PC i5 | Un Mini PC i3-1220P (alternativa A) con el borde en el host y las apps en 2 VMs | Hardware disponible; el EQi12 tiene dos NIC, así que no hace falta adaptador USB. Separar en VMs conserva el aislamiento borde/apps |
| Switch Cisco 2960, AP genérico | MikroTik CCR2004 en capa 2 + TP-Link TL-WA801ND | Equipos prestados por el laboratorio |
| 4 VLAN (10, 20, 30, 99), `10.77.0.0/16`, `fd4b:2c91:7e08::/48` | 2 VLAN físicas (10, 40) + `br-srv` virtual + gestión por IP/NetBird, `10.20.0.0/16`, `fd5a:fc7e:d716::/48` | Plan único acordado con Plataformas (punto de coordinación de la Tabla 2). Las 4 redes del enunciado siguen existiendo |
| dnsmasq + Unbound | Kea + radvd + BIND9 | Lo opera Plataformas; un solo DNS con RPZ cubre el modo sin Internet |
| nodogsplash | Portal propio con set de nftables | Cubre IPv4 e IPv6 con una sola regla; nodogsplash no está empaquetado y su IPv6 es incierto (riesgo R6) |
| **Squid en el borde** | **No existe en el kit** | **Es lo principal que falta** |

### 2.2 Qué funciona, qué no y qué falta (frente a la rúbrica)

La rúbrica de la pestaña 1 ya se evaluó con la primera entrega. La entrega final se juega en las pestañas 2 y 3.

| Pestaña · criterio | Estado actual | Brecha | Acción |
|---|---|---|---|
| **F2 · Instalación y SO** (nivel 5: "optimizado para lectura/escritura en discos de 2–4 TB; seguridad básica") | ✅ SO y servicios estables; seguridad fuerte (firewall por defecto en *drop*, SSH restringido, CA, secretos en vault). ⚠️ Squid no existe | Falta Squid (la rúbrica nombra "Squid/Docker/Nginx"); falta justificar la optimización de disco | **Implementar** Squid en un LV propio `noatime,nofail`; documentar `fstrim`, LVM y la ruta a 2–4 TB |
| **F2 · Caché de contenido estático** (nivel 4: "sirve sitios web estáticos y documentos PDF sin conexión"; nivel 5: "caché de alta velocidad para sitios populares y archivos educativos") | 🟡 Los ZIM de Kiwix son sitios web estáticos offline. ❌ No hay PDFs. ❌ No hay caché HTTP | Sin proxy no hay "caché de sitios populares"; sin PDFs no se cumple el nivel 4 literal | **Implementar** Squid (intercept para la Comunidad, explícito para las VMs) + sección **Documentos (PDF)** + precarga y medición de aciertos |
| **F2 · Conectividad local** (nivel 5: "DHCP/DNS robusto; portal cautivo básico") | ✅ Completo y probado (P1, P2, P5) | Ninguna técnica; falta la evidencia con celulares en vivo | **Demostrar** en la sustentación |
| **F3 · Streaming** (nivel 5: "Jellyfin optimizado con transcodificación si aplica") | ✅ Jellyfin con reproducción directa; los videos se transcodifican **una vez** a H.264 480p al cargarlos (8 flujos a 0,2 % de CPU) | Hay que **argumentar** por qué no se transcodifica en vivo | **Documentar** la decisión y medir; transcodificación en vivo como mejora opcional |
| **F3 · Gestión de almacenamiento (2–4 TB)** (nivel 4: "redundancia básica o cuotas"; nivel 5: "scripts automáticos para purga de contenido viejo") | 🟡 Estructura por carpetas (`zim/`, `salud/`, `comunidad/`) y respaldo en otro disco (redundancia básica). ❌ Sin cuotas ni purga. ❌ No hay disco de 2–4 TB | El hardware no tiene 2–4 TB | **Implementar** script de purga con cuotas por categoría (timer, modo simulación) y **documentar** la limitación del disco |
| **F3 · Interfaz de usuario (portal)** (nivel 4: "categorías educación, salud, ocio"; nivel 5: "dashboard profesional, categorizado y con búsqueda local") | 🟡 Menú con 3 íconos (biblioteca, videos, prerregistro) y estado de servicios | Sin categorías explícitas ni búsqueda | **Implementar** el menú por categorías y la búsqueda local (texto completo de Kiwix + catálogo) |
| **F3 · Rendimiento y modo desconectado** (nivel 5: "conmuta inteligentemente entre online (update) y offline") | ✅ Detección con histéresis (`kit-internet`) y RPZ; servicios locales sin Internet (P9) | Squid no existe, así que no conmuta su caché; las actualizaciones de contenido no dependen del modo | **Implementar** que Squid pase a `offline_mode` y que la precarga solo corra con Internet |

### 2.3 Resumen del diagnóstico

- **Funciona y se conserva**: red, segmentación, portal, DHCP/DNS, aplicaciones, Jellyfin, monitoreo, respaldos. No se reemplaza nada que esté probado.
- **Hay que corregir**: nada roto. Sí hay que **reconciliar la documentación**: la primera entrega describe Pi 5 + i5, 10.77.x y nodogsplash; el documento final debe explicar la evolución (tabla 2.1).
- **Hay que implementar desde cero** (todo de Infra II): Squid en kit01 con intercept y modo offline, documentos PDF offline, portal por categorías con búsqueda, purga con cuotas, precarga y métricas de caché.
- **Requisitos del enunciado aún sin cumplir**: solo el **proxy local**. El portal, la red independiente por grupo con Internet y el servidor en Mini PC ya están.

---

## 3. Arquitectura final propuesta

### 3.1 Principio

Se conserva la arquitectura del kit y se agregan piezas pequeñas, cada una en el componente que le corresponde y con el mismo estilo de los repositorios (rol de Ansible, plantilla, README, verificación). Nada de lo nuevo puede cortar el acceso a la red ni a NetBird.

### 3.2 Diagrama de infraestructura

```
                       Internet (uplink del laboratorio, NAT del sitio)
                                         │  192.168.160.0/24
                                         │
┌────────────────────────────────── kit01 · Beelink EQi12 (Ubuntu 24.04) ─────────────────────────────────┐
│ enp170s0 (wan0)                                                                                        │
│   ├─ nftables  inet filtro (v4+v6, drop por defecto) · bridge filtro_vms · ip nat_kit (masquerade)    │
│   ├─ Kea DHCPv4/v6 · radvd · BIND9 (+RPZ sin Internet) · Chrony · kit-internet.timer (con/sin)        │
│   ├─ Portal cautivo: nginx 10.20.40.1:80 + kitsalud-portal (set portal_ok, 8 h)  ← menú por categorías │
│   ├─ [NUEVO] Squid 6  ·  3129 intercept (Comunidad autorizada, HTTP)  ·  3128 explícito (VMs)         │
│   │          caché 512 MB RAM + 20 GiB en LV ubuntu-vg/squid (ext4 noatime,nofail)                    │
│   │          offline_mode según /run/kit-internet/modo  ·  precarga y reporte de aciertos              │
│   ├─ Prometheus · Grafana · rsyslog · restic · NUT · NetBird (wt0)                                     │
│   │                                                                                                    │
│   ├─ br-srv 10.20.20.0/24 (virtual) ─┬─ VM clinica01 .11 : DHIS2+PostgreSQL · consulta · Samba AD+SMB │
│   │   servicios del host en .10      │                     [NUEVO] purga con cuotas de "contenido"    │
│   │                                  └─ VM comunidad01 .12: Caddy · Kiwix · Jellyfin · formularios     │
│   │                                                        [NUEVO] documentos.salud.movil (PDF)        │
│ enp171s0 (lan0, trunk 802.1Q) ── lan0.10 (Interna 10.20.10.0/24) · lan0.40 → br-com (Comunidad .40)    │
└────────────────────────┬───────────────────────────────────────────────────────────────────────────────┘
                         │ ether1 (10 y 40 etiquetadas)
            ┌────────────┴────────────┐
            │ sw01 · MikroTik CCR2004  │ capa 2, VLAN filtering, DHCP snooping, sin enrutar
            └──┬──────────────┬───────┘
         ether2│ (10,40)      │ether4 (admin, VLAN 10)   ether5-8 (estaciones, VLAN 10)
     ┌─────────┴────────┐     └── PC de administración (.10-.29 por opción 82)
     │ ap01 TL-WA801ND   │
     │ SaludMovil-Clinica (VLAN 10, WPA2)  · SaludMovil-Comunidad (VLAN 40, abierta + portal)
     └───────────────────┘
```

### 3.3 Dónde corre cada cosa

| Categoría | Componentes |
|---|---|
| **En el Mini PC (host)** | nftables, Kea, radvd, BIND9, Chrony, portal, **Squid (nuevo)**, Prometheus, Grafana, rsyslog, restic, NUT, NetBird, libvirt |
| **En el Mini PC (VMs)** | clinica01 (DHIS2, PostgreSQL, consulta, Samba AD, **purga nueva**), comunidad01 (Caddy, Kiwix, Jellyfin, formularios, **documentos nuevo**) |
| **En otros dispositivos** | sw01 (conmutación y VLAN), ap01 (SSID por VLAN), disco USB de respaldos, celulares y PCs de los usuarios |
| **Equipos adicionales que se requieren** | El switch con 802.1Q y el AP multi-SSID son imprescindibles para separar los grupos por VLAN. Sin ellos solo quedaría una red (no se cumpliría la segmentación) |
| **Necesitan Internet** | Salida a Internet de los grupos, actualizaciones de paquetes, descarga de ZIM y videos, **precarga de Squid**, NTP externo, NetBird |
| **Funcionan solo en la red local** | DHCP, DNS interno, NTP local, portal, DHIS2, prerregistro, consulta, biblioteca, videos, **documentos**, **caché ya almacenada en Squid**, SMB, monitoreo, respaldos |

### 3.4 Grupos de interés y "red independiente"

| Grupo | Red | Acceso | Internet | Proxy |
|---|---|---|---|---|
| Comunidad, visitantes y pacientes en sala | VLAN 40 `SaludMovil-Comunidad` (`10.20.40.0/24`, `fd5a:fc7e:d716:40::/64`) | Portal (aceptar condiciones, 8 h por MAC); luego biblioteca, videos, documentos, prerregistro | Sí, IPv4 con NAT, solo tras el portal | **HTTP por Squid (intercept)**; HTTPS directo, sin descifrar |
| Personal de salud | VLAN 10 `SaludMovil-Clinica` (WPA2) o puertos ether5–8 | DHIS2, SMB, consulta, contenido | Sí, IPv4 con NAT | No pasa por Squid (privacidad, decisión de la primera entrega 7.10) |
| Personal técnico | Plano de gestión: IPs `10.20.10.10–29` (puerto ether4) y NetBird | SSH, Grafana | Sí | No |
| Servidores (VMs) | `br-srv` | Solo los flujos de la matriz | Solo TCP 80/443 | **Explícito 3128** (opcional, para apt) |

Cada grupo tiene su direccionamiento, su DHCP, su política de firewall y su SSID: funciona "como una red independiente" (independencia lógica, primera entrega 10.1) y comparte la salida a Internet por NAT.

### 3.5 Cómo funciona el proxy (Squid) en el kit

1. Un celular de la Comunidad acepta el portal → su MAC entra al set `portal_ok`.
2. Pide `http://algo.com` → la cadena `nat prerouting` de `inet filtro` hace `redirect` del TCP 80 (destino fuera de `10.20.0.0/16`) al puerto 3129 de kit01. Sin aceptar, sigue yendo al portal como hoy.
3. Squid busca en su caché: si está fresco, responde (HIT); si no, lo pide por la WAN (MISS) y lo guarda según `refresh_pattern` (Tabla 19 de la primera entrega).
4. El HTTPS (443) sale directo por NAT, sin pasar por Squid: no se descifra (decisión D6, sección 7.8 de la primera entrega).
5. Las VMs pueden usar `10.20.20.10:3128` como proxy explícito para apt (paquetes `.deb` cacheados 90 días).
6. **Conmutación**: cuando `kit-internet` escribe `sin` en `/run/kit-internet/modo`, una unidad `systemd .path` activa `offline_mode on` en Squid (sirve lo guardado sin revalidar, dentro de `max_stale 3 days`); con `con`, lo desactiva y lanza la precarga.
7. **Privacidad**: `cache deny` para `.salud.movil`, `client_netmask`, `strip_query_terms`, `forwarded_for delete`, logs 7 días.

Lo que el proxy **no** hace, y lo decimos en la sustentación: no hace que Internet funcione sin conexión; no guarda HTTPS. La operación sin Internet descansa en el contenido local (Kiwix, Jellyfin, documentos).

### 3.6 Decisiones nuevas

| Decisión | Alternativa descartada | Motivo |
|---|---|---|
| Squid en el **host** kit01, no en una VM | VM o contenedor de proxy | El tráfico ya pasa por kit01; `redirect` local es lo más simple; no suma RAM de otra VM. Docker en el host está descartado porque reescribe el firewall |
| Caché de 20 GiB en un **LV nuevo** `ubuntu-vg/squid` | Caché en `/` | Si la caché se llena o se corrompe no afecta el sistema; se borra y se recrea. Quedan ~34 GiB libres en el VG |
| `offline_mode` activado por **unidad `.path`** que observa `/run/kit-internet/modo` | Modificar `kit-internet` (rol de Plataformas) | No toca lo que ya funciona; el modo sigue saliendo de una sola fuente |
| PDFs en **comunidad01** (`documentos.salud.movil`), publicados desde `contenido/documentos` de clinica01 | Servirlos desde kit01 | Es la VM del contenido público; reutiliza la publicación por rsync que ya existe |
| Purga en **clinica01** sobre el recurso `contenido` | Purga en comunidad01 | clinica01 es el origen; si se borrara en comunidad01, la publicación lo volvería a copiar. La publicación con `--delete` propaga el borrado |
| Transcodificación **previa** (una vez, H.264 480p) y reproducción directa | Transcodificación en vivo con Quick Sync | La GPU está en el host y Jellyfin en una VM; pasar la GPU exige *passthrough* o SR-IOV, con riesgo de dejar el host sin video de consola y sin beneficio medible para 8 flujos. Con 2 vCPU la transcodificación por software no escala |
| Sin SSL-Bump | Descifrar HTTPS | Privacidad y legalidad (decisión D6 de la primera entrega) |

### 3.7 Plan de direccionamiento (vigente, sin cambios)

| Red | Interfaz | IPv4 | Gateway | IPv6 | DHCP |
|---|---|---|---|---|---|
| Interna (VLAN 10) | `lan0.10` | 10.20.10.0/24 | 10.20.10.1 | fd5a:fc7e:d716:10::/64 | .100–.199 (8 h); admin .10–.28 por ether4 |
| Servidores | `br-srv` | 10.20.20.0/24 | 10.20.20.1 | fd5a:fc7e:d716:20::/64 | Estáticas |
| Comunidad (VLAN 40) | `br-com` | 10.20.40.0/24 | 10.20.40.1 | fd5a:fc7e:d716:40::/64 | .100–.250 (1 h) |
| WAN | `enp170s0` | 192.168.160.69/24 (laboratorio) | 192.168.160.1 | Sin RA | Fija |

| Host / servicio | IPv4 | IPv6 | Puerto nuevo |
|---|---|---|---|
| kit01 servicios (DNS, NTP, **Squid explícito**) | 10.20.20.10 | fd5a:fc7e:d716:20::10 | **3128/tcp** (solo desde las VMs) |
| kit01 en la Comunidad (portal, **Squid intercept**) | 10.20.40.1 | fd5a:fc7e:d716:40::1 | **3129/tcp** (solo MAC autorizadas, IPv4) |
| sw01 / ap01 | 10.20.10.2 / 10.20.10.3 | ::2 / — | — |
| clinica01 / comunidad01 | 10.20.20.11 / 10.20.20.12 | ::11 / ::12 | — |
| `documentos.salud.movil` (nuevo nombre) | 10.20.20.12 | ::12 | 80 (ya abierto) |

---

## 4. Plan de implementación

Hoy es 19/11; la sustentación es el 3/12. Hay 9 días hábiles. Cada actividad se prueba primero en el laboratorio virtual (`workspace-main/lab-virtual`) y luego en kit01, con reversión programada para lo que toque el firewall.

### Prioridad 1 · Indispensable (el enunciado pide proxy)

| # | Actividad | Por qué | Archivos | Verificación | Evidencia | Fecha |
|---|---|---|---|---|---|---|
| 1 | **Squid en kit01**: LV de 20 GiB, paquete, `squid.conf` (ACL, refresh_pattern de la Tabla 19, privacidad), 3128 en `.10` y 3129 intercept en `10.20.40.1` | Requisito "proxy local" del enunciado; rúbrica F2 | Nuevo rol `network-main/ansible/roles/kit01_squid/`, `network-main/kit01/squid/squid.conf.j2` y README, `platform-main/ansible/playbooks/squid.yml`, `platform-main/ansible/inventarios/kit/group_vars/all/squid.yml` | `squid -k parse`; `ss -tlnp` muestra 3128 y 3129 solo en esas IP; `curl -x http://10.20.20.10:3128` desde una VM: MISS y luego HIT | Salida de `curl -D -` con `X-Cache`, `squid -v`, `df -h /var/spool/squid` | 20–21/11 |
| 2 | **Firewall**: `redirect` del HTTP de la Comunidad autorizada al 3129; aceptar 3129 desde `br-com` autorizada y 3128 desde las VMs | Sin esto Squid no recibe tráfico | `network-main/kit01/nftables/nftables.conf.j2` (4 reglas nuevas, nada borrado), `network-main/kit01/nftables/flujos.yml` | `red-kit01.yml --check --diff` muestra solo esas reglas; desde `prueba01` aceptada, `curl -4 http://neverssl.com` llega con `Via`/`X-Cache` de Squid; sin aceptar, sigue el `302` al portal; `verificar-flujos.yml` sigue en verde | Diff de nftables, `nft list chain`, contadores, `access.log` | 21/11 |
| 3 | **Conmutación online/offline de Squid**: unidad `kit-squid-modo.path` + script que pone `offline_mode on/off` y recarga | Rúbrica F3 "conmuta inteligentemente" | En el mismo rol: `templates/kit-squid-modo.{path,service}.j2`, `templates/kit-squid-modo.j2` | Simular con `P09-sin-internet-remoto.sh`: en el journal `kit-squid-modo: offline_mode on`; un objeto ya cacheado responde HIT sin WAN; al terminar vuelve a `off` | Journal y `curl` con y sin WAN | 24/11 |

### Prioridad 2 · Para cumplir la rúbrica

| # | Actividad | Por qué | Archivos | Verificación | Evidencia | Fecha |
|---|---|---|---|---|---|---|
| 4 | **Documentos PDF offline**: carpeta `contenido/documentos` en el recurso SMB, módulo de publicación `documentos`, `http://documentos.salud.movil` en Caddy con listado navegable, registro DNS | Rúbrica F2 nivel 4 ("sitios estáticos y PDF sin conexión") | `platform-main/.../samba.yml` (carpeta), `publicacion` y `publicacion_destino` (módulo), `apps-main/comunidad01/caddy/Caddyfile`, zona DNS en `dns.yml` | Subir un PDF por SMB → aparece en `documentos.salud.movil` en ≤ 12 min; se abre sin WAN (P9) | Captura del listado y del PDF abierto con el cable WAN desconectado | 24–25/11 |
| 5 | **Portal por categorías con búsqueda local**: Salud / Educación / Ocio, tarjetas hacia cada libro de Kiwix, bibliotecas de Jellyfin y documentos; caja de búsqueda de texto completo en la biblioteca y filtro del catálogo | Rúbrica F3 interfaz, nivel 5 | `network-main/kit01/portal/paginas/inicio.html`, `estilo.css`, nuevo `catalogo.json` y `buscar.js` | Desde `prueba01` aceptada, `/inicio` muestra las 3 categorías; la búsqueda "dengue" devuelve resultados de la Wikipedia médica; funciona sin WAN | Capturas en celular | 25–26/11 |
| 6 | **Purga y cuotas de contenido**: script en clinica01 con cuotas por categoría y edad máxima; nunca toca `salud` ni los ZIM del rol; modo simulación por defecto; timer diario | Rúbrica F3 almacenamiento, nivel 5 | Nuevo rol `platform-main/ansible/roles/purga_contenido/`, variables en `contenido.yml`, `playbooks/clinica01.yml` | Con una cuota pequeña de prueba, `--simular` lista lo que borraría; en modo real borra el más antiguo y la publicación lo quita de comunidad01 | Salida del script, journal, `du -sh` antes y después | 26–27/11 |
| 7 | **Precarga y métricas de Squid**: lista corta de URL HTTP (variable, la llenan ustedes), timer que solo corre con Internet; script de reporte con tasa de aciertos por petición y por byte desde `access.log` | Rúbrica F2 nivel 5 y Tabla 24 de la primera entrega | En el rol `kit01_squid`: `kit-squid-precarga.j2`, `kit-squid-informe.j2` | `kit-squid-informe` muestra HIT % > 0 tras la precarga | Salida del informe | 27/11 |
| 8 | **Optimización y evidencia del SO**: `noatime,nofail` del LV de Squid, `fstrim.timer` activo, rotación de logs de Squid, límites de memoria | Rúbrica F2 instalación | En el rol `kit01_squid` y README | `findmnt /var/spool/squid`, `systemctl status fstrim.timer` | Salidas | 27/11 |
| 9 | **Documento técnico final** y **guion de sustentación** | Entregables | `kit-salud-lab-t04/final/Documento_Final_Infra_II.md` (+ DOCX), `kit-salud-lab-t04/final/guion-sustentacion.md` | Revisión del equipo; solo se marca como probado lo que tenga evidencia | — | 28/11–1/12 |
| 10 | **Prueba general y ensayo**: P1–P13 de Plataformas + pruebas nuevas S1–S5 (proxy, offline, documentos, portal, purga) | Que nada se haya roto | Scripts en `docs-main/pruebas/scripts/` (se suman los de Squid) | Todo en verde; `verificar-flujos.yml` OK | Registros de salida | 1–2/12 |

### Prioridad 3 · Si queda tiempo

- Sonda de Squid en Prometheus y recuadro en Grafana.
- apt de las VMs por el proxy explícito (cambia la configuración de las VMs; por eso no es indispensable).
- Registro del SNI con *peek and splice* (sin descifrar), si el paquete de Squid lo soporta.
- Transcodificación en vivo en Jellyfin (software, con límite) o Quick Sync con *passthrough*; solo con medición.
- Disco externo de 2–4 TB como PV nuevo y LV de contenido (no hay hardware hoy).

### Riesgos de esta fase

| Riesgo | Mitigación |
|---|---|
| Un error en nftables corta NetBird o SSH | Cambio solo aditivo; rol `kit01_firewall` con candidato en netns, comparación y reversión a los 300 s; probar antes en el laboratorio virtual |
| Squid consume más RAM de la prevista | `cache_mem 512 MB`, un solo *worker*; vigilar con node_exporter; bajar a 256 MB si hace falta |
| Los celulares no muestran contenido HTTP (casi todo es HTTPS) | Se acepta y se explica; la demostración del proxy usa sitios HTTP conocidos y apt |
| Falta de tiempo | Las actividades 1–3 primero; 4–8 son independientes y se pueden repartir |

### Reparto sugerido (según la primera entrega)

- **Adri** (red): actividades 2 y 10 (firewall, flujos, pruebas de aislamiento).
- **Daniel** (proxy, caché y portal): actividades 1, 3, 5 y 7.
- **Angy** (seguridad, energía e integración): actividades 4, 6, 8 y 9.

---

## 5. Lo que queda para confirmar

1. Las carpetas de este espacio son copias descargadas (`*-main`, sin `.git`). Los cambios se deben llevar a los repositorios reales (o a la máquina de control) antes de ejecutar Ansible.
2. La lista de URL para la precarga de Squid y los PDF iniciales los eligen ustedes (fuentes con licencia que permita redistribuirlos). No se inventan direcciones.
3. Antes de tocar kit01, ejecutar `ansible-playbook playbooks/red-kit01.yml --check --diff` para confirmar que el kit está igual a los repositorios.
