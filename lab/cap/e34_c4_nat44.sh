run "grep -n 'interface: 127.0.0.1\|interface: ::1' /etc/unbound/unbound.conf.d/kit.conf"
run 'dig @127.0.0.1 pacientes.salud.movil +short'
run 'dig @::1 biblioteca.salud.movil AAAA +short'
run 'nft -c -f /etc/nftables.conf && echo "sintaxis OK"'
run 'nft list table ip nat'
run "nft list chain inet fw forward | grep -E 'eth1|FW-DROP'"
