# Implementación de Infraestructura II

Archivos de configuración, Ansible y pruebas que se crearon o cambiaron para la entrega final, con la **misma ruta relativa** que tienen en los repositorios del kit (`network`, `platform`, `apps`, `observability`, `docs`). Aquí quedan juntos y versionados; para usarlos se copian a esos repositorios con `aplicar.sh`.

**Estado:** la configuración del kit montado está en `pi-hub/` (Raspberry Pi) y `mikrotik-hub/` (MikroTik). Los roles de Ansible de `network`, `platform` y `apps` son la versión para los repositorios de Plataformas, validada en WSL Ubuntu 24.04 (`squid -k parse`, `nft -c`, `testparm`, `netplan generate`, `--syntax-check`). El detalle está en `../final/02` (Squid), `../final/03` (documentos) y `../final/06` (Raspberry Pi).

## Cómo se usa

En la máquina de control, con los repositorios del kit clonados en una carpeta (por ejemplo `~/kitsalud`, con `workspace/scripts/clonar-repos.sh`):

```bash
git clone https://github.com/DanielTRUJILLO2/kit-salud-lab.git
cd kit-salud-lab/implementacion
bash aplicar.sh ~/kitsalud --simular   # muestra qué archivos son nuevos y cuáles cambian
bash aplicar.sh ~/kitsalud             # los copia (no hace commits)
```

Después se sigue el orden de despliegue de `../final/06-implementacion-raspberry-pi.md`, sección 4.

## Qué hay

| Repositorio | Archivos | Para qué |
|---|---|---|
| `network/` | `kit01/squid/` y rol `kit01_squid` | Proxy Squid: explícito, intercept para la Comunidad, modo sin Internet, precarga e informe |
| | `kit01/nftables/nftables-pi.conf.j2`, `quitar-pi.nft` | Firewall de un solo equipo (Raspberry Pi) |
| | `kit01/nftables/nftables.conf.j2`, `flujos.yml` | Reglas de Squid (F-26, F-27) en el firewall del Mini PC y sus pruebas |
| | `kit01/netplan/50-cloud-init.yaml.j2` | Direcciones `.11` y `.12` en `br-srv` para la Pi |
| | Rol `kit01_firewall` (defaults y tasks) | Elegir la plantilla del firewall |
| | Rol `kit01_portal` (defaults) | "Documentos" en el estado de los servicios del portal |
| `platform/` | Playbooks `squid.yml`, `pi-comprobar.yml`, `apps-pi.yml` | Despliegue del proxy, comprobación de la Pi y aplicaciones |
| | Rol `contenido_pi` | Volumen de medios, ZIM y recurso SMB sin dominio |
| | Inventario `kit` (`hosts.yml`, `host_vars/kit01.yml`, `group_vars/all/*.yml`) | La Pi como `kit01`; copia del Mini PC en `*.anterior` |
| | Rol `publicacion` (defaults), `vault.example.yml` | Módulo `documentos` y las dos contraseñas nuevas (sin valores) |
| `apps/` | `kit01/caddy/`, `kit01/formularios/` | Caddy y formularios en la Pi |
| | `comunidad01/caddy/` | Sitio `documentos.salud.movil` (Mini PC) |
| | Rol `prerregistro_db` | PostgreSQL de prerregistro propio de la Pi |
| | Roles `docker`, `caddy`, `formularios`, `publicacion_destino` | Opciones para la Pi (Docker sin iptables, etc.) y el módulo `documentos` |
| `observability/` | Rol `grafana` | Dirección de escucha de nginx configurable |
| `docs/` | `pruebas/scripts/P14`, `P15`, `P16`, `en-netns.sh` | Pruebas del proxy, de documentos y de la matriz de la Comunidad; cliente de prueba en la Pi |

Los cambios a archivos que ya existían son **compatibles con el Mini PC**: con los valores por defecto, el resultado es el mismo de antes.

## Valores que hay que llenar antes de desplegar

- `platform/ansible/inventarios/kit/hosts.yml`: `CAMBIAR_IP_NETBIRD_PI`.
- `platform/ansible/inventarios/kit/host_vars/kit01.yml`: `CAMBIAR_MAC_ADAPTADOR_USB`.
- Vault (`ansible-vault edit inventarios/kit/group_vars/all/vault.yml`): `vault_prerregistro_db_password` y `vault_contenido_smb_password`.
- Opcional: `squid_precarga_urls` en `group_vars/all/squid.yml`.

`playbooks/pi-comprobar.yml` no deja seguir si falta alguno. **Nunca se suben contraseñas a este repositorio.**
