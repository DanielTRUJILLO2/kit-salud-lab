run 'cat /etc/chrony/conf.d/kit.conf'
run 'systemctl is-active chrony; chronyc sources | head -n 6'
run 'chronyc clients 2>/dev/null | head -n 6'
run 'dig +short ntp.salud.movil A; dig +short ntp.salud.movil AAAA'
