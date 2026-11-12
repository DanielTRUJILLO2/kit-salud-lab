# Guía del laboratorio virtual (T04) – Kit móvil de atención primaria en salud

Infraestructura II · Proyecto Final 2026-2

Esta guía permite armar desde cero el laboratorio de red del kit en un solo PC con VirtualBox. Sirve para probar P1 (cliente recibe IP y DNS) y P2 (nombres por DNS), y deja la base lista para P3 y P10 (firewall).

## 0. Qué se logra y para qué sirve

| Qué se construye | Para qué |
|---|---|
| 4 VLAN (10, 20, 30, 99) con kit-edge como router | Probar la segmentación del informe (sección 6) |
| DHCPv4 con dnsmasq y anuncios IPv6 con radvd | R1 y prueba P1 |
| DNS con Unbound (kit-edge) y zona `salud.movil` con BIND9 (kit-srv) | R2 y prueba P2 |
| Un servidor web de prueba en kit-srv, una IP por servicio | Probar acceso por nombre y, después, el firewall |

Lo que se pruebe aquí se copia después a la Raspberry Pi 5 y al Mini PC, porque las configuraciones son archivos de texto. Es el respaldo previsto en el supuesto S11 del informe.

## 1. Antes de empezar

| Requisito | Mínimo | Cómodo |
|---|---|---|
| RAM del PC | 12 GB | 16 GB |
| Disco libre | 40 GB | 60 GB |
| Programas | VirtualBox 7.x, ISO `debian-12.x-amd64-netinst.iso`, PowerShell con `ssh` (viene en Windows 10 y 11) | |

**Estado de verificación de esta guía.** La guía completa se ejecutó el 11 y 12 de noviembre de 2026 en VirtualBox 7.2.16 con Debian 12.15, incluidas la sección 13 (firewall), el NAT44 y `cliente-cli`. Esta versión incorpora las cuatro correcciones que salieron de esa ejecución (C1 a C4, ver la sección 17). Si un comando falla o un resultado es distinto, anótalo (comando, error y solución): sirve como evidencia y para corregir esta guía.

**Reglas de seguridad.** No escribas contraseñas en archivos de configuración, en el repositorio ni en capturas. Usa contraseñas de laboratorio que no uses en ninguna otra cuenta.

## 2. Mapa del laboratorio

| VM | Hace de | RAM | VLAN que lleva |
|---|---|---|---|
| `kit-edge` | Router, DHCP, anuncios IPv6, resolvedor DNS | 1 GB | 10, 20, 30 y 99 |
| `kit-srv` | Zona DNS `salud.movil` y servidor web de prueba | 1,5 GB (1 GB si el PC tiene poca RAM) | 20 y 99 |
| `cliente-com` | Celular de la comunidad | 1 GB | 30 |
| `cliente-cli` (opcional, recomendado) | Estación clínica | 1 GB | 10 |

**Adaptadores de red de cada VM**

| Adaptador | Interfaz en Debian | Configuración en VirtualBox | Uso |
|---|---|---|---|
| 1 | `eth0` | Red interna con nombre `trunk`, tipo Intel PRO/1000 MT Desktop, modo promiscuo "Permitir todo" | Trunk 802.1Q con las VLAN |
| 2 | `eth1` | NAT, con reenvío de puerto SSH | Gestión por SSH desde Windows y salida a Internet de la VM |

**Reenvío de puertos SSH (adaptador 2 de cada VM)**

| VM | Puerto en Windows | Destino |
|---|---|---|
| kit-edge | 2222 | 22 |
| kit-srv | 2223 | 22 |
| cliente-com | 2224 | 22 |
| cliente-cli | 2225 | 22 |

**Plan de direcciones del laboratorio** (el mismo del informe)

| VLAN | IPv4 | IPv6 | kit-edge | DHCPv4 |
|---|---|---|---|---|
| 10 Clínica | 10.77.10.0/24 | fd4b:2c91:7e08:10::/64 | .1 y ::1 | .100 a .199 |
| 20 Servidores | 10.77.20.0/24 | fd4b:2c91:7e08:20::/64 | .1 y ::1 | Sin DHCP |
| 30 Comunidad | 10.77.30.0/24 | fd4b:2c91:7e08:30::/64 | .1 y ::1 | .50 a .250 |
| 99 Administración | 10.77.99.0/24 | fd4b:2c91:7e08:99::/64 | .1 y ::1 | .100 a .150 |

**Direcciones de servicio en kit-srv (VLAN 20)**

| Nombre | IPv4 | IPv6 |
|---|---|---|
| (equipo base) | 10.77.20.10 | fd4b:2c91:7e08:20::10 |
| pacientes.salud.movil | 10.77.20.11 | fd4b:2c91:7e08:20::11 |
| biblioteca.salud.movil | 10.77.20.12 | fd4b:2c91:7e08:20::12 |
| registro.salud.movil | 10.77.20.13 | fd4b:2c91:7e08:20::13 |
| archivos.salud.movil | 10.77.20.14 | fd4b:2c91:7e08:20::14 |
| ns1.salud.movil | 10.77.20.15 | fd4b:2c91:7e08:20::15 |
| ntp.salud.movil (kit-edge) | 10.77.20.1 | fd4b:2c91:7e08:20::1 |

## 3. Paso 1: crear la VM base (`kit-edge`)

En VirtualBox: Máquina > Nueva.

| Pantalla | Qué poner |
|---|---|
| Nombre | `kit-edge` |
| Carpeta | La que viene por defecto; revisa que la unidad tenga 40 GB libres |
| ISO | La netinst de Debian 12 |
| Instalación desatendida | **Desmarcada** |
| Memoria base | 1024 MB |
| Procesadores | 1 |
| Habilitar EFI | Desmarcado |
| Disco duro virtual | Crear ahora, 8 GB, **sin** preasignar el tamaño completo |

Antes de arrancar, entra en Configuración > Red > Adaptador 1 (déjalo en NAT por ahora) > Avanzadas > Reenvío de puertos, y agrega esta regla:

| Nombre | Protocolo | IP anfitrión | Puerto anfitrión | IP invitado | Puerto invitado |
|---|---|---|---|---|---|
| ssh | TCP | 127.0.0.1 | 2222 | (vacío) | 22 |

Arranca la VM y en el menú elige **Install** (no "Graphical install"). Con las flechas del teclado, porque el ratón queda capturado por la VM (se libera con Ctrl derecho).

| Pregunta del instalador | Respuesta |
|---|---|
| Idioma, país, teclado | Los tuyos |
| Hostname | `kit-edge` |
| Domain name | `salud.movil` |
| Contraseña de root | Una de laboratorio |
| Usuario nuevo | El que quieras (por ejemplo, tu nombre) con su contraseña |
| Partition disks | Guided - use entire disk, el disco de 8 GB, All files in one partition, Finish partitioning, Yes |
| Mirror y proxy | País más cercano, proxy vacío |
| Popularity contest | No |
| Software selection | Solo **SSH server** y **standard system utilities**; sin entorno de escritorio |
| Install GRUB | Yes, en `/dev/sda` |

**Errores comunes en este paso**
- *"No root file system is defined"*: el particionado quedó incompleto. Vuelve al menú, borra la tabla de particiones del disco y repite Guided - use entire disk.
- Al reiniciar aparece iPXE o "no bootable device": en Configuración > Sistema, sube **Disco duro** en el orden de arranque; verifica en Almacenamiento que el disco esté en el controlador SATA. Si GRUB no quedó instalado, arranca con la ISO, ve a Advanced options > Rescue mode y elige "Reinstall GRUB boot loader".

## 4. Paso 2: preparar la VM base

Desde PowerShell en Windows (la consola de la VM no permite pegar texto):

```
ssh -p 2222 TU_USUARIO@127.0.0.1
```

Cambia `TU_USUARIO` por el usuario normal que creaste. Por SSH no se puede entrar como `root`. Una vez dentro:

```
su -
```

**2.1. Instalar herramientas** (cada comando, uno por Enter):

```
apt update
apt install -y sudo vlan dnsutils tcpdump curl ethtool
```

**2.2. Cargar el módulo de VLAN al arrancar:**

```
echo 8021q >> /etc/modules
```

**2.3. Nombres de interfaz `eth0`, `eth1`** (así coinciden con el informe):

```
sed -i 's/^GRUB_CMDLINE_LINUX=.*/GRUB_CMDLINE_LINUX="net.ifnames=0 biosdevname=0"/' /etc/default/grub
grep GRUB_CMDLINE_LINUX= /etc/default/grub
update-grub
```

El `grep` debe mostrar `GRUB_CMDLINE_LINUX="net.ifnames=0 biosdevname=0"`.

**2.4. Archivo de red de la base** (queda listo para todos los clones):

```
cat > /etc/network/interfaces <<'EOF'
auto lo
iface lo inet loopback

auto eth0
iface eth0 inet manual
    up ip link set eth0 up

auto eth1
iface eth1 inet dhcp
EOF
```

**2.5. Apagar:**

```
poweroff
```

## 5. Paso 3: cambiar los adaptadores de la base

Con la VM apagada, Configuración > Red:

1. **Adaptador 1:** conectado a **Red interna**, nombre `trunk`. En Avanzadas: tipo Intel PRO/1000 MT Desktop y modo promiscuo **Permitir todo**. Borra de aquí la regla de reenvío de puertos.
2. **Adaptador 2:** habilitar, conectado a **NAT**. En Avanzadas > Reenvío de puertos, crea la regla `ssh` 2222 a 22 (la misma de antes).

Arranca y prueba por SSH (`ssh -p 2222 usuario@127.0.0.1`, luego `su -`):

```
ip -br a
```

Debe verse `eth0` en estado UP sin dirección IPv4, y `eth1` con **10.0.3.15** (VirtualBox usa la red 10.0.(n+1).0/24 para el NAT del adaptador n; aquí el NAT es el adaptador 2) [C1]. Si aparece `enp0s3` en vez de `eth0`, el cambio de GRUB no se aplicó: repite el paso 2.3 y reinicia.

Si Windows muestra "Remote host identification has changed", borra la huella vieja con:

```
ssh-keygen -R "[127.0.0.1]:2222"
```

Apaga la VM con `poweroff`.

## 6. Paso 4: clonar

Clic derecho sobre `kit-edge` > Clonar. Crea 2 clones (3 si usarás `cliente-cli`):

| Nombre del clon | Obligatorio |
|---|---|
| `kit-srv` | Sí |
| `cliente-com` | Sí |
| `cliente-cli` | Opcional |

En cada clon: **Clonación completa** y la opción **Generar nuevas direcciones MAC para todos los adaptadores de red**. Si dejas las MAC originales, el clon y la base chocan en la red interna.

Antes de encender cada clon, cambia el puerto de reenvío del adaptador 2 por el de la tabla de la sección 2 (2223, 2224 o 2225), porque la regla se copia con el clon y los puertos se pisarían si las VM están encendidas al mismo tiempo.

Enciende cada clon, entra por su puerto y ejecuta (cambiando `NOMBRE` por `kit-srv`, `cliente-com` o `cliente-cli`):

```
su -
hostnamectl set-hostname NOMBRE
sed -i 's/kit-edge/NOMBRE/g' /etc/hosts
rm -f /etc/machine-id /var/lib/dbus/machine-id
systemd-machine-id-setup
ln -sf /etc/machine-id /var/lib/dbus/machine-id
rm /etc/ssh/ssh_host_*
dpkg-reconfigure openssh-server
reboot
```

La línea de `sed` corrige el archivo `/etc/hosts`; las tres de `machine-id` evitan identificadores repetidos (hay que borrar también `/var/lib/dbus/machine-id`: si queda, `systemd-machine-id-setup` copia de ahí el ID clonado y muestra "Initializing machine ID from D-Bus machine ID"; lo correcto es "from random generator") [C2]; las dos de SSH generan claves nuevas para cada VM. Si Windows se queja de la huella, usa `ssh-keygen -R "[127.0.0.1]:PUERTO"` con el puerto de esa VM.

## 7. Paso 5: kit-edge, VLAN y reenvío

En `kit-edge` (como root):

```
cat > /etc/network/interfaces <<'EOF'
auto lo
iface lo inet loopback

auto eth0
iface eth0 inet manual
    up ip link set eth0 up

auto eth0.10
iface eth0.10 inet static
    address 10.77.10.1/24
iface eth0.10 inet6 static
    address fd4b:2c91:7e08:10::1/64

auto eth0.20
iface eth0.20 inet static
    address 10.77.20.1/24
iface eth0.20 inet6 static
    address fd4b:2c91:7e08:20::1/64

auto eth0.30
iface eth0.30 inet static
    address 10.77.30.1/24
iface eth0.30 inet6 static
    address fd4b:2c91:7e08:30::1/64

auto eth0.99
iface eth0.99 inet static
    address 10.77.99.1/24
iface eth0.99 inet6 static
    address fd4b:2c91:7e08:99::1/64

auto eth1
iface eth1 inet dhcp
EOF
```

Activa el reenvío de paquetes entre VLAN:

```
printf 'net.ipv4.ip_forward=1\nnet.ipv6.conf.all.forwarding=1\n' > /etc/sysctl.d/99-kit.conf
reboot
```

Después del reinicio comprueba:

```
ip -br a
ip -d link show eth0.30
```

Deben aparecer las 4 subinterfaces con sus direcciones IPv4 e IPv6, y `eth0.30` debe decir `vlan protocol 802.1Q id 30`.

## 8. Paso 6: DHCPv4 con dnsmasq (kit-edge)

```
apt install -y dnsmasq
```

Crea `/etc/dnsmasq.d/kit.conf`:

```
cat > /etc/dnsmasq.d/kit.conf <<'EOF'
port=0
bind-dynamic
interface=eth0.10
interface=eth0.30
interface=eth0.99
dhcp-authoritative
log-dhcp

dhcp-range=set:v10,10.77.10.100,10.77.10.199,12h
dhcp-range=set:v30,10.77.30.50,10.77.30.250,2h
dhcp-range=set:v99,10.77.99.100,10.77.99.150,12h

dhcp-option=tag:v10,option:router,10.77.10.1
dhcp-option=tag:v10,option:dns-server,10.77.10.1
dhcp-option=tag:v30,option:router,10.77.30.1
dhcp-option=tag:v30,option:dns-server,10.77.30.1
dhcp-option=tag:v99,option:router,10.77.99.1
dhcp-option=tag:v99,option:dns-server,10.77.99.1
dhcp-option=option:domain-name,salud.movil
EOF
```

`port=0` apaga el DNS de dnsmasq, porque de eso se encarga Unbound. Verifica y reinicia:

```
dnsmasq --test
systemctl restart dnsmasq
systemctl status dnsmasq --no-pager
```

## 9. Paso 7: anuncios IPv6 con radvd (kit-edge)

El informe pide que, mientras no exista prefijo global, kit-edge no se anuncie como router por defecto (tiempo de vida 0) y que se anuncie la ruta `fd4b:2c91:7e08::/48` (RFC 4191). Para lograrlo usamos radvd en lugar de dnsmasq: radvd permite esa opción de ruta y dnsmasq, hasta donde sé, no. Si la documentación de tu versión de dnsmasq dice otra cosa, compáralo con `man dnsmasq` y anótalo.

```
apt install -y radvd
```

Crea `/etc/radvd.conf`:

```
cat > /etc/radvd.conf <<'EOF'
interface eth0.10 {
    AdvSendAdvert on;
    AdvManagedFlag off;
    AdvOtherConfigFlag off;
    AdvDefaultLifetime 0;
    prefix fd4b:2c91:7e08:10::/64 { AdvOnLink on; AdvAutonomous on; };
    route fd4b:2c91:7e08::/48 { AdvRouteLifetime 1800; };
    RDNSS fd4b:2c91:7e08:10::1 { AdvRDNSSLifetime 1800; };
};

interface eth0.30 {
    AdvSendAdvert on;
    AdvManagedFlag off;
    AdvOtherConfigFlag off;
    AdvDefaultLifetime 0;
    prefix fd4b:2c91:7e08:30::/64 { AdvOnLink on; AdvAutonomous on; };
    route fd4b:2c91:7e08::/48 { AdvRouteLifetime 1800; };
    RDNSS fd4b:2c91:7e08:30::1 { AdvRDNSSLifetime 1800; };
};

interface eth0.99 {
    AdvSendAdvert on;
    AdvManagedFlag off;
    AdvOtherConfigFlag off;
    AdvDefaultLifetime 0;
    prefix fd4b:2c91:7e08:99::/64 { AdvOnLink on; AdvAutonomous on; };
    route fd4b:2c91:7e08::/48 { AdvRouteLifetime 1800; };
    RDNSS fd4b:2c91:7e08:99::1 { AdvRDNSSLifetime 1800; };
};
EOF
```

En la VLAN 20 no se anuncia nada: los servidores usan direcciones fijas, como dice el informe. Reinicia y comprueba:

```
systemctl restart radvd
systemctl status radvd --no-pager
```

El DHCPv6 sin estado es opcional (R1 acepta SLAAC, DHCPv6 o ambos). Para este laboratorio se prueba SLAAC. Si tu equipo quiere probar también DHCPv6, déjalo como mejora anotada y no lo mezcles con radvd sin revisar antes las opciones de dnsmasq, porque dnsmasq podría enviar sus propios anuncios y dar una ruta por defecto a los clientes.

## 10. Paso 8: DNS con Unbound (kit-edge)

```
apt install -y unbound
```

Crea `/etc/unbound/unbound.conf.d/kit.conf`:

```
cat > /etc/unbound/unbound.conf.d/kit.conf <<'EOF'
server:
    ip-freebind: yes
    interface: 127.0.0.1
    interface: ::1
    interface: 10.77.10.1
    interface: 10.77.20.1
    interface: 10.77.30.1
    interface: 10.77.99.1
    interface: fd4b:2c91:7e08:10::1
    interface: fd4b:2c91:7e08:20::1
    interface: fd4b:2c91:7e08:30::1
    interface: fd4b:2c91:7e08:99::1
    access-control: 127.0.0.0/8 allow
    access-control: 10.77.0.0/16 allow
    access-control: fd4b:2c91:7e08::/48 allow
    prefetch: yes
    serve-expired: yes
    serve-expired-ttl: 86400
    private-domain: "salud.movil."
    domain-insecure: "salud.movil."

forward-zone:
    name: "salud.movil."
    forward-addr: 10.77.20.15
EOF
unbound-checkconf
systemctl restart unbound
ss -lntu | grep ':53'
```

`unbound-checkconf` debe terminar con "no errors". El último comando debe mostrar el puerto 53 en las direcciones 10.77.x.1 y fd4b.

## 11. Paso 9: kit-srv (red, zona DNS y servidor web)

En `kit-srv`, como root. Primero la red:

```
cat > /etc/network/interfaces <<'EOF'
auto lo
iface lo inet loopback

auto eth0
iface eth0 inet manual
    up ip link set eth0 up

auto eth0.20
iface eth0.20 inet static
    address 10.77.20.10/24
    up ip addr add 10.77.20.11/24 dev eth0.20
    up ip addr add 10.77.20.12/24 dev eth0.20
    up ip addr add 10.77.20.13/24 dev eth0.20
    up ip addr add 10.77.20.14/24 dev eth0.20
    up ip addr add 10.77.20.15/24 dev eth0.20
    up ip route add 10.77.0.0/16 via 10.77.20.1 dev eth0.20
    up ip -6 addr add fd4b:2c91:7e08:20::10/64 dev eth0.20 nodad
    up ip -6 addr add fd4b:2c91:7e08:20::11/64 dev eth0.20 nodad
    up ip -6 addr add fd4b:2c91:7e08:20::12/64 dev eth0.20 nodad
    up ip -6 addr add fd4b:2c91:7e08:20::13/64 dev eth0.20 nodad
    up ip -6 addr add fd4b:2c91:7e08:20::14/64 dev eth0.20 nodad
    up ip -6 addr add fd4b:2c91:7e08:20::15/64 dev eth0.20 nodad
    up ip -6 route add fd4b:2c91:7e08::/48 via fd4b:2c91:7e08:20::1 dev eth0.20

auto eth0.99
iface eth0.99 inet static
    address 10.77.99.10/24
iface eth0.99 inet6 static
    address fd4b:2c91:7e08:99::10/64

auto eth1
iface eth1 inet dhcp
EOF
reboot
```

En el laboratorio kit-srv no usa 10.77.20.1 como puerta de enlace por defecto: la salida a Internet de la VM la da `eth1` (NAT de VirtualBox), y la ruta a todo `10.77.0.0/16` pasa por kit-edge para que las respuestas lleguen a las otras VLAN. En el kit real, la puerta de enlace será kit-edge.

Verifica con `ip -br a` y `ping -c2 10.77.20.1`.

**Zona DNS con BIND9**

```
apt install -y bind9
```

Crea `/etc/bind/named.conf.options`:

```
cat > /etc/bind/named.conf.options <<'EOF'
options {
    directory "/var/cache/bind";
    listen-on { 10.77.20.15; };
    listen-on-v6 { fd4b:2c91:7e08:20::15; };
    recursion no;
    allow-query { 10.77.0.0/16; fd4b:2c91:7e08::/48; };
};
EOF
```

Declara la zona en `/etc/bind/named.conf.local`:

```
cat > /etc/bind/named.conf.local <<'EOF'
zone "salud.movil" {
    type master;
    file "/etc/bind/db.salud.movil";
};
EOF
```

Y el archivo de la zona, `/etc/bind/db.salud.movil`:

```
cat > /etc/bind/db.salud.movil <<'EOF'
$TTL 3600
@   IN SOA ns1.salud.movil. admin.salud.movil. (
        2026111101 ; serial
        3600       ; refresh
        900        ; retry
        604800     ; expire
        300 )      ; negative TTL
@           IN NS   ns1.salud.movil.
ns1         IN A    10.77.20.15
ns1         IN AAAA fd4b:2c91:7e08:20::15
pacientes   IN A    10.77.20.11
pacientes   IN AAAA fd4b:2c91:7e08:20::11
biblioteca  IN A    10.77.20.12
biblioteca  IN AAAA fd4b:2c91:7e08:20::12
registro    IN A    10.77.20.13
registro    IN AAAA fd4b:2c91:7e08:20::13
archivos    IN A    10.77.20.14
archivos    IN AAAA fd4b:2c91:7e08:20::14
ntp         IN A    10.77.20.1
ntp         IN AAAA fd4b:2c91:7e08:20::1
EOF
named-checkconf
named-checkzone salud.movil /etc/bind/db.salud.movil
systemctl restart named
```

Cada vez que cambies la zona, sube el número de `serial`.

**Servidor web de prueba (una IP por servicio)**

```
apt install -y nginx
rm /etc/nginx/sites-enabled/default
mkdir -p /var/www/pacientes /var/www/biblioteca /var/www/registro
echo "pacientes (prueba)"  > /var/www/pacientes/index.html
echo "biblioteca (prueba)" > /var/www/biblioteca/index.html
echo "registro (prueba)"   > /var/www/registro/index.html
cat > /etc/nginx/conf.d/kit.conf <<'EOF'
server { listen 10.77.20.11:80; listen [fd4b:2c91:7e08:20::11]:80; root /var/www/pacientes; }
server { listen 10.77.20.12:80; listen [fd4b:2c91:7e08:20::12]:80; root /var/www/biblioteca; }
server { listen 10.77.20.13:80; listen [fd4b:2c91:7e08:20::13]:80; root /var/www/registro; }
EOF
nginx -t
systemctl restart nginx
```

Comprueba desde kit-srv: `curl http://10.77.20.12` debe responder "biblioteca (prueba)".

## 12. Paso 10: cliente de la comunidad y pruebas P1 y P2

En `cliente-com`, como root:

```
cat > /etc/network/interfaces <<'EOF'
auto lo
iface lo inet loopback

auto eth0
iface eth0 inet manual
    up ip link set eth0 up

auto eth0.30
iface eth0.30 inet dhcp
iface eth0.30 inet6 auto

auto eth1
iface eth1 inet static
    address 10.0.3.15/24
EOF
```

`eth1` se deja con dirección fija (10.0.3.15, la que da el NAT del adaptador 2 [C1]) y sin puerta de enlace para que el reenvío SSH siga funcionando sin añadir una ruta por defecto ni cambiar el DNS del cliente.

Linux ignora por defecto la opción de ruta de los anuncios IPv6 (RFC 4191). Actívala para que el cliente aprenda la ruta `fd4b:2c91:7e08::/48`. Además, `eth1` no debe aceptar anuncios IPv6: el NAT de VirtualBox los envía y el cliente quedaría con una ruta IPv6 por defecto vía `fe80::2`, que hace fallar P1 [C3]:

```
cat > /etc/sysctl.d/99-lab.conf <<'EOF'
net.ipv6.conf.all.accept_ra_rt_info_max_plen = 48
net.ipv6.conf.default.accept_ra_rt_info_max_plen = 48
net.ipv6.conf.eth1.accept_ra = 0
net.ipv6.conf.eth1.autoconf = 0
EOF
reboot
```

Este ajuste es lo que el informe anticipaba como comprobación de P1 y P10: los clientes deben respetar la opción de ruta. Anota el resultado.

### Prueba P1: el cliente recibe IPv4, IPv6, DNS y gateway

```
ip -br a
ip -4 route
ip -6 route
cat /etc/resolv.conf
ping -c2 10.77.30.1
ping -6 -c2 fd4b:2c91:7e08:30::1
```

Debe verse:
- una dirección IPv4 entre 10.77.30.50 y 10.77.30.250 en `eth0.30`;
- una ruta por defecto IPv4 vía 10.77.30.1;
- `nameserver 10.77.30.1` y `search salud.movil` en `/etc/resolv.conf`;
- una dirección IPv6 que empieza por `fd4b:2c91:7e08:30:` (SLAAC);
- una ruta IPv6 `fd4b:2c91:7e08::/48` de origen `ra` y **ninguna** ruta IPv6 por defecto (así lo pide el diseño mientras no haya prefijo global).

Si el cliente no recibe dirección, mira la sección de problemas frecuentes.

### Prueba P2: nombres con A y AAAA, y acceso por nombre

```
dig pacientes.salud.movil A +short
dig pacientes.salud.movil AAAA +short
dig @fd4b:2c91:7e08:30::1 biblioteca.salud.movil AAAA +short
curl -s http://biblioteca.salud.movil
```

Debe verse 10.77.20.11 y fd4b:2c91:7e08:20::11 para `pacientes`, la dirección AAAA de `biblioteca` consultada por IPv6, y el texto "biblioteca (prueba)" al abrir la página sin escribir la IP.

Antes de aplicar el firewall (sección siguiente), el cliente de la comunidad también llegará a `pacientes`. Eso confirma por qué la prueba P3 exige reglas.

### Opcional (recomendado): cliente de la clínica `cliente-cli`

Sirve para probar la otra mitad de la política: la clínica **sí** llega a `pacientes`. Con `cliente-com` apagado, clónalo como `cliente-cli` (clonación completa y MAC nuevas), cambia el puerto de reenvío del adaptador 2 a **2225** y enciéndelo. Como root:

```
hostnamectl set-hostname cliente-cli
sed -i 's/cliente-com/cliente-cli/g' /etc/hosts
rm -f /etc/machine-id /var/lib/dbus/machine-id
systemd-machine-id-setup
ln -sf /etc/machine-id /var/lib/dbus/machine-id
rm /etc/ssh/ssh_host_*
dpkg-reconfigure openssh-server
sed -i 's/eth0\.30/eth0.10/g' /etc/network/interfaces
rm -f /var/lib/dhcp/dhclient*.leases
reboot
```

Debe recibir una dirección entre 10.77.10.100 y 10.77.10.199, `nameserver 10.77.10.1`, una dirección `fd4b:2c91:7e08:10:` y la ruta `/48`. `/etc/sysctl.d/99-lab.conf` se hereda del clon con las líneas de `eth1`.

## 13. Opcional: primer firewall para P3 y P10 (kit-edge)

Esta parte es el comienzo de T05. Las reglas son una versión reducida del Anexo A.1 del informe, más el NAT44 para que los clientes salgan a Internet por kit-edge. Se probaron en el laboratorio; aun así, aplícalas con la consola de VirtualBox abierta o con una reversión automática, porque un error puede cortar el SSH. Por ejemplo, `(sleep 120; [ -f /root/fw-ok ] || nft flush ruleset) &` antes de aplicar, y `touch /root/fw-ok` si el SSH sigue funcionando.

```
cat > /etc/nftables.conf <<'EOF'
#!/usr/sbin/nft -f
flush ruleset

table inet fw {
  chain input {
    type filter hook input priority filter; policy drop;
    ct state { established, related } accept
    ct state invalid drop
    iif "lo" accept
    icmp type { echo-request, destination-unreachable, time-exceeded } accept
    icmpv6 type { destination-unreachable, packet-too-big, time-exceeded, parameter-problem, nd-router-solicit, nd-router-advert, nd-neighbor-solicit, nd-neighbor-advert, echo-request } accept
    iifname { "eth0.10", "eth0.20", "eth0.30", "eth0.99" } udp dport { 53, 67 } accept
    iifname { "eth0.10", "eth0.20", "eth0.30", "eth0.99" } tcp dport 53 accept
    iifname "eth0.99" tcp dport 22 accept
    iifname "eth1" tcp dport 22 accept          # solo laboratorio: SSH por el NAT de VirtualBox
    iifname "eth1" udp sport 67 udp dport 68 accept
  }
  chain forward {
    type filter hook forward priority filter; policy drop;
    ct state { established, related } accept
    ct state invalid drop
    iifname "eth0.30" oifname "eth0.20" ip daddr { 10.77.20.12, 10.77.20.13 } tcp dport { 80, 443 } accept
    iifname "eth0.30" oifname "eth0.20" ip6 daddr { fd4b:2c91:7e08:20::12, fd4b:2c91:7e08:20::13 } tcp dport { 80, 443 } accept
    iifname "eth0.10" oifname "eth0.20" ip daddr { 10.77.20.11, 10.77.20.12, 10.77.20.13 } tcp dport { 80, 443 } accept
    iifname "eth0.10" oifname "eth0.20" ip6 daddr { fd4b:2c91:7e08:20::11, fd4b:2c91:7e08:20::12, fd4b:2c91:7e08:20::13 } tcp dport { 80, 443 } accept
    iifname "eth0.99" oifname { "eth0.10", "eth0.20" } accept
    iifname { "eth0.10", "eth0.30", "eth0.99" } oifname "eth1" ip saddr 10.77.0.0/16 accept   # NAT44: salida a Internet
    iifname "eth0.30" limit rate 5/minute log prefix "FW-DROP-COM " counter drop
  }
}

table ip nat {
  chain postrouting {
    type nat hook postrouting priority srcnat; policy accept;
    oifname "eth1" ip saddr 10.77.0.0/16 masquerade   # NAT44 hacia el enlace de Internet (eth1)
  }
}
EOF
nft -c -f /etc/nftables.conf
nft -f /etc/nftables.conf
systemctl enable nftables
```

El primer comando revisa la sintaxis sin aplicar. En el laboratorio se permite HTTP (80) y no HTTPS porque los servicios de prueba no tienen certificados.

**Pruebas desde `cliente-com`**

| Prueba | Comando | Resultado esperado |
|---|---|---|
| P3, acceso bloqueado | `curl -m 5 http://10.77.20.11` | Sin respuesta (tiempo agotado) |
| P4, acceso permitido | `curl -s http://biblioteca.salud.movil` | Texto "biblioteca (prueba)" |
| P10, IPv6 bloqueado | `curl -6 -m 5 http://[fd4b:2c91:7e08:20::11]` | Sin respuesta |
| P10, IPv6 permitido | `curl -6 -s http://[fd4b:2c91:7e08:20::12]` | Texto "biblioteca (prueba)" |
| NAT44 | `curl -s -o /dev/null -w "%{http_code}\n" http://deb.debian.org/debian/` | `200` (sale a Internet por kit-edge) |

**Pruebas desde `cliente-cli` (VLAN 10, si se creó)**

| Prueba | Comando | Resultado esperado |
|---|---|---|
| La clínica sí llega a pacientes | `curl -s http://pacientes.salud.movil` | Texto "pacientes (prueba)" |
| Lo mismo en IPv6 | `curl -6 -s http://[fd4b:2c91:7e08:20::11]` | Texto "pacientes (prueba)" |
| Otros servicios | `curl -s http://biblioteca.salud.movil` | Texto "biblioteca (prueba)" |

En kit-edge, los intentos bloqueados quedan registrados: `journalctl -k | grep FW-DROP-COM`.

## 14. Evidencias y repositorio

Para la entrega, guarda la salida de cada prueba como texto (no solo capturas): `comando | tee evidencia-P1.txt`. Evidencias mínimas de este laboratorio:

| Prueba | Qué guardar |
|---|---|
| P1 | La salida de `ip -br a`, `ip -4 route`, `ip -6 route` y `cat /etc/resolv.conf` en `cliente-com` |
| P2 | La salida de los `dig` y del `curl` |
| P3 y P10 (si se hizo el firewall) | Los 4 comandos de la tabla, con su resultado, y el log `FW-DROP-COM` |

Repositorio técnico (entregable E7): crea una carpeta por máquina y copia sin contraseñas los archivos de configuración.

| Carpeta | Archivos |
|---|---|
| `kit-edge/` | `/etc/network/interfaces`, `/etc/sysctl.d/99-kit.conf`, `/etc/dnsmasq.d/kit.conf`, `/etc/radvd.conf`, `/etc/unbound/unbound.conf.d/kit.conf`, `/etc/nftables.conf` |
| `kit-srv/` | `/etc/network/interfaces`, `/etc/bind/named.conf.options`, `/etc/bind/named.conf.local`, `/etc/bind/db.salud.movil`, `/etc/nginx/conf.d/kit.conf` |
| `cliente-com/` | `/etc/network/interfaces`, `/etc/sysctl.d/99-lab.conf` |
| `cliente-cli/` (si se creó) | `/etc/network/interfaces`, `/etc/sysctl.d/99-lab.conf` |

Para traer un archivo a Windows: `scp -P 2222 usuario@127.0.0.1:/etc/radvd.conf .` (los archivos deben ser legibles por ese usuario).

## 15. Problemas frecuentes

| Síntoma | Causa probable | Qué hacer |
|---|---|---|
| El cliente no recibe IPv4 | El nombre de la red interna no coincide, o falta el modo promiscuo | Revisa que el adaptador 1 de kit-edge y de `cliente-com` sean red interna `trunk` y que el modo promiscuo sea "Permitir todo" |
| Sigue sin recibir IP | El etiquetado 802.1Q no pasa por la red interna | En kit-edge: `tcpdump -ni eth0 -e vlan`. Si no ves tramas con `vlan 30`, prueba `apt install ethtool` y `ethtool -K eth0 rxvlan off txvlan off` en ambas VM |
| Sigue sin pasar | Aun así no hay tramas etiquetadas | Alternativa: una red interna distinta por VLAN (por ejemplo `vlan30`) y sin subinterfaces. Si necesitas más de 4 adaptadores, se configura con `VBoxManage` |
| `dnsmasq` no arranca | El puerto 53 está ocupado o hay un error de sintaxis | `dnsmasq --test` y `journalctl -u dnsmasq -n 30`; confirma `port=0` |
| `radvd` se detiene al iniciar | El reenvío IPv6 está apagado | `sysctl net.ipv6.conf.all.forwarding` debe dar 1 |
| El cliente no tiene la ruta IPv6 `/48` | Falta el ajuste `accept_ra_rt_info_max_plen` | Revisa `/etc/sysctl.d/99-lab.conf` y reinicia la interfaz |
| `dig` no resuelve `salud.movil` | La zona no responde o Unbound no la consulta | En kit-edge: `dig @10.77.20.15 pacientes.salud.movil +short`. Si falla, revisa `systemctl status named` y `allow-query` |
| `nginx` no arranca tras un reinicio | Las direcciones del servicio aún no estaban activas | `systemctl restart nginx` |
| Se pierde el SSH al aplicar nftables | Falta la regla de `eth1` | Entra por la consola de VirtualBox y revisa la línea marcada "solo laboratorio" |
| Se pierde el SSH del cliente al aplicar el paso 10 | `eth1` con una IP que no es la del NAT | Debe ser 10.0.3.15/24 (adaptador 2) [C1] |
| El cliente tiene una ruta IPv6 `default via fe80::2 dev eth1` | `eth1` acepta los anuncios IPv6 del NAT de VirtualBox | Agrega `accept_ra = 0` y `autoconf = 0` para `eth1` en `99-lab.conf` [C3] |
| `dig @127.0.0.1` en kit-edge da "connection refused" | Unbound no escucha en la dirección local | Agrega `interface: 127.0.0.1` e `interface: ::1` [C4] |
| Los clientes no salen a Internet | Falta el NAT44 o la regla de `forward` hacia `eth1` | Revisa `nft list table ip nat` y la línea "NAT44" de `forward` |
| Desde la VLAN 99 no responden los servicios de kit-srv | kit-srv responde directo por su `eth0.99` y kit-edge descarta la conexión como inválida (enrutamiento asimétrico) | Enrutamiento por origen en kit-srv: `ip rule add from 10.77.20.0/24 lookup 20 priority 100` y `ip route add 10.77.0.0/16 via 10.77.20.1 dev eth0.20 table 20` (más `10.77.20.0/24 dev eth0.20 table 20` e igual en IPv6), como líneas `up` en `/etc/network/interfaces` [C5] |

## 16. Diferencias con el diseño real

| Tema | En el laboratorio | En el kit real |
|---|---|---|
| Internet de kit-edge | `eth1` por NAT de VirtualBox | Router del ISP con NAT44 en kit-edge |
| Internet de los clientes | NAT44 en kit-edge por `eth1` (doble NAT con VirtualBox), abierto a las VLAN 10, 30 y 99 | NAT44 en kit-edge; la comunidad pasa antes por el portal cautivo |
| Puerta de enlace de kit-srv | Ruta a `10.77.0.0/16` por kit-edge, Internet por `eth1` | kit-edge como puerta de enlace |
| Acceso SSH | Por el NAT de VirtualBox (puertos 2222 a 2225) | Solo desde la VLAN 99 |
| Servicios de kit-srv | Servidor web de prueba | Aplicaciones de Plataformas (DHIS2, biblioteca, formularios) |
| DHCPv6 sin estado | No se prueba | Opcional según el informe |
| NTP, portal cautivo y Squid | Fuera de T04 | Otras tareas del cronograma |

## 17. Historial de cambios de la guía

| # | Paso | Cambio | Motivo |
|---|---|---|---|
| C1 | 3 y 10 | `eth1` usa 10.0.3.15 en lugar de 10.0.2.15 | VirtualBox da 10.0.(n+1).0/24 al NAT del adaptador n; con la IP anterior se perdía el SSH del cliente |
| C2 | 4 y 13 | Borrar también `/var/lib/dbus/machine-id` y enlazarlo a `/etc/machine-id` | Sin eso, `systemd-machine-id-setup` copiaba el ID clonado y dos VM quedaban con el mismo machine-id |
| C3 | 10 | `accept_ra = 0` y `autoconf = 0` en `eth1` del cliente | El NAT de VirtualBox anunciaba una ruta IPv6 por defecto y P1 fallaba |
| C4 | 8 | `interface: 127.0.0.1` e `interface: ::1` en Unbound | kit-edge no podía usarse a sí mismo como resolvedor |
| C5 | 9 | Enrutamiento por origen en kit-srv | kit-srv tiene dirección en la VLAN 99 y respondía a administración sin pasar por kit-edge |
| Ampliación | 13 | NAT44 en kit-edge y pruebas desde `cliente-cli` (VLAN 10) | Salida a Internet de los clientes y verificación de que la clínica sí llega a `pacientes` |
