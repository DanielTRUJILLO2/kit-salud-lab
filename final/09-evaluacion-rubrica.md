# Evaluación frente a la rúbrica (23/11/2026, 15:30)

Estado real del kit montado (Raspberry Pi 5 de 8 GB detrás del MikroTik del hub), criterio por criterio, con la evidencia que lo respalda y lo que falta para el nivel máximo. "Probado" significa que se ejecutó en el kit real; "sin probar" que está configurado pero no se ha comprobado.

Escala de la rúbrica: Beginning 1,0–2,9 · Developing 3,0–3,7 · Proficient 3,8–4,4 · Accomplished 4,5–5,0.

## Fase 1 · Plan de proyecto

Ya evaluada con la primera entrega (arquitectura L2/L3, estrategia de caché con HTTPS y jerarquía de almacenamiento, cronograma con ruta crítica y riesgos). Para la entrega final solo hay que explicar en el informe **la evolución del diseño**: del Pi 5 + Mini PC i5 de la primera entrega al montaje real (Pi 5 como servidor, MikroTik como router con Hotspot).

## Fase 2 · Prototipo

| Criterio | Nivel máximo pide | Estado actual | Nivel estimado | Evidencia | Falta para el máximo |
|---|---|---|---|---|---|
| **Instalación y SO** | SO optimizado para lectura/escritura en discos de 2–4 TB; seguridad básica | ✅ Ubuntu 24.04.5 en la Pi 5 (8 GB); disco de datos en LVM (`kitvg`) con ext4 `-m 1`, `noatime`, `nofail`; servicios estables. Seguridad: SSH solo con llave y solo desde la VLAN 10, ufw, sin el usuario y la CA del otro grupo | **Proficient → Accomplished** | `pi/…-pi-estado.txt` | El disco es de **465 GB**, no de 2–4 TB: explicar que la estructura (LVM, volúmenes por uso, 125 GB libres) escala sin rediseño. **Probar el reinicio** de la Pi (todo arranca solo) |
| **Caché de contenido estático** | Caché funcional de alta velocidad para sitios web populares y archivos educativos | ✅ Probado: 20 PDF y un sitio educativo con índices por categoría, sin Internet. 🟡 Squid configurado (3128/3129, desvío del MikroTik, `netwatch` en `up`) pero **sin Internet no se ha visto un HIT real** (sí en la validación en WSL) | **Proficient** | `portal/…-portal-pruebas.txt`, `squid/…-squid-estado.txt` | Con Internet: abrir dos veces la misma página HTTP desde un celular y mostrar `TCP_MISS` y luego `TCP_HIT` en `access.log` |
| **Conectividad local** | DHCP/DNS local robusto; portal cautivo básico para acceso al contenido | ✅ Probado con celulares: DHCP de la Pi por relay en las VLAN 20 y 30 (`10.20.0.107` y `10.20.0.155`), DNS del kit, portal cautivo que se abre solo (Android e iPhone) sin Internet | **Accomplished** | `red/…-dhcp-dns-hora.txt`, `portal/…-portal-pruebas.txt` | Capturas del celular (aviso, menú, detalles de la red). Ajustar el portal de salud para que pida usuario (ver abajo) |

## Fase 3 · Sistema plenamente operativo

| Criterio | Nivel máximo pide | Estado actual | Nivel estimado | Evidencia | Falta para el máximo |
|---|---|---|---|---|---|
| **Streaming de video** | Servidor optimizado (Plex/Jellyfin) con transcodificación si aplica | 🟡 5 videos MP4 servidos por nginx con rangos de bytes (se reproducen y se adelantan sin descargar todo), sin Internet. Jellyfin no está instalado | **Proficient** | `videos.salud.movil` | Jellyfin (necesita Internet o descargar el paquete en el PC). Justificar que no se transcodifica en vivo: la Pi 5 no tiene codificador por hardware y los videos se preparan una vez en H.264 |
| **Gestión de almacenamiento (2–4 TB)** | Uso eficiente; scripts automáticos para purga de contenido viejo | 🟡 Volúmenes separados por uso (medios 300 GB, caché 20 GB, base 20 GB), carpetas por categoría. **No hay script de purga** | **Developing → Proficient** | `pi/…-pi-estado.txt` | **Script de purga con cuotas por categoría y timer** (actividad 6; se puede hacer ya, no necesita Internet) |
| **Interfaz de usuario (portal)** | Dashboard profesional, categorizado y con búsqueda local | ✅ Probado: menú por categorías (Salud, Educación, Ocio) con búsqueda local sin tildes, índices con miniaturas, funciona sin Internet. 🟡 El botón "Buscar en la biblioteca" no tiene libros todavía | **Accomplished** | capturas del celular (pendientes) | Cargar los ZIM de la biblioteca para que la búsqueda de texto completo funcione |
| **Rendimiento y modo desconectado** | Conmuta inteligentemente entre online (update) y offline | ✅ Probado: `kit-internet` detecta la salida con una consulta DNS real y histéresis; en modo `sin` el DNS lleva al portal y Squid pasa a `offline_mode`; los registros muestran los cambios `con`/`sin` con la Starlink intermitente | **Accomplished** | `squid/…-squid-estado.txt` (cambios de modo) | Grabar el video sin Internet y, con Internet estable, mostrar la vuelta al modo `con` |

## Requisitos del enunciado de Infraestructura II

| Requisito | Estado |
|---|---|
| Infraestructura que despliega la plataforma | 🟡 Red, DHCP/DNS, hora, proxy, portal y contenido ✅. Prerregistro (base de datos y formularios) y DHIS2 pendientes |
| Portal cautivo para diferentes grupos de interés | ✅ Pública (aceptación, contenido sin iniciar sesión). 🟡 Salud: el inicio de sesión existe pero sin Internet no se pide (ver abajo) |
| Cada grupo como red independiente, con Internet | ✅ VLAN 20 salud y VLAN 30 pública con su rango, puerta de enlace y firewall; aislamiento entre VLAN en el MikroTik. Internet: depende de la Starlink |
| Proxy local | ✅ Squid en la Pi con desvío transparente desde el MikroTik |
| Servidor en Mini PC o Raspberry Pi | ✅ Raspberry Pi 5 |
| Montaje y demostración | ✅ Montaje físico funcionando; video y capturas pendientes |

## Hallazgo: el portal de salud no pide usuario sin Internet

El walled garden del MikroTik (`dst-address=10.20.0.162`, sin `server`) deja ver el contenido de la Pi sin iniciar sesión **en las dos redes**. Sin Internet, todo lo que pide el celular termina en la Pi, así que en `Hub-Salud` nunca aparece el inicio de sesión. Corrección propuesta (una línea, reversible): limitar el walled garden a `hotspot-publica`. Así, en `Hub-Salud` se inicia sesión antes de ver cualquier cosa, también sin Internet.

## Actualización (23/11/2026, 15:40)

| Pendiente de arriba | Estado |
|---|---|
| Biblioteca (ZIM) | ✅ Hecho: tres libros en la Pi, `kiwix.service` activo, enlaces del portal y búsqueda en los tres libros comprobados ("dengue": 227 resultados). Evidencia: `evidencias/final/biblioteca/` |
| Script de purga con cuotas | ✅ Hecho: `kit-purga` + timer diario, probado (simulación y borrado real). Evidencia: `evidencias/final/almacenamiento/`. **Gestión de almacenamiento sube a Proficient–Accomplished** (falta el disco de 2–4 TB, que se explica como limitación) |
| Portal de salud con usuario | ✅ Aplicado en el MikroTik (walled garden solo para la red pública). Falta probarlo con el celular |
| Contenido de ejemplo | ✅ 20 PDF, índices por categoría, 5 videos (nginx los sirve con rangos de bytes) |

## Prioridades hasta la sustentación

1. **Biblioteca (ZIM):** `kiwix-tools` ya está instalado en la Pi. Solo faltan los archivos: se pueden descargar en el PC de administración (que tiene Internet por Wi-Fi) y copiarlos a la Pi.
2. **Script de purga con cuotas** (no necesita Internet).
3. **Portal de salud con usuario** (cambio del walled garden).
4. **Prueba de reinicio** de la Pi y capturas del celular; video sin Internet.
5. Con Internet estable: Jellyfin, prerregistro y la prueba de HIT de Squid.
