run 'cat /etc/network/interfaces'
run 'cat /etc/sysctl.d/99-lab.conf'
run 'sysctl net.ipv6.conf.eth0/30.accept_ra_rt_info_max_plen net.ipv6.conf.eth1.accept_ra net.ipv6.conf.eth1.autoconf'
