run 'cat /etc/nginx/conf.d/kit.conf'
run 'nginx -t'
run "ss -ltn | grep ':80 '"
run 'for i in 11 12 13; do curl -s http://10.77.20.$i; curl -s -6 http://[fd4b:2c91:7e08:20::$i]; done'
