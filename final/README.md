# Entrega final de Infraestructura II

Documentos de trabajo de la entrega final, en el orden en que se produjeron. Desde el 23/11/2026 el servidor del kit es una **Raspberry Pi 5 con un disco USB de 465,8 GB** (antes, el Mini PC Beelink EQi12).

| Documento | Qué contiene | Vigencia |
|---|---|---|
| [`01-diagnostico-arquitectura-plan.md`](01-diagnostico-arquitectura-plan.md) | Auditoría de las 9 fuentes, rúbrica, diagnóstico, arquitectura y plan de 10 actividades | Diagnóstico, rúbrica y actividades vigentes; hardware reemplazado por el 05 |
| [`02-squid-implementacion-y-validacion.md`](02-squid-implementacion-y-validacion.md) | Actividades 1 a 3: proxy Squid, firewall y modo sin Internet | Vigente; en la Pi con los ajustes del 06 |
| [`03-documentos-sin-conexion.md`](03-documentos-sin-conexion.md) | Actividad 4: documentos PDF y sitios estáticos sin conexión | Vigente; en la Pi el contenido se sube por SMB sin publicación entre VMs (06) |
| [`04-guia-despliegue-actividades-1-a-4.md`](04-guia-despliegue-actividades-1-a-4.md) | Guía de despliegue en el Mini PC | **Reemplazada** por el 05 y el 06 |
| [`05-especificacion-despliegue-raspberry-pi.md`](05-especificacion-despliegue-raspberry-pi.md) | **Especificación de despliegue en la Raspberry Pi 5**: hardware, disco, red, perfiles por RAM, firewall, fases con criterios de aceptación y cronograma | **Vigente: es la guía de montaje** |
| [`06-implementacion-raspberry-pi.md`](06-implementacion-raspberry-pi.md) | Qué se implementó para la Pi, validación y **orden de comandos** | **Vigente** |
| [`07-encargo-actividad-5-portal.md`](07-encargo-actividad-5-portal.md) | Encargo de la interfaz: portal por categorías con búsqueda | Vigente; se trabaja en [`../interfaz/`](../interfaz/) |

## Estado de las actividades (03/12/2026)

El montaje final se hizo sobre la Raspberry Pi 5 detrás del MikroTik del hub (no sobre el kit de Plataformas): ver `../implementacion/pi-hub/` y el informe en `../docs/informe-final/`. Los roles de Ansible de `../implementacion/network`, `platform` y `apps` quedaron validados en WSL y no se aplicaron.

| # | Actividad | Estado |
|---|---|---|
| 1–3 | Squid, firewall y modo sin Internet | ✅ En la Pi: Squid transparente (desvío del MikroTik), `kit-internet`, `kit-squid-modo` y `kit-dns-modo`. MISS → HIT con la Starlink |
| 4 | Documentos sin conexión | ✅ En la Pi: `documentos.salud.movil` con nginx |
| — | Adaptación a la Raspberry Pi 5 | ✅ Montada (Ubuntu 24.04.5, disco en LVM `kitvg`) |
| 5 | Portal por categorías con búsqueda | ✅ `../interfaz/paginas/`, probado en celulares |
| 6 | Purga de contenido con cuotas | ✅ `kit-purga` y `kit-purga.timer` |
| 7 | Precarga y métricas de Squid | 🟡 Métricas y registro en la Pi; la precarga automática no se instaló en la Pi |
| 8 | Optimización y evidencia del sistema operativo | ✅ `noatime`, `nofail`, volúmenes por uso (`../evidencias/final/pi/`) |
| 9 | Documento técnico final y guion de sustentación | ✅ `../docs/informe-final/` y video https://youtu.be/J700Pr16jac |
| 10 | Prueba general y ensayo | ✅ Cuatro pruebas en celulares grabadas en el video (`../evidencias/final/celular/`) |
