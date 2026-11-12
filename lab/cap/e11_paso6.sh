run 'cat /etc/dnsmasq.d/kit.conf'
run 'dnsmasq --test'
run 'systemctl status dnsmasq --no-pager -n 6'
