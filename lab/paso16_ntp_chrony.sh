# Paso 16: NTP local con chrony en kit-edge (ntp.salud.movil = 10.77.20.1)
export DEBIAN_FRONTEND=noninteractive
run 'apt-get install -y -q chrony | tail -n 1'
cat > /etc/chrony/conf.d/kit.conf <<'EON'
# kit-edge: servidor NTP para las VLAN 10, 20 y 99 (la comunidad no tiene NTP, Tabla 16)
allow 10.77.10.0/24
allow 10.77.20.0/24
allow 10.77.99.0/24
allow fd4b:2c91:7e08:10::/64
allow fd4b:2c91:7e08:20::/64
allow fd4b:2c91:7e08:99::/64
# Sin Internet, kit-edge sigue sirviendo su propia hora (riesgo de deriva de la hora, chrony con referencia local)
local stratum 10
EON
run 'cat /etc/chrony/conf.d/kit.conf'
run 'systemctl restart chrony; systemctl is-active chrony; systemctl is-enabled chrony'
sleep 20
run 'chronyc tracking | head -n 6'
run 'chronyc sources | head -n 8'
run "ss -lnu | grep ':123 '"
