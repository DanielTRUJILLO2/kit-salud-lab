# kit-edge usa su propio Unbound como resolvedor (posible gracias a C4)
grep -q 'supersede domain-name-servers' /etc/dhcp/dhclient.conf || printf '\n# kit-edge: usar el Unbound local (C4)\nsupersede domain-name-servers 127.0.0.1;\nsupersede domain-search "salud.movil";\n' >> /etc/dhcp/dhclient.conf
printf 'search salud.movil\nnameserver 127.0.0.1\n' > /etc/resolv.conf
run 'tail -n 3 /etc/dhcp/dhclient.conf'
run 'cat /etc/resolv.conf'
run 'dig +short deb.debian.org | tail -n1; dig +short pacientes.salud.movil'
