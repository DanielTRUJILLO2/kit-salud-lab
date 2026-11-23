# Guion del video "Funciona sin Internet" y capturas para el informe

Kit de salud móvil · Infraestructura II · 23/11/2026

Dos videos cortos, uno por red, más una lista de capturas. Todo se graba **sin Internet**: así se demuestra el criterio de la rúbrica *"Rendimiento y modo desconectado"* y, de paso, *"Conectividad local"* (DHCP, DNS y portal cautivo).

**Qué funciona sin Internet hoy (probado):** Wi-Fi de las dos redes, IP por DHCP desde la Pi, DNS del kit, portal cautivo que se abre solo, menú por categorías con búsqueda, documentos e inicio de sesión del portal de salud. **Qué todavía no se muestra:** biblioteca y videos (se cargan cuando la Starlink tenga Internet); al tocarlos aparece un aviso. No los abras en el video.

---

## 0. Preparación (5 minutos antes de grabar)

| # | Qué | Por qué |
|---|---|---|
| 1 | **Desconecta el cable de la Starlink del puerto ether9 del MikroTik** (o apaga la Starlink) | Deja claro que no hay Internet; con la Starlink "buscando" el resultado es el mismo, pero el cable desconectado se ve mejor en cámara |
| 2 | Espera 1 minuto | La Pi revisa cada 30 s y necesita dos fallos seguidos para pasar a "sin Internet" |
| 3 | En el celular: **datos móviles apagados** | Si no, el celular usa los datos y no muestra el portal |
| 4 | En el celular: **olvida** las redes `Hub-Publica` y `Hub-Salud` | Para que se vea la conexión desde cero |
| 5 | En Chrome del celular: ⋮ → Configuración → Privacidad y seguridad → **Usar DNS seguro: desactivado** | Sin esto, `neverssl.com` no abre sin Internet |
| 6 | En el celular: activa el **grabador de pantalla** | Video 1 y 2 |
| 7 | En el PC de administración: abre **PowerShell** y deja listos los comandos de la sección 3. Para grabar la pantalla del PC: **Win + Alt + R** (Xbox Game Bar) | Muestra lo que pasa "por dentro" |
| 8 | Opcional: otro celular graba el **kit físico** (MikroTik, Pi, TP-Link y el cable de la Starlink desconectado) | Toma de apertura |

---

## 1. Video 1 · Red pública `Hub-Publica` (comunidad, unos 2 minutos)

| # | En pantalla | Qué decir (idea) |
|---|---|---|
| 1 | El kit con el cable de la Starlink **desconectado** | "El kit no tiene Internet: desconectamos la Starlink." |
| 2 | PC: comando **A** (el MikroTik no llega a Internet) y **B** (la Pi está en modo `sin`) | "El router no llega a Internet y el servidor detectó el modo sin conexión." |
| 3 | Celular: Wi-Fi → **`Hub-Publica`** (abierta) | "La comunidad se conecta a la red abierta." |
| 4 | Aparece **"Iniciar sesión en la red Wi-Fi"** → tocarla → se abre el **menú del kit** | "El portal se abre solo, aunque no haya Internet." |
| 5 | Celular: Wi-Fi → `Hub-Publica` → **detalles** (IP, puerta de enlace, DNS) | IP `10.20.0.10`–`.126`, puerta de enlace `10.20.0.1`, DNS `10.20.0.162`: "El servidor entrega la dirección a través del router." |
| 6 | En el menú: escribir **`fiebre`** en el buscador | "La búsqueda es local: encuentra la enciclopedia médica." |
| 7 | Tocar las categorías **Salud**, **Educación**, **Ocio** y **Todo** | "El contenido está organizado por categorías." |
| 8 | Tocar **Guías de salud** → se abre el listado de documentos | "Los documentos se consultan sin conexión." |
| 9 | En Chrome: escribir **`http://neverssl.com`** | "Cualquier página lleva al portal del kit mientras no hay Internet." |
| 10 | PC: comando **C** (el celular aparece con su IP) | "El servidor registra el equipo y el router lo ve en el portal cautivo." |

---

## 2. Video 2 · Red de salud `Hub-Salud` (personal, unos 2 minutos)

| # | En pantalla | Qué decir (idea) |
|---|---|---|
| 1 | Celular: Wi-Fi → **`Hub-Salud`** → escribir la clave del Wi-Fi | "El personal de salud usa una red con clave." |
| 2 | Detalles de la red | IP `10.20.0.135`–`.158`, puerta de enlace `10.20.0.129`, DNS `10.20.0.162`: "Otra red, otra VLAN, otro rango." |
| 3 | Chrome: **`http://wifi-salud.hub.lan`** → aparece el inicio de sesión del portal | Si sale **aviso de certificado**: Avanzado → Continuar (es un certificado de pruebas) |
| 4 | Iniciar sesión con el **usuario de salud** (`enfermera01`) | "Cada persona del equipo de salud entra con su usuario; esto funciona sin Internet porque los usuarios están en el router." |
| 5 | PC: comando **D** (la sesión aparece en el MikroTik) | "El router registra la sesión." |
| 6 | Celular: **`http://portal.salud.movil`** → menú del kit | "El personal también tiene el contenido local." |
| 7 | Celular: **`http://10.20.0.163`** (la página del punto de acceso) → **no abre** | "Las redes están aisladas: desde la red de salud no se llega a la administración." |

**Cierre (opcional):** se vuelve a conectar la Starlink. Cuando tenga Internet, la Pi pasa sola al modo `con` (comando **B** otra vez) y la navegación normal vuelve. Se puede grabar después.

---

## 3. Comandos del PC (PowerShell)

```powershell
# A. El MikroTik no llega a Internet
ssh -i $env:USERPROFILE\.ssh\kitsalud_hub admin@10.20.0.161 "/interface ethernet monitor ether9 once; /ping 8.8.8.8 count=3"
```

```powershell
# B. La Pi detectó "sin Internet": DNS y Squid en modo sin conexión
ssh -i $env:USERPROFILE\.ssh\kitsalud_hub kitsalud@10.20.0.162 "cat /run/kit-internet/modo; tail -1 /etc/squid/kitsalud-modo.conf; journalctl -t kit-internet -t kit-dns-modo --since today --no-pager | tail -4"
```

```powershell
# C. El celular recibió IP de la Pi y el portal del MikroTik lo ve
ssh -i $env:USERPROFILE\.ssh\kitsalud_hub kitsalud@10.20.0.162 "cat /var/lib/misc/dnsmasq.leases"
ssh -i $env:USERPROFILE\.ssh\kitsalud_hub admin@10.20.0.161 "/ip hotspot host print"
```

```powershell
# D. Sesión iniciada en el portal de salud
ssh -i $env:USERPROFILE\.ssh\kitsalud_hub admin@10.20.0.161 "/ip hotspot active print"
```

---

## 4. Capturas para el informe

Guárdalas en `evidencias/final/` con el nombre indicado. Las de texto (marcadas "ya tomada") se generaron desde el PC de administración el 23/11/2026 a las 13:38.

| Sección del informe | Captura | Archivo | Estado |
|---|---|---|---|
| Montaje físico | Foto del kit: MikroTik con los cables en ether9–ether12, Pi con el disco, TP-Link | `fotos/01-kit-fisico.jpg` | ⬜ celular |
| Montaje físico | Foto de cerca de los puertos ether9–ether12 | `fotos/02-puertos-mikrotik.jpg` | ⬜ celular |
| Configuración del MikroTik | Estado completo: puertos, WAN, relay, Hotspot, firewall, desvío a Squid | `red/20261123-1338-mikrotik-estado.txt` | ✅ ya tomada |
| Configuración del MikroTik | Configuración exportada | `mikrotik/20261123-hub-mikrotik-export.rsc` | ✅ ya tomada |
| Servidor (Pi) | Sistema, disco (`kitvg`, `noatime,nofail`), servicios, puertos, ufw | `pi/20261123-1338-pi-estado.txt` | ✅ ya tomada |
| DHCP, DNS y hora | Préstamos de las VLAN 20 y 30 por relay, nombres del kit, DNS sin Internet, hora | `red/20261123-1338-dhcp-dns-hora.txt` | ✅ ya tomada |
| Proxy | Squid en 3128 y 3129, `REDIRECT`, modo sin Internet | `squid/20261123-1338-squid-estado.txt` | ✅ ya tomada |
| Portal cautivo | Respuestas `302` a las pruebas de Android e iPhone; visitas del celular | `portal/20261123-1338-portal-pruebas.txt` | ✅ ya tomada |
| Portal cautivo | Aviso "Iniciar sesión en la red Wi-Fi" en el celular | `portal/03-aviso-iniciar-sesion.png` | ⬜ celular |
| Interfaz | Menú del kit con las 3 categorías | `portal/04-menu-categorias.png` | ⬜ celular |
| Interfaz | Búsqueda "fiebre" filtrando | `portal/05-busqueda.png` | ⬜ celular |
| Contenido sin conexión | Listado de documentos | `portal/06-documentos.png` | ⬜ celular |
| Conectividad | Detalles de la red `Hub-Publica` (IP, puerta de enlace, DNS) | `red/07-detalles-hub-publica.png` | ⬜ celular |
| Conectividad | Detalles de la red `Hub-Salud` | `red/08-detalles-hub-salud.png` | ⬜ celular |
| Portal de salud | Inicio de sesión de `Hub-Salud` y sesión iniciada | `portal/09-login-salud.png`, `portal/10-sesion-salud.png` | ⬜ celular |
| Aislamiento | `http://10.20.0.163` sin abrir desde `Hub-Salud` | `red/11-aislamiento.png` | ⬜ celular |
| Sin Internet | App de Starlink en "Offline" o el cable desconectado | `red/12-starlink-offline.png` | ⬜ celular |
| Sin Internet | Salida de los comandos A y B en el PC | `red/13-sin-internet-pc.png` | ⬜ PC |

Los videos se guardan fuera del repositorio (pesan mucho): súbelos a la carpeta compartida del grupo y pon el enlace en el informe.
