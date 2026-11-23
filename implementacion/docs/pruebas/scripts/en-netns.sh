#!/usr/bin/env bash
# Ejecuta un script de prueba de cliente como si fuera un equipo de la red
# Comunidad, desde un network namespace dentro de kit01 (Raspberry Pi 5,
# Infraestructura II). Reemplaza a en-prueba01.sh, porque en la Pi no hay VMs.
# El namespace "prueba-com" se conecta a br-com con un par veth, pide dirección
# por DHCP y recibe IPv6 por SLAAC, igual que un celular del SSID Comunidad.
# Usa la MAC que tenía prueba01, así el portal y los logs se leen igual.
# Se ejecuta desde la máquina de control (Ansible del kit, por NetBird).
#   ./en-netns.sh <script> [argumentos]   por ejemplo ./en-netns.sh P05-portal.sh --aceptar
#   ./en-netns.sh --sin-portal            quita la autorización del portal del namespace
#   ./en-netns.sh --borrar                quita la autorización y borra el namespace
source "$(dirname "$0")/comun.sh"
exige_ansible
NS=prueba-com
MAC=52:54:00:40:00:50
BR=br-com
DNS4=10.20.20.10
DNS6=fd5a:fc7e:d716:20::10

sin_portal() {
  remoto kit01 "nft 'destroy element inet filtro portal_ok { $MAC }'" >/dev/null &&
    echo "$NS sin autorización del portal"
}

# Crea el namespace si no existe y le pide dirección (idempotente)
crear='
set -e
if ! ip netns list | grep -qw '"$NS"'; then
  ip netns add '"$NS"'
  ip link add veth-prueba type veth peer name eth0 netns '"$NS"'
  ip link set veth-prueba master '"$BR"' up
  ip netns exec '"$NS"' ip link set eth0 address '"$MAC"'
  ip netns exec '"$NS"' ip link set lo up
  ip netns exec '"$NS"' ip link set eth0 up
  mkdir -p /etc/netns/'"$NS"'
  printf "nameserver '"$DNS4"'\nnameserver '"$DNS6"'\nsearch salud.movil\n" > /etc/netns/'"$NS"'/resolv.conf
fi
if ! ip netns exec '"$NS"' ip -4 addr show dev eth0 | grep -q "inet "; then
  if command -v dhcpcd >/dev/null; then
    ip netns exec '"$NS"' dhcpcd -4 -1 -t 20 --nohook resolv.conf eth0 >/dev/null 2>&1
  else
    ip netns exec '"$NS"' dhclient -4 -1 eth0
  fi
fi
sleep 2
ip netns exec '"$NS"' ip -br addr show dev eth0
'

case $1 in
  "") sed -n '2,12p' "$0" | sed 's/^# \{0,1\}//'; exit 2 ;;
  --sin-portal) sin_portal; exit ;;
  --borrar)
    sin_portal
    remoto kit01 "ip netns del $NS 2>/dev/null; ip link del veth-prueba 2>/dev/null; true" >/dev/null && echo "$NS borrado"
    exit ;;
esac
[ -f "$DIR_PRUEBAS/scripts/$1" ] || { echo "No existe scripts/$1"; exit 2; }

echo "Preparando el cliente $NS en $BR..."
remoto kit01 "$crear" || { echo "No se pudo crear el namespace $NS"; exit 2; }
(cd "$ANSIBLE_DIR" && ansible kit01 -b -m copy -a "src=$DIR_PRUEBAS/scripts dest=/tmp/pruebas/ mode=preserve" >/dev/null) || exit 2
mkdir -p "$DIR_PRUEBAS/salidas"
SCRIPT=$1
SALIDA="$DIR_PRUEBAS/salidas/$(echo "$SCRIPT" | cut -d- -f1)-netns-$(date +%Y%m%d-%H%M%S).txt"
shift
remoto kit01 "cd /tmp/pruebas && ip netns exec $NS bash scripts/$SCRIPT $* </dev/null" |
  sed -n -e '/^== /,$p' | sed -e 's/ Salida en .*$//' -e 's/non-zero return code$//' | tee "$SALIDA"
E=${PIPESTATUS[0]}
echo "Salida en $SALIDA"
exit "$E"
