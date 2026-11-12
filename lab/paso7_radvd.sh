# Paso 7: anuncios IPv6 con radvd
run 'apt-get install -y -q radvd | tail -n 2'
cat > /etc/radvd.conf <<'EON'
interface eth0.10 {
    AdvSendAdvert on;
    AdvManagedFlag off;
    AdvOtherConfigFlag off;
    AdvDefaultLifetime 0;
    prefix fd4b:2c91:7e08:10::/64 { AdvOnLink on; AdvAutonomous on; };
    route fd4b:2c91:7e08::/48 { AdvRouteLifetime 1800; };
    RDNSS fd4b:2c91:7e08:10::1 { AdvRDNSSLifetime 1800; };
};

interface eth0.30 {
    AdvSendAdvert on;
    AdvManagedFlag off;
    AdvOtherConfigFlag off;
    AdvDefaultLifetime 0;
    prefix fd4b:2c91:7e08:30::/64 { AdvOnLink on; AdvAutonomous on; };
    route fd4b:2c91:7e08::/48 { AdvRouteLifetime 1800; };
    RDNSS fd4b:2c91:7e08:30::1 { AdvRDNSSLifetime 1800; };
};

interface eth0.99 {
    AdvSendAdvert on;
    AdvManagedFlag off;
    AdvOtherConfigFlag off;
    AdvDefaultLifetime 0;
    prefix fd4b:2c91:7e08:99::/64 { AdvOnLink on; AdvAutonomous on; };
    route fd4b:2c91:7e08::/48 { AdvRouteLifetime 1800; };
    RDNSS fd4b:2c91:7e08:99::1 { AdvRDNSSLifetime 1800; };
};
EON
run 'cat /etc/radvd.conf'
run 'radvd --configtest'
run 'systemctl restart radvd'
run 'systemctl status radvd --no-pager'
