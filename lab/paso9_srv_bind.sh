# Paso 9b: zona DNS con BIND9
run 'apt-get install -y -q bind9 | tail -n 2'
cat > /etc/bind/named.conf.options <<'EON'
options {
    directory "/var/cache/bind";
    listen-on { 10.77.20.15; };
    listen-on-v6 { fd4b:2c91:7e08:20::15; };
    recursion no;
    allow-query { 10.77.0.0/16; fd4b:2c91:7e08::/48; };
};
EON
cat > /etc/bind/named.conf.local <<'EON'
zone "salud.movil" {
    type master;
    file "/etc/bind/db.salud.movil";
};
EON
cat > /etc/bind/db.salud.movil <<'EON'
$TTL 3600
@   IN SOA ns1.salud.movil. admin.salud.movil. (
        2026111101 ; serial
        3600       ; refresh
        900        ; retry
        604800     ; expire
        300 )      ; negative TTL
@           IN NS   ns1.salud.movil.
ns1         IN A    10.77.20.15
ns1         IN AAAA fd4b:2c91:7e08:20::15
pacientes   IN A    10.77.20.11
pacientes   IN AAAA fd4b:2c91:7e08:20::11
biblioteca  IN A    10.77.20.12
biblioteca  IN AAAA fd4b:2c91:7e08:20::12
registro    IN A    10.77.20.13
registro    IN AAAA fd4b:2c91:7e08:20::13
archivos    IN A    10.77.20.14
archivos    IN AAAA fd4b:2c91:7e08:20::14
ntp         IN A    10.77.20.1
ntp         IN AAAA fd4b:2c91:7e08:20::1
EON
run 'cat /etc/bind/named.conf.options /etc/bind/named.conf.local /etc/bind/db.salud.movil'
run 'named-checkconf && echo named-checkconf OK'
run 'named-checkzone salud.movil /etc/bind/db.salud.movil'
run 'systemctl restart named'
run 'systemctl status named --no-pager | head -n 12'
run 'dig @10.77.20.15 pacientes.salud.movil A +short'
run 'dig @fd4b:2c91:7e08:20::15 pacientes.salud.movil AAAA +short'
