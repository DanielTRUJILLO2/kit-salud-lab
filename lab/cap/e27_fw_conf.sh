run 'cat /etc/nftables.conf'
run 'nft -c -f /etc/nftables.conf && echo "sintaxis OK"'
run 'systemctl is-enabled nftables; systemctl is-active nftables'
