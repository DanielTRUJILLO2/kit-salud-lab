# Actividad 4: documentos PDF y sitios estáticos sin conexión

Estado al 23/11/2026: **implementado en los repositorios y validado fuera del kit** (YAML, plantillas renderizadas y sintaxis de los scripts). **Todavía no está aplicado ni probado en kit01, clinica01 ni comunidad01.**

Responde al criterio de la rúbrica **Fase 2 · Caché de contenido estático**, nivel 4: "el prototipo sirve sitios web estáticos y documentos PDF sin conexión".

## 1. Cómo funciona

```
Personal (SMB)                      clinica01                          comunidad01                    Clientes
\\archivos.salud.movil\contenido ─► /srv/samba/contenido/documentos ─► /srv/medios/documentos ─► Caddy ─► http://documentos.salud.movil
     \documentos\salud\guia.pdf        (recurso contenido, ACL)    rsync cada 10 min (F-12)      file_server browse   Interna y Comunidad (portal)
```

1. El personal clínico o de administración copia el PDF (o una carpeta con un sitio estático con su `index.html`) en `\\archivos.salud.movil\contenido\documentos\<categoría>\`. Las categorías son `salud`, `educacion` y `ocio`, las mismas del portal.
2. La publicación que ya existe (`publicacion.timer`, cada 10 minutos) lo copia a comunidad01 por el módulo de rsync nuevo `documentos`, de solo escritura. Lo que se modificó hace menos de 2 minutos espera a la siguiente pasada, y lo que se borra en el origen se borra en el destino.
3. Caddy lo sirve en `http://documentos.salud.movil` con un listado navegable por carpetas. Si una carpeta tiene `index.html`, Caddy muestra ese sitio en lugar del listado. Agrega `Cache-Control: public, max-age=86400` para que el navegador del cliente guarde lo que ya abrió.
4. Todo es local: no depende de Internet, de Squid ni de DNS externo. Sin Internet funciona igual (es la prueba P15 con la WAN desconectada).

No hace falta tocar el firewall: la Interna y la Comunidad (tras el portal) ya llegan a comunidad01 por el 80 (flujos F-07 y F-09), y ufw de comunidad01 ya abre el 80 para Caddy.

## 2. Qué se cambió

Todos los cambios son aditivos. No se modificó ni se quitó nada que ya existiera.

| Archivo | Cambio |
|---|---|
| `platform-main/ansible/inventarios/kit/group_vars/all/samba.yml` | Carpeta `documentos` en el recurso `contenido` (hereda grupos y ACL) |
| `platform-main/ansible/roles/publicacion/defaults/main.yml` | Envío `{ modulo: documentos, carpetas: [documentos/] }` |
| `apps-main/ansible/roles/publicacion_destino/defaults/main.yml` | Módulo de rsync `documentos` en `/srv/medios/documentos` |
| `apps-main/comunidad01/caddy/Caddyfile` | Sitio `http://documentos.salud.movil` (`file_server browse`, ocultos fuera, caché de 1 día) |
| `apps-main/comunidad01/caddy/compose.yml` | Montaje `/srv/medios/documentos:/srv/documentos:ro` |
| `platform-main/ansible/inventarios/kit/group_vars/all/dns.yml` | Registro `documentos` A y AAAA hacia comunidad01 (el serial de la zona cambia solo) |
| `platform-main/ansible/inventarios/kit/group_vars/all/monitoreo.yml` | Sonda web `documentos` (IPv4 e IPv6) y sonda TCP `squid` al 3128 de kit01 (de la actividad 1) |
| `apps-main/README.md` | Fila del sitio `documentos` |
| `docs-main/pruebas/scripts/P15-documentos.sh` | Prueba nueva de cliente |

## 3. Validación hecha (fuera del kit)

| Prueba | Resultado |
|---|---|
| YAML de los 6 archivos de variables y compose | Correcto |
| `publicar-contenido` renderizado | Revisa las carpetas `zim salud comunidad documentos` y agrega `rsync ... documentos/ publicacion@comunidad01.salud.movil::documentos/`; `bash -n` correcto |
| `rsyncd.conf` renderizado | Tiene el módulo `[documentos]` con `path = /srv/medios/documentos` |
| `bash -n P15-documentos.sh` | Correcto |

**No validado todavía:** el Caddyfile con `caddy validate` (no hay Caddy ni Docker funcionando en este PC), el listado real de Caddy y la publicación de punta a punta. Se comprueban en el kit con los pasos de la sección 4.

## 4. Despliegue (desde `platform/ansible/` en la máquina de control)

**El orden importa.** El script de publicación se detiene si falta cualquier carpeta del origen, para no vaciar el destino. Por eso la carpeta `documentos` se crea en clinica01 antes de actualizar la publicación.

```bash
ansible-playbook playbooks/samba.yml --check --diff         # solo la carpeta documentos y sus ACL
ansible-playbook playbooks/samba.yml
ansible-playbook playbooks/publicacion.yml --check --diff   # envío nuevo en clinica01 y módulo nuevo en comunidad01
ansible-playbook playbooks/publicacion.yml
ansible-playbook playbooks/comunidad01.yml                  # Caddy: sitio nuevo y montaje (recrea el contenedor de Caddy)
ansible-playbook playbooks/dns.yml --check --diff           # solo el registro documentos
ansible-playbook playbooks/dns.yml
ansible-playbook playbooks/monitoreo.yml                    # sondas documentos y squid
```

`comunidad01.yml` y `monitoreo.yml` no admiten `--check` por sus tareas `uri` (lo dice la guía de despliegue). Recrear el contenedor de Caddy corta biblioteca, videos y registro unos segundos.

## 5. Verificación en el kit

| Dónde | Qué hacer | Resultado esperado |
|---|---|---|
| PC de la Interna | Crear `salud`, `educacion` y `ocio` dentro de `\\archivos.salud.movil\contenido\documentos` (usuario del dominio, por ejemplo `ana.rojas`) y copiar un PDF en `salud` | Se copia sin error |
| clinica01 | `sudo systemctl start publicacion.service` (o esperar hasta 12 min) y `journalctl -u publicacion -n 20` | Línea de `documentos:` con el PDF transferido |
| comunidad01 | `ls -l /srv/medios/documentos/salud/` | El PDF, de `publicacion` |
| Cualquier cliente | `dig +short documentos.salud.movil A` y `AAAA` contra `10.20.20.10` | `10.20.20.12` y `fd5a:fc7e:d716:20::12` |
| Comunidad | `./en-prueba01.sh P15-documentos.sh` (con el portal aceptado) | Listado 200 en IPv4 e IPv6, carpetas, PDF `application/pdf` que empieza con `%PDF-` |
| Comunidad, sin Internet | Repetir P15 durante `P09-sin-internet-remoto.sh` o con el cable de la WAN desconectado | El mismo resultado |
| Grafana | Panel de sondas | `documentos` y `squid` en verde en IPv4 e IPv6 |

Evidencia para la sustentación: captura del listado en un celular, el PDF abierto con la WAN desconectada, la salida de P15 y el log de la publicación.

## 6. Qué contenido poner

Lo eligen ustedes. Debe tener una licencia que permita redistribuirlo (por ejemplo, guías de dominio público o Creative Commons) y un nombre de archivo sin caracteres raros. Una página estática completa (carpeta con `index.html` y sus recursos) también sirve como "sitio web estático sin conexión".
