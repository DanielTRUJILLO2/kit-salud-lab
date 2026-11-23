# Implementación para la Raspberry Pi 5 (sección 9 de la especificación)

Estado al 23/11/2026: **implementado en los repositorios y validado fuera del kit** (WSL Ubuntu 24.04). **Nada está aplicado todavía en la Pi.** La especificación es `05-especificacion-despliegue-raspberry-pi.md`; este documento dice qué archivos cambiaron, qué se comprobó y en qué orden se despliega.

## 1. Dato comprobado: imágenes para ARM64

Consulta a Docker Hub y a ghcr.io del 23/11/2026:

| Imagen | ARM64 | Consecuencia |
|---|---|---|
| `caddy:2.11.7` | ✅ | Sin cambios |
| `ghcr.io/kiwix/kiwix-serve:3.8.2` | ✅ | Sin cambios |
| `jellyfin/jellyfin:12.3.20261023-013714` | ✅ | Sin cambios |
| `postgres:16.11-bookworm` | ✅ | Base de prerregistro propia en la Pi |
| `dhis2/core:2.42.6.0` | ✅ | DHIS2 podría correr con 8 GB… |
| `postgis/postgis:16-3.5` | ❌ **solo amd64** | …pero su base actual **no arranca en la Pi**. Alternativa multiarquitectura: `imresamu/postgis:16-3.5` (✅ ARM64). DHIS2 queda fuera del perfil base |

## 2. Qué se cambió

Todos los cambios del código compartido son **compatibles con el Mini PC**: con las variables por defecto, el resultado es idéntico al de antes. Se comprobó renderizando los dos perfiles: `daemon.json` y nginx de monitoreo salen iguales para el Mini PC.

### 2.1 Archivos nuevos

| Archivo | Qué es |
|---|---|
| `network-main/kit01/nftables/nftables-pi.conf.j2` | Firewall de un solo equipo: los servicios de `.11` y `.12` pasan de `forward` a `input`, sin tabla `bridge`, con los mismos flujos y bloqueos (F-03 a F-10, F-20, F-21, F-24, F-27) en IPv4 e IPv6 |
| `network-main/kit01/nftables/quitar-pi.nft` | Quita solo las tablas del kit, sin `bridge filtro_vms` |
| `apps-main/kit01/caddy/Caddyfile` y `compose.yml` | Caddy en la Pi con `bind` a `.12` (biblioteca, videos, documentos, CA y registro) |
| `apps-main/kit01/formularios/compose.yml` | Formularios con la base local (red Docker `prerregistro`) y construcción con la red del host |
| `apps-main/ansible/roles/prerregistro_db/` | PostgreSQL 16 en su LV (`kitvg/bd`, 20 GiB, `noatime,nofail`), sin puertos publicados, con el mismo `prerregistro.sql` de Plataformas |
| `platform-main/ansible/roles/contenido_pi/` | LV de medios (`kitvg/medios`, 600 GiB), carpetas por categoría, descarga de los ZIM con sha256 y recurso SMB `contenido` sin dominio (solo en `.11`, solo para la Interna) |
| `platform-main/ansible/playbooks/pi-comprobar.yml` | Comprueba la Pi sin cambiar nada: valores `CAMBIAR_`, ARM64, Ubuntu 24.04, `eth0`, MAC del adaptador, VG `kitvg`, RAM, `throttled=0x0` |
| `platform-main/ansible/playbooks/apps-pi.yml` | Docker → medios y SMB → Kiwix y Jellyfin → CA → PostgreSQL → formularios → Caddy |
| `docs-main/pruebas/scripts/en-netns.sh` | Cliente de la Comunidad en un *network namespace* dentro de la Pi (reemplaza a la VM `prueba01`) |
| `docs-main/pruebas/scripts/P16-matriz-comunidad.sh` | Matriz de flujos de la Comunidad antes y después del portal, IPv4 e IPv6 (reemplaza la parte de `prueba01` de `verificar-flujos.yml`) |
| `platform-main/ansible/inventarios/kit/*-minipc*.anterior` | Copia del inventario del Mini PC |

### 2.2 Archivos modificados

| Archivo | Cambio |
|---|---|
| `platform-main/ansible/inventarios/kit/hosts.yml` | Solo `kit01` (la Pi), con `ansible_host: CAMBIAR_IP_NETBIRD_PI`; sin VMs ni `prueba01` |
| `platform-main/ansible/inventarios/kit/host_vars/kit01.yml` | Valores de la Pi: `eth0`, `wan0` por MAC (`CAMBIAR_MAC_ADAPTADOR_USB`) con DHCP, `.11` y `.12` locales, firewall de un solo equipo, Squid de 4 GB en `kitvg`, Docker sin iptables, nginx solo en `.10`, Caddy y formularios de la Pi, sin delegación a AD y monitoreo sin VMs |
| `network-main/ansible/roles/kit01_firewall/` (defaults y tasks) | Variables `kit01_firewall_plantilla` y `kit01_firewall_quitar` (por defecto, las del Mini PC) |
| `network-main/kit01/netplan/50-cloud-init.yaml.j2` | Direcciones extra en `br-srv` con `kit01_servicios_locales` (vacío por defecto) |
| `network-main/kit01/squid/squid.conf.j2` | La ACL `vms` solo existe si hay VMs |
| `apps-main/ansible/roles/docker/` | `docker_iptables` (por defecto `true`); con `false`: `"iptables": false`, `"ip6tables": false` y `br_netfilter` sin cargar |
| `apps-main/ansible/roles/caddy/` | `caddy_publica` configurable; ufw solo si hay orígenes |
| `apps-main/ansible/roles/formularios/` | `formularios_compose` configurable; reconstruye si cambia el compose |
| `observability-main/ansible/roles/grafana/` | `grafana_nginx_escucha` (por defecto `443` y `[::]:443`, como antes) |
| `platform-main/ansible/vault.example.yml` | `vault_prerregistro_db_password` y `vault_contenido_smb_password` (sin valores) |

## 3. Validación hecha (fuera del kit)

WSL Ubuntu 24.04 con Squid 6.14, nftables 1.0.9, Samba 4.19.5, netplan 1.1.2 y ansible-core 2.16.3. Plantillas renderizadas con el inventario y el `host_vars` de la Pi (MAC de ejemplo solo para renderizar).

| Prueba | Resultado |
|---|---|
| `squid -k parse` del perfil Pi (sin VMs, 256 MB, 16 GiB) | Sin errores ni avisos |
| `nft -c` del firewall de un solo equipo | Correcto. Para WSL se quitó `fib daddr type`, que su kernel no trae (3 reglas del portal ya existentes y la de Squid); en Ubuntu para Raspberry Pi el módulo existe. No queda ninguna referencia a la familia `bridge` |
| `testparm -s` del Samba sin dominio | `Loaded services file OK`, código 0 |
| `netplan generate` del perfil Pi | Correcto: `wan0` por MAC (`.link`), `eth0`, `lan0.10`, `lan0.40`, `br-com`, `br-srv` con `.1`, `.10`, `.11`, `.12` (v4 y v6), `srv-dummy0` |
| YAML de los compose y del inventario | Correcto |
| `bash -n` de `en-netns.sh`, P14, P15 y P16 | Correcto |
| `ansible-playbook --syntax-check` de `pi-comprobar`, `apps-pi`, `red-kit01`, `squid`, `monitoreo`, `ca`, `portal`, `dhcp`, `dns` | Correcto |
| Perfil Mini PC con las variables por defecto | `daemon.json` y `monitoreo.nginx` iguales a los de antes |

**No validado todavía (solo se puede en la Pi):** el `Caddyfile` con `caddy validate`, Docker sin iptables con las redes de Compose, el `redirect` hacia Squid, el namespace de prueba y la ejecución real de los roles.

## 4. Orden de despliegue en la Pi

Fases 0 y 1 de la especificación primero (disco, Ubuntu, `kitvg`, NetBird). Luego, desde `platform/ansible/` en la máquina de control:

```bash
# 0. Llenar los CAMBIAR_ (hosts.yml y host_vars/kit01.yml) y las dos contraseñas nuevas del vault
ansible-vault edit inventarios/kit/group_vars/all/vault.yml
ansible-playbook playbooks/pi-comprobar.yml          # debe terminar sin fallos y mostrar la RAM

# 1. Base y red (la Pi solo con la WAN conectada)
ansible-playbook playbooks/comun.yml
ansible-playbook playbooks/red-kit01.yml --check --diff
ansible-playbook playbooks/red-kit01.yml
ansible-playbook playbooks/dhcp.yml
ansible-playbook playbooks/dns.yml
ansible-playbook playbooks/ntp.yml
ansible-playbook playbooks/portal.yml
ansible-playbook playbooks/vecinos.yml
ansible-playbook playbooks/squid.yml

# 2. Conectar eth0 de la Pi a ether1 de sw01 (fase 4 de la especificación)

# 3. Aplicaciones
ansible-playbook playbooks/ca.yml
ansible-playbook playbooks/apps-pi.yml

# 4. Operación
ansible-playbook playbooks/registros.yml
ansible-playbook playbooks/monitoreo.yml             # en el perfil de 4 GB, sin Grafana si falta memoria
```

Pruebas, desde `docs/pruebas/scripts/`:

```bash
./en-netns.sh --sin-portal
./en-netns.sh P16-matriz-comunidad.sh                # aislamiento antes y después del portal
./en-netns.sh P14-proxy.sh                           # Squid
./en-netns.sh P15-documentos.sh                      # documentos
./en-netns.sh P01-cliente.sh                         # DHCP e IPv6
```

## 5. Lo que sigue pendiente

- **Llenar** `CAMBIAR_IP_NETBIRD_PI`, `CAMBIAR_MAC_ADAPTADOR_USB` y las dos contraseñas nuevas del vault.
- **Confirmar en la Pi** que la interfaz integrada se llama `eth0` (`pi-comprobar.yml` lo revisa).
- **Si la Pi tiene 8 GB:** subir Squid (`512`, `32768`, `40g`) en `host_vars/kit01.yml`.
- **DHIS2 en la Pi** (opcional, solo con 8 GB): cambiar la imagen de la base a `imresamu/postgis:16-3.5` y adaptar el rol `dhis2`, que hoy supone la VM `clinica01`. No implementado.
- Actividades 5 y 6 del plan (portal por categorías y purga con cuotas).
