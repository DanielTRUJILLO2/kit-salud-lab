t(){ timeout 4 bash -c "</dev/tcp/$1/$2" 2>/dev/null && echo abierto || echo cerrado; }
run 'hostname; ip -br -4 a | grep eth0\.'
run 'echo "SSH a kit-edge (10.77.99.1:22): $(t 10.77.99.1 22)"'
run 'echo "SSH a kit-srv  (10.77.20.10:22): $(t 10.77.20.10 22)"'
run 'curl -s -m 5 http://pacientes.salud.movil; echo "pacientes codigo: $?"'
run 'curl -s -o /dev/null -m 8 -w "Internet HTTP: %{http_code}\n" http://deb.debian.org/debian/; echo "codigo: $?"'
run 'curl -s -o /dev/null -m 8 -w "Internet HTTPS: %{http_code}\n" https://deb.debian.org/debian/; echo "codigo: $?"'
run 'ping -c1 -W2 1.1.1.1 >/dev/null; echo "ping a Internet codigo: $? (0 = responde)"'
