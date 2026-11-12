# Paso 6: DHCPv4 con dnsmasq
run 'apt-get install -y -q dnsmasq | tail -n 2'
cat > /etc/dnsmasq.d/kit.conf <<'EON'
port=0
bind-dynamic
interface=eth0.10
interface=eth0.30
interface=eth0.99
dhcp-authoritative
log-dhcp

dhcp-range=set:v10,10.77.10.100,10.77.10.199,12h
dhcp-range=set:v30,10.77.30.50,10.77.30.250,2h
dhcp-range=set:v99,10.77.99.100,10.77.99.150,12h

dhcp-option=tag:v10,option:router,10.77.10.1
dhcp-option=tag:v10,option:dns-server,10.77.10.1
dhcp-option=tag:v30,option:router,10.77.30.1
dhcp-option=tag:v30,option:dns-server,10.77.30.1
dhcp-option=tag:v99,option:router,10.77.99.1
dhcp-option=tag:v99,option:dns-server,10.77.99.1
dhcp-option=option:domain-name,salud.movil
EON
run 'cat /etc/dnsmasq.d/kit.conf'
run 'dnsmasq --test'
run 'systemctl restart dnsmasq'
run 'systemctl status dnsmasq --no-pager'
