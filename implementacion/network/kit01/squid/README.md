# Proxy local Squid en kit01 (Infraestructura II)

Proxy HTTP con caché que pide el enunciado de Infraestructura II ("algún tipo de proxy local"). Sigue el diseño de la primera entrega (sección 7 y Anexo A.2) y la configuración que se probó en el laboratorio T04, adaptados al kit real: un solo Mini PC (alternativa A), el plan `10.20.x` y el portal cautivo propio.

| Archivo | Dónde queda en kit01 | Qué es |
|---|---|---|
| [`squid.conf.j2`](squid.conf.j2) | `/etc/squid/squid.conf` | Entradas, ACL, caché, frescura, privacidad y registros |
| [`kit-squid-modo.j2`](kit-squid-modo.j2) | `/usr/local/sbin/kit-squid-modo` | Pone `offline_mode on/off` según `/run/kit-internet/modo` |
| [`kit-squid-precarga.j2`](kit-squid-precarga.j2) | `/usr/local/sbin/kit-squid-precarga` | Pide por el proxy las URL de `squid_precarga_urls`, solo con Internet |
| [`kit-squid-informe.j2`](kit-squid-informe.j2) | `/usr/local/sbin/kit-squid-informe` | Tasa de aciertos por petición y por byte, túneles, ocupación |

Lo instala el rol `kit01_squid` de [`../../ansible/roles/`](../../ansible/roles/kit01_squid/) con `platform/ansible/playbooks/squid.yml`. Las reglas que le llevan tráfico están en [`../nftables/nftables.conf.j2`](../nftables/nftables.conf.j2) y se activan con `squid_activo: true` (inventario `group_vars/all/squid.yml`).

## Cómo funciona

| Entrada | Dirección | Quién la usa | Cómo llega el tráfico |
|---|---|---|---|
| Explícita | `10.20.20.10:3128` y `[fd5a:fc7e:d716:20::10]:3128` | clinica01, comunidad01 y kit01 (apt, precarga) | El cliente configura el proxy (F-26) |
| Transparente (intercept) | `10.20.40.1:3129` | Comunidad que aceptó el portal | nftables redirige su TCP 80 hacia Internet (`portal_redireccion`, F-27). El cliente no configura nada |

1. Sin aceptar el portal, el HTTP de la Comunidad va al portal, igual que antes.
2. Con la MAC en `portal_ok`, el HTTP hacia fuera de `10.20.0.0/16` se redirige al 3129. La regla de entrada solo acepta lo que llegó por esa redirección (`ct status dnat`), así que nadie puede abrir el puerto directamente.
3. Squid responde desde la caché (HIT) o pide al origen por la WAN (MISS) y guarda según las cabeceras del origen o, si no dicen nada, según `refresh_pattern` (Tabla 19 de la primera entrega, más PDF y EPUB a 7–30 días).
4. El HTTPS (443) no pasa por Squid. Sale directo con NAT y no se descifra.
5. El proxy no sirve para llegar a destinos dentro del kit (`http_access deny destino_interno` y `.salud.movil`), así que no se puede usar para saltarse el firewall entre redes.

**Caché.** 512 MB en RAM y 16 GiB en disco (`aufs`, LFUDA) sobre el LV `ubuntu-vg/squid` de 20 GiB, montado en `/var/spool/squid` con `noatime,nofail`. Objetos de hasta 512 MB. La caché es desechable y no se respalda.

**Modo con y sin Internet.** `kit-internet.timer` (rol `bind9`) escribe `con` o `sin` en `/run/kit-internet/modo` con histéresis (dos fallos seguidos). La unidad `kit-squid-modo.path` vigila ese archivo y `kit-squid-modo` cambia `offline_mode` en `/etc/squid/kitsalud-modo.conf` y hace `squid -k reconfigure` solo cuando el modo cambia. Con `sin`, Squid entrega lo que tiene sin revalidar (y lo vencido hasta `max_stale 3 days`). Con `con`, vuelve a validar y lanza la precarga.

**Límite conocido.** Sin Internet, BIND9 responde a la Comunidad cualquier nombre externo con la IP del portal (para que el celular lo abra solo). Por eso un celular de la Comunidad no llega a la caché de Squid mientras no hay Internet: la operación sin conexión de la Comunidad descansa en el contenido local (biblioteca, videos, documentos). Sin Internet, la caché sí la aprovechan las VMs y kit01 por el proxy explícito.

**Privacidad.** Sin `X-Forwarded-For` hacia afuera (la IP del cliente no sale del kit) y `Via` sin la versión de Squid (HTTP exige `Via`; con `via off` Squid avisa al validar), IP de los clientes enmascarada a /24 en el registro, sin la parte de consulta de las URL, registros por 7 días. El personal clínico (Interna) no pasa por Squid.

## Cómo se despliega

Desde `platform/ansible/`, primero el proxy y después el firewall, para que Squid ya escuche cuando llegue la redirección:

```bash
ansible-playbook playbooks/squid.yml --check --diff
ansible-playbook playbooks/squid.yml
ansible-playbook playbooks/red-kit01.yml --check --diff   # solo deben aparecer las reglas de F-26 y F-27
ansible-playbook playbooks/red-kit01.yml
```

El firewall se aplica con la restauración programada del rol `kit01_firewall`. Una segunda ejecución de los dos playbooks termina con `changed=0`.

## Cómo se verifica

| Dónde | Comando | Resultado esperado |
|---|---|---|
| kit01 | `findmnt /var/spool/squid` | `/dev/mapper/ubuntu--vg-squid` en `ext4` con `noatime` |
| kit01 | `sudo squid -k parse` | Sin `ERROR` ni `FATAL` |
| kit01 | `sudo ss -tlnp \| grep squid` | Squid en `10.20.20.10:3128`, `[fd5a:fc7e:d716:20::10]:3128` y `10.20.40.1:3129`, nada en `0.0.0.0` |
| kit01 | `sudo nft list chain inet filtro portal_redireccion` | La regla `redirect to :3129` con su contador |
| clinica01 | `curl -s -o /dev/null -D - -x http://10.20.20.10:3128 http://deb.debian.org/debian/pool/main/h/hello/hello_2.10-3_amd64.deb \| grep -i cache-status` (dos veces) | `kit01.salud.movil;fwd=miss` y luego `kit01.salud.movil;hit`. Squid 6 informa en `Cache-Status` (RFC 9211); el `X-Cache` que trae la respuesta es de la CDN del origen |
| clinica01 | Lo mismo con `-x http://[fd5a:fc7e:d716:20::10]:3128` | `;hit` (la caché es la misma para las dos familias) |
| kit01 | `sudo tail /var/log/squid/access.log` | `TCP_MISS/200` la primera vez y `TCP_HIT/200` o `TCP_MEM_HIT/200` después, con el cliente IPv4 enmascarado (`10.20.20.0`) |
| clinica01 | `curl -s -o /dev/null -w '%{http_code}\n' -x http://10.20.20.10:3128 http://10.20.20.12/` | `403` (el proxy no lleva hacia el kit) |
| Comunidad | `./en-prueba01.sh P14-proxy.sh` (desde la máquina de control, con el portal aceptado) | HTTP con `Cache-Status` de kit01, el segundo `;hit`, HTTPS sin Squid, puertos bloqueados |
| kit01 | `sudo kit-squid-informe` | Aciertos por petición y por byte mayores que 0 |
| kit01 | Prueba sin Internet: `docs/pruebas/scripts/P09-sin-internet-remoto.sh` | En `journalctl -t kit-squid-modo`: `Modo sin: offline_mode on` y luego `Modo con: offline_mode off`. Durante la prueba, la descarga de clinica01 sigue saliendo `HIT` |
| Ansible | `ansible-playbook playbooks/verificar-flujos.yml` | Los flujos de antes más F-26 y F-27, todo OK |

## Diagnóstico

- **Squid no arranca.** `journalctl -u squid -n 50` y `/var/log/squid/cache.log`. Si dice que no puede usar una dirección, la red no estaba lista: `systemctl restart squid`. Si falta el LV, `findmnt /var/spool/squid`.
- **La Comunidad no pasa por Squid.** Revisar que la MAC esté en `portal_ok`, que el contador de la regla `redirect` suba y que Squid escuche en `10.20.40.1:3129`. En `journalctl -k | grep fw-drop` no debe aparecer el 3129.
- **`Cache-Status` nunca dice `hit`.** El origen puede prohibir guardar (`Cache-Control: no-store` o `private`), y Squid lo respeta. Probar con el `.deb` de la tabla, que sí se guarda.
- **Caché llena o dañada.** Es desechable: `systemctl stop squid`, borrar `/var/spool/squid/cache/*`, `squid -z -N`, `systemctl start squid`.
- **Quitar el proxy sin desinstalarlo.** `squid_activo: false` en el inventario y `red-kit01.yml`: la Comunidad vuelve a salir directo.
