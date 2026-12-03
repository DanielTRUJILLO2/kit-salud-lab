# Laboratorio virtual T04: resumen de ejecución y evidencias

Fecha de ejecución: 11 de noviembre de 2026 (hito H5).
Anfitrión: Windows 11, VirtualBox 7.2.16, 15,6 GB de RAM.
Sistema invitado: Debian 12.15 (bookworm), kernel 6.1.0-54-amd64. ISO `debian-12.15.0-amd64-netinst.iso`, SHA-256 verificado.

## 1. Resultado de las pruebas

| Prueba | Qué se verificó | Resultado | Evidencia |
|---|---|---|---|
| P1 | `cliente-com` recibe IPv4 del rango .50 a .250 (10.77.30.134), ruta por defecto vía 10.77.30.1, `nameserver 10.77.30.1` y `search salud.movil`, dirección SLAAC `fd4b:2c91:7e08:30:…`, ruta `fd4b:2c91:7e08::/48` de origen `ra` y ninguna ruta IPv6 por defecto | **Aprobada** (después de la corrección C3) | `18_…`, `20_…`, `21_…` |
| P1 (RA) | El RA de kit-edge anuncia router lifetime 0 s, el prefijo /64 con banderas onlink y auto, la ruta /48 (RFC 4191) con 1800 s y el RDNSS `fd4b:2c91:7e08:30::1` | **Aprobada** | `20_prueba_P1_captura_RA.txt` |
| P2 | `pacientes` resuelve a A 10.77.20.11 y AAAA `…:20::11`; AAAA de `biblioteca` consultado por IPv6; `curl http://biblioteca.salud.movil` responde "biblioteca (prueba)" | **Aprobada** | `22_prueba_P2_cliente-com.txt` |
| P3 | Sin firewall, la comunidad llega a `pacientes`. Con el firewall, `curl http://10.77.20.11` y `curl http://pacientes.salud.movil` agotan el tiempo (código 28) | **Aprobada** | `22_…`, `25_…` |
| P4 | Con el firewall, `biblioteca` y `registro` siguen accesibles por nombre | **Aprobada** | `25_…` |
| P10 | IPv6: `[…:20::11]` bloqueado (código 28) y `[…:20::12]` permitido | **Aprobada** | `25_…` |
| Registro | Los intentos bloqueados aparecen en `journalctl -k` con el prefijo `FW-DROP-COM`, en IPv4 e IPv6 | **Aprobada** | `26_…` |
| RD5 | Después de reiniciar las 3 VMs, dnsmasq, radvd, unbound, nftables, named y nginx arrancan solos, y P1, P2 y P3 se mantienen | **Aprobada** | `27_reinicio_completo_RD5.txt` |

Otras comprobaciones hechas en el camino:
- Las tramas 802.1Q pasan por la red interna `trunk` de VirtualBox con Intel PRO/1000 MT y modo promiscuo "Permitir todo". No hizo falta `ethtool -K … rxvlan off` (filas 2 y 3 de "Problemas frecuentes").
- La cadena DNS funciona: cliente → Unbound (kit-edge) → BIND9 (kit-srv, 10.77.20.15), en IPv4 e IPv6 (`16_…`).
- Las 3 VMs tienen hostname, machine-id, claves SSH y MAC distintos (`06_…`).

## 2. Índice de evidencias

| Archivo | Contenido |
|---|---|
| `00_instalacion_kit-edge.txt` | Sistema instalado: versión, kernel, RAM, disco y usuario |
| `01_paso2_preparar_base.txt` | Paso 2: paquetes, `8021q`, GRUB (`net.ifnames=0`) e `interfaces` base |
| `02_paso3_adaptadores_kit-edge.txt` | Paso 3: adaptador 1 en red interna `trunk` con promiscuo allow-all; adaptador 2 en NAT con 2222→22 |
| `03_paso3_verificar_eth0_eth1.txt` | `eth0` UP sin IPv4, `eth1` con IP por NAT y módulo 8021q cargado |
| `04_paso4_clones.txt` | Clones completos con MAC nuevas, puertos 2223 y 2224, kit-srv con 1,5 GB |
| `05_paso4_identidad_*.txt`, `05b`, `05c` | Hostname, `/etc/hosts`, machine-id y claves SSH de cada clon, más la corrección C2 |
| `06_paso4_verificacion_clones.txt` | Verificación de que las 3 VMs no comparten identificadores |
| `07_…`, `08_…` | Paso 5: VLAN 10, 20, 30 y 99 en kit-edge, `vlan protocol 802.1Q id 30` y reenvío activo |
| `09_paso6_dnsmasq.txt` | Paso 6: `dnsmasq --test`, servicio activo con "DNS disabled" y 3 rangos DHCP |
| `10_paso7_radvd.txt` | Paso 7: `radvd --configtest` y servicio activo |
| `11_paso8_unbound.txt` | Paso 8: `unbound-checkconf` sin errores y puerto 53 en las 8 direcciones |
| `12_…`, `13_…` | Paso 9: red de kit-srv (6 IPv4 y 6 IPv6 en VLAN 20), rutas y ping a kit-edge |
| `14_paso9_kit-srv_bind9.txt` | Paso 9: `named-checkconf`, `named-checkzone` (serial 2026111101) y consultas A/AAAA |
| `15_paso9_kit-srv_nginx.txt` | Paso 9: `nginx -t` y una IP por servicio en IPv4 e IPv6 |
| `16_paso9_kit-edge_unbound_hacia_bind.txt` | Resolución a través de Unbound; falla en 127.0.0.1 (observación O1) |
| `17_…`, `19_…` | Paso 10: configuración de `cliente-com` y corrección C3 |
| `18_…`, `20_…`, `21_…` | Prueba P1 (la 18 es antes de la corrección C3, la 21 después) |
| `22_prueba_P2_cliente-com.txt` | Prueba P2 |
| `23_…`, `24_…` | Sección 13: `nft -c` (sintaxis OK) y reglas aplicadas |
| `25_…`, `26_…` | Pruebas P3, P4 y P10, y el log `FW-DROP-COM` |
| `27_reinicio_completo_RD5.txt` | Arranque automático después de reiniciar |

Configuraciones finales, sin contraseñas: `../repo/kit-edge`, `../repo/kit-srv` y `../repo/cliente-com` (entregable E7).
Scripts que ejecutan cada paso: `../lab/`.

## 3. Desviaciones respecto de la guía (decisiones de ejecución)

| # | Desviación | Motivo |
|---|---|---|
| D1 | Debian se instaló de forma desatendida (`VBoxManage unattended install` con el preseed `lab/debian_preseed_kit.cfg`), con las mismas respuestas del paso 1: hostname `kit-edge`, dominio `salud.movil`, una sola partición, solo SSH server y standard utilities, GRUB en `/dev/sda` | Para poder automatizar la instalación sin la consola gráfica |
| D2 | El usuario `danny` entra por SSH con llave y tiene `sudo` sin contraseña. Esto reemplaza al `su -` interactivo | Para poder ejecutar los comandos y capturar la salida. Solo aplica al laboratorio |
| D3 | Se usó Debian 12.15, la última versión de la rama 12 | La guía pide "12.x" |
| D4 | No se creó `cliente-cli` (es opcional) | Ahorro de RAM y disco |
| D5 | El firewall se aplicó con una reversión automática a los 120 s si no se confirmaba el acceso (`lab/paso11_aplicar.sh`) | Es la medida del riesgo R5 del informe. No hizo falta revertir |

## 4. Correcciones necesarias en la guía (hallazgos)

| # | Paso | Problema observado | Corrección propuesta |
|---|---|---|---|
| C1 | 3 y 10 | `eth1` (NAT en el **adaptador 2**) recibe **10.0.3.15**, no 10.0.2.15. VirtualBox asigna 10.0.(n+1).0/24 al NAT del adaptador n. Con la guía tal como está, `cliente-com` queda con una IP fuera de su red NAT y se pierde el SSH | En el paso 3, decir "`eth1` con 10.0.3.15". En el paso 10, usar `address 10.0.3.15/24` |
| C2 | 4 | `rm /etc/machine-id` + `systemd-machine-id-setup` **no** genera un ID nuevo: lo copia de `/var/lib/dbus/machine-id`, que también viene clonado ("Initializing machine ID from D-Bus machine ID"). `cliente-com` quedó con el mismo ID que `kit-edge` | `rm -f /etc/machine-id /var/lib/dbus/machine-id`, luego `systemd-machine-id-setup`, luego `ln -sf /etc/machine-id /var/lib/dbus/machine-id` |
| C3 | 10 | El cliente recibe una **ruta IPv6 por defecto vía `fe80::2` en `eth1`**, que viene del RA del NAT de VirtualBox, y una dirección `fd17:…`. Esto contradice el resultado esperado de P1 ("ninguna ruta IPv6 por defecto"), aunque no es culpa de kit-edge | Añadir a `/etc/sysctl.d/99-lab.conf`: `net.ipv6.conf.eth1.accept_ra = 0` y `net.ipv6.conf.eth1.autoconf = 0` |
| C4 | 8 | Unbound permite `127.0.0.0/8` pero no escucha en `127.0.0.1`: `dig @127.0.0.1` devuelve "connection refused". kit-edge no puede usarse a sí mismo como resolvedor | Añadir `interface: 127.0.0.1` y `interface: ::1` |

## 5. Observaciones para el informe

- **O1. RDNSS en Debian.** El RA incluye RDNSS, pero el cliente Debian con ifupdown no lo usa (`resolv.conf` muestra solo 10.77.30.1, que llega por DHCPv4). Para usar el DNS por IPv6 hace falta `rdnssd` o systemd-networkd. En Android sí se usa, por eso el informe lo justifica (§6.6).
- **O2. RA de despedida.** Al reiniciar radvd, este envía primero un RA con todos los tiempos de vida en 0 (ruta /48 y RDNSS incluidos). Los clientes pierden la ruta /48 por un instante hasta el RA siguiente. Conviene tenerlo en cuenta en mantenimiento: evaluar `systemctl reload radvd` y comprobar con tcpdump que no envía el RA de despedida (no verificado).
- **O3. Aviso de radvd.** `AdvRDNSSLifetime <= 2*MaxRtrAdvInterval would allow stale DNS servers to be deleted faster`. No impide que funcione; se puede subir `AdvRDNSSLifetime` o fijar `MaxRtrAdvInterval`.
- **O4. NTP.** El cliente intenta sincronizar la hora con servidores NTP públicos (UDP 123, vía systemd-timesyncd) y el firewall lo bloquea y lo registra. Esto confirma la necesidad de `ntp.salud.movil` (chrony en kit-edge, R3), que no estaba en el alcance de T04.
- **O5. Regla de log con límite.** `limit rate 5/minute log … drop` solo coincide mientras no se supera el límite. Lo que lo excede igual se descarta por la política `drop`, pero el contador subestima los intentos. Si se quiere contar todo, separar `counter` de `limit … log`.
- **O6. Diferencias con el informe que hay que reflejar.** La guía usa radvd en lugar de dnsmasq para el RA (el informe dice dnsmasq en D4 y §6.6). La clínica tiene permitido el puerto 80 además del 443. No se probó DHCPv6.
- **Recursos usados.** kit-edge: 1 GB de RAM y ~1,7 GB de disco. kit-srv: 1,5 GB de RAM. cliente-com: 1 GB. En total caben en un PC de 16 GB.

## 6. Capturas de pantalla

`evidencias/capturas/E00.png` a `E33.png` son capturas reales de la ventana de PowerShell del anfitrión conectada por SSH a cada VM, más el administrador de VirtualBox (`E00`) y la pantalla de las VMs (`E33`). Se tomaron el 11/11/2026 entre las 23:50 y las 24:00 con `lab/capturar_todo.ps1`. `E08` y `E22` muestran en pantalla los registros originales de C2 y C3, porque esos estados ya se corrigieron. El número `E..` del archivo no es el número de evidencia del informe; la correspondencia está en el Anexo A del informe.

## 7. Ampliación del 12/11/2026

| Qué | Resultado | Evidencia |
|---|---|---|
| C4 aplicada en kit-edge (`interface: 127.0.0.1` y `::1`) | `dig @127.0.0.1` y `dig @::1` responden | `29_paso12_kit-edge_C4_NAT44.txt`, `capturas/E34.png` |
| NAT44 en kit-edge (tabla `ip nat`, masquerade por eth1; forward de VLAN 10, 30 y 99 hacia eth1) | cliente-com sale a Internet (HTTP 200) y `pacientes` sigue bloqueado | `capturas/E34.png`, `E35.png` |
| `cliente-cli` (VLAN 10, puerto 2225), clon de cliente-com con C2 y C3 | 10.77.10.174, SLAAC y ruta /48; llega a `pacientes` por IPv4 e IPv6 | `30_…`, `31_prueba_clinica_cliente-cli.txt`, `E36.png` a `E39.png` |
| Guía corregida (C1 a C4, NAT44, cliente-cli, historial de cambios) | `docs/guia-laboratorio-T04.md` (original en `docs/guia-laboratorio-T04.original.md`) | |

## 8. Servicios del 12/11/2026 (en orden de prioridad)

| Qué | Resultado | Evidencia |
|---|---|---|
| cliente-adm (VLAN 99, puerto 2226) | 10.77.99.137, SSH a kit-edge y kit-srv, `pacientes` e Internet | `32_…`, `35_matriz_2226.txt`, `capturas/E40`, `E41` |
| Firewall alineado con la Tabla 16 / Anexo A.1 | Clínica y administración: Internet solo TCP 80/443; comunidad sin Internet hasta el portal | `33_firewall_tabla16.txt`, `E52`, `E41` |
| **C5** enrutamiento asimétrico VLAN 99 ↔ kit-srv | Corregido con enrutamiento por origen (tabla 20) en kit-srv | `34_…`, `E42` |
| NTP: chrony en kit-edge (local stratum 10) | kit-srv, cliente-cli y cliente-adm sincronizan; la comunidad no (Tabla 16). Resuelve O4 | `36_…`, `37_…`, `E43`, `E44` |
| kit-edge usa su Unbound (`127.0.0.1`) | Los DNS que entregó el NAT de VirtualBox dejaron de responder | `E50` |
| DHCPv6 sin estado (dnsmasq) + bandera O (radvd) | Reply con DNS y `salud.movil` | `38_…`, `39_…`, `E45` |
| Squid 5.7 (Anexo A.2, caché 1 GB) | Explícito: MISS y luego HIT; apt de kit-srv usa el proxy | `40_…`, `41_…`, `E46`, `E47` |
| O2 radvd | `reload` no envía RA de despedida; `restart` sí | `43_…`, `E48` |
| O3 radvd | Falso positivo de radvd 2.19 (sale con cualquier valor) | `38_…` |
| O5 contador | Regla de log y regla de descarte separadas; el contador cuenta todo | `E49` |
| RD5 con 5 VM | Todo arranca solo | `44_…`, `E50` |
| Portal cautivo (nodogsplash) | **Pendiente**: no hay paquete en Debian 12; compilar desde GitHub requiere autorización | — |
