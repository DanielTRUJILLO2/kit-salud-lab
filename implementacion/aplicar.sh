#!/usr/bin/env bash
# Copia la implementación de Infraestructura II a los repositorios del kit
# (network, platform, apps, observability, docs), con la misma ruta relativa,
# y las páginas de la interfaz (../interfaz/paginas) al portal.
#
#   ./aplicar.sh <carpeta del espacio de trabajo> [--simular]
#
# La carpeta del espacio de trabajo es la que tiene los repositorios como
# subcarpetas (network/, platform/, apps/, observability/, docs/), por ejemplo
# ~/kitsalud. Con --simular solo muestra qué copiaría.
# No hace commits: después se revisa con "git -C <repo> status" y "git diff".
set -euo pipefail

AQUI=$(cd "$(dirname "$0")" && pwd)
DESTINO=${1:-}
SIMULAR=${2:-}
[ -n "$DESTINO" ] && [ -d "$DESTINO" ] || { sed -n '2,12p' "$0" | sed 's/^# \{0,1\}//'; exit 2; }
LAB_REL=platform/ansible/inventarios/lab/group_vars/all/squid.yml

copiar() {  # copiar <origen> <destino>
  if [ "$SIMULAR" = --simular ]; then
    if [ -f "$2" ] && cmp -s "$1" "$2"; then echo "  igual     $2"; elif [ -f "$2" ]; then echo "  cambia    $2"; else echo "  nuevo     $2"; fi
  else
    mkdir -p "$(dirname "$2")"
    cp "$1" "$2"
  fi
}

for repo in network platform apps observability docs; do
  [ -d "$DESTINO/$repo" ] || { echo "No existe $DESTINO/$repo"; exit 2; }
  echo "== $repo"
  (cd "$AQUI/$repo" && find . -type f) | sort | while read -r f; do
    # Es un enlace simbólico en el repositorio (se crea abajo). Copiarlo como
    # archivo escribiría a través del enlace y dañaría el squid.yml de kit
    [ "$repo/${f#./}" = "$LAB_REL" ] && continue
    copiar "$AQUI/$repo/$f" "$DESTINO/$repo/${f#./}"
  done
done

echo "== interfaz del portal"
(cd "$AQUI/../interfaz/paginas" && find . -type f) | sort | while read -r f; do
  copiar "$AQUI/../interfaz/paginas/$f" "$DESTINO/network/kit01/portal/paginas/${f#./}"
done

# El inventario del laboratorio enlaza el archivo de kit (como los demás)
LAB="$DESTINO/$LAB_REL"
if [ "$SIMULAR" != --simular ]; then
  mkdir -p "$(dirname "$LAB")"
  rm -f "$LAB"
  ln -s ../../../kit/group_vars/all/squid.yml "$LAB"
fi
echo "  enlace    $LAB -> ../../../kit/group_vars/all/squid.yml"

echo
echo "Listo. Revisar con: for r in network platform apps observability docs; do git -C $DESTINO/\$r status --short; done"
