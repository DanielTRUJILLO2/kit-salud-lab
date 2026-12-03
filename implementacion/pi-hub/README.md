# Raspberry Pi 5 (kit01) detrás del MikroTik del hub

Configuración **aplicada** en la Raspberry Pi 5 del kit el 23/11/2026. El MikroTik CCR2004 conserva la configuración del hub (respaldo en `../../evidencias/final/mikrotik/20261123-hub-mikrotik-export.rsc`): hace de router con NAT hacia la Starlink, tiene las VLAN 10, 20 y 30, el relay de DHCP, el Hotspot (portal cautivo), el firewall entre VLAN y el desvío del HTTP a Squid. **La Pi da los servicios que ese MikroTik espera en `10.20.0.162`.**

Los archivos de esta carpeta tienen la misma ruta que en la Pi (`etc/...` es `/etc/...`).

## Montaje físico

| Puerto del MikroTik | Equipo | VLAN |
|---|---|---|
| ether9 | Starlink (WAN, DHCP: recibe `192.168.1.x`) | — |
| ether10 | Raspberry Pi 5 `eth0`, `10.20.0.162/28` | 10 sin etiqueta |
| ether11 | TP-Link TL-WA801ND (`10.20.0.163`) | 10 sin etiqueta; 20 y 30 etiquetadas |
| ether12 | PC de administración (`10.20.0.165`, fija) | 10 sin etiqueta |
| Consola serial | PC de administración, COM5, 115200 | — |

## Qué tiene la Pi

| Componente | Estado | Detalle |
|---|---|---|
| Sistema | ✅ | Ubuntu 24.04.5 LTS en la microSD (la instalación existente; no se reinstaló), kernel 6.8.0-1068-raspi, Raspberry Pi 5 de **8 GB**. Hostname `kit01` |
| Acceso | ✅ | Usuario `kitsalud`, solo con la llave SSH del PC de administración (`~/.ssh/kitsalud_hub`), `sudo` sin contraseña. Lo creó cloud-init (`user-data` y `meta-data` de la partición `system-boot`; los originales del otro grupo quedaron como `*.otro-grupo`). `AllowUsers kitsalud` en `/etc/ssh/sshd_config.d/05-kitsalud.conf` |
| Lo del otro grupo | ✅ Quitado | Respaldo completo en `/root/respaldo-otro-grupo-20261123.tgz` (27 MB, solo root). Se borraron el usuario `carol`, su CA (`/etc/hub`), sus sitios de nginx, su servicio de Kiwix y su configuración de dnsmasq. Los paquetes (dnsmasq, chrony, Squid, nginx, kiwix-tools, ufw) se conservan porque sin Internet no se podrían reinstalar |
| Disco de datos | ✅ | USB de 465,8 GB borrado. VG `kitvg` con `medios` 300 GB en `/srv/medios`, `squid` 20 GB en `/var/spool/squid`, `bd` 20 GB en `/srv/postgres`; ext4 `-m 1`, `noatime,nofail` (`/etc/fstab`). 125 GB libres en el VG |
| DHCP y DNS (dnsmasq) | ✅ | `etc/dnsmasq.d/kitsalud.conf`. Rangos de las tres VLAN (admin .170–.174, salud .135–.158, pública .10–.126), puerta de enlace por VLAN, DNS y NTP `10.20.0.162`, dominio `salud.movil`. Nombres del kit y los `*.hub.lan` que usa el Hotspot apuntan a la Pi. El MikroTik ya resuelve por la Pi |
| Hora (chrony) | ✅ / ⚠️ | `etc/chrony/conf.d/kitsalud.conf`, `local stratum 10`. La Pi no tiene pila de reloj: sin Internet arranca con una hora vieja (se corrigió a mano desde el PC el 23/11). El MikroTik ya consulta a la Pi; su estado seguía en `waiting` |
| Detección de Internet | ✅ | `kit-internet.timer` cada 30 s escribe `con` o `sin` en `/run/kit-internet/modo` (dos fallos seguidos) |
| Proxy Squid | ✅ | `etc/squid/squid.conf`. 3128 explícito y 3129 intercept en `10.20.0.162`; caché de 512 MB en RAM y 16 GiB en el LV `squid`. El `REDIRECT` 80 → 3129 está en `/etc/ufw/before.rules`. `kit-squid-modo` pone `offline_mode` según el modo. El `netwatch` del MikroTik lo ve `up` |
| Portal y contenido (nginx) | ✅ / ⏳ | `etc/nginx/sites-available/kitsalud`. El portal por categorías (carpeta `interfaz/`) responde en `portal.salud.movil`, `portal.hub.lan` y la IP; `documentos.salud.movil` con listado por carpetas. `biblioteca` y `videos` muestran un aviso hasta que haya contenido |
| DNS sin Internet | ✅ | `kit-dns-modo` (`kit-dns-modo.path`): con modo `sin`, `/etc/dnsmasq.d/zz-sin-internet.conf` responde cualquier nombre externo con `192.0.2.1` (TEST-NET-1, no existe en Internet). El Hotspot intercepta ese HTTP y muestra **su** login (prueba gratis en la pública, usuario en la de salud), con el botón "Ver contenido sin conexión" hacia el menú del kit. Antes respondía con la IP de la Pi, que está en el walled garden, y el login del Hotspot nunca aparecía. Los nombres del kit siguen apuntando a la Pi |
| Contenido de ejemplo | ✅ | `contenido-ejemplo/` del repositorio copiado a `/srv/medios/documentos` (20 PDF, índices por categoría con miniaturas, sitio del ciclo del agua) y `/srv/medios/videos` (5 MP4). Mientras no esté Jellyfin, nginx sirve los videos directamente con rangos de bytes |
| Purga con cuotas | ✅ | `kit-purga` con `/etc/kitsalud/purga.conf` (cuota y antigüedad por categoría; salud nunca se purga; `APLICAR=no` = simulación) y `kit-purga.timer` diario a las 3:15. Probado: simulación y borrado real de un PDF de 400 días |
| Portal de salud con usuario | ✅ | Cambio en el MikroTik (23/11, aprobado): el walled garden `contenido local sin iniciar sesion` quedó con `server=hotspot-publica`. En `Hub-Salud` hay que iniciar sesión antes de ver cualquier cosa, también sin Internet. Para volver atrás: `/ip hotspot walled-garden ip set [find comment="contenido local sin iniciar sesion"] !server` |
| Biblioteca (Kiwix) | ✅ | Wikipedia Médica, Vikidia y PhET (los mismos ZIM y sumas de Plataformas, 860 MB) descargados en el PC de administración y copiados a `/srv/medios/zim`; `kiwix.service` (kiwix-tools 3.5) con `library.xml` en `127.0.0.1:8090`. nginx deja relativas las redirecciones de Kiwix (`proxy_redirect`). Confirmadas las URL del portal (`/content/<archivo sin .zim>/`) y la búsqueda en los tres libros (`/search?pattern=`) |
| Firewall local (ufw) | ✅ | Reglas que ya tenía: SSH solo desde la VLAN 10, DNS, DHCP, NTP, 80/443 y Squid desde `10.20.0.0/24`. Se quitó la del portátil del otro grupo |

## Probado con celulares

Las cuatro pruebas del video de sustentación (https://youtu.be/J700Pr16jac): `Hub-Publica` y `Hub-Salud` sin Internet (portal, contenido local e inicio de sesión) y con Internet (prueba gratis limitada y acceso del personal de salud). Fotogramas en `../../evidencias/final/celular/`: el iPhone recibe `10.20.0.20/25` con router `10.20.0.1`, la sesión de prueba gratis muestra 2 h, el botón "Ver contenido sin conexión" abre `portal.salud.movil` y fast.com mide 1,9 Mb/s, dentro del límite de 2 Mb/s de bajada por persona de la red pública.

## Pendiente (necesita Internet en la Starlink)

- Videos: Jellyfin (Docker o paquete) en `127.0.0.1:8096`; mientras tanto nginx sirve los MP4.
- Prerregistro: Docker con PostgreSQL y la app de formularios, y HTTPS para `registro.salud.movil` con la CA del kit.
- `apt update` y actualizaciones.

## Cómo entrar

```powershell
ssh -i $env:USERPROFILE\.ssh\kitsalud_hub kitsalud@10.20.0.162   # Raspberry Pi
ssh -i $env:USERPROFILE\.ssh\kitsalud_hub admin@10.20.0.161      # MikroTik (llave instalada en admin)
```

## Cómo se verifica

```bash
systemctl is-active dnsmasq chrony squid nginx kit-internet.timer kit-squid-modo.path   # todo active
dig +short @10.20.0.162 portal.salud.movil                                              # 10.20.0.162
curl -s -o /dev/null -w '%{http_code}\n' -H 'Host: portal.salud.movil' http://10.20.0.162/  # 200
ss -ltnp | grep -E ':3128|:3129'                                                         # Squid en 10.20.0.162
cat /run/kit-internet/modo; tail -1 /etc/squid/kitsalud-modo.conf                        # sin -> offline_mode on
```
