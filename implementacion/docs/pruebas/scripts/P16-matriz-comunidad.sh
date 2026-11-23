#!/usr/bin/env bash
# P16 - Matriz de flujos de la Comunidad en la Raspberry Pi 5 (Infraestructura
# II). Reemplaza la parte de prueba01 de verificar-flujos.yml, que necesitaba
# VMs. Se ejecuta en un cliente de la Comunidad que NO aceptó el portal (con la
# Pi: ./en-netns.sh --sin-portal y luego ./en-netns.sh P16-matriz-comunidad.sh).
# Prueba cada flujo antes de aceptar, acepta el portal y vuelve a probar, en
# IPv4 e IPv6. Necesita Internet en kit01 para los flujos hacia afuera.
#   ./P16-matriz-comunidad.sh
source "$(dirname "$0")/comun.sh"
iniciar P16 "Matriz de flujos de la Comunidad"

[ "$(red_actual)" = comunidad ] || { echo "Conectarse a SaludMovil-Comunidad"; exit 2; }
PORTAL="http://portal.$DOMINIO/"
TIENE6=$([ -n "$(ipv6_globales_de "$(interfaz)")" ] && echo si)

# flujo "descripción" familia destino puerto abierto|bloqueado
flujo() {
  [ "$2" = 6 ] && [ -z "$TIENE6" ] && { nota "Sin IPv6: se salta $1"; return; }
  if tcp_abre "$2" "$3" "$4"; then r=abierto; else r=bloqueado; fi
  comprobar "$1 (IPv$2 $3:$4)" "$5" "$r"
}

ambas() {  # ambas "descripción" destino4 destino6 puerto esperado
  flujo "$1" 4 "$2" "$4" "$5"
  flujo "$1" 6 "$3" "$4" "$5"
}

seccion "Antes de aceptar el portal"
ambas "Portal (F-08)"                      10.20.40.1  fd5a:fc7e:d716:40::1  80  abierto
ambas "DNS del kit (F-03)"                 10.20.20.10 fd5a:fc7e:d716:20::10 53  abierto
ambas "Registro sin aceptar (F-09)"        10.20.20.12 fd5a:fc7e:d716:20::12 443 bloqueado
ambas "Servicios clínicos .11 (F-20, P3)"  10.20.20.11 fd5a:fc7e:d716:20::11 443 bloqueado
ambas "SMB clínico .11 (F-20)"             10.20.20.11 fd5a:fc7e:d716:20::11 445 bloqueado
ambas "SSH del kit (F-20)"                 10.20.40.1  fd5a:fc7e:d716:40::1  22  bloqueado
C=$(codigo_http 4 http://neverssl.com/)
comprobar "HTTP hacia Internet va al portal (302)" 302 "$C"

seccion "Aceptar"
comprobar "POST /aceptar" 303 "$(curl -4 -s -o /dev/null -m 8 -w '%{http_code}' -X POST "${PORTAL}aceptar")"
sleep 1

seccion "Después de aceptar el portal"
ambas "Biblioteca, videos, documentos (F-09)" 10.20.20.12 fd5a:fc7e:d716:20::12 80  abierto
ambas "Registro (F-09)"                       10.20.20.12 fd5a:fc7e:d716:20::12 443 abierto
ambas "Servicios clínicos .11 (F-20, P3, P10)" 10.20.20.11 fd5a:fc7e:d716:20::11 443 bloqueado
ambas "SMB clínico .11 (F-20)"                10.20.20.11 fd5a:fc7e:d716:20::11 445 bloqueado
ambas "SSH del kit (F-20)"                    10.20.40.1  fd5a:fc7e:d716:40::1  22  bloqueado
ambas "Monitoreo del kit .10 (F-20)"          10.20.20.10 fd5a:fc7e:d716:20::10 443 bloqueado
ambas "sw01 en la Interna (F-20)"             10.20.10.2  fd5a:fc7e:d716:10::2  22  bloqueado
flujo "Squid explícito (solo el kit)" 4 10.20.20.10 3128 bloqueado
flujo "Squid intercept directo (F-27)" 4 10.20.40.1 3129 bloqueado
flujo "HTTPS hacia Internet (F-10)" 4 1.1.1.1 443 abierto

nota "En kit01: journalctl -k | grep 'fw-drop F-20' muestra cada bloqueo"
terminar
