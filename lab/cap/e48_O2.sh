# O2: RA que envía radvd al recargar (reload) y al reiniciar (restart), capturados en eth0.10 de kit-edge
prueba(){
  ( timeout 8 tcpdump -n -l -vv -i eth0.10 'icmp6 and ip6[40] == 134' 2>/dev/null > /run/ra.cap ) & sleep 2
  systemctl "$1" radvd; sleep 5; wait
  awk '/router advertisement/{n++; printf "RA %d:", n} /router lifetime/{match($0,/router lifetime [0-9]+s/); printf " %s", substr($0,RSTART,RLENGTH)} /route info option/{match($0,/lifetime=[0-9]+s/); printf ", ruta /48 %s", substr($0,RSTART,RLENGTH)} /rdnss option/{match($0,/lifetime [0-9]+s/); printf ", RDNSS %s\n", substr($0,RSTART,RLENGTH)}' /run/ra.cap
  echo "Total de RA capturados: $(grep -c 'router advertisement' /run/ra.cap)"; rm -f /run/ra.cap
}
run 'prueba reload    # systemctl reload radvd'
run 'prueba restart   # systemctl restart radvd'
