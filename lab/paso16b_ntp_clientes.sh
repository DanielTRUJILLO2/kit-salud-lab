# Clientes de NTP: systemd-timesyncd apunta a ntp.salud.movil (10.77.20.1 en kit-edge)
mkdir -p /etc/systemd/timesyncd.conf.d
srv=ntp.salud.movil; [ "$(hostname)" = kit-srv ] && srv=10.77.20.1   # kit-srv no usa el DNS interno
printf '[Time]\nNTP=%s\nFallbackNTP=\n' "$srv" > /etc/systemd/timesyncd.conf.d/kit.conf
systemctl restart systemd-timesyncd; sleep 6
run 'cat /etc/systemd/timesyncd.conf.d/kit.conf'
run 'timedatectl timesync-status | head -n 6'
run 'timedatectl | grep -E "synchronized|NTP service"'
