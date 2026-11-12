# Paso 9a: red de kit-srv
cat > /etc/network/interfaces <<'EON'
auto lo
iface lo inet loopback

auto eth0
iface eth0 inet manual
    up ip link set eth0 up

auto eth0.20
iface eth0.20 inet static
    address 10.77.20.10/24
    up ip addr add 10.77.20.11/24 dev eth0.20
    up ip addr add 10.77.20.12/24 dev eth0.20
    up ip addr add 10.77.20.13/24 dev eth0.20
    up ip addr add 10.77.20.14/24 dev eth0.20
    up ip addr add 10.77.20.15/24 dev eth0.20
    up ip route add 10.77.0.0/16 via 10.77.20.1 dev eth0.20
    up ip -6 addr add fd4b:2c91:7e08:20::10/64 dev eth0.20 nodad
    up ip -6 addr add fd4b:2c91:7e08:20::11/64 dev eth0.20 nodad
    up ip -6 addr add fd4b:2c91:7e08:20::12/64 dev eth0.20 nodad
    up ip -6 addr add fd4b:2c91:7e08:20::13/64 dev eth0.20 nodad
    up ip -6 addr add fd4b:2c91:7e08:20::14/64 dev eth0.20 nodad
    up ip -6 addr add fd4b:2c91:7e08:20::15/64 dev eth0.20 nodad
    up ip -6 route add fd4b:2c91:7e08::/48 via fd4b:2c91:7e08:20::1 dev eth0.20

auto eth0.99
iface eth0.99 inet static
    address 10.77.99.10/24
iface eth0.99 inet6 static
    address fd4b:2c91:7e08:99::10/64

auto eth1
iface eth1 inet dhcp
EON
run 'cat /etc/network/interfaces'
