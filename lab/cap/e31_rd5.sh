case $(hostname) in
kit-edge) run 'uptime; systemctl is-active dnsmasq radvd unbound nftables'
          run 'nft list tables' ;;
kit-srv)  run 'uptime; systemctl is-active named nginx'
          run "ss -ltn | grep -cE ':80 |:53 '" ;;
cliente-com) run 'uptime; ip -br a show eth0.30'
          run 'ip -6 route | grep -E "/48|default"; grep nameserver /etc/resolv.conf'
          run 'dig +short biblioteca.salud.movil A; curl -s http://biblioteca.salud.movil'
          run 'curl -s -m 5 http://pacientes.salud.movil; echo "pacientes codigo: $?"' ;;
esac
