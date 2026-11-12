case $(hostname) in
cliente-com) run "timedatectl | grep synchronized   # la comunidad no tiene NTP (Tabla 16)" ;;
*) run 'grep NTP= /etc/systemd/timesyncd.conf.d/kit.conf'
   run 'timedatectl timesync-status | grep -E "Server|Stratum|Offset"; timedatectl | grep synchronized' ;;
esac
