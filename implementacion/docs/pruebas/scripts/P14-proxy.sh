#!/usr/bin/env bash
# P14 - Proxy local Squid (Infraestructura II). Se ejecuta en un cliente de la
# Comunidad que ya aceptó el portal (un celular con Termux, un PC o prueba01 con
# ./en-prueba01.sh P14-proxy.sh). Revisa que el HTTP hacia Internet pase por
# Squid sin configurar nada en el cliente (intercept), que la segunda petición
# salga de la caché, que el HTTPS no pase por Squid y que los puertos del proxy
# no se puedan usar directamente. Necesita Internet en kit01.
#   ./P14-proxy.sh
source "$(dirname "$0")/comun.sh"
iniciar P14 "Proxy local Squid"

[ "$(red_actual)" = comunidad ] || { echo "Conectarse a SaludMovil-Comunidad"; exit 2; }
# Archivo HTTP estático y con versión en el nombre, el mismo del laboratorio T04
URL=${P14_URL:-http://deb.debian.org/debian/pool/main/h/hello/hello_2.10-3_amd64.deb}

# Squid 6 informa en Cache-Status (RFC 9211), p. ej. "kit01.salud.movil;hit". El
# X-Cache que puede traer la respuesta es de la CDN del origen, no de kit01
x_cache() { curl -4 -s -o /dev/null -D - -m 30 "$1" 2>/dev/null | tr -d '\r' | awk -F': ' 'tolower($1)=="cache-status" && $2 ~ /^kit01/ {print $2; exit}'; }

seccion "HTTP por el proxy transparente"
C=$(codigo_http 4 "$URL" -m 30)
if [ "$C" = 302 ]; then
  mal "El HTTP va al portal: este equipo no aceptó las condiciones (correr P05-portal.sh --aceptar)"
  terminar; exit
fi
comprobar "Descarga de $URL" 200 "$C"
X1=$(x_cache "$URL")
X2=$(x_cache "$URL")
case "$X1" in kit01*) bien "La respuesta pasó por Squid de kit01 sin configurar proxy (Cache-Status: $X1)" ;; *) mal "No pasó por Squid (sin Cache-Status de kit01)" ;; esac
case "$X2" in *\;hit*) bien "La segunda petición salió de la caché (Cache-Status: $X2)" ;; *) mal "La segunda petición no salió de la caché (${X2:-sin Cache-Status de kit01})" ;; esac

seccion "HTTPS sin pasar por el proxy"
H=$(curl -4 -s -o /dev/null -D - -m 15 https://deb.debian.org/debian/ 2>/dev/null | tr -d '\r' | awk -F': ' 'tolower($1)=="cache-status" && $2 ~ /^kit01/ {print $2}')
C=$(codigo_http 4 https://deb.debian.org/debian/ -m 15)
comprobar "HTTPS directo con NAT" 200 "$C"
if [ -z "$H" ]; then bien "El HTTPS no lleva cabeceras de Squid (no se descifra)"; else mal "El HTTPS trae Cache-Status de kit01: $H"; fi

seccion "Los puertos del proxy no se usan directamente desde la Comunidad"
for destino in "4 10.20.20.10 3128" "6 fd5a:fc7e:d716:20::10 3128" "4 10.20.40.1 3129"; do
  set -- $destino
  if tcp_abre "$1" "$2" "$3"; then mal "Se abrió [$2]:$3"; else bien "[$2]:$3 bloqueado"; fi
done

nota "En kit01: sudo kit-squid-informe 10 y sudo tail /var/log/squid/access.log"
terminar
