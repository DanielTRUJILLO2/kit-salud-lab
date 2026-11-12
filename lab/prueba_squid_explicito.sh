U=http://deb.debian.org/debian/pool/main/h/hello/hello_2.10-3_amd64.deb
run "curl -s -o /dev/null -D - -x http://10.77.20.1:3128 $U | grep -iE '^HTTP|^X-Cache:|^Content-Length'"
run "curl -s -o /dev/null -D - -x http://10.77.20.1:3128 $U | grep -iE '^HTTP|^X-Cache:|^Content-Length'"
run "curl -s -o /dev/null -w 'HTTPS por CONNECT: %{http_code}\n' -x http://10.77.20.1:3128 https://deb.debian.org/debian/"
