run 'ip -4 route show default'
run 'ping -c2 -W2 1.1.1.1'
run 'curl -s -o /dev/null -m 10 -w "HTTP %{http_code} desde %{remote_ip}\n" http://deb.debian.org/debian/'
run 'curl -s -m 5 http://pacientes.salud.movil >/dev/null; echo "pacientes codigo: $?"'
