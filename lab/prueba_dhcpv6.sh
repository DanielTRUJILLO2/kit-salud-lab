IF=$(ip -br link | awk '/^eth0\./{sub(/@.*/,"",$1); print $1}')
run "rdisc6 -1 $IF | grep -E 'Stateful other conf|Recursive DNS'"
( timeout 15 tcpdump -n -l -vv -c 2 -i $IF 'udp port 546 or udp port 547' 2>/dev/null > /run/d6.cap ) &
sleep 2
run "dhclient -6 -S -1 -pf /run/d6.pid -lf /run/d6.leases $IF && echo 'Information-Request respondido'"
wait
dhclient -6 -x -pf /run/d6.pid $IF >/dev/null 2>&1
resumen(){ sed -E 's/^.*payload length: [0-9]+\) //; s/ \[(bad udp cksum|udp sum)[^]]*\]//' "$1" | fold -s -w 110; }
run "resumen /run/d6.cap   # los 2 paquetes DHCPv6 capturados con tcpdump -vv, sin cabeceras"
rm -f /run/d6.*
