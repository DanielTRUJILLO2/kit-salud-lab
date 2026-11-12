case $(hostname) in
kit-edge) run 'uptime -p; systemctl is-active dnsmasq radvd unbound nftables chrony squid | paste -sd" "'
          run 'grep nameserver /etc/resolv.conf; nft list tables | paste -sd" "' ;;
kit-srv)  run 'uptime -p; systemctl is-active named nginx | paste -sd" "'
          run 'ip rule show priority 100; timedatectl timesync-status | grep Server' ;;
*)        run 'uptime -p; ip -br -4 a | grep eth0\.; timedatectl | grep synchronized'
          run 'curl -s -m 5 http://pacientes.salud.movil; echo "pacientes codigo: $?"'
          run 'curl -s -o /dev/null -m 8 -w "Internet HTTPS: %{http_code}\n" https://deb.debian.org/debian/' ;;
esac
