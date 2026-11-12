# Paso 2 de la guia: preparar la VM base (kit-edge antes de clonar)
run 'date; hostname -f; cat /etc/debian_version; uname -r'
run 'apt-get update -q'
run 'apt-get install -y -q sudo vlan dnsutils tcpdump curl ethtool | tail -n 3'
grep -qx 8021q /etc/modules || echo 8021q >> /etc/modules
run 'cat /etc/modules'
sed -i 's/^GRUB_CMDLINE_LINUX=.*/GRUB_CMDLINE_LINUX="net.ifnames=0 biosdevname=0"/' /etc/default/grub
run 'grep GRUB_CMDLINE_LINUX= /etc/default/grub'
run 'update-grub'
cat > /etc/network/interfaces <<'EON'
auto lo
iface lo inet loopback

auto eth0
iface eth0 inet manual
    up ip link set eth0 up

auto eth1
iface eth1 inet dhcp
EON
run 'cat /etc/network/interfaces'
