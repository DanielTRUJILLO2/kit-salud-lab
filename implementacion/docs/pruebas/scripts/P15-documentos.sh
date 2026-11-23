#!/usr/bin/env bash
# P15 - Documentos sin conexión (Infraestructura II). Se ejecuta en un cliente
# de la Interna o de la Comunidad que ya aceptó el portal (con prueba01:
# ./en-prueba01.sh P15-documentos.sh). Revisa en IPv4 e IPv6 que
# documentos.salud.movil liste las carpetas y entregue un PDF completo. Para la
# rúbrica se repite con el cable de la WAN desconectado (o durante
# P09-sin-internet-remoto.sh): el resultado debe ser el mismo.
#   ./P15-documentos.sh [ruta/de/un/archivo.pdf]   por ejemplo salud/guia.pdf
source "$(dirname "$0")/comun.sh"
iniciar P15 "Documentos sin conexión"

case $(red_actual) in comunidad|interna) ;; *) echo "Conectarse a SaludMovil-Comunidad o SaludMovil-Clinica"; exit 2 ;; esac
revisar_hosts
BASE="http://documentos.$DOMINIO"
TIENE6=$([ -n "$(ipv6_globales_de "$(interfaz)")" ] && echo si)

seccion "Listado de documentos"
for fam in 4 ${TIENE6:+6}; do
  C=$(codigo_http "$fam" "$BASE/")
  if [ "$C" = 302 ]; then mal "IPv$fam va al portal: este equipo no aceptó las condiciones"; continue; fi
  comprobar "IPv$fam $BASE/ responde" 200 "$C"
done
LISTA=$(curl -4 -s -m 8 "$BASE/")
for categoria in salud educacion ocio; do
  if grep -q "href=\"\./$categoria/\"\|href=\"$categoria/\"" <<<"$LISTA"; then bien "Carpeta $categoria/ en el listado"; else nota "Sin carpeta $categoria/ (se crea en el recurso contenido/documentos)"; fi
done

seccion "Descarga de un PDF"
PDF=${1:-}
if [ -z "$PDF" ]; then
  # El primer PDF que aparezca en salud/ o en la raíz
  PDF=$(curl -4 -s -m 8 "$BASE/salud/" | grep -o 'href="[^"]*\.pdf"' | head -1 | sed 's/href="\.\{0,1\}\/\{0,1\}//; s/"$//')
  [ -n "$PDF" ] && PDF="salud/$PDF" || PDF=$(grep -o 'href="[^"]*\.pdf"' <<<"$LISTA" | head -1 | sed 's/href="\.\{0,1\}\/\{0,1\}//; s/"$//')
fi
if [ -z "$PDF" ]; then
  mal "No hay ningún PDF publicado (subir uno a \\\\archivos.$DOMINIO\\contenido\\documentos\\salud)"
else
  for fam in 4 ${TIENE6:+6}; do
    R=$(curl -"$fam" -s -o "$TMP_PRUEBAS/doc.pdf" -m 30 -w '%{http_code} %{content_type} %{size_download}' "$BASE/$PDF")
    set -- $R
    if [ "$1" = 200 ] && [ "$2" = application/pdf ] && head -c 5 "$TMP_PRUEBAS/doc.pdf" | grep -q '%PDF-'; then
      bien "IPv$fam $PDF: $3 bytes, application/pdf, empieza con %PDF-"
    else
      mal "IPv$fam $PDF: respuesta $R"
    fi
  done
fi

nota "Sin Internet: repetir con el cable de la WAN desconectado; en kit01, cat /run/kit-internet/modo debe decir sin"
terminar
