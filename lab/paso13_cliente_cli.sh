# Paso 13 (ampliación): cliente-cli (estación clínica, VLAN 10), clonado de cliente-com
run 'hostname'
hostnamectl set-hostname cliente-cli
sed -i 's/cliente-com/cliente-cli/g' /etc/hosts
rm -f /etc/machine-id /var/lib/dbus/machine-id
run systemd-machine-id-setup
ln -sf /etc/machine-id /var/lib/dbus/machine-id
rm /etc/ssh/ssh_host_*
dpkg-reconfigure openssh-server >/dev/null 2>&1
cat > /etc/network/interfaces <<'EON'
auto lo
iface lo inet loopback

auto eth0
iface eth0 inet manual
    up ip link set eth0 up

auto eth0.10
iface eth0.10 inet dhcp
iface eth0.10 inet6 auto

auto eth1
iface eth1 inet static
    address 10.0.3.15/24
EON
cat > /etc/sysctl.d/99-lab.conf <<'EON'
net.ipv6.conf.all.accept_ra_rt_info_max_plen = 48
net.ipv6.conf.default.accept_ra_rt_info_max_plen = 48
net.ipv6.conf.eth1.accept_ra = 0
net.ipv6.conf.eth1.autoconf = 0
EON
rm -f /var/lib/dhcp/dhclient*.leases
run 'hostnamectl --static; grep 127.0.1.1 /etc/hosts; cat /etc/machine-id'
run 'cat /etc/network/interfaces'
run 'cat /etc/sysctl.d/99-lab.conf'
(sleep 2; systemctl reboot) >/dev/null 2>&1 &
