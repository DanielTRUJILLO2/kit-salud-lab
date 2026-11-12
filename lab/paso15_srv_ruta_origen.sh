# Paso 15: enrutamiento por origen en kit-srv (corrección del enrutamiento asimétrico VLAN 99 <-> VLAN 20)
cp /etc/network/interfaces /root/interfaces.antes-ruta-origen
sed -i 's#^    up ip -6 route add fd4b:2c91:7e08::/48 via fd4b:2c91:7e08:20::1 dev eth0.20$#&\
    up ip route add 10.77.20.0/24 dev eth0.20 table 20\
    up ip route add 10.77.0.0/16 via 10.77.20.1 dev eth0.20 table 20\
    up ip rule add from 10.77.20.0/24 lookup 20 priority 100\
    up ip -6 route add fd4b:2c91:7e08:20::/64 dev eth0.20 table 20\
    up ip -6 route add fd4b:2c91:7e08::/48 via fd4b:2c91:7e08:20::1 dev eth0.20 table 20\
    up ip -6 rule add from fd4b:2c91:7e08:20::/64 lookup 20 priority 100#' /etc/network/interfaces
run "sed -n '/up ip -6 route add fd4b:2c91:7e08::\/48/,/priority 100/p' /etc/network/interfaces"
ip route add 10.77.20.0/24 dev eth0.20 table 20
ip route add 10.77.0.0/16 via 10.77.20.1 dev eth0.20 table 20
ip rule add from 10.77.20.0/24 lookup 20 priority 100
ip -6 route add fd4b:2c91:7e08:20::/64 dev eth0.20 table 20
ip -6 route add fd4b:2c91:7e08::/48 via fd4b:2c91:7e08:20::1 dev eth0.20 table 20
ip -6 rule add from fd4b:2c91:7e08:20::/64 lookup 20 priority 100
run 'ip rule show priority 100; ip -6 rule show priority 100'
run 'ip route get 10.77.99.137 from 10.77.20.11'
run 'ip -6 route get fd4b:2c91:7e08:99::1 from fd4b:2c91:7e08:20::11'
run 'ip route get 10.77.99.137'
