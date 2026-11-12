#!/bin/bash
# Espera hasta que la VM del puerto $1 responda por SSH (max ~4 min)
for i in $(seq 60); do echo 'run true' | "$(dirname "$0")/kssh.sh" $1 2>/dev/null | grep -q '^root@' && exit 0; sleep 4; done; echo "SIN SSH en $1"; exit 1
