# Paso 17: DHCPv6 sin estado (dnsmasq) + bandera O en radvd + ajuste del aviso de radvd (O3)
cp /etc/dnsmasq.d/kit.conf /root/dnsmasq-kit.conf.antes-dhcpv6; cp /etc/radvd.conf /root/radvd.conf.antes-dhcpv6
cat >> /etc/dnsmasq.d/kit.conf <<'EON'

# DHCPv6 sin estado: solo información (DNS y dominio); las direcciones las da SLAAC por radvd
dhcp-range=set:v10_6,::,constructor:eth0.10,static
dhcp-range=set:v30_6,::,constructor:eth0.30,static
dhcp-range=set:v99_6,::,constructor:eth0.99,static
dhcp-option=tag:v10_6,option6:dns-server,[fd4b:2c91:7e08:10::1]
dhcp-option=tag:v30_6,option6:dns-server,[fd4b:2c91:7e08:30::1]
dhcp-option=tag:v99_6,option6:dns-server,[fd4b:2c91:7e08:99::1]
dhcp-option=option6:domain-search,salud.movil
EON
# radvd: bandera O (hay información por DHCPv6) y MaxRtrAdvInterval explícito (O3)
sed -i 's/AdvOtherConfigFlag off;/AdvOtherConfigFlag on;\n    MaxRtrAdvInterval 300;/' /etc/radvd.conf
run 'tail -n 9 /etc/dnsmasq.d/kit.conf'
run 'dnsmasq --test'
run 'grep -n "AdvOtherConfigFlag\|MaxRtrAdvInterval" /etc/radvd.conf'
run 'radvd --configtest'
run 'systemctl restart dnsmasq radvd; systemctl is-active dnsmasq radvd'
run "ss -lnu | grep ':547 '"
