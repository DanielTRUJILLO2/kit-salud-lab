# Guía de despliegue: actividades 1 a 4 (Squid y documentos)

> **Reemplazada el 23/11/2026.** Esta guía era para el Mini PC con VMs. Con la Raspberry Pi 5, el despliegue sigue `05-especificacion-despliegue-raspberry-pi.md` (Squid en la fase 3, documentos en la fase 5). Se conserva como referencia.

Una sola secuencia para llevar al kit lo que está en los repositorios. Los comandos de Ansible se ejecutan en la **máquina de control**, desde `platform/ansible/`, salvo que se diga otra cosa. Guarden la salida de cada paso: es la evidencia.

## 0. Antes de empezar

1. Copien a los repositorios reales (en una rama, por ejemplo `feat/infra2-squid-documentos`) los archivos de las tablas de `02-squid-implementacion-y-validacion.md` y `03-documentos-sin-conexion.md`.
2. En el repositorio `platform`, el archivo del laboratorio debe ser un enlace simbólico:
   ```bash
   cd platform/ansible/inventarios/lab/group_vars/all && rm squid.yml && ln -s ../../../kit/group_vars/all/squid.yml squid.yml
   ```
3. Confirmen que el kit está igual a los repositorios **antes** de cambiar nada:
   ```bash
   ansible-playbook playbooks/red-kit01.yml --check --diff
   ```
   Lo esperado es ver solo las 4 reglas nuevas de Squid (F-26 y F-27). Si aparece algo más, **paren** y revisen: hay una diferencia previa entre el kit y el repositorio.
4. Tengan abierta una segunda sesión SSH a kit01 durante todo el despliegue.

## 1. Squid (actividades 1 a 3)

```bash
ansible-playbook playbooks/squid.yml --check --diff
ansible-playbook playbooks/squid.yml
```

En kit01:

```bash
findmnt /var/spool/squid                      # ext4 con noatime
sudo ss -tlnp | grep squid                    # 10.20.20.10:3128, [fd5a:fc7e:d716:20::10]:3128 y 10.20.40.1:3129
systemctl status squid kit-squid-modo.path kit-squid-precarga.timer --no-pager
```

Desde clinica01, dos veces seguidas (la primera debe decir `fwd=miss` y la segunda `hit`):

```bash
curl -s -o /dev/null -D - -x http://10.20.20.10:3128 http://deb.debian.org/debian/pool/main/h/hello/hello_2.10-3_amd64.deb | grep -i cache-status
```

**Si falla:** `journalctl -u squid -n 50` y `/var/log/squid/cache.log`; el diagnóstico está en `network/kit01/squid/README.md`.

## 2. Firewall (redirige la Comunidad a Squid)

```bash
ansible-playbook playbooks/red-kit01.yml --check --diff
ansible-playbook playbooks/red-kit01.yml
```

El rol aplica con restauración programada. Si se pierde el acceso, se deshace solo; no intenten arreglarlo a mano mientras corre el temporizador.

```bash
sudo nft list chain inet filtro portal_redireccion   # debe estar "redirect to :3129"
```

## 3. Documentos (actividad 4), en este orden

```bash
ansible-playbook playbooks/samba.yml --check --diff
ansible-playbook playbooks/samba.yml
ansible-playbook playbooks/publicacion.yml --check --diff
ansible-playbook playbooks/publicacion.yml
ansible-playbook playbooks/comunidad01.yml      # recrea Caddy: biblioteca, videos y registro se cortan unos segundos
ansible-playbook playbooks/dns.yml --check --diff
ansible-playbook playbooks/dns.yml
ansible-playbook playbooks/monitoreo.yml
```

Después, desde un PC de la Interna, creen `salud`, `educacion` y `ocio` en `\\archivos.salud.movil\contenido\documentos` y copien un PDF en `salud`. En clinica01: `sudo systemctl start publicacion.service` y `journalctl -u publicacion -n 20`.

## 4. Pruebas (desde `docs/pruebas/scripts/` en la máquina de control)

```bash
./en-prueba01.sh P05-portal.sh --aceptar
./en-prueba01.sh P14-proxy.sh
./en-prueba01.sh P15-documentos.sh
cd ../../../platform/ansible && ansible-playbook playbooks/verificar-flujos.yml
```

Sin Internet (simulado, se deshace solo a los 15 min):

```bash
./P09-sin-internet-remoto.sh
```

Mientras corre: en kit01 `journalctl -t kit-squid-modo -f` (debe aparecer `Modo sin: offline_mode on`) y repetir `./en-prueba01.sh P15-documentos.sh`. Al final, `Modo con: offline_mode off`.

Cierre: `sudo kit-squid-informe` en kit01 y Grafana con las sondas `documentos` y `squid` en verde.

## 5. Qué me deben enviar

Para documentar resultados reales (no supuestos) en el documento final, peguen en el chat o guarden en `kit-salud-lab-t04/evidencias/final/`:

- La salida del `--check --diff` del paso 0 y de los pasos 1 a 3 (al menos el `PLAY RECAP`).
- Las salidas de `docs/pruebas/salidas/P14-*`, `P15-*` y del resumen de `verificar-flujos.yml`.
- `kit-squid-informe` y las líneas de `journalctl -t kit-squid-modo`.
- Cualquier error, tal cual aparece.
