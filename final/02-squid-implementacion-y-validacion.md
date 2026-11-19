# Actividades 1 a 3: proxy Squid en kit01 (implementación y validación local)

Estado al 19/11/2026: **implementado en los repositorios y validado fuera del kit**. **Todavía no está aplicado ni probado en kit01**: este PC no llega a kit01 por NetBird y no tiene el vault, así que el despliegue se hace desde la máquina de control del equipo (pasos al final).

## 1. Qué se creó o cambió

| Archivo | Nuevo o cambio | Qué hace |
|---|---|---|
| `network-main/kit01/squid/squid.conf.j2` | Nuevo | Entrada explícita `10.20.20.10:3128` y `[fd5a:fc7e:d716:20::10]:3128` (VMs y kit01), entrada intercept `10.20.40.1:3129` (Comunidad), ACL, caché de 512 MB en RAM y 16 GiB en disco (`aufs`, heap LFUDA/GDSF), `refresh_pattern` de la Tabla 19 más PDF y EPUB, `max_stale 3 days`, privacidad, registros |
| `network-main/kit01/squid/kit-squid-modo.j2` | Nuevo | Lee `/run/kit-internet/modo` y pone `offline_mode on/off` (actividad 3) |
| `network-main/kit01/squid/kit-squid-precarga.j2` | Nuevo | Pide por el proxy la lista de URL HTTP, solo con Internet |
| `network-main/kit01/squid/kit-squid-informe.j2` | Nuevo | Aciertos por petición y por byte, túneles, negadas, ocupación y `mgr:info` |
| `network-main/kit01/squid/README.md` | Nuevo | Cómo funciona, despliegue, verificación y diagnóstico |
| `network-main/ansible/roles/kit01_squid/` | Nuevo | LV `ubuntu-vg/squid` de 20 GiB (`noatime,nofail`), paquete retenido, comprobación de `aufs` y `heap`, configuración validada con `squid -k parse`, drop-in de systemd (tras la red, `RequiresMountsFor`, `MemoryMax=1536M`), logrotate de 7 días, `squid -z` la primera vez, unidades `kit-squid-modo.path`, `kit-squid-precarga.timer` |
| `network-main/kit01/nftables/nftables.conf.j2` | **Cambio aditivo** (4 reglas, todas dentro de `{% if squid_activo %}`; no se borró ni modificó ninguna regla existente) | `input`: F-26 (VMs → 3128, v4 y v6) y F-27 (Comunidad autorizada → 3129 solo si llegó por `redirect`, `ct status dnat`). `portal_redireccion`: `redirect to :3129` del TCP 80 de la Comunidad autorizada hacia fuera de `10.20.0.0/16` |
| `network-main/kit01/nftables/flujos.yml` | Cambio aditivo | 4 flujos nuevos para `verificar-flujos.yml` (F-26 abierto desde las dos VMs; F-26 y F-27 bloqueados si la Comunidad entra directo) |
| `network-main/README.md` | Cambio aditivo | Fila de `kit01/squid/` |
| `platform-main/ansible/playbooks/squid.yml` | Nuevo | Aplica el rol |
| `platform-main/ansible/inventarios/kit/group_vars/all/squid.yml` | Nuevo | `squid_activo`, puertos y `squid_precarga_urls` (vacía: la llenan ustedes) |
| `platform-main/ansible/inventarios/lab/group_vars/all/squid.yml` | Nuevo | Enlace al de `kit`, como los demás del laboratorio. **En el repositorio real debe ser un enlace simbólico**: `ln -s ../../../kit/group_vars/all/squid.yml squid.yml` |
| `docs-main/pruebas/scripts/P14-proxy.sh` | Nuevo | Prueba de cliente de la Comunidad (con `en-prueba01.sh`) |

## 2. Validación hecha (fuera del kit)

Entorno: WSL Ubuntu 24.04.3 en el PC del equipo (mismo SO que kit01), Squid 6.14-0ubuntu0.24.04.5, nftables 1.0.9, ansible-core 2.16.3. Plantillas renderizadas con las variables reales del inventario `kit`. Interfaces de kit01 simuladas con interfaces *dummy* (`10.20.20.10`, `fd5a:fc7e:d716:20::10`, `10.20.40.1`).

| Prueba | Resultado |
|---|---|
| `squid -v` | `--enable-storeio=ufs,aufs,diskd,rock`, `--enable-removal-policies=lru,heap`, `--enable-linux-netfilter` (intercept disponible) |
| `squid -k parse` con la configuración del kit | Sin errores; después de cambiar `via off` por `via on` + `httpd_suppress_version_string on`, también sin avisos |
| Escucha | Solo `10.20.20.10:3128`, `[fd5a:fc7e:d716:20::10]:3128` y `10.20.40.1:3129` (nada en `0.0.0.0`) |
| Proxy explícito, IPv4 e IPv6 | `access.log`: `TCP_MEM_HIT/200` en IPv4 y en IPv6 para el `.deb` de prueba; respuesta con `Cache-Status: kit01.salud.movil;hit;detail=match` |
| Destino dentro del kit (`http://10.20.20.12/`, `http://biblioteca.salud.movil/`) | `TCP_DENIED/403`: el proxy no sirve de atajo para saltarse el firewall |
| Cliente que no es VM ni kit01 (`10.20.10.50`) en la entrada explícita | `TCP_DENIED/403` |
| Privacidad | El cliente IPv4 queda como `10.20.20.0` en el registro (`client_netmask`). El IPv6 no se enmascara (`client_netmask` solo aplica a IPv4) |
| `kit-squid-modo` | `sin` → `offline_mode on`; segunda ejecución sin cambio no hace nada; con `offline_mode on` el objeto guardado sigue saliendo HIT; `con` → `offline_mode off` y lanza la precarga |
| `kit-squid-precarga` | La URL HTTP se pide por el proxy, la HTTPS se salta con aviso |
| `kit-squid-informe` | Funciona: en la prueba, 28,6 % de aciertos por petición y 71,7 % por byte (14 peticiones, 9 negadas a propósito) |
| `nft -c` del firewall completo con las reglas nuevas | Correcto, en una copia sin dos construcciones que el kernel de WSL no trae (`fib` en la familia `inet` y la familia `bridge`). Esas dos ya funcionan en kit01 desde Plataformas y no son nuevas |
| `ansible-playbook --syntax-check` de `squid.yml` y `red-kit01.yml` | Correcto |
| YAML de rol, inventario y `flujos.yml` | Correcto |
| `bash -n` de los scripts y de `P14-proxy.sh` | Correcto |

**Hallazgos de la validación**, ya corregidos en los archivos:

1. **Squid 6 no envía `X-Cache`.** Informa con la cabecera estándar `Cache-Status` (RFC 9211). El `X-Cache: HIT` que se ve en las respuestas de `deb.debian.org` es de la CDN (Varnish), no de kit01. La precarga, `P14-proxy.sh` y el README leen `Cache-Status`.
2. **`via off` genera un aviso** ("HTTP requires the use of Via"). Se dejó `via on` sin la versión de Squid. `X-Forwarded-For` sigue eliminado, así que la IP del cliente no sale del kit.
3. **El paquete arranca un Squid de fábrica en `*:3128`** apenas se instala. En kit01 no expone nada (el firewall descarta el 3128 que no venga de las VMs) y el rol lo reemplaza enseguida con la configuración del kit.

**Lo que no se pudo validar fuera del kit** (queda para kit01): la redirección real de la Comunidad al 3129 (`redirect`, `fib`, conntrack), la regla `ct status dnat`, el LV y su montaje, la vigilancia `.path` con systemd real, y que Squid resuelva por BIND9.

## 3. Despliegue en kit01 (desde la máquina de control)

1. Llevar los archivos de la tabla 1 a los repositorios reales (`network`, `platform`, `docs`) en una rama, por ejemplo `feat/infra2-squid`, y crear el enlace simbólico del laboratorio.
2. Desde `platform/ansible/`, comprobar que el kit está igual al repositorio: `ansible-playbook playbooks/red-kit01.yml --check --diff` (antes de cambiar nada debe dar `changed=0`).
3. Proxy: `ansible-playbook playbooks/squid.yml --check --diff`, luego `ansible-playbook playbooks/squid.yml`.
4. En kit01: `findmnt /var/spool/squid`, `sudo ss -tlnp | grep squid`, `systemctl status squid kit-squid-modo.path kit-squid-precarga.timer`.
5. Firewall: `ansible-playbook playbooks/red-kit01.yml --check --diff` (deben aparecer solo las 4 reglas nuevas), luego `ansible-playbook playbooks/red-kit01.yml` (con la restauración programada del rol).
6. Pruebas: desde clinica01, el `curl` de la tabla del README dos veces (`;fwd=miss` y luego `;hit`); `docs/pruebas/scripts/en-prueba01.sh P14-proxy.sh`; `ansible-playbook playbooks/verificar-flujos.yml`; `P09-sin-internet-remoto.sh` y `journalctl -t kit-squid-modo`; `sudo kit-squid-informe`.
7. Guardar como evidencia las salidas de `docs/pruebas/salidas/` y capturas del informe y de `access.log`.

**Si algo falla:** `squid_activo: false` en el inventario y `red-kit01.yml` devuelve la Comunidad a la salida directa; el rol no toca nada más del kit.
