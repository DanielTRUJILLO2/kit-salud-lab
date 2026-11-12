case $(hostname) in
kit-edge) run "dpkg-query -W dnsmasq-base radvd unbound nftables vlan linux-image-amd64" ;;
kit-srv)  run "dpkg-query -W bind9 nginx" ;;
cliente-com) run "dpkg-query -W curl bind9-dnsutils ndisc6" ;;
esac
