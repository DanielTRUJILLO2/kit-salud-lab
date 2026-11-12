# Paso 10: cliente de la comunidad
cat > /etc/network/interfaces <<'EON'
auto lo
iface lo inet loopback

auto eth0
iface eth0 inet manual
    up ip link set eth0 up

auto eth0.30
iface eth0.30 inet dhcp
iface eth0.30 inet6 auto

auto eth1
iface eth1 inet static
    address 10.0.3.15/24
EON
printf 'net.ipv6.conf.all.accept_ra_rt_info_max_plen = 48\nnet.ipv6.conf.default.accept_ra_rt_info_max_plen = 48\n' > /etc/sysctl.d/99-lab.conf
run 'cat /etc/network/interfaces'
run 'cat /etc/sysctl.d/99-lab.conf'
