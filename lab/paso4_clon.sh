# Paso 4: identidad propia de cada clon (NOMBRE se reemplaza antes de enviar)
run 'hostname'
hostnamectl set-hostname NOMBRE
sed -i 's/kit-edge/NOMBRE/g' /etc/hosts
run "ls -l /var/lib/dbus/machine-id"
rm -f /etc/machine-id /var/lib/dbus/machine-id
run systemd-machine-id-setup
ln -sf /etc/machine-id /var/lib/dbus/machine-id
rm /etc/ssh/ssh_host_*
dpkg-reconfigure openssh-server >/dev/null 2>&1
run 'hostnamectl --static'
run 'cat /etc/hosts'
run 'cat /etc/machine-id'
run 'ls /etc/ssh/ssh_host_*'
