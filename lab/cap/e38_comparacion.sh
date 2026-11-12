run 'hostname; ip -br a show | grep eth0\.'
run 'curl -s -m 5 http://pacientes.salud.movil; echo "pacientes codigo: $?"'
run 'curl -s -m 5 http://biblioteca.salud.movil; echo "biblioteca codigo: $?"'
