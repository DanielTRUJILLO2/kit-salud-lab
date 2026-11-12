# Aplica con reversion automatica a los 120 s si se pierde el SSH (red de seguridad)
( sleep 120; if [ ! -f /root/fw-ok ]; then nft flush ruleset; echo "REVERTIDO" > /root/fw-revertido; fi ) >/dev/null 2>&1 &
rm -f /root/fw-ok /root/fw-revertido
run 'nft -f /etc/nftables.conf'
run 'systemctl enable nftables'
run 'nft list ruleset'
