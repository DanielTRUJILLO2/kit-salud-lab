run "dpkg -l vlan nftables tcpdump dnsutils curl | grep ^ii"
run 'lsmod | grep 8021q'
run 'cat /etc/modules | grep -v "^#"'
run 'grep GRUB_CMDLINE_LINUX= /etc/default/grub'
run 'cat /proc/cmdline'
run 'ls /sys/class/net'
