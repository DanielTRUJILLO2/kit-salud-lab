case $(hostname) in
kit-edge)
  if [ ! -f /root/.cap_fw ]; then
    touch /root/.cap_fw
    run 'nft flush ruleset   # se quita el firewall temporalmente (estado previo a la seccion 13)'
    run 'nft list ruleset | wc -l'
  else
    rm -f /root/.cap_fw
    run 'systemctl restart nftables   # se vuelve a aplicar el firewall'
    run 'nft list tables'
  fi ;;
cliente-com)
  run 'curl -s -m 5 http://pacientes.salud.movil; echo "codigo de salida: $?"'
  run 'curl -s -m 5 -6 http://[fd4b:2c91:7e08:20::11]; echo "codigo de salida: $?"' ;;
esac
