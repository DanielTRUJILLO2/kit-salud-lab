run 'nft -c -f /etc/nftables.conf && echo "sintaxis OK"'
run 'nft list chain inet fw input | grep -E "dport|eth1"'
run 'nft list chain inet fw forward | grep -vE "^\s*(type|ct state)|^table|^\s*}|chain forward|^}"'
run 'nft list table ip nat | grep masquerade'
