#!/bin/bash
# Uso: lab/kssh.sh PUERTO [archivo_evidencia] < script
# Ejecuta el script como root en la VM (equivale a "ssh -p PUERTO danny@127.0.0.1" + "su -").
# Dentro del script, "run 'comando'" imprime el prompt y el comando antes de su salida (formato de evidencia).
PORT=$1; OUT=$2
SSH=(ssh -i "$HOME/.ssh/kit_lab" -p "$PORT" -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null \
     -o LogLevel=ERROR -o ConnectTimeout=10 -o ServerAliveInterval=15 danny@127.0.0.1)
{ echo 'export LC_ALL=C.UTF-8 DEBIAN_FRONTEND=noninteractive; run(){ echo "root@$(hostname):~# $*"; eval "$@" 2>&1; echo; }'; cat; } \
 | "${SSH[@]}" 'sudo bash -s' 2>&1 | if [ -n "$OUT" ]; then tee "$OUT"; else cat; fi
