run "journalctl -k --no-pager | grep FW-DROP-COM | grep -E 'DST=10.77.20.11 |DST=fd4b:2c91:7e08:0020:0000:0000:0000:0011' | tail -n 6 | cut -c1-230"
run 'nft list chain inet fw forward | grep -E "log|counter"'
