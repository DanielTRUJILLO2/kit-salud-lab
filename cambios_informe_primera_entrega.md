# Cambios para el informe de la primera entrega (resultado del laboratorio T04)

Fecha: 12 de noviembre de 2026. Fuente: ejecución del laboratorio virtual T04 (ver `Informe_Laboratorio_T04_con_capturas.docx`).

El informe de la primera entrega está en PDF (`Primera_Entrega_Infraestructura_II_Adri_Daniel_Angy.pdf`), así que estos cambios se deben aplicar en el documento fuente del grupo.

## 1. Cambios obligatorios

| # | Dónde | Dice hoy | Debe decir | Evidencia |
|---|---|---|---|---|
| 1 | D4, §6.6, Tabla 10 y Tabla 29 | dnsmasq entrega DHCPv4, los anuncios IPv6 (RA) y DHCPv6 | dnsmasq entrega **DHCPv4**; **radvd** envía los RA con router lifetime 0, el prefijo /64, la opción de ruta `fd4b:2c91:7e08::/48` (RFC 4191) y el RDNSS. Motivo: radvd permite anunciar la ruta /48 que exige §6.5 | RA capturado en cliente-com (`rdisc6 eth0.30`) |
| 2 | Anexo A.3 (Unbound) | Lista de `interface:` solo con las direcciones 10.77.x.1 y fd4b:…::1 | Agregar `interface: 127.0.0.1` e `interface: ::1`. Sin ellas kit-edge no puede usarse a sí mismo como resolvedor (corrección C4) | `dig @127.0.0.1` falla antes y responde después |
| 3 | Anexo A.1 (nftables) | Registro y descarte de la comunidad en una sola regla (`limit rate 5/minute log … counter drop`) | El resto del Anexo A.1 se probó tal cual (TCP 80/443 a Internet para clínica y administración; 547, 123, 2050, 3128 y 3129 hacia kit-edge). Cambiar la última regla por dos: `iifname "eth0.30" limit rate 5/minute log prefix "FW-DROP-COM "` y `iifname "eth0.30" counter drop` (cuenta todos los intentos) | Matriz probada desde las VLAN 10, 30 y 99 |
| 4 | §6.3 / plan de kit-srv (VLAN 99) | kit-srv con dirección de gestión en la VLAN 99, sin más | Agregar enrutamiento por origen en kit-srv: lo que sale de la VLAN 20 hacia otras VLAN vuelve por kit-edge (`ip rule from 10.77.20.0/24 lookup 20`, tabla 20 con 10.77.0.0/16 vía 10.77.20.1, igual en IPv6). Sin esto, administración no llega a los servicios por nombre (hallazgo C5) | `pacientes` desde cliente-adm: falla antes, responde después |
| 5 | §6.x kit-edge (DNS propio) | No se indica qué resolvedor usa kit-edge | kit-edge usa su propio Unbound (`nameserver 127.0.0.1`, `supersede` en `dhclient.conf`) | NTP y apt de kit-edge dependen de esto |

## 2. Aclaraciones recomendadas

- **DHCPv6 sin estado.** Probado: dnsmasq entrega DNS y dominio por DHCPv6 (Information-Request) y radvd lleva la bandera O. Las direcciones siguen siendo SLAAC.
- **RDNSS.** Un cliente Debian con ifupdown no usa el DNS que llega por el RA (lo toma de DHCPv4). Android sí lo usa. Conviene mencionarlo en §6.6 y probarlo con teléfonos (verificación técnica de la Tabla 39).
- **Puerto 80 desde la clínica.** Solo en el laboratorio, porque los servicios de prueba no tienen certificado. En el kit real se mantiene solo 443 (Anexo A.1).
- **Regla de registro con límite.** `limit rate 5/minute log … drop` no cuenta los intentos que superan el límite. Si se quieren medir todos, separar un `counter` sin límite.
- **NTP.** Probado: chrony en kit-edge con `local stratum 10` sirve `ntp.salud.movil` a las VLAN 10, 20 y 99 (los clientes lo usan por IPv6). Con esto queda resuelta la decisión abierta sobre la ubicación del NTP (kit-edge o kit-srv): kit-edge.
- **Squid.** Probado como proxy explícito (MISS y luego HIT). `squid -v` confirma `aufs` y `heap`, como pedía A.2. En el laboratorio la caché en disco es de 1 GB.
- **radvd.** Usar `systemctl reload radvd` en mantenimiento: no envía el RA de despedida que sí envía `restart`. El aviso sobre `AdvRDNSSLifetime` es un falso positivo de radvd 2.19.
- **nodogsplash.** No está en Debian 12; hay que compilarlo desde el código fuente. Pendiente su prueba de convivencia con nftables e IPv6 (§10.4).

## 3. Estado del cronograma

- **H5 (11/11):** cumplido. VLAN, DHCP, RA, DNS y nftables funcionan en el laboratorio virtual.
- **P1, P2, P3, P4 y P10:** aprobadas. La política de la VLAN 20 está probada desde la clínica (sí llega a `pacientes`) y desde la comunidad (no llega).
- **Probado además (12/11):** VLAN 99 (cliente-adm), matriz completa de la Tabla 16, NTP, DHCPv6 sin estado y Squid explícito.
- **Pendiente:** portal cautivo (nodogsplash) con la redirección de la comunidad a Squid, NUT y montaje en hardware (T11).
