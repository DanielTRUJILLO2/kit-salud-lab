# Paso 5: kit-edge, VLAN y reenvio
cat > /etc/network/interfaces <<'EON'
auto lo
iface lo inet loopback

auto eth0
iface eth0 inet manual
    up ip link set eth0 up

auto eth0.10
iface eth0.10 inet static
    address 10.77.10.1/24
iface eth0.10 inet6 static
    address fd4b:2c91:7e08:10::1/64

auto eth0.20
iface eth0.20 inet static
    address 10.77.20.1/24
iface eth0.20 inet6 static
    address fd4b:2c91:7e08:20::1/64

auto eth0.30
iface eth0.30 inet static
    address 10.77.30.1/24
iface eth0.30 inet6 static
    address fd4b:2c91:7e08:30::1/64

auto eth0.99
iface eth0.99 inet static
    address 10.77.99.1/24
iface eth0.99 inet6 static
    address fd4b:2c91:7e08:99::1/64

auto eth1
iface eth1 inet dhcp
EON
printf 'net.ipv4.ip_forward=1\nnet.ipv6.conf.all.forwarding=1\n' > /etc/sysctl.d/99-kit.conf
run 'cat /etc/network/interfaces'
run 'cat /etc/sysctl.d/99-kit.conf'
