# Paso 18: Squid en kit-edge (Anexo A.2). En el laboratorio la caché en disco es de 1 GB (el diseño usa 40 GB).
export DEBIAN_FRONTEND=noninteractive
run 'apt-get install -y -q squid | tail -n 1'
run "squid -v | head -n1; squid -v | tr ' ' '\n' | grep -E 'enable-(storeio|removal-policies)'"
[ -f /etc/squid/squid.conf.debian ] || cp /etc/squid/squid.conf /etc/squid/squid.conf.debian
mkdir -p /srv/squid/cache; chown proxy:proxy /srv/squid/cache
cat > /etc/squid/squid.conf <<'EON'
# kit-edge: Squid según el Anexo A.2 de la primera entrega
http_port 3129 intercept
http_port 3128
acl com_net src 10.77.30.0/24
acl srv_net src 10.77.20.0/24 10.77.99.0/24
acl Safe_ports port 80 443
acl SSL_ports port 443
acl CONNECT method CONNECT
acl dominio_local dstdomain .salud.movil
http_access deny !Safe_ports
http_access deny CONNECT !SSL_ports
http_access allow com_net
http_access allow srv_net
http_access deny all
cache deny dominio_local

cache_mem 128 MB
maximum_object_size_in_memory 512 KB
maximum_object_size 512 MB
cache_dir aufs /srv/squid/cache 1024 16 256
cache_replacement_policy heap LFUDA
memory_replacement_policy heap GDSF
cache_swap_low 90
cache_swap_high 95
max_stale 3 days

refresh_pattern -i \.(deb|udeb)$ 129600 100% 129600
refresh_pattern -i (/Release|/InRelease|/Packages|/Sources)(\.(gz|xz|bz2))?$ 0 20% 120
refresh_pattern -i \.(png|jpe?g|gif|css|js|woff2?)$ 1440 50% 10080
refresh_pattern -i (/cgi-bin/|\?) 0 0% 0
refresh_pattern . 0 20% 4320

access_log daemon:/var/log/squid/access.log squid
coredump_dir /var/spool/squid
EON
run 'squid -k parse 2>&1 | grep -iE "error|warn|fatal" || echo "squid -k parse: sin errores"'
systemctl stop squid; squid -z --foreground >/dev/null 2>&1
run 'systemctl restart squid; systemctl is-active squid; systemctl is-enabled squid'
run "ss -lnt | grep -E ':312[89] '"
