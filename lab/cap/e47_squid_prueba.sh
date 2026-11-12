case $(hostname) in
kit-srv) U=http://deb.debian.org/debian/pool/main/h/hello/hello_2.10-3_amd64.deb
  run 'cat /etc/apt/apt.conf.d/01proxy-kit'
  run "curl -s -o /dev/null -w 'tiempo: %{time_total}s\n' -D - -x http://10.77.20.1:3128 $U | grep -E '^X-Cache: .* from|^tiempo'"
  run "curl -s -o /dev/null -w 'tiempo: %{time_total}s\n' -D - -x http://10.77.20.1:3128 $U | grep -E '^X-Cache: .* from|^tiempo'" ;;
kit-edge) run "tail -n 2 /var/log/squid/access.log | awk '{print \$3, \$4, \$6, \$7}'" ;;
esac
