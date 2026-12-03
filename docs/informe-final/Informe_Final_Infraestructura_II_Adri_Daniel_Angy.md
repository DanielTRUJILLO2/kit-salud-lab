# Infraestructura de red y servicios para el kit móvil de atención primaria en salud

**Entrega final: implementación del kit sobre Raspberry Pi 5, MikroTik y Starlink**

**Presentado por:** Adri Jhoanny Martinez Murillo (A00400842) · Daniel Stiven Trujillo Marín (A00398810) · Angy Maria Hurtado Osorio (A00401755)

**Docente:** Andrés Navarro Cadavid · **Asignatura:** Infraestructura II · Universidad Icesi

Cali, Valle del Cauca – Colombia · 3 de diciembre de 2026

**Enlaces de la entrega**

- Repositorio del proyecto: <https://github.com/DanielTRUJILLO2/kit-salud-lab>
- Video de sustentación: <https://youtu.be/J700Pr16jac>

---

## 1. Introducción

Este documento es el informe final del proyecto de Infraestructura II. En la primera entrega propusimos la infraestructura de red y de servidores para el kit móvil de atención primaria en salud de Plataformas I, y en ese momento todo era diseño. En esta entrega documentamos lo que realmente montamos y probamos: un kit con una Raspberry Pi 5 como servidor, un MikroTik CCR2004 como router, un punto de acceso TP-Link y una antena Starlink como única salida a Internet.

El kit da Wi-Fi a dos grupos de interés (personal de salud y comunidad) en redes separadas, cada una con su propio portal cautivo; tiene un proxy local con caché (Squid) y sirve desde la Pi un portal por categorías, documentos, una biblioteca médica sin conexión y videos. Como la Starlink estuvo intermitente durante las pruebas, gran parte del trabajo se centró en que el kit siguiera siendo útil sin Internet y en que cambiara solo de modo cuando la conexión iba y venía.

Todo lo que presentamos aquí está respaldado por los archivos de configuración y las salidas de comandos guardadas en el repositorio. Cuando algo quedó configurado pero sin una evidencia guardada, o quedó pendiente, lo decimos explícitamente. En los diagramas conservamos los colores de la primera entrega: azul para la red y los clientes, verde para los servicios locales, naranja para Internet y gris para los elementos auxiliares.

## 2. Contexto y evolución del proyecto

### 2.1 Lo que pide el proyecto

El enunciado de Infraestructura II pide desplegar la plataforma del kit centrándonos en la infraestructura que la hace operar: un portal cautivo que dé acceso a los distintos grupos de interés como si fueran redes independientes y con acceso a Internet, algún tipo de proxy local, y un servidor basado en un Mini PC o una Raspberry Pi, montado físicamente y demostrado. La rúbrica de la entrega final evalúa el prototipo (instalación y sistema operativo, caché de contenido estático y conectividad local) y el sistema plenamente operativo (streaming de video, gestión del almacenamiento, interfaz del portal y operación sin Internet).

### 2.2 De la primera entrega al montaje final

El diseño cambió bastante desde la primera entrega, sobre todo por el hardware que tuvimos disponible. Antes de montar el kit pasamos por un laboratorio virtual (tarea T04 del cronograma, 11 y 12 de noviembre) en el que probamos en cinco máquinas virtuales con Debian 12 las VLAN, DHCPv4 y DHCPv6, radvd, Unbound con BIND9, el firewall con nftables, NAT44, NTP con chrony y Squid como proxy explícito con una prueba MISS → HIT. Ese laboratorio tiene su propio informe y nos dejó cinco correcciones a la guía (C1 a C5) y la configuración de Squid que reutilizamos después.

Luego preparamos el despliegue sobre el Mini PC del proyecto de Plataformas y, el 23 de noviembre, cambiamos el servidor por una Raspberry Pi 5. Ese mismo día montamos la Pi detrás del MikroTik del laboratorio, que ya tenía una configuración de red de otro grupo. La Tabla 1 resume qué cambió.

| Tema | Primera entrega (diseño) | Montaje final | Por qué cambió |
|---|---|---|---|
| Servidores | Dos nodos: Raspberry Pi 5 (borde) y Mini PC i5 (aplicaciones) | Una Raspberry Pi 5 de 8 GB para todos los servicios | Hardware disponible; la rúbrica menciona RPi5/i5 |
| Enrutamiento y firewall | nftables en la Pi (router on a stick) | MikroTik CCR2004 con RouterOS 7.13.5 | Era el equipo del laboratorio y ya tenía la red configurada (sección 2.3) |
| Segmentación | Cuatro VLAN (10, 20, 30 y 99), `10.77.0.0/16` e IPv6 ULA | Tres VLAN (10 administración, 20 salud, 30 pública) dentro de `10.20.0.0/24` | Es el plan de la configuración del MikroTik que compartimos |
| DHCP y DNS | dnsmasq y Unbound en el borde | dnsmasq en la Pi para DHCP y DNS; el MikroTik hace relay | Un solo servicio para las tres VLAN y para el modo sin Internet |
| Portal cautivo | nodogsplash con aceptación de condiciones | Hotspot del MikroTik, uno por VLAN | nodogsplash no está en Debian 12 (hallazgo del laboratorio T04) y el MikroTik ya lo traía |
| Proxy | Squid solo para HTTP, sin descifrar HTTPS | Igual: Squid transparente en la Pi, con desvío desde el MikroTik | Se mantuvo la decisión D6 |
| Almacenamiento | NVMe de 2–4 TB con jerarquía por uso | Disco USB 3 de 465,8 GB con LVM y un volumen por uso | Disco disponible; la estructura escala sin rediseño |
| IPv6 | Dual-stack en todo el kit | Solo IPv4 en la red del MikroTik | La configuración compartida no tiene IPv6 (lo probamos en el laboratorio T04) |

*Tabla 1. Evolución del diseño desde la primera entrega.*

Para el despliegue sobre el kit de Plataformas también adaptamos sus repositorios (roles de Ansible para Squid, documentos sin conexión, firewall de un solo equipo y Docker sin iptables). Esos cambios los validamos fuera del kit, en WSL con Ubuntu 24.04 (`squid -k parse`, `nft -c`, `testparm`, `netplan generate` y `ansible-playbook --syntax-check`), pero no los aplicamos, porque el montaje final se hizo sobre el MikroTik del laboratorio y no sobre el kit de Plataformas. Están en la carpeta `implementacion/` del repositorio y la configuración de Squid de la Pi parte de ellos.

### 2.3 Un MikroTik compartido con otro grupo

El MikroTik del salón tenía la configuración "hub" de otro grupo: las VLAN, el Hotspot, las colas, el firewall y el desvío del HTTP hacia un servidor en `10.20.0.162`. En lugar de borrarla, decidimos compartirla y poner nuestra Raspberry Pi en el papel de servidor que esa configuración ya esperaba. Así no dañamos el trabajo del otro grupo y aprovechamos una red que ya funcionaba.

Por eso es importante separar lo que es nuestro de lo que heredamos. **Del MikroTik** heredamos las VLAN, el Hotspot, las colas, el firewall entre VLAN y el desvío a Squid; nosotros solo hicimos cinco cambios pequeños, cada uno documentado con el comando para deshacerlo (sección 7.6). **De la Raspberry Pi** todo es nuestro: borramos lo que el otro grupo tenía (con respaldo) e instalamos nuestros servicios en la misma dirección.

## 3. Objetivos

**Objetivo general.** Implementar y demostrar en hardware real la infraestructura de red y el servidor local del kit móvil de salud, con acceso controlado para cada grupo de interés, un proxy local y contenido que siga disponible sin Internet.

**Objetivos específicos.**

1. Separar al personal de salud y a la comunidad en redes independientes, cada una con su portal cautivo y su política de acceso.
2. Montar en una Raspberry Pi 5 los servicios de red del kit (DHCP, DNS y hora) para las tres VLAN.
3. Implementar un proxy local con caché que guarde lo que se descarga por la Starlink, sin descifrar HTTPS.
4. Servir desde la Pi un portal por categorías con búsqueda, documentos PDF, una biblioteca sin conexión y videos.
5. Detectar automáticamente si hay Internet y ajustar el DNS y el proxy a cada modo.
6. Organizar el disco por uso y purgar automáticamente el contenido viejo con cuotas por categoría.
7. Dejar cada configuración, script y evidencia en un repositorio, sin contraseñas.

## 4. Descripción general de la solución

El kit tiene cinco piezas físicas: la Starlink Mini, el MikroTik CCR2004, la Raspberry Pi 5 con un disco USB, el punto de acceso TP-Link TL-WA801ND y un PC de administración. El reparto de funciones es simple: **el MikroTik controla la red y la Raspberry Pi da los servicios**.

El MikroTik separa el tráfico en tres VLAN, hace NAT hacia la Starlink, tiene un Hotspot (portal cautivo) por cada red de usuarios, limita el ancho de banda por grupo, bloquea el tráfico entre VLAN, reenvía las peticiones DHCP a la Pi y desvía el HTTP de los usuarios autenticados hacia Squid. El TP-Link publica dos redes Wi-Fi: `Hub-Salud` (WPA2, VLAN 20) y `Hub-Publica` (abierta, VLAN 30).

La Pi entrega las direcciones IP de las tres VLAN y resuelve los nombres del kit (`portal.salud.movil`, `documentos.salud.movil`, `biblioteca.salud.movil`, `videos.salud.movil`), da la hora a toda la red, guarda en caché el HTTP que sale a Internet y sirve el contenido local con nginx y Kiwix. Tres scripts propios revisan cada 30 segundos si hay Internet y cambian el comportamiento del DNS y de Squid; un cuarto purga el contenido viejo cada madrugada.

## 5. Diseño y arquitectura

### 5.1 Arquitectura física

La Figura 1 muestra cómo están conectados los equipos. El MikroTik es el único equipo conectado a la Starlink y todo el tráfico entre redes pasa por él. La Pi, el punto de acceso y el PC de administración van en puertos de acceso de la VLAN 10; el punto de acceso recibe además las VLAN 20 y 30 etiquetadas por el mismo cable.

<!-- figura: figuras/figura1-arquitectura-fisica.png | 5.9 -->
```mermaid
flowchart TB
    SL["Starlink Mini<br/>Internet satelital<br/>WAN 192.168.1.0/24"]
    MK["MikroTik CCR2004-16G-2S+<br/>hub-mikrotik · RouterOS 7.13.5<br/>VLAN · Hotspot · firewall · NAT · relay DHCP"]
    PI["Raspberry Pi 5 (8 GB) · kit01<br/>10.20.0.162 · Ubuntu 24.04.5<br/>+ disco USB 3 de 465,8 GB"]
    AP["TP-Link TL-WA801ND<br/>10.20.0.163 · 2,4 GHz"]
    PC["PC de administración<br/>10.20.0.165"]
    CS["Celulares del personal de salud"]
    CC["Celulares de la comunidad"]
    SL -- "ether9 · DHCP + NAT" --- MK
    MK -- "ether10 · VLAN 10" --- PI
    MK -- "ether11 · troncal 10 / 20 / 30" --- AP
    MK -- "ether12 · VLAN 10" --- PC
    PC -. "consola serial COM5" .- MK
    AP -. "Hub-Salud · WPA2 · VLAN 20" .- CS
    AP -. "Hub-Publica · abierta · VLAN 30" .- CC
```

*Figura 1. Arquitectura física del kit.*

| Puerto del MikroTik | Equipo | Modo |
|---|---|---|
| ether9 | Starlink Mini (WAN, recibe `192.168.1.x` por DHCP) | Enrutado, con NAT |
| ether10 | Raspberry Pi 5, `eth0`, `10.20.0.162/28` | Acceso, VLAN 10 sin etiqueta |
| ether11 | TP-Link TL-WA801ND, `10.20.0.163` | VLAN 10 sin etiqueta; 20 y 30 etiquetadas |
| ether12 | PC de administración, `10.20.0.165` (fija) | Acceso, VLAN 10 sin etiqueta |
| Consola serial | PC de administración (COM5, 115200 bps) | Gestión de emergencia |

*Tabla 2. Mapa de puertos del MikroTik.*

### 5.2 Segmentación y direccionamiento

Las tres VLAN están dentro de `10.20.0.0/24`, partido en subredes de distinto tamaño según cuántos equipos esperamos en cada una. El MikroTik tiene la puerta de enlace de cada VLAN y la Pi entrega las direcciones por relay. Los tiempos de préstamo también son distintos: corto en la red pública, donde los celulares entran y salen, y largo en administración.

| VLAN | Red | Puerta de enlace | Rango DHCP (préstamo) | Cómo se llega | Quién la usa |
|---|---|---|---|---|---|
| 10 · Administración | `10.20.0.160/28` | `.161` | `.170`–`.174` (24 h); `.162`–`.169` fijas | Solo por cable (ether10, 11 y 12) | Pi, TP-Link, PC de administración |
| 20 · Salud | `10.20.0.128/27` | `.129` | `.135`–`.158` (8 h) | Wi-Fi `Hub-Salud`, WPA2 | Enfermería y promotores |
| 30 · Pública | `10.20.0.0/25` | `.1` | `.10`–`.126` (30 min) | Wi-Fi `Hub-Publica`, abierta | Comunidad |
| WAN | `192.168.1.0/24` | `.1` (Starlink) | Lo asigna la Starlink | ether9, con NAT | Salida a Internet |

*Tabla 3. Plan de direccionamiento.*

### 5.3 Componentes y reparto de funciones

La Figura 2 resume qué hace cada equipo y cómo se comunican. La idea central es que los usuarios nunca hablan directamente con la Pi por cualquier puerto: el firewall del MikroTik solo deja llegar a `10.20.0.162` el DNS, la hora, la web y el HTTP desviado a Squid.

<!-- figura: figuras/figura2-componentes.png | 6.0 -->
```mermaid
flowchart TB
    CLI["<b>Clientes Wi-Fi (TP-Link)</b><br/>Hub-Salud → VLAN 20 · 10.20.0.128/27 · WPA2<br/>Hub-Publica → VLAN 30 · 10.20.0.0/25 · abierta"]
    MK["<b>MikroTik CCR2004 · controla la red</b><br/>Bridge con VLAN 10, 20 y 30 · puertas de enlace .161, .129 y .1<br/>Hotspot por VLAN: salud con usuario, pública con prueba gratis<br/>Firewall entre VLAN y colas de ancho de banda por grupo<br/>Relay DHCP hacia la Pi · DNS y NTP apuntando a la Pi<br/>Desvío del HTTP autenticado a Squid (mangle, tabla to-proxy, netwatch)<br/>NAT hacia la Starlink por ether9"]
    PI["<b>Raspberry Pi 5 · kit01 · 10.20.0.162 · da los servicios</b><br/>dnsmasq: DHCP de las tres VLAN y DNS del kit (salud.movil)<br/>chrony: hora local para la red y el MikroTik<br/>Squid 6.14: 3129 intercept y 3128 explícito, caché en RAM y disco<br/>nginx: portal, documentos, videos y proxy hacia Kiwix (127.0.0.1:8090)<br/>kit-internet, kit-dns-modo y kit-squid-modo: modo con / sin Internet<br/>kit-purga: cuotas por categoría · disco USB con LVM (kitvg)"]
    SL["<b>Starlink Mini</b><br/>Internet satelital intermitente"]
    CLI == "troncal 802.1Q por ether11" ==> MK
    MK == "ether10 (VLAN 10): relay DHCP 67, DNS 53, NTP 123,<br/>HTTP/HTTPS 80/443 al kit y HTTP externo desviado al 3129" ==> PI
    MK == "ether9 · NAT" ==> SL
    PI -. "Squid sale a Internet por el MikroTik" .-> SL
```

*Figura 2. Componentes del kit y su comunicación.*

| Equipo | Servicio | Puerto | Función en el kit |
|---|---|---|---|
| MikroTik | Bridge con filtrado de VLAN | — | Separa las VLAN 10, 20 y 30 y lleva la troncal al TP-Link |
| MikroTik | Hotspot `hotspot-salud` y `hotspot-publica` | 80/443 | Portal cautivo de cada red de usuarios |
| MikroTik | Firewall, colas simples, NAT | — | Aislamiento entre VLAN, ancho de banda por grupo y salida a Internet |
| MikroTik | Relay DHCP | UDP 67 | Reenvía a la Pi los pedidos de las VLAN 20 y 30 |
| MikroTik | Mangle `pbr-squid`, tabla `to-proxy`, netwatch | TCP 80 | Desvía el HTTP de los usuarios autenticados a la Pi y lo apaga si Squid no responde |
| Pi | dnsmasq | UDP 67, 53 | DHCP de las tres VLAN y DNS del kit, con caché de 10 000 nombres |
| Pi | chrony | UDP 123 | Hora para las VLAN y el MikroTik, también sin Internet (`local stratum 10`) |
| Pi | Squid 6.14 | TCP 3129 y 3128 | Proxy transparente para los usuarios (3129) y explícito para la Pi y la VLAN 10 (3128) |
| Pi | nginx | TCP 80 | Portal, documentos, videos y publicación de la biblioteca |
| Pi | kiwix-serve (kiwix-tools 3.5) | 127.0.0.1:8090 | Biblioteca sin conexión, solo accesible a través de nginx |
| Pi | `kit-internet`, `kit-dns-modo`, `kit-squid-modo` | — | Detectan si hay Internet y ajustan DNS y Squid |
| Pi | `kit-purga` | — | Purga diaria con cuotas por categoría |
| Pi | ufw y OpenSSH | TCP 22 | Firewall local y administración solo con llave desde la VLAN 10 |

*Tabla 4. Servicios por equipo.*

### 5.4 Flujo de conexión de un usuario

La Figura 3 muestra lo que pasa desde que un celular se conecta al Wi-Fi hasta que navega. El paso que más trabajo nos costó fue el 8: lo que responde el DNS a la prueba de conectividad del celular decide si aparece o no el portal cautivo (sección 10).

<!-- figura: figuras/figura3-flujo-usuario.png | 6.0 -->
```mermaid
sequenceDiagram
    autonumber
    participant C as Celular
    participant AP as TP-Link
    participant MK as MikroTik
    participant PI as Raspberry Pi
    C->>AP: Hub-Publica o Hub-Salud
    AP->>MK: VLAN 30 o 20 (ether11)
    C->>MK: DHCPDISCOVER
    MK->>PI: Relay DHCP
    PI-->>MK: Oferta de dnsmasq
    MK-->>C: IP, puerta de enlace, DNS y NTP
    C->>PI: DNS de la prueba de conectividad
    PI-->>C: IP real, o 192.0.2.1 sin Internet
    C->>MK: HTTP de la prueba
    MK-->>C: Login del Hotspot
    C->>MK: Prueba gratis o usuario
    C->>PI: portal.salud.movil (nginx)
    PI-->>C: Menú y contenido local
    C->>MK: HTTP hacia Internet
    MK->>PI: Desvío a Squid :3129
    PI-->>C: HIT de la caché o MISS por Starlink
```

*Figura 3. Flujo de conexión de un usuario, del Wi-Fi al contenido.*

### 5.5 Grupos de interés y portal cautivo

Cada grupo tiene su propia red Wi-Fi, su VLAN, su rango de direcciones, su puerta de enlace y su Hotspot. Eso es lo que entendemos por "red independiente": un celular de la red pública no ve a uno de salud y cada grupo tiene reglas distintas de acceso y de ancho de banda.

| | Hub-Salud · VLAN 20 | Hub-Publica · VLAN 30 |
|---|---|---|
| Quién | Personal de salud | Comunidad |
| Wi-Fi | Con contraseña WPA2 | Abierta |
| Inicio de sesión | Usuario propio (`enfermera01`, `promotor01`) | Prueba gratis de 2 horas, sin registrarse |
| Sesión | 8 horas, hasta 2 equipos por usuario | 2 horas |
| Ancho de banda | 3 Mb/s de subida y 10 Mb/s de bajada garantizados, prioridad 1 | 1/2 Mb/s por persona y 5/20 Mb/s para todo el grupo |
| Contenido local antes de iniciar sesión | No: sin sesión no ve nada | Sí: la Pi está en el *walled garden* |

*Tabla 5. Reglas de cada grupo de interés (configuración del Hotspot y colas del MikroTik).*

Las dos páginas de inicio de sesión del Hotspot tienen un botón "Ver contenido sin conexión" que lleva al menú del kit en `http://portal.salud.movil/`. Los usuarios de salud se guardan en el propio MikroTik, así que el inicio de sesión funciona aunque no haya Internet.

### 5.6 Política de seguridad

La seguridad se reparte entre los dos equipos. En el MikroTik, el firewall de reenvío acepta las respuestas de conexiones ya establecidas, deja libre la VLAN 10 de administración, permite hacia la Pi solo DNS y NTP por UDP y DNS, 80 y 443 por TCP, acepta el HTTP desviado a Squid y la salida a Internet, y descarta todo lo demás, incluido el tráfico entre VLAN. Hacia el propio MikroTik solo se permite SSH y Winbox desde la VLAN 10, y DNS y relay DHCP desde las redes de usuarios. Telnet, FTP y la API están desactivados.

En la Pi, ufw repite la política por servicio: SSH solo desde `10.20.0.160/28`, y DNS, NTP, web y Squid solo desde `10.20.0.0/24`. SSH solo acepta al usuario `kitsalud` con llave (`PasswordAuthentication no`, `PermitRootLogin no`). Kiwix solo escucha en `127.0.0.1` y corre con `DynamicUser`, `ProtectSystem=strict` y acceso de solo lectura al contenido. En el repositorio no hay contraseñas; las del Wi-Fi y del Hotspot quedaron fuera.

### 5.7 Proxy y caché

Mantuvimos la decisión de la primera entrega: Squid solo para HTTP y sin descifrar HTTPS, porque no vamos a instalar una autoridad certificadora en los celulares de la comunidad. El desvío funciona así:

1. En el MikroTik, una regla de mangle (`pbr-squid`) marca el TCP 80 de las VLAN 20 y 30 que ya pasaron el Hotspot (`hotspot=auth`) y que va hacia fuera de `10.20.0.0/24`. Esa marca usa la tabla de rutas `to-proxy`, cuyo siguiente salto es la Pi.
2. En la Pi, una regla `REDIRECT` en `/etc/ufw/before.rules` pasa ese tráfico al puerto 3129 de Squid, que está en modo *intercept*.
3. Squid responde desde la caché si tiene una copia fresca (HIT) o la pide por la Starlink y la guarda (MISS).
4. Un `netwatch` del MikroTik revisa cada 10 s el puerto 3129 de la Pi. Si Squid deja de responder, desactiva la regla de mangle y el HTTP sale directo; cuando vuelve, la reactiva. Así una falla del proxy no deja a nadie sin navegar.
5. El HTTPS no pasa por Squid: sale directo por NAT.

La caché tiene 512 MB en RAM y 16 GiB en disco (`aufs`) sobre su propio volumen, con las políticas `heap LFUDA` en disco y `heap GDSF` en memoria. Los paquetes `.deb` se guardan hasta 90 días, los PDF y EPUB al menos una semana, las imágenes y hojas de estilo un día, y lo dinámico (con `?` o `/cgi-bin/`) no se guarda. `max_stale 3 days` permite entregar copias vencidas cuando no hay Internet. Para la privacidad, Squid no guarda los nombres del kit (`cache deny` para `.salud.movil` y `.hub.lan`), no reenvía la IP del cliente (`forwarded_for delete`), enmascara las direcciones en el registro (`client_netmask 255.255.255.0`) y quita los parámetros de las URL (`strip_query_terms on`). Además, no deja usar el proxy como atajo hacia la red interna (`http_access deny destino_interno`).

### 5.8 Conmutación con y sin Internet

La Figura 4 muestra cómo el kit detecta la conexión y cambia de modo. `kit-internet` hace una consulta DNS real a `1.1.1.1` y `9.9.9.9` en lugar de un ping, porque con la Starlink buscando satélites a veces pasaba algún ping aunque nada funcionara. Para no oscilar con un enlace inestable, cambia de modo solo después de dos resultados iguales seguidos. El modo queda escrito en `/run/kit-internet/modo`, y dos unidades `.path` de systemd reaccionan cada vez que cambia.

<!-- figura: figuras/figura4-conmutacion.png | 2.9 -->
```mermaid
flowchart TB
    T["kit-internet.timer<br/>cada 30 s"] --> K["kit-internet<br/>dig . NS @1.1.1.1 / @9.9.9.9"]
    K --> H["Histéresis<br/>2 fallos seguidos → sin<br/>2 aciertos seguidos → con"]
    H --> F[("/run/kit-internet/modo<br/>con | sin")]
    F --> D1["kit-dns-modo.path"] --> D2["kit-dns-modo<br/>sin: address=/#/192.0.2.1<br/>con: quita la regla"] --> D3["reinicia dnsmasq<br/>(nombres del kit no cambian)"]
    F --> S1["kit-squid-modo.path"] --> S2["kit-squid-modo<br/>sin: offline_mode on<br/>con: offline_mode off"] --> S3["squid -k reconfigure"]
```

*Figura 4. Conmutación automática entre los modos con y sin Internet.*

| | Con Internet | Sin Internet |
|---|---|---|
| DNS | Los nombres externos se resuelven normalmente | Todo nombre externo responde `192.0.2.1` (TEST-NET-1, RFC 5737); los nombres del kit siguen apuntando a la Pi |
| Celulares | Navegan normalmente tras el portal | Su prueba de conectividad termina en el login del Hotspot y no se quedan "esperando" |
| Squid | `offline_mode off`: revalida y descarga | `offline_mode on`: entrega lo guardado sin revalidar |
| Contenido local | Portal, documentos, biblioteca y videos | Igual: no depende de Internet |

*Tabla 6. Comportamiento del kit en cada modo.*

### 5.9 Almacenamiento y purga

El sistema está en la microSD (59,5 GB) y los datos en un disco USB 3 de 465,8 GB. Pusimos el disco en LVM (grupo `kitvg`) con un volumen por uso, para que la caché o la base de datos no puedan llenar el espacio del contenido. Todos los volúmenes son ext4 con 1 % reservado (`-m 1`) y se montan con `noatime`, que evita una escritura por cada lectura, y `nofail`, para que la Pi arranque aunque el disco no esté conectado.

| Volumen | Tamaño | Punto de montaje | Uso |
|---|---|---|---|
| `kitvg/medios` | 300 GB | `/srv/medios` | Documentos, videos y biblioteca Kiwix |
| `kitvg/squid` | 20 GB | `/var/spool/squid` | Caché del proxy (16 GiB los usa Squid) |
| `kitvg/bd` | 20 GB | `/srv/postgres` | Reservado para la base de datos del prerregistro |
| Libre en el VG | 125 GB | — | Crecimiento sin reparticionar |

*Tabla 7. Volúmenes del disco de datos.*

`kit-purga` lee `/etc/kitsalud/purga.conf`, que tiene una cuota y una antigüedad máxima por carpeta. Primero borra los archivos de contenido más viejos que su antigüedad máxima y, si la carpeta sigue por encima de su cuota, borra los más viejos hasta bajar al 90 %. Solo toca PDF, EPUB, video y audio, nunca los índices ni las miniaturas. Lo de salud no aparece en el archivo y nunca se purga. Tiene modo simulación (`APLICAR=no`), deja todo en el journal y corre con un timer diario a las 3:15, con prioridad baja de CPU y de disco.

| Carpeta | Cuota | Antigüedad máxima |
|---|---|---|
| `documentos/educacion` | 40 GB | Sin límite |
| `documentos/ocio` | 20 GB | 365 días |
| `documentos/ocio/videos` | 20 GB | 365 días |
| `videos/comunidad` | 80 GB | 365 días |
| `documentos/salud` | — | Nunca se purga |

*Tabla 8. Cuotas de la purga por categoría.*

### 5.10 Contenido y portal

El portal (`portal.salud.movil`) es una página estática servida por nginx, sin recursos externos, que funciona igual con o sin Internet. Tiene un buscador local que no distingue tildes ni mayúsculas, botones para filtrar por categoría (Salud, Educación y Ocio) y tarjetas que llevan a cada contenido; las tarjetas y sus palabras clave salen de `catalogo.json`. El botón "Buscar en la biblioteca" envía la búsqueda a Kiwix, que busca dentro de los libros.

| Contenido | Dónde vive | Cómo se sirve |
|---|---|---|
| 20 guías en PDF con índices por categoría y miniaturas, y un sitio educativo (ciclo del agua) | `/srv/medios/documentos` | nginx, `documentos.salud.movil` |
| Wikipedia Médica, Vikidia y simulaciones PhET (3 ZIM, unos 860 MB) | `/srv/medios/zim` | kiwix-serve detrás de nginx, `biblioteca.salud.movil` |
| 5 videos MP4 de salud y de cuentos | `/srv/medios/videos` | nginx con rangos de bytes, `videos.salud.movil` |

*Tabla 9. Contenido local del kit.*

### 5.11 Decisiones de diseño

| Decisión | Alternativa descartada | Motivo |
|---|---|---|
| Compartir la configuración del MikroTik y reemplazar solo el servidor | Borrar el MikroTik y configurarlo desde cero | No dañar el trabajo del otro grupo y aprovechar una red ya probada |
| DHCP y DNS de las tres VLAN en la Pi, con relay en el MikroTik | DHCP en el MikroTik | El DNS y el modo sin Internet quedan en un solo lugar que controlamos |
| Squid transparente con desvío por política (PBR) y vigilado con netwatch | Proxy explícito configurado en cada celular | Los celulares no necesitan configuración y una falla de Squid no corta la navegación |
| Sin descifrar HTTPS | SSL-Bump | Privacidad: no instalamos una CA en equipos de terceros |
| Detección de Internet por consulta DNS con histéresis | Ping | Con la Starlink inestable el ping daba falsos positivos |
| Sin Internet, el DNS responde `192.0.2.1` | Responder con la IP de la Pi | La Pi está en el *walled garden*: con su IP el Hotspot nunca mostraba el login |
| Videos servidos por nginx con rangos de bytes, preparados en H.264 | Jellyfin con transcodificación en vivo | Jellyfin necesitaba Internet para instalarse y la Pi 5 no tiene codificador de video por hardware |
| LVM con un volumen por uso, `noatime` y `nofail` | Una sola partición | Límites por uso, menos escrituras y arranque aunque falte el disco |

*Tabla 10. Decisiones de diseño del montaje final.*

## 6. Tecnologías, herramientas y servicios

| Tecnología | Versión o modelo | Para qué la usamos |
|---|---|---|
| Raspberry Pi 5 | 8 GB de RAM, Model B Rev 1.1 | Servidor del kit |
| Ubuntu Server | 24.04.5 LTS, kernel 6.8.0-1068-raspi | Sistema operativo de la Pi |
| MikroTik CCR2004-16G-2S+ | RouterOS 7.13.5 | Router, VLAN, Hotspot, firewall, colas, NAT y relay DHCP |
| TP-Link TL-WA801ND | — | Punto de acceso con dos SSID por VLAN |
| Starlink Mini | — | Salida a Internet satelital |
| dnsmasq | Paquete de Ubuntu 24.04 | DHCP y DNS |
| chrony | Paquete de Ubuntu 24.04 | Servidor de hora |
| Squid | 6.14 | Proxy y caché |
| nginx | Paquete de Ubuntu 24.04 | Portal, documentos, videos y publicación de Kiwix |
| kiwix-tools | 3.5 | Biblioteca sin conexión (archivos ZIM) |
| ufw e iptables | Paquete de Ubuntu 24.04 | Firewall local y `REDIRECT` hacia Squid |
| LVM2 y ext4 | — | Disco de datos por volúmenes |
| systemd (timers y unidades `.path`) y Bash | — | Detección de Internet, cambio de modo y purga |
| OpenSSH | — | Administración con llave de la Pi y del MikroTik |
| Git y GitHub | — | Repositorio de configuraciones, scripts y evidencias |
| Ansible, WSL Ubuntu 24.04 | ansible-core 2.16.3 | Adaptación de los roles de Plataformas, validada fuera del kit |
| VirtualBox y Debian 12 | VirtualBox 7.2.16, Debian 12.15 | Laboratorio virtual T04 |

*Tabla 11. Tecnologías, herramientas y servicios.*

## 7. Implementación, configuración y despliegue

El montaje se hizo el 23 de noviembre de 2026. Administramos todo desde el PC de administración conectado a ether12, por SSH con llave hacia la Pi y hacia el MikroTik, y por la consola serial del MikroTik cuando hizo falta.

### 7.1 Preparación y respaldo

Antes de tocar nada exportamos la configuración completa del MikroTik (`evidencias/final/mikrotik/20261123-hub-mikrotik-export.rsc`). En la Pi encontramos Ubuntu instalado con el usuario, la autoridad certificadora, los sitios de nginx, el servicio de Kiwix y la configuración de dnsmasq del otro grupo. Hicimos un respaldo completo en `/root/respaldo-otro-grupo-20261123.tgz` (27 MB, solo legible por root) y después borramos esos elementos. Conservamos los paquetes ya instalados (dnsmasq, chrony, Squid, nginx, kiwix-tools y ufw) porque sin Internet no los habríamos podido reinstalar.

### 7.2 Sistema, acceso y disco

No reinstalamos Ubuntu: creamos el usuario `kitsalud` con cloud-init (archivos `user-data` y `meta-data` de la partición `system-boot`; los originales quedaron como `*.otro-grupo`), con acceso solo por la llave del PC de administración y `AllowUsers kitsalud`. El nombre del equipo quedó como `kit01`. Borramos el disco USB, creamos el grupo `kitvg` y los tres volúmenes de la Tabla 7, y los agregamos a `/etc/fstab` con `noatime,nofail`.

### 7.3 Servicios de red

Escribimos la configuración de dnsmasq en `/etc/dnsmasq.d/kitsalud.conf`: los tres rangos DHCP con su puerta de enlace, el DNS y el NTP en `10.20.0.162`, el dominio `salud.movil`, los nombres de los servicios del kit y los nombres `*.hub.lan` que usa la configuración del Hotspot. dnsmasq escucha solo en `eth0` para convivir con el DNS interno de Ubuntu. La VLAN 10 llega directo a la Pi y las VLAN 20 y 30 llegan por el relay del MikroTik, que dnsmasq distingue por la dirección de origen del relay. En chrony agregamos `allow 10.20.0.0/24`, `local stratum 10` para seguir dando hora sin Internet y `makestep 1 -1`, porque la Pi no tiene pila de reloj.

### 7.4 Proxy

La configuración de Squid (`/etc/squid/squid.conf`) parte de la que validamos en el laboratorio T04 y en WSL, adaptada a la red del MikroTik: escucha solo en `10.20.0.162` (3128 explícito y 3129 intercept), acepta en el 3129 solo a las VLAN 20 y 30 y en el 3128 solo a la Pi y a la VLAN 10. El volumen `kitvg/squid` quedó montado en `/var/spool/squid`, la regla `REDIRECT` en `/etc/ufw/before.rules` y un *drop-in* de systemd para Squid. Con eso, el `netwatch` del MikroTik vio el 3129 como `up` y activó el desvío.

### 7.5 Contenido, portal y biblioteca

El portal por categorías lo desarrollamos en la carpeta `interfaz/` del repositorio (rama `feat/portal-categorias`, integrada con un *pull request*) y lo copiamos a la Pi. El contenido de ejemplo del repositorio (`contenido-ejemplo/`) lo copiamos a `/srv/medios/documentos` y `/srv/medios/videos`. Como la Starlink no tenía Internet en ese momento, descargamos los tres archivos ZIM de la biblioteca (los mismos de Plataformas, con sus sumas SHA-256) en el PC de administración, que tenía Internet por otra red, y los copiamos a `/srv/medios/zim`. Creamos `kiwix.service` con `library.xml` en `127.0.0.1:8090` y lo publicamos en nginx con `proxy_redirect` para que las redirecciones de Kiwix quedaran relativas. Por último instalamos los scripts de `/usr/local/sbin` y sus unidades de systemd.

### 7.6 Ajustes en el MikroTik

Solo hicimos cinco cambios, todos reversibles. Cada uno está en `implementacion/mikrotik-hub/README.md` con el comando para deshacerlo, y de las páginas del Hotspot dejamos los originales en el MikroTik como `*.otro-grupo`.

| Cambio | Por qué | Cómo se deshace |
|---|---|---|
| Llave SSH del PC de administración para el usuario `admin` | Administrar sin contraseña | `/user ssh-keys remove [find key-owner=kitsalud-admin-pc]` |
| *Walled garden* del contenido local limitado a `hotspot-publica` | Que la red de salud pida usuario antes de ver cualquier cosa | `/ip hotspot walled-garden ip set [find comment="contenido local sin iniciar sesion"] !server` |
| Cliente DHCP de ether9 con `use-peer-dns=no` | El MikroTik guardaba "no existe" para `portal.salud.movil` si preguntaba al DNS de la Starlink | `/ip dhcp-client set [find interface=ether9] use-peer-dns=yes` |
| `hotspot/login.html`: botón "Ver contenido sin conexión" hacia `http://portal.salud.movil/` | El enlace original (`https://portal.hub.lan`) no lo sirve nuestra Pi | Renombrar `login.html.otro-grupo` a `login.html` |
| `status.html`, `logout.html`, `error.html` y `errors.txt` con el mismo cambio de enlace | Coherencia con el login | Originales guardados como `*.otro-grupo` |

*Tabla 12. Cambios que hicimos en el MikroTik compartido.*

### 7.7 Organización del repositorio

| Carpeta | Contenido |
|---|---|
| `implementacion/pi-hub/` | Configuración aplicada en la Pi, con la misma ruta que en el equipo (`etc/…` y `usr/local/sbin/…`) |
| `implementacion/mikrotik-hub/` | Páginas del Hotspot modificadas y registro de cambios del MikroTik |
| `interfaz/paginas/` | Portal por categorías (`inicio.html`, `catalogo.json`, `buscar.js`, estilos) |
| `contenido-ejemplo/` | PDF, índices por categoría, sitio educativo y videos de ejemplo |
| `evidencias/final/` | Salidas de comandos del kit montado, por tema |
| `final/` | Documentos de trabajo: diagnóstico, especificación de la Pi, implementación y guion del video |
| `implementacion/network`, `platform`, `apps` | Adaptación de los roles de Ansible de Plataformas, validada en WSL y no aplicada |
| `docs/` | Este informe (`docs/informe-final/`), la primera entrega y la guía e informe del laboratorio T04 |
| `repo/`, `lab/`, `evidencias/` | Laboratorio virtual T04: configuraciones, scripts, registros y capturas |

*Tabla 13. Estructura del repositorio.*

## 8. Pruebas y resultados

### 8.1 Resumen de las pruebas

Las pruebas se hicieron en el kit montado, con celulares Android e iPhone y desde el PC de administración. Las evidencias de texto están en `evidencias/final/` y se nombran con la fecha y la hora de la toma; los fotogramas del celular que tomamos del video de sustentación están en `evidencias/final/celular/`.

| # | Qué probamos | Resultado | Evidencia |
|---|---|---|---|
| 1 | Sistema y servicios de la Pi: sistema, RAM, disco en LVM con `noatime`, nueve servicios activos, puertos y ufw | Todos los servicios `active`; 423 MiB de RAM usados de 7,8 GiB | `pi/20261123-1338-pi-estado.txt` |
| 2 | DHCP por relay en las VLAN 20 y 30 | Préstamos a celulares en salud (`10.20.0.155`) y en la pública (`10.20.0.107`, `.20`, `.27`, `.45`); un iPhone en `Hub-Publica` recibió `10.20.0.20`, máscara `255.255.255.128` y router `10.20.0.1` | `red/20261123-1338-dhcp-dns-hora.txt`, Figura 7 |
| 3 | DNS del kit | Los ocho nombres del kit resuelven a la Pi, al MikroTik y al AP | `red/20261123-1338-dhcp-dns-hora.txt` |
| 4 | Hora | El MikroTik quedó `synchronized` contra `10.20.0.162` | `red/20261123-1338-mikrotik-estado.txt` |
| 5 | Portal cautivo y detección en Android e iPhone | `generate_204`, `hotspot-detect.html` y `neverssl.com` redirigen (302) al portal; el registro de nginx muestra las visitas de un celular Android | `portal/20261123-1338-portal-pruebas.txt` |
| 6 | Portal, catálogo y documentos | `portal.salud.movil`, `portal.hub.lan`, `catalogo.json` y `documentos.salud.movil` responden 200 | `portal/20261123-1338-portal-pruebas.txt` |
| 7 | Biblioteca Kiwix | Tres libros publicados; los enlaces del portal redirigen a la portada de cada libro; "dengue" da 227 resultados | `biblioteca/20261123-1527-biblioteca-kiwix.txt` |
| 8 | Detección de Internet y cambio de modo | Varios cambios `con`/`sin` en el día, cada uno seguido de `offline_mode on/off` en Squid | `squid/20261123-1338-squid-estado.txt`, `squid/20261123-1634-squid-miss-hit-starlink.txt` |
| 9 | Squid con Internet real | Primera petición `TCP_MISS/200` en 296 ms; la segunda `TCP_MEM_HIT/200` en 0 ms | `squid/20261123-1634-squid-miss-hit-starlink.txt` |
| 10 | Desvío a Squid | `REDIRECT` 80 → 3129 en la Pi y `netwatch` del MikroTik en `up` | `squid/20261123-1338-squid-estado.txt`, `red/20261123-1338-mikrotik-estado.txt` |
| 11 | Purga con cuotas | Simulación y borrado real de un PDF de prueba de 400 días; timer programado | `almacenamiento/20261123-1524-purga-cuotas.txt` |
| 12 | Aislamiento entre VLAN | Lo comprobamos con celulares en ambas redes; la regla final de descarte del MikroTik, que incluye el tráfico entre VLAN, registró 876 paquetes | `red/20261123-1338-mikrotik-estado.txt` (contadores) |
| 13 | Inicio de sesión en los dos Hotspot, con y sin Internet | Prueba gratis en `Hub-Publica` (sesión de 2 h) y usuario del personal en `Hub-Salud`; el botón "Ver contenido sin conexión" abre el menú del kit | Video, partes 1 a 4; Figura 7 |
| 14 | Ancho de banda de la red pública | fast.com midió 1,9 Mb/s con la prueba gratis, dentro del límite de 2 Mb/s de bajada por persona | Figura 8 |
| 15 | Navegación con Internet tras el portal | Con la prueba gratis el celular reprodujo un video de Internet | Video, parte 3; Figura 8 |

*Tabla 14. Pruebas realizadas en el kit montado.*

### 8.2 Evidencias seleccionadas

**Servidor y disco.** La Pi corre Ubuntu 24.04.5 con 8 GB de RAM, el disco de datos está en LVM y montado con `noatime`, y todos los servicios del kit están activos:

```text
Operating System: Ubuntu 24.04.5 LTS
          Kernel: Linux 6.8.0-1068-raspi
Raspberry Pi 5 Model B Rev 1.1
Mem:           7.8Gi       423Mi       7.0Gi
  ├─kitvg-medios   300G lvm  ext4        medios      /srv/medios
  ├─kitvg-squid     20G lvm  ext4        squid       /var/spool/squid
  └─kitvg-bd        20G lvm  ext4        bd          /srv/postgres
/srv/medios /dev/mapper/kitvg-medios ext4   rw,noatime
dnsmasq  chrony  squid  nginx  ssh  ufw  kit-internet.timer
kit-squid-modo.path  kit-dns-modo.path  -> active
```

*Evidencia 1. Estado de la Pi (`evidencias/final/pi/20261123-1338-pi-estado.txt`, extracto).*

**DHCP por relay y DNS del kit.** dnsmasq entrega direcciones a celulares de las dos redes de usuarios a través del relay del MikroTik, y los nombres del kit resuelven a la Pi:

```text
DHCPACK(eth0) 10.20.0.107 Redmi-Note-14      <- VLAN 30 pública
DHCPACK(eth0) 10.20.0.155 Redmi-Note-14      <- VLAN 20 salud
portal.salud.movil         10.20.0.162
documentos.salud.movil     10.20.0.162
biblioteca.salud.movil     10.20.0.162
mikrotik.salud.movil       10.20.0.161
```

*Evidencia 2. DHCP y DNS (`evidencias/final/red/20261123-1338-dhcp-dns-hora.txt`, extracto; quitamos las direcciones MAC).*

**Portal cautivo.** Las pruebas de conectividad de Android (`generate_204`) y de iPhone (`hotspot-detect.html`) terminan en el portal del kit, y los sitios del kit responden:

```text
connectivitycheck.gstatic.com    /generate_204          302 http://portal.salud.movil/
captive.apple.com                /hotspot-detect.html   302 http://portal.salud.movil/
neverssl.com                     /                      302 http://portal.salud.movil/
portal.salud.movil               /                      200
documentos.salud.movil           /                      200
```

*Evidencia 3. Respuestas del portal (`evidencias/final/portal/20261123-1338-portal-pruebas.txt`, extracto).*

Esta evidencia corresponde a la primera versión del modo sin Internet, en la que el DNS respondía con la IP de la Pi. En la versión final el DNS responde `192.0.2.1` y es el Hotspot el que intercepta la prueba y muestra su login (sección 10).

**Squid con Internet real.** Con la Starlink en línea pedimos dos veces el mismo archivo por HTTP. La primera vez Squid lo descargó (MISS, 296 ms) y la segunda lo entregó desde la memoria (HIT, 0 ms). La dirección del cliente aparece como `10.20.0.0` porque Squid la enmascara:

```text
1795469649.019  296 10.20.0.0 TCP_MISS/200    53929 GET http://deb.debian.org/.../hello_2.10-3_amd64.deb HIER_DIRECT/151.101.2.132
1795469650.044    0 10.20.0.0 TCP_MEM_HIT/200 53930 GET http://deb.debian.org/.../hello_2.10-3_amd64.deb HIER_NONE/-
```

*Evidencia 4. Registro de Squid (`evidencias/final/squid/20261123-1634-squid-miss-hit-starlink.txt`, extracto).*

**Cambio automático de modo.** El registro muestra cómo la Pi siguió a la Starlink intermitente, y cómo cada cambio ajustó Squid y el DNS sin intervención:

```text
Nov 23 12:53:17 kit01 kit-internet[4090]: Modo con
Nov 23 12:53:17 kit01 kit-squid-modo[4103]: Modo con: offline_mode off
Nov 23 12:57:59 kit01 kit-internet[4600]: Modo sin
Nov 23 12:57:59 kit01 kit-dns-modo[4607]: Sin Internet: los nombres externos responden con el portal del kit
Nov 23 12:57:59 kit01 kit-squid-modo[4629]: Modo sin: offline_mode on
Nov 23 15:54:20 kit01 kit-internet[14837]: Modo con
Nov 23 15:55:30 kit01 kit-internet[14938]: Modo sin
Nov 23 16:31:25 kit01 kit-internet[17015]: Modo con
```

*Evidencia 5. Registro de cambios de modo (`evidencias/final/squid/`, extracto de los dos archivos).*

**Biblioteca y purga.**

```text
/content/wikipedia_es_medicine_maxi_2026-07/  HTTP/1.1 302 Found
/content/vikidia_es_all_maxi_2026-09/         HTTP/1.1 302 Found
/content/phet_es_all_2026-08/                 HTTP/1.1 302 Found
dengue   Results 1-25 of 227

kit-purga: Inicio (simulación)
kit-purga: Se borraría (más de 365 días): /srv/medios/documentos/ocio/prueba-purga-vieja.pdf
kit-purga: Inicio (aplicando)
kit-purga: Borrado (más de 365 días): /srv/medios/documentos/ocio/prueba-purga-vieja.pdf
kit-purga: Fin: 1 archivos, 0.1 MB liberados
```

*Evidencia 6. Biblioteca Kiwix y purga con cuotas (`evidencias/final/biblioteca/` y `evidencias/final/almacenamiento/`, extractos).*

**Interfaz.** Las Figuras 5 y 6 muestran el portal y la página de guías de salud. Son capturas de las mismas páginas que están en la Pi, tomadas desde el repositorio en un navegador con tamaño de celular, para que se vean completas; la Figura 7 muestra el mismo menú abierto en un iPhone conectado al kit.

![Figura 5](figuras/figura5-portal-inicio.png)

*Figura 5. Menú del portal con buscador y categorías (`interfaz/paginas/inicio.html`).*

![Figura 6](figuras/figura6-guias-salud.png)

*Figura 6. Página de guías de salud con videos y documentos (`contenido-ejemplo/documentos/salud/index.html`).*

**Pruebas en celulares.** En el video de sustentación hicimos cuatro pruebas con celulares (Tabla 18): las dos primeras con la salida a Internet deshabilitada, para comprobar que el kit sigue funcionando sin conexión, y las dos últimas con Internet. Las Figuras 7 y 8 son fotogramas de esas pruebas en un iPhone conectado a `Hub-Publica`. En la Figura 7 se ve la sesión de prueba gratis del Hotspot con el tiempo restante y la IP del equipo, el menú del kit que se abre con el botón "Ver contenido sin conexión" y los datos que entregó el DHCP de la Pi a través del relay. En la Figura 8 se ve que la velocidad medida (1,9 Mb/s) queda dentro del límite de 2 Mb/s de bajada que la cola del MikroTik asigna a cada persona de la red pública, y que con ese límite el celular reprodujo un video de Internet.

![Figura 7](figuras/figura7-celular-hub-publica.png)

*Figura 7. iPhone en Hub-Publica: sesión de prueba gratis, menú del portal y detalles de la red (fotogramas del video).*

![Figura 8](figuras/figura8-celular-con-internet.png)

*Figura 8. iPhone en Hub-Publica con Internet: velocidad medida con fast.com y video reproducido (fotogramas del video).*

## 9. Cumplimiento de la rúbrica

| Criterio | Cómo lo cumple el kit | Evidencia | Limitación |
|---|---|---|---|
| **Instalación y SO** | Ubuntu 24.04.5 en la Pi 5; disco de datos en LVM con volúmenes por uso, ext4 `-m 1`, `noatime` y `nofail`; servicios estables. Seguridad: SSH solo con llave y solo desde la VLAN 10, ufw, sin el usuario ni la CA del otro grupo | Evidencia 1 | Quedan 125 GB libres en LVM; para crecer a 2–4 TB basta con agregar otro disco al grupo, sin reinstalar ni rediseñar |
| **Caché de contenido estático** | 20 PDF, un sitio educativo y la biblioteca servidos sin Internet; Squid transparente con MISS → HIT probado con Internet real | Evidencias 3, 4 y 6 | Squid no guarda HTTPS, que es la mayor parte de la navegación |
| **Conectividad local** | DHCP de las tres VLAN por relay, DNS del kit y portal cautivo que se abre solo en Android e iPhone | Evidencias 2 y 3, Figura 7 | Certificado HTTPS del Hotspot heredado del otro grupo (aviso en el navegador) |
| **Streaming de video** | Videos MP4 en H.264 servidos por nginx con rangos de bytes, sin Internet | Figura 6 | Publicamos los videos ya en H.264 para que cualquier celular los reproduzca sin transcodificar; Jellyfin queda como mejora |
| **Gestión del almacenamiento** | Volúmenes separados por uso y `kit-purga` con cuotas, antigüedad máxima y timer diario | Evidencia 6, Tablas 7 y 8 | Sin redundancia de disco |
| **Interfaz del portal** | Menú por categorías (Salud, Educación y Ocio), búsqueda local y búsqueda de texto completo en la biblioteca | Figuras 5, 6 y 7, Evidencia 6 | — |
| **Rendimiento y modo desconectado** | `kit-internet` con histéresis y cambio automático del DNS y de Squid; contenido local disponible siempre | Evidencia 5, Tabla 6, video (partes 1 y 2 sin Internet) | Sin Internet, Squid solo entrega lo que ya tenía guardado |

*Tabla 15. Relación entre los criterios de la entrega final y lo implementado.*

Frente a los requisitos del enunciado: los grupos de interés están en redes independientes (VLAN 20 y 30, con firewall entre VLAN y DHCP propio), cada uno con un portal cautivo y salida a Internet por la Starlink con ancho de banda limitado; hay un proxy local (Squid en la Pi); el servidor es una Raspberry Pi 5; y el kit quedó montado físicamente y demostrado en el video.

## 10. Dificultades y cómo las resolvimos

| Dificultad | Qué hicimos |
|---|---|
| El MikroTik tenía la configuración de otro grupo | La compartimos: respaldo completo, nuestra Pi en la IP que esa configuración esperaba y solo cinco cambios reversibles |
| La Pi tenía el software del otro grupo y no había Internet para reinstalar | Respaldo comprimido, borrado de su usuario, CA y configuraciones, y reutilización de los paquetes ya instalados |
| La Starlink estuvo intermitente | La detección de Internet usa una consulta DNS real y cambia de modo solo tras dos resultados iguales; los ZIM los descargamos en el PC de administración y los copiamos a la Pi |
| La red de salud no pedía usuario sin Internet, porque el *walled garden* incluía la Pi en las dos redes | Limitamos el *walled garden* a la red pública |
| Sin Internet, el DNS llevaba los celulares directo a la Pi y el login del Hotspot nunca aparecía | El DNS responde `192.0.2.1`, una IP que no existe en Internet; el Hotspot intercepta esa petición y muestra su login |
| El MikroTik guardaba "no existe" para `portal.salud.movil` cuando consultaba también el DNS de la Starlink | Dejamos a la Pi como único DNS del MikroTik (`use-peer-dns=no`) |
| El botón del login del Hotspot apuntaba a `https://portal.hub.lan`, que nuestra Pi no sirve | Cambiamos las páginas del Hotspot para que apunten a `http://portal.salud.movil/` y guardamos los originales |
| Las redirecciones de Kiwix se rompían detrás de nginx | `proxy_redirect` en nginx para dejarlas relativas |
| La Pi no tiene pila de reloj y sin Internet arranca con una hora vieja | chrony con `makestep 1 -1`; el 23/11 corregimos la hora desde el PC de administración |
| En la validación de Squid, el `X-Cache: HIT` que veíamos venía de la CDN y no de nuestra caché | Usamos la cabecera estándar `Cache-Status` de Squid 6 y el `access.log` para distinguir MISS y HIT |
| El plan de hardware cambió dos veces (dos nodos, Mini PC, Raspberry Pi) | Mantuvimos los roles lógicos de la primera entrega, que no dependían de un equipo concreto |

*Tabla 16. Dificultades encontradas y su solución.*

## 11. Limitaciones y trabajo pendiente

- **Disco.** Usamos un disco de 465,8 GB, que con el contenido actual deja 125 GB libres. Para llegar a los 2–4 TB del enunciado basta con agregar un disco más grande al grupo `kitvg` y ampliar los volúmenes.
- **Videos.** Jellyfin queda pendiente; necesita Internet para instalarse. Mientras tanto nginx sirve los MP4 directamente.
- **Prerregistro de pacientes.** El volumen de la base de datos está reservado, pero PostgreSQL y el formulario no quedaron instalados. DHIS2 tampoco, porque su imagen de base de datos actual no existe para ARM64.
- **HTTPS del Hotspot.** Usa el certificado del otro grupo y el navegador muestra un aviso.
- **IPv6.** La red compartida solo tiene IPv4; el dual-stack de la primera entrega quedó probado solo en el laboratorio T04.
- **Hora sin pila.** Si la Pi arranca sin Internet, la hora puede quedar atrasada hasta que se corrija.

## 12. Conclusiones

Logramos montar y demostrar en hardware real un kit con dos grupos de interés en redes independientes, cada uno con su portal cautivo, un proxy local con caché y un servidor Raspberry Pi 5 que sirve contenido de salud, educación y ocio con o sin Internet. Repartir las funciones entre el MikroTik (red, portal, firewall y colas) y la Pi (servicios y contenido) resultó más simple que concentrar todo en un solo equipo, y nos permitió compartir el router con otro grupo sin dañar su trabajo.

La conclusión más importante es la misma que anticipamos en la primera entrega, pero ahora la comprobamos: lo que hace útil al kit sin Internet es el contenido local y un DNS que sabe en qué modo está, no la caché. Squid funcionó (MISS en 296 ms y HIT en 0 ms con la Starlink real) y las colas limitaron la red pública a lo configurado (1,9 Mb/s medidos frente a 2 Mb/s), pero solo ayuda con el HTTP y con lo que ya se descargó. Con una Starlink disponible solo a ratos, la detección automática del modo y el contenido guardado en la Pi fueron lo que mantuvo el kit útil.

También aprendimos a trabajar sobre una infraestructura que no era nuestra: respaldar antes de tocar, cambiar lo mínimo y documentar cómo deshacer cada cambio. Los problemas más difíciles no fueron de instalación sino de interacción entre piezas, como el *walled garden*, el DNS de la Starlink en caché o la prueba de conectividad de los celulares, y los resolvimos leyendo los registros de cada equipo. Quedan pendientes Jellyfin, el prerregistro y un disco más grande, que dependen sobre todo de tener Internet estable para instalarlos.

## 13. Repositorio y video de sustentación

| Recurso | Enlace |
|---|---|
| Repositorio del proyecto (`kit-salud-lab`) | <https://github.com/DanielTRUJILLO2/kit-salud-lab> |
| Video de sustentación | <https://youtu.be/J700Pr16jac> |
| Repositorios de Plataformas I (plataforma desplegada) | <https://github.com/orgs/kitsalud-movil-plats1/repositories> |

*Tabla 17. Enlaces de la entrega.*

| Parte del video | Red | Internet | Qué se comprueba |
|---|---|---|---|
| 1 | `Hub-Publica` | Deshabilitado | Portal cautivo y contenido local |
| 2 | `Hub-Salud` | Deshabilitado | Inicio de sesión del personal de salud |
| 3 | `Hub-Publica` | Habilitado | Prueba gratis con ancho de banda limitado |
| 4 | `Hub-Salud` | Habilitado | Acceso del personal de salud |

*Tabla 18. Pruebas en celulares que muestra el video de sustentación.*

## Referencias técnicas

1. Raspberry Pi Ltd. Documentación de Raspberry Pi. <https://www.raspberrypi.com/documentation/>
2. MikroTik. Documentación de RouterOS: Hotspot, Bridge VLAN Filtering, DHCP Relay, Netwatch y Policy Routing. <https://help.mikrotik.com/docs/>
3. Squid Cache. Referencia de configuración. <http://www.squid-cache.org/Doc/config/>
4. Simon Kelley. Documentación de dnsmasq. <https://thekelleys.org.uk/dnsmasq/doc.html>
5. chrony. Documentación. <https://chrony-project.org/documentation.html>
6. Kiwix. kiwix-tools y archivos ZIM. <https://kiwix.org/>
7. nginx. Documentación. <https://nginx.org/en/docs/>
8. IETF. RFC 5737, IPv4 Address Blocks Reserved for Documentation. <https://www.rfc-editor.org/rfc/rfc5737>
9. IETF. RFC 9111, HTTP Caching, y RFC 9211, The Cache-Status HTTP Response Header Field. <https://www.rfc-editor.org/>
10. IETF. RFC 8910, Captive-Portal Identification in DHCP and Router Advertisements. <https://www.rfc-editor.org/rfc/rfc8910>
11. systemd. Documentación de `systemd.timer` y `systemd.path`. <https://www.freedesktop.org/software/systemd/man/>
12. Enunciados de Infraestructura II y de Plataformas I, «Kit móvil de atención primaria en salud», 2026-2.
13. Martinez, A., Trujillo, D. y Hurtado, A. Primera entrega de Infraestructura II, 20 de octubre de 2026, e informe del laboratorio virtual T04.
