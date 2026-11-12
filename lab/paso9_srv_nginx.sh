# Paso 9c: servidor web de prueba
run 'apt-get install -y -q nginx | tail -n 2'
rm -f /etc/nginx/sites-enabled/default
mkdir -p /var/www/pacientes /var/www/biblioteca /var/www/registro
echo "pacientes (prueba)"  > /var/www/pacientes/index.html
echo "biblioteca (prueba)" > /var/www/biblioteca/index.html
echo "registro (prueba)"   > /var/www/registro/index.html
cat > /etc/nginx/conf.d/kit.conf <<'EON'
server { listen 10.77.20.11:80; listen [fd4b:2c91:7e08:20::11]:80; root /var/www/pacientes; }
server { listen 10.77.20.12:80; listen [fd4b:2c91:7e08:20::12]:80; root /var/www/biblioteca; }
server { listen 10.77.20.13:80; listen [fd4b:2c91:7e08:20::13]:80; root /var/www/registro; }
EON
run 'cat /etc/nginx/conf.d/kit.conf'
run 'nginx -t'
run 'systemctl restart nginx'
run 'curl -s http://10.77.20.11; curl -s http://10.77.20.12; curl -s http://10.77.20.13'
run 'curl -s http://[fd4b:2c91:7e08:20::12]'
