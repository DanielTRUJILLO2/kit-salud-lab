# Especificación de despliegue: kit sobre Raspberry Pi 5

Infraestructura II · Entrega final · 23/11/2026 · Reemplaza al Mini PC (Beelink EQi12) como servidor del kit.

> **Cómo leer este documento.** Es la especificación (qué se construye, con qué valores y cómo se comprueba). Cada fase tiene **criterios de aceptación** con un comando y el resultado esperado. Una fase no se da por terminada si su verificación falla. Lo marcado **[VERIFICAR]** es un dato que no se pudo confirmar desde los repositorios y se mide el día 1 en la Pi; nada de eso se presenta como hecho.

---

## 1. Contexto y decisión

El kit deja de usar el Mini PC. Una **Raspberry Pi 5** (kit de inicio) con un **disco externo de 1 TB por USB 3** asume todo lo que hacía `kit01`. El switch MikroTik CCR2004 (`sw01`) y el punto de acceso TP-Link TL-WA801ND (`ap01`) **no cambian**, ni de equipo ni de configuración.

Esto coincide con el diseño de la primera entrega de Infra II: la Raspberry Pi 5 como nodo de borde (decisión D1) con la WAN en un adaptador USB 3.0 Gigabit (sección 5.2, Tabla 8). La rúbrica de la Fase 1 nombra el hardware "RPi5/i5", así que el cambio queda alineado con ella.

### 1.1 Qué cambia y qué no

| Tema | Con el Mini PC | Con la Raspberry Pi 5 | Impacto |
|---|---|---|---|
| CPU / arquitectura | Intel i3-1220P, x86-64 | Cortex-A76 de 4 núcleos, **ARM64** | Cada imagen Docker debe existir para `linux/arm64` |
| RAM | 16 GB | **4 u 8 GB [VERIFICAR]** | Sin VMs; perfiles de servicios según la RAM (sección 4) |
| Disco | NVMe 500 GB interno | **1 TB externo por USB 3** (arranque y datos) | Más espacio para contenido (mejor para la rúbrica de almacenamiento) |
| Red | Dos NIC (WAN y trunk) | **Una NIC** (`eth0` integrada) + **adaptador USB‑Ethernet para la WAN** | La plantilla de netplan sirve tal cual; solo cambian los nombres de interfaz |
| Virtualización | KVM con `clinica01` y `comunidad01` | **No hay VMs**; los servicios corren en la Pi (systemd y Docker) | El firewall entre zonas se reescribe para un solo equipo (sección 6) |
| Sistema | Ubuntu Server 24.04 LTS | **Ubuntu Server 24.04 LTS para Raspberry Pi (arm64)** | Mismos paquetes y mismas versiones: se reutilizan los roles de Ansible |
| `sw01` y `ap01` | VLAN 10 y 40, `ether1` trunk | **Igual**, la Pi va en `ether1` | Ningún cambio en RouterOS ni en el AP |
| Direcciones IP y nombres | Plan `10.20.x` y `salud.movil` | **Igual** | Los clientes no notan el cambio |
| Transcodificación de video | No se usaba | La Pi 5 no tiene codificador por hardware | Se mantiene la conversión previa a H.264 480p y la reproducción directa |

### 1.2 Decisiones de esta especificación

| ID | Decisión | Alternativa descartada | Motivo |
|---|---|---|---|
| RP-1 | **Ubuntu Server 24.04 LTS arm64** | Raspberry Pi OS Lite (Debian 12) | Es el mismo sistema que usan todos los roles de Ansible (netplan, Kea 2.4, BIND 9.18, Chrony, Squid 6, nftables). Cambiar de sistema obligaría a reescribir roles |
| RP-2 | La Pi conserva el nombre lógico **`kit01`** y sus IP | Nombre nuevo (`pi01`) | El inventario, el DNS, el monitoreo y el firewall ya usan `kit01`; solo cambia el hardware |
| RP-3 | **Arranque desde el disco de 1 TB**, sin microSD en uso | Sistema en la microSD y datos en el disco | La microSD se desgasta con los logs y la caché, y falla con cortes de luz |
| RP-4 | Disco en **dos particiones**: sistema de 64 GiB y el resto en **LVM** (VG `kitvg`) con un volumen por uso | Una sola partición | Permite volúmenes con límites (caché, medios, base de datos), `noatime` y montaje `nofail`, como en el diseño |
| RP-5 | **WAN en un adaptador USB 3.0 a Gigabit Ethernet** (chip Realtek RTL8153 o ASIX AX88179, con controlador en el kernel) | WAN como VLAN 900 por `sw01`; Wi-Fi de la Pi como cliente | Separa físicamente la WAN y no exige cambiar `sw01`. **Si no consiguen el adaptador**, la alternativa es la VLAN 900 (sección 5.4) |
| RP-6 | Los servicios que estaban en las VMs pasan al **host**, conservando sus IP de servicio (`10.20.20.11` y `.12`) como direcciones adicionales del bridge `br-srv` | Una sola IP para todo | El DNS, el monitoreo y la política por servicio siguen igual: el firewall separa por IP de destino |
| RP-7 | **Docker con `iptables: false` e `ip6tables: false`** y contenedores con `network_mode: host` o puertos en `127.0.0.1` | Docker con sus reglas por defecto | Docker en el host del router reescribiría el firewall. Así nftables sigue siendo la única política |
| RP-8 | Un solo **Caddy** con `bind` a `.11` y a `.12` según el sitio | Dos Caddy | Menos RAM; la separación la hace el firewall por IP de destino |
| RP-9 | **Perfiles de servicios según la RAM** (sección 4); DHIS2 solo con 8 GB y si existen sus imágenes ARM64 | Desplegar todo siempre | Con 4 GB no caben DHIS2 y el resto a la vez |

---

## 2. Hardware y conexiones

### 2.1 Lista de materiales

| Elemento | Estado | Nota |
|---|---|---|
| Raspberry Pi 5 (kit de inicio): placa, caja con ventilador o disipador activo, **fuente oficial USB‑C de 27 W (5,1 V 5 A)**, microSD | Disponible | Con otra fuente, la Pi limita la corriente de los USB y el disco puede fallar |
| Disco externo de 1 TB por USB 3 | Disponible | **[VERIFICAR]** si es SSD o disco mecánico: un disco mecánico de 2,5" sin fuente propia puede necesitar más corriente; se comprueba con `vcgencmd get_throttled` (fase 1) |
| Adaptador USB 3.0 a Gigabit Ethernet | **Conseguir** | Ver RP-5 |
| 3 cables UTP Cat 5e o mejor | Disponible | Pi–`sw01`, Pi(WAN)–red del laboratorio, `sw01`–`ap01` |
| `sw01`, `ap01` con su inyector PoE | Disponible, sin cambios | |
| PC de administración | Disponible | Con Ansible (guía `docs/despliegue/preparacion.md`) y el vault |
| Monitor HDMI (micro-HDMI) y teclado USB | Recomendado | Solo para la instalación o si se pierde el acceso por red |

### 2.2 Conexiones físicas

| Desde | Hacia | Qué lleva |
|---|---|---|
| Pi `eth0` (puerto Ethernet integrado) | `sw01` `ether1` (`ether1-kit01`) | Trunk 802.1Q, VLAN 10 y 40 etiquetadas (**igual que antes**) |
| Pi adaptador USB‑Ethernet (puerto USB 3, **azul**) | Red del laboratorio (uplink) | WAN, IPv4 con NAT |
| Pi otro puerto USB 3 (azul) | Disco de 1 TB | Sistema y datos |
| `sw01` `ether2` | `ap01` (inyector PoE) | VLAN 10 y 40 (**igual**) |
| `sw01` `ether4` | PC de administración | VLAN 10, IP de administración `.10–.28` por DHCP (**igual**) |

Los puertos USB 2 (negros) no se usan para el disco ni para el adaptador.

---

## 3. Direccionamiento (sin cambios para los clientes)

| Red | Interfaz en la Pi | IPv4 | IPv6 | DHCP |
|---|---|---|---|---|
| WAN | adaptador USB (`wan0`, nombre fijado por MAC) | La del laboratorio: **[VERIFICAR]** si la red asigna la `192.168.160.69` fija usada por kit01 o una por DHCP | Sin RA | Fija o DHCP según el sitio |
| Interna (VLAN 10) | `lan0.10` sobre `eth0` | 10.20.10.1/24 | fd5a:fc7e:d716:10::1/64, fe80::1 | Kea .100–.199 (8 h); admin .10–.28 por `ether4` |
| Comunidad (VLAN 40) | `br-com` (puerto `lan0.40`) | 10.20.40.1/24 | fd5a:fc7e:d716:40::1/64, fe80::1 | Kea .100–.250 (1 h) |
| Servidores (virtual) | `br-srv` (puerto `srv-dummy0`) | 10.20.20.1, **.10** (DNS, NTP, Squid, monitoreo), **.11** (servicios clínicos), **.12** (servicios comunitarios) | ::1, ::10, ::11, ::12 | Fijas |

Los nombres `pacientes`, `consultas`, `archivos` apuntan a `.11`; `biblioteca`, `videos`, `registro`, `documentos`, `ca` a `.12`; `portal` a `10.20.40.1`. Es lo mismo que hoy: solo que `.11` y `.12` ahora son direcciones de la Pi y no de VMs.

---

## 4. Servicios y perfiles según la RAM

### 4.1 Presupuesto de memoria (estimado, a medir con `free -m` en la fase 7)

| Servicio | Dónde | RAM aproximada | Perfil 4 GB | Perfil 8 GB |
|---|---|---|---|---|
| Ubuntu, systemd, sshd, NetBird | host | 350 MB | ✅ | ✅ |
| Kea, radvd, BIND9, Chrony, nginx, portal, `kit-vecinos` | host | 250 MB | ✅ | ✅ |
| Squid (`cache_mem` + índice) | host | 256 MB + 200 MB (4 GB) / 512 MB + 400 MB (8 GB) | ✅ caché de 20 GiB | ✅ caché de 40 GiB |
| Caddy | Docker | 50–100 MB (tope 256 MB) | ✅ | ✅ |
| Kiwix | Docker | 100–300 MB (tope 512 MB) | ✅ | ✅ |
| Jellyfin | Docker | 250–300 MB (tope 1 GB) | ✅ | ✅ |
| Formularios (Flask) + PostgreSQL 16 | Docker | 250 MB | ✅ | ✅ |
| Prometheus + node_exporter + blackbox | host | 120 MB | ✅ | ✅ |
| Grafana | host | 330 MB | ⚠️ opcional | ✅ |
| rsyslog central, NUT, restic | host | 50 MB | ✅ | ✅ |
| Samba (recurso para subir contenido) | host | 50 MB | ✅ (sin AD) | ✅ |
| DHIS2 + PostGIS | Docker | 2–2,5 GB en uso | ❌ | ✅ solo si las imágenes ARM64 existen [VERIFICAR] |
| Samba AD DC + consulta de prerregistros con login AD | host + Docker | 200 MB | ❌ | ⚠️ si queda tiempo |
| **Total estimado** | | | **~2,8–3,2 GB** | **~5,5–6 GB con DHIS2** |

**Regla:** si `free -m` muestra menos de 400 MB disponibles en reposo, se quita Grafana (perfil 4 GB) o DHIS2 (perfil 8 GB), en ese orden.

### 4.2 Prioridad de lo que se despliega

1. **Indispensable para Infra II:** red y segmentación, DHCP, DNS, NTP, firewall, portal cautivo, Squid, biblioteca (Kiwix), videos (Jellyfin), documentos.
2. **Plataforma de atención:** prerregistro (formularios + PostgreSQL), monitoreo.
3. **Solo con 8 GB y tiempo:** DHIS2, Samba AD y consulta con login AD.

---

## 5. Procedimiento por fases

Cada fase indica **dónde** se ejecuta. "Pi" es una terminal en la Raspberry Pi (por SSH o con monitor y teclado). "Control" es el PC de administración en `platform/ansible/`. "Windows" es el PC con el que se graba el disco.

### Fase 0 · Rescatar lo útil del Mini PC (si todavía tienen acceso)

**Por qué:** ahorra horas de descarga y conserva los datos de prueba.

| Paso | Dónde | Comando |
|---|---|---|
| 0.1 | Control | `ansible-playbook playbooks/backups.yml` (copia restic en el disco USB de 500 GB, si lo siguen teniendo) |
| 0.2 | Control | Copiar los medios: `rsync -av -e "ssh -J kitsalud@100.90.225.113" kitsalud@10.20.20.12:/srv/medios/ ./medios-respaldo/` (unos 1,5 GB: ZIM y videos ya convertidos) |
| 0.3 | Control | Exportar la base de prerregistros si la van a conservar: `ssh -J kitsalud@100.90.225.113 kitsalud@10.20.20.11 "sudo docker exec dhis2-db-1 pg_dump -U dhis prerregistro" > prerregistro.sql` (el usuario `dhis` es el `DB_USERNAME` del compose de DHIS2) |

**Aceptación:** los ZIM tienen el mismo sha256 que en `contenido.yml` (`sha256sum medios-respaldo/zim/*.zim`).

### Fase 1 · Preparar la Pi y el disco

| Paso | Dónde | Qué hacer | Resultado esperado |
|---|---|---|---|
| 1.1 | Pi con la microSD del kit (Raspberry Pi OS), monitor y teclado | `sudo rpi-eeprom-update -a` y reiniciar; luego `sudo rpi-eeprom-config` | Firmware al día. `BOOT_ORDER` incluye USB (`4`); el de fábrica de la Pi 5, `0xf461`, ya prueba la microSD y luego el USB |
| 1.2 | Pi | `free -h` y `cat /proc/device-tree/model` | **Anotar la RAM real** (define el perfil). Modelo `Raspberry Pi 5 Model B` |
| 1.3 | Windows | Raspberry Pi Imager → *Other general-purpose OS → Ubuntu → Ubuntu Server 24.04.x LTS (64-bit)* → almacenamiento: **el disco de 1 TB** (¡no el disco de Windows!) | — |
| 1.4 | Windows, opciones de Imager (engranaje) | hostname `kit01`; usuario `kitsalud` con la contraseña del vault; habilitar SSH con contraseña; zona horaria `America/Bogota`; **sin Wi-Fi** | — |
| 1.5 | Windows, antes de expulsar | En la partición `system-boot` del disco, editar `user-data` y agregar al final: `growpart: {mode: "off"}` y `resize_rootfs: false` | Impide que el sistema ocupe todo el disco al primer arranque |
| 1.6 | Pi | Quitar la microSD, conectar el disco al USB 3 (azul) y `eth0` temporalmente a un puerto con Internet (o el adaptador USB a la WAN); encender | Arranca Ubuntu desde el disco |
| 1.7 | Pi | `lsblk -o NAME,SIZE,TYPE,MOUNTPOINT` | Disco `sda` de ~931 GiB con `sda1` (boot) y `sda2` (raíz, ~4 GiB) |
| 1.8 | Pi | `sudo parted /dev/sda`, y dentro de parted: `resizepart 2 64GiB`, responder `Yes` a la advertencia de partición en uso, y `quit`. Luego `sudo resize2fs /dev/sda2` | `df -h /` muestra unos 63 GiB |
| 1.9 | Pi | `sudo parted -s /dev/sda mkpart primary 64GiB 100%` · `sudo pvcreate /dev/sda3` · `sudo vgcreate kitvg /dev/sda3` | `sudo vgs` muestra `kitvg` de ~867 GiB |
| 1.10 | Pi | `sudo apt update && sudo apt full-upgrade -y && sudo reboot` | Sistema al día |
| 1.11 | Pi | `vcgencmd get_throttled` | `throttled=0x0`. Cualquier otro valor: fuente o consumo del disco insuficiente; revisar antes de seguir |
| 1.12 | Pi | Instalar NetBird (guía `docs/despliegue/kit01.md`) y registrarla con su clave de configuración | `netbird status` en `Connected`; anotar la IP `100.x.y.z` |
| 1.13 | Pi | Verificar imágenes ARM64: `docker manifest inspect dhis2/core:2.42.6.0 \| grep -c arm64` y lo mismo con `postgis/postgis:16-3.5` (después de la fase 4, cuando Docker esté instalado) | **[VERIFICAR]** `≥ 1` = existe para ARM64. Si da 0, DHIS2 queda fuera (perfil sin DHIS2) |

**Aceptación de la fase 1:** arranque desde el disco sin microSD, `/` de ~63 GiB, VG `kitvg` creado, `throttled=0x0`, NetBird conectado, RAM anotada.

**Si algo falla:** si no arranca desde USB, volver a 1.1 y revisar `BOOT_ORDER`. Si `resizepart` se niega, hacerlo desde otra máquina Linux con el disco conectado. Si `get_throttled` no da `0x0`, usar la fuente oficial de 27 W o un disco con fuente propia.

### Fase 2 · Inventario de Ansible para la Pi

**Dónde:** Control, en los repositorios.

| Archivo | Cambio |
|---|---|
| `platform/ansible/inventarios/kit/hosts.yml` | `kit01: ansible_host: <IP NetBird de la Pi>`. Quitar `clinica01`, `comunidad01` y `prueba01` del grupo `vms`/`pruebas` |
| `platform/ansible/inventarios/kit/host_vars/kit01.yml` | `iface_lan: eth0` **[VERIFICAR con `ip -br link`]**; `iface_wan: wan0` con `wan.mac: "<MAC del adaptador>"` (netplan lo renombra); `comun_admin_grupos_extra: [docker]`; `kit01_firewall_comprobaciones: []` (ya no hay VMs que comprobar); datos de `wan` del sitio |
| `platform/ansible/inventarios/kit/group_vars/all/squid.yml` | `squid_lv_vg: kitvg`; con 4 GB: `squid_cache_mem_mb: 256`, `squid_cache_disco_mb: 16384`, `squid_lv_tamano: 20g`; con 8 GB: `512`, `32768`, `40g` |
| `platform/ansible/inventarios/kit/group_vars/all/red.yml` | Sin cambios |

**Aceptación:** `ansible kit01 -m ping` responde `pong` por NetBird; `ansible kit01 -m setup -a 'filter=ansible_architecture'` dice `aarch64`.

### Fase 3 · Red, firewall y servicios de red (sin conectar todavía a `sw01`)

**Dónde:** Control. La Pi solo tiene la WAN conectada.

| Paso | Playbook | Notas |
|---|---|---|
| 3.1 | `ansible-playbook playbooks/comun.yml` | Usuario, sshd y zona horaria, igual que en kit01 |
| 3.2 | `ansible-playbook playbooks/red-kit01.yml --check --diff` y luego sin `--check` | **Con la plantilla de firewall nueva de un solo equipo** (sección 6) y la restauración programada. En el primer despliegue: `-e kit01_firewall_sondas=false` (lo dice la guía de despliegue) |
| 3.3 | `dhcp.yml`, `dns.yml`, `ntp.yml` | Kea, radvd, BIND9 (+RPZ sin Internet) y Chrony |
| 3.4 | `portal.yml`, `vecinos.yml` | Portal cautivo y vecinos IPv6 |
| 3.5 | `squid.yml` | Proxy (rol `kit01_squid` con `kitvg`) |

**Aceptación (en la Pi):**

| Comando | Resultado esperado |
|---|---|
| `ip -br addr` | `wan0` con la IP de la WAN; `lan0.10`, `br-com`, `br-srv` con sus direcciones (`br-srv` con .1, .10, .11, .12) |
| `sudo nft list tables` | `inet filtro`, `ip nat_kit` y las tablas de NetBird; **sin** `bridge filtro_vms` |
| `systemctl is-active kea-dhcp4-server kea-dhcp6-server radvd named chrony nginx kitsalud-portal squid` | Todos `active` |
| `dig @10.20.20.10 biblioteca.salud.movil A +short` | `10.20.20.12` |
| `dig @10.20.20.10 ubuntu.com A +short` | Una IP pública (recursión con Internet) |
| `ss -tlnp \| grep -E ':(53\|80\|3128\|3129) '` | BIND en .10, nginx en 10.20.40.1:80, Squid en .10:3128 y 10.20.40.1:3129; nada en `0.0.0.0` |

### Fase 4 · Conectar el kit (corte)

**Dónde:** en el laboratorio, con `sw01` y `ap01` encendidos.

1. Apagar el Mini PC (si sigue conectado) y desconectar su cable de `ether1`.
2. Conectar `eth0` de la Pi a `ether1` de `sw01`.
3. En `sw01` (por SSH desde la Pi: `ssh admin@10.20.10.2`): `/interface print` → `ether1-kit01` en `R` (running).

**Aceptación:**

| Desde | Comando | Resultado esperado |
|---|---|---|
| Pi | `ping -c 3 10.20.10.2` y `ping -c 3 10.20.10.3` | Responden `sw01` y `ap01` |
| Control | `network/ap/revisar-ap.sh` (lo copia a la Pi y lo ejecuta con la clave del vault) | 17 de 17 |
| Celular en `SaludMovil-Comunidad` | Abrir cualquier página HTTP | Aparece el portal (P5) |
| PC en `ether4` | `ip addr` (o `ipconfig`) | Dirección `10.20.10.1x` (opción 82) |

### Fase 5 · Contenido y aplicaciones en Docker

| Paso | Dónde | Qué hacer |
|---|---|---|
| 5.1 | Control | Rol `docker` con `/etc/docker/daemon.json` = `{"iptables": false, "ip6tables": false, "log-driver": "journald"}` (RP-7) |
| 5.2 | Control | LV de medios: `lvcreate -n medios -L 600G kitvg`, `ext4`, montado en `/srv/medios` con `noatime,nofail`. LV de base de datos: `lvcreate -n bd -L 20G kitvg` en `/srv/postgres` |
| 5.3 | Pi | Copiar los medios rescatados en la fase 0 a `/srv/medios` (o dejar que los roles `kiwix` y `jellyfin` los descarguen) |
| 5.4 | Control | Roles `kiwix`, `jellyfin`, `caddy` y `formularios` apuntando a `kit01` (en vez de `comunidad01`), con Caddy en `bind 10.20.20.12 fd5a:fc7e:d716:20::12` para los sitios comunitarios |
| 5.5 | Control | PostgreSQL 16 (`postgres:16`, imagen oficial multiarquitectura) solo en `127.0.0.1:5432` con la base `prerregistro` y el usuario `formularios` de solo `INSERT` (mismo esquema de `apps/clinica01/dhis2/prerregistro.sql`); restaurar el volcado de la fase 0 si existe |
| 5.6 | Control | Documentos: carpeta `/srv/medios/documentos/{salud,educacion,ocio}` y sitio `documentos` en Caddy (actividad 4). Sin VMs no hace falta la publicación por rsync: el personal sube los archivos a un recurso Samba `contenido` (sin AD, usuario local) que apunta a `/srv/medios`, abierto solo a la Interna |
| 5.7 | Control (perfil 8 GB y fase 1.13 positiva) | DHIS2 y PostGIS con `mem_limit` (DHIS2 2 GB) y Caddy en `bind 10.20.20.11` para `pacientes` |

**Aceptación:**

| Desde | Comando | Resultado esperado |
|---|---|---|
| Pi | `docker ps --format '{{.Names}} {{.Status}}'` | Todos `Up` |
| Pi | `sudo nft list ruleset \| grep -c DOCKER` | `0` (Docker no tocó el firewall) |
| Cliente de la Comunidad con portal aceptado | `curl -4 -I http://biblioteca.salud.movil/` y `-6` | `200` |
| Celular | `http://videos.salud.movil` | Un video se reproduce sin cortes |
| Cliente | `./P15-documentos.sh` | Todo `OK` |
| Cliente de la Comunidad | `curl -k https://registro.salud.movil/` | `200` y el formulario guarda un registro |
| Cliente de la Comunidad | `curl -4 -m 5 http://10.20.20.11/` | Sin respuesta (bloqueado, servicios clínicos) |

### Fase 6 · Monitoreo, logs y operación

| Paso | Qué |
|---|---|
| 6.1 | `monitoreo.yml` con `monitoreo_nodos` vacío (ya no hay VMs) y las sondas apuntando a `.11`/`.12` de la Pi; Grafana solo en el perfil 8 GB |
| 6.2 | `registros.yml` (rsyslog central) y `nut.yml` (UPS lógica: el apagado ordenado ahora es solo `docker compose down` y `poweroff`) |
| 6.3 | `backups.yml` hacia el disco USB de 500 GB si lo conservan; si no, un LV `respaldo` en `kitvg` y se documenta el riesgo de copia en el mismo disco |

**Aceptación:** `systemctl --failed` vacío; Prometheus con todas las sondas en `1`.

### Fase 7 · Pruebas de aceptación y evidencia

| Prueba | Qué demuestra | Cómo |
|---|---|---|
| P1, P2 | DHCP, IPv6 y DNS por grupo | Celular en cada SSID; `P01-cliente.sh`, `P02-dns.sh` |
| P3, P10 | Aislamiento entre grupos (IPv4 e IPv6) | `P03-aislamiento.sh`, `P10-firewall-ipv6.sh` desde la Comunidad |
| P4 | Acceso a los servicios locales | `P04-acceso-local.sh` |
| P5 | Portal cautivo | `P05-portal.sh --aceptar` |
| P8 | Hora local | `P08-tiempo.sh` |
| P9 | Sin Internet | Desconectar el cable de la WAN y repetir P4, P15 |
| P12 | Arranque automático | `sudo reboot` y todo en verde sin intervenir |
| P14 | Proxy Squid | `P14-proxy.sh` desde la Comunidad |
| P15 | Documentos sin conexión | `P15-documentos.sh` |
| Recursos | Que la Pi aguanta | `free -m`, `vcgencmd measure_temp`, `vcgencmd get_throttled` con 3 celulares reproduciendo video |

**Pruebas remotas sin `prueba01`:** como ya no hay VM de prueba, se crea un cliente de la Comunidad dentro de la Pi con un *network namespace* conectado a `br-com` (técnica ya usada en el laboratorio virtual): `ip netns add prueba-com`, un par `veth` con un extremo en `br-com` y `dhclient` dentro del namespace. Los scripts de cliente se ejecutan con `sudo ip netns exec prueba-com bash scripts/P05-portal.sh`. Se agrega un script `en-netns.sh` que reemplaza a `en-prueba01.sh`.

---

## 6. Firewall para un solo equipo (cambio de la matriz de flujos)

Con VMs, el tráfico hacia `clinica01` y `comunidad01` pasaba por la cadena `forward`. Ahora `.11` y `.12` son direcciones de la Pi, así que ese tráfico entra por la cadena **`input`**. Se crea una plantilla nueva `network/kit01/nftables/nftables-pi.conf.j2` (y una variable `kit01_firewall_plantilla`) sin tocar la de kit01, para poder volver al Mini PC si hiciera falta.

| Flujo | Antes (Mini PC) | Ahora (Pi) |
|---|---|---|
| F-05 Interna → DHIS2 y SMB (.11: 443, 445) | `forward` hacia `br-srv` | `input` con `ip daddr .11` |
| F-07 Interna → biblioteca, videos, registro, documentos (.12: 80, 443) | `forward` | `input` con `ip daddr .12` |
| F-09 Comunidad con portal → .12 (80, 443) | `forward` con `@portal_ok` | `input` con `@portal_ok` e `ip daddr .12` |
| F-20 Comunidad → Interna y .11 | `forward` bloqueado | Bloqueado en `forward` (Interna) y en `input` (.11, SSH, monitoreo) |
| F-22 Eco Interna → servidores | `forward` | `input` |
| F-11, F-12 (entre VMs) | Tabla `bridge filtro_vms` | **Desaparecen** (todo es local en `127.0.0.1`); se quita la tabla `bridge` |
| F-02, F-13, F-14, F-25 (kit01 → VMs) | `output` hacia `br-srv` | **Desaparecen** |
| F-17 (VMs → Internet 80/443) | `forward` | Cubierto por `salida_wan` del host (apt, Docker) |
| F-26 Squid explícito | VMs → .10:3128 | Solo el propio host (apt, precarga); se quita la regla de entrada |
| F-27 Squid intercept, F-08 portal, F-03 DNS/NTP, F-10, F-24, F-18, F-01, F-21 | — | **Sin cambios** |

Cada servicio publicado en Docker escucha **solo** en la IP que le corresponde (`.11`, `.12`) o en `127.0.0.1`, así que una regla por IP de destino basta para separar lo clínico de lo comunitario.

**Aceptación:** `nft -c -f` sin errores; `verificar-flujos.yml` adaptado (sin los flujos de VMs) en verde; desde la Comunidad: `.12` abierto tras el portal, `.11` y la Interna bloqueados, en IPv4 e IPv6, con cada intento en `journalctl -k | grep fw-drop`.

---

## 7. Riesgos

| Riesgo | Prob. | Impacto | Mitigación |
|---|---|---|---|
| La Pi tiene 4 GB y no alcanza | Media | Alto | Perfiles de la sección 4; medir en la fase 1 |
| DHIS2 o PostGIS sin imagen ARM64 | Media | Medio | Comprobación 1.13; la plataforma de prerregistro sigue con PostgreSQL oficial (multiarquitectura) |
| No consiguen el adaptador USB‑Ethernet | Media | Alto | WAN por VLAN 900: puerto de acceso en `sw01` (por ejemplo `ether5`, PVID 900) hacia el uplink y `vlan900` en el trunk; requiere cambiar `sw01.rsc` y la plantilla de netplan |
| Disco mecánico sin energía suficiente | Baja | Alto | Fuente oficial de 27 W; `get_throttled`; disco con fuente propia |
| Temperatura con carga | Baja | Medio | Ventilador del kit; `vcgencmd measure_temp` < 80 °C en la prueba de carga |
| Un error de firewall deja la Pi sin acceso | Media | Alto | Restauración programada del rol, NetBird siempre permitido, monitor y teclado a mano |
| Falta de tiempo (8 días hábiles) | Alta | Alto | Orden de prioridad de la sección 4.2; DHIS2 al final |

---

## 8. Cronograma (hasta la sustentación del 3/12)

| Fecha | Fase | Hito verificable |
|---|---|---|
| 24/11 | 0, 1, 2 | Pi arrancando desde el disco, RAM anotada, Ansible con `pong` |
| 25/11 | 3 | Servicios de red activos y DNS respondiendo |
| 26/11 | 4 | Kit conectado: portal en un celular, P1, P2, P3, P5 |
| 27/11 | 5 | Biblioteca, videos, documentos y prerregistro; P4, P14, P15 |
| 28/11 | 6 | Monitoreo y reinicio (P12) |
| 29–30/11 | Actividades 5 y 6 del plan | Portal por categorías y purga con cuotas |
| 1/12 | 7 | Todas las pruebas, sin Internet (P9), evidencia |
| 2/12 | — | Documento final y ensayo |

---

## 9. Trabajo de código que esta especificación genera

**Implementado el 23/11/2026** en los repositorios y validado fuera del kit: ver `06-implementacion-raspberry-pi.md`. Dato nuevo de esa implementación: `postgis/postgis:16-3.5` **no tiene imagen ARM64** (sí `dhis2/core`), así que DHIS2 queda fuera del perfil base.

1. Plantilla `nftables-pi.conf.j2` y variable de selección en `kit01_firewall` (sección 6).
2. Ajustes de `squid.yml` (VG `kitvg`, tamaños por perfil) y quitar la regla F-26 de entrada en el perfil Pi.
3. Rol `docker` con `daemon.json` sin iptables y roles de apps con destino `kit01` y `bind` por IP.
4. PostgreSQL independiente para `prerregistro` (perfil sin DHIS2).
5. Recurso Samba `contenido` sin AD.
6. `en-netns.sh` y `flujos.yml` sin los flujos de VMs.
7. Actualizar el documento técnico final con el hardware real y los resultados medidos.
