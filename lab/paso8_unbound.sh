# Paso 8: DNS con Unbound
run 'apt-get install -y -q unbound | tail -n 2'
cat > /etc/unbound/unbound.conf.d/kit.conf <<'EON'
server:
    ip-freebind: yes
    interface: 10.77.10.1
    interface: 10.77.20.1
    interface: 10.77.30.1
    interface: 10.77.99.1
    interface: fd4b:2c91:7e08:10::1
    interface: fd4b:2c91:7e08:20::1
    interface: fd4b:2c91:7e08:30::1
    interface: fd4b:2c91:7e08:99::1
    access-control: 127.0.0.0/8 allow
    access-control: 10.77.0.0/16 allow
    access-control: fd4b:2c91:7e08::/48 allow
    prefetch: yes
    serve-expired: yes
    serve-expired-ttl: 86400
    private-domain: "salud.movil."
    domain-insecure: "salud.movil."

forward-zone:
    name: "salud.movil."
    forward-addr: 10.77.20.15
EON
run 'cat /etc/unbound/unbound.conf.d/kit.conf'
run 'unbound-checkconf'
run 'systemctl restart unbound'
run 'systemctl status unbound --no-pager | head -n 12'
run "ss -lntu | grep ':53'"
