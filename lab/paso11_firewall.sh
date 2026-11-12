# Seccion 13 (opcional): primer firewall en kit-edge
run 'apt-get install -y -q nftables | tail -n 2'
cat > /etc/nftables.conf <<'EON'
#!/usr/sbin/nft -f
flush ruleset

table inet fw {
  chain input {
    type filter hook input priority filter; policy drop;
    ct state { established, related } accept
    ct state invalid drop
    iif "lo" accept
    icmp type { echo-request, destination-unreachable, time-exceeded } accept
    icmpv6 type { destination-unreachable, packet-too-big, time-exceeded, parameter-problem, nd-router-solicit, nd-router-advert, nd-neighbor-solicit, nd-neighbor-advert, echo-request } accept
    iifname { "eth0.10", "eth0.20", "eth0.30", "eth0.99" } udp dport { 53, 67 } accept
    iifname { "eth0.10", "eth0.20", "eth0.30", "eth0.99" } tcp dport 53 accept
    iifname "eth0.99" tcp dport 22 accept
    iifname "eth1" tcp dport 22 accept          # solo laboratorio: SSH por el NAT de VirtualBox
    iifname "eth1" udp sport 67 udp dport 68 accept
  }
  chain forward {
    type filter hook forward priority filter; policy drop;
    ct state { established, related } accept
    ct state invalid drop
    iifname "eth0.30" oifname "eth0.20" ip daddr { 10.77.20.12, 10.77.20.13 } tcp dport { 80, 443 } accept
    iifname "eth0.30" oifname "eth0.20" ip6 daddr { fd4b:2c91:7e08:20::12, fd4b:2c91:7e08:20::13 } tcp dport { 80, 443 } accept
    iifname "eth0.10" oifname "eth0.20" ip daddr { 10.77.20.11, 10.77.20.12, 10.77.20.13 } tcp dport { 80, 443 } accept
    iifname "eth0.10" oifname "eth0.20" ip6 daddr { fd4b:2c91:7e08:20::11, fd4b:2c91:7e08:20::12, fd4b:2c91:7e08:20::13 } tcp dport { 80, 443 } accept
    iifname "eth0.99" oifname { "eth0.10", "eth0.20" } accept
    iifname "eth0.30" limit rate 5/minute log prefix "FW-DROP-COM " counter drop
  }
}
EON
run 'cat /etc/nftables.conf'
run 'nft -c -f /etc/nftables.conf && echo "sintaxis OK"'
