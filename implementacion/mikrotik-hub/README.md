# Cambios del kit en el MikroTik del hub

El MikroTik conserva la configuración del hub (export en `../../evidencias/final/mikrotik/`). Estos son los únicos cambios que hizo el grupo, cada uno aprobado y reversible.

| Fecha | Cambio | Cómo volver atrás |
|---|---|---|
| 23/11/2026 | Llave SSH del PC de administración para `admin` (`/user ssh-keys`, comentario `kitsalud-admin-pc`) | `/user ssh-keys remove [find key-owner=kitsalud-admin-pc]` |
| 23/11/2026 | Walled garden `contenido local sin iniciar sesion` limitado a `server=hotspot-publica`: la red de salud pide usuario antes de ver el contenido | `/ip hotspot walled-garden ip set [find comment="contenido local sin iniciar sesion"] !server` |
| 23/11/2026 | Cliente DHCP de `ether9` (Starlink) con `use-peer-dns=no`: el MikroTik solo usa el DNS de la Pi (con caché). Con el DNS de la Starlink como segundo servidor, el MikroTik guardaba "no existe" para `portal.salud.movil` y los celulares sin iniciar sesión no llegaban al portal | `/ip dhcp-client set [find interface=ether9] use-peer-dns=yes` |
| 23/11/2026 | `hotspot/status.html`, `logout.html`, `error.html` y `errors.txt` (esta carpeta): el mismo cambio de enlace (`https://portal.hub.lan` → `http://portal.salud.movil/`) | Originales en el MikroTik como `hotspot/<archivo>.otro-grupo` |
| 23/11/2026 | `hotspot/login.html` (esta carpeta): el botón "Ver contenido sin conexión" lleva a `http://portal.salud.movil/` (antes `https://portal.hub.lan`, que la Pi no sirve) y el pie explica el aviso de certificado | En el MikroTik quedó el original como `hotspot/login.html.otro-grupo`: renombrarlo a `login.html` |
