case $(hostname) in
kit-edge) run "nft list chain inet fw forward | grep 'eth0.30\" [lc]'" ;;
cliente-com) run 'for i in 1 2 3 4 5 6 7 8; do curl -s -m 1 -o /dev/null http://10.77.20.11; done; echo "8 intentos hacia pacientes"' ;;
esac
