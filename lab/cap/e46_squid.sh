run "squid -v | head -n1; squid -v | tr ' ' '\n' | grep -E 'enable-(storeio|removal-policies)'"
run "grep -vE '^#|^$' /etc/squid/squid.conf | head -n 16"
run 'squid -k parse 2>&1 | grep -ciE "error|fatal"; systemctl is-active squid'
run "ss -lnt | grep -E ':312[89] '"
