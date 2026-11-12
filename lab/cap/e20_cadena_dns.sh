run 'dig @10.77.30.1 pacientes.salud.movil A +short'
run 'dig @fd4b:2c91:7e08:30::1 registro.salud.movil AAAA +short'
run 'dig @10.77.20.1 biblioteca.salud.movil +noall +answer +stats | head -n 4'
run 'dig @127.0.0.1 pacientes.salud.movil +short +tries=1 +time=2'
