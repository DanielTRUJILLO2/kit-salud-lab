t(){ timeout 4 bash -c "</dev/tcp/$1/$2" 2>/dev/null && echo abierto || echo cerrado; }
run 'ip -br -4 a | grep eth0\.'
run 'echo "SSH kit-edge: $(t 10.77.99.1 22) | SSH kit-srv: $(t 10.77.20.10 22)"'
run 'curl -s -m 5 http://pacientes.salud.movil; echo "pacientes codigo: $?"'
run 'curl -s -o /dev/null -m 8 -w "Internet HTTPS: %{http_code}\n" https://deb.debian.org/debian/; echo "codigo: $?"'
