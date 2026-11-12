run "grep -E 'table 20|lookup 20' /etc/network/interfaces"
run 'ip rule show priority 100; ip -6 rule show priority 100'
run 'ip route show table 20'
run 'ip route get 10.77.99.137 from 10.77.20.11'
run 'ip route get 10.77.99.137'
