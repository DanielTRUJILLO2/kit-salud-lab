#!/bin/bash
# Uso: lab/fw_push.sh [archivo_evidencia]
# Copia repo/kit-edge/etc/nftables.conf a kit-edge, revisa la sintaxis y lo aplica con reversión automática
# a los 120 s (vuelve a la versión anterior si no se confirma). Confirma solo si el SSH sigue respondiendo.
cd "$(dirname "$0")/.."
SSH=(ssh -i "$HOME/.ssh/kit_lab" -p 2222 -o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o LogLevel=ERROR danny@127.0.0.1)
"${SSH[@]}" 'cat > /tmp/nftables.nuevo' < repo/kit-edge/etc/nftables.conf || exit 1
lab/kssh.sh 2222 "$1" <<'EOS'
run 'nft -c -f /tmp/nftables.nuevo && echo "sintaxis OK"' | tee /tmp/chk; grep -q "sintaxis OK" /tmp/chk || exit 1
cp /etc/nftables.conf /root/nftables.conf.anterior
install -m 755 /tmp/nftables.nuevo /etc/nftables.conf
rm -f /root/fw-ok /root/fw-revertido
( sleep 120; if [ ! -f /root/fw-ok ]; then cp /root/nftables.conf.anterior /etc/nftables.conf; nft -f /etc/nftables.conf; systemctl restart nodogsplash 2>/dev/null; echo REVERTIDO > /root/fw-revertido; fi ) >/dev/null 2>&1 &
run 'nft -f /etc/nftables.conf && echo "reglas aplicadas"'
EOS
sleep 3
echo 'touch /root/fw-ok; echo "confirmado: el SSH sigue funcionando"' | "${SSH[@]}" 'sudo bash -s'
