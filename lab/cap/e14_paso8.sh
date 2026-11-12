run 'cat /etc/unbound/unbound.conf.d/kit.conf'
run 'unbound-checkconf'
run 'systemctl is-active unbound'
run "ss -lnu | grep ':53 '"
