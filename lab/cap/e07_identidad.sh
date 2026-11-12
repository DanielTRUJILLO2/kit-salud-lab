run 'hostname; grep 127.0.1.1 /etc/hosts'
run 'cat /etc/machine-id; ls -l /var/lib/dbus/machine-id'
run 'ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub'
run 'ip -br link show eth0'
