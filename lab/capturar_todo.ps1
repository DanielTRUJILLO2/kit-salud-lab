# Toma todas las capturas de pantalla de evidencia (consola real) en evidencias\capturas\
# Uso (desde la raiz del proyecto): powershell -File lab\capturar_todo.ps1 [-Solo E05,E07]
param([string[]]$Solo = @())
$Solo = @($Solo | ForEach-Object { $_ -split ',' } | Where-Object { $_ })
Set-Location (Split-Path $PSScriptRoot -Parent)
$VB = '$env:Path += '';C:\Program Files\Oracle\VirtualBox'''
$E = 2222; $S = 2223; $C = 2224; $L = 2225; $A = 2226
# Id, titulo de ventana, puertos, script, comandos locales, columnas
$lista = @(
  @('E01', 'VirtualBox - maquinas virtuales', @(), '', @($VB, 'VBoxManage --version', 'VBoxManage list vms', 'VBoxManage list runningvms')),
  @('E02', 'Paso 1 - instalacion de kit-edge', @($E), 'e02_instalacion.sh', @()),
  @('E03', 'Paso 2 - preparar la base', @($E), 'e03_paso2.sh', @()),
  @('E04', 'Paso 3 - adaptadores de kit-edge', @(), '', @($VB, "VBoxManage showvminfo kit-edge --machinereadable | Select-String '^(memory|nic[12]|nictype[12]|intnet1|nicpromisc1|macaddress[12]|Forwarding)'")),
  @('E05', 'Paso 3 - verificar eth0 y eth1', @($E), 'e05_paso3_verif.sh', @()),
  @('E06', 'Paso 4 - clones', @(), '', @($VB, "foreach (`$vm in 'kit-edge','kit-srv','cliente-com') { '== ' + `$vm; VBoxManage showvminfo `$vm --machinereadable | Select-String '^(memory|macaddress[12]|Forwarding)' }")),
  @('E07', 'Paso 4 - identidad de las 3 VM', @($E, $S, $C), 'e07_identidad.sh', @()),
  @('E08', 'Paso 4 - registro de la correccion C2 (machine-id)', @(), '', @('Get-Content evidencias\05_paso4_identidad_cliente-com.txt -TotalCount 19', 'Get-Content evidencias\05b_paso4_correccion_machine-id_cliente-com.txt', 'Get-Content evidencias\05c_paso4_correccion_machine-id_kit-edge.txt')),
  @('E09', 'Paso 5 - configuracion VLAN de kit-edge', @($E), 'e09_paso5_conf.sh', @()),
  @('E10', 'Paso 5 - verificacion VLAN y reenvio', @($E), 'e10_paso5_verif.sh', @()),
  @('E11', 'Paso 6 - DHCPv4 con dnsmasq', @($E), 'e11_paso6.sh', @()),
  @('E12', 'Paso 7 - configuracion de radvd', @($E), 'e12_paso7_conf.sh', @()),
  @('E13', 'Paso 7 - prueba y estado de radvd', @($E), 'e13_paso7_test.sh', @()),
  @('E14', 'Paso 8 - Unbound', @($E), 'e14_paso8.sh', @()),
  @('E15', 'Paso 9 - red de kit-srv', @($S), 'e15_paso9_red.sh', @()),
  @('E16', 'Paso 9 - verificacion de red de kit-srv', @($S), 'e16_paso9_verif.sh', @()),
  @('E17', 'Paso 9 - BIND9 en kit-srv', @($S), 'e17_bind.sh', @()),
  @('E18', 'Paso 9 - zona salud.movil', @($S), 'e18_bind_zona.sh', @()),
  @('E19', 'Paso 9 - nginx en kit-srv', @($S), 'e19_nginx.sh', @()),
  @('E20', 'Paso 9 - cadena DNS Unbound a BIND9', @($E), 'e20_cadena_dns.sh', @()),
  @('E21', 'Paso 10 - configuracion de cliente-com', @($C), 'e21_paso10.sh', @()),
  @('E22', 'Prueba P1 - registro previo a la correccion C3', @(), '', @('Get-Content evidencias\18_prueba_P1_cliente-com.txt -TotalCount 25', 'Get-Content evidencias\19_paso10_correccion_eth1_sin_RA.txt -TotalCount 14')),
  @('E23', 'Prueba P1 - anuncio RA recibido en cliente-com', @($C), 'e23_ra.sh', @()),
  @('E24', 'Prueba P1 - cliente-com', @($C), 'e24_P1.sh', @()),
  @('E25', 'Prueba P2 - DNS y web desde cliente-com', @($C), 'e25_P2.sh', @()),
  @('E26', 'Prueba P3 - sin firewall la comunidad llega a pacientes', @($E, $C, $E), 'e26_P3_sinfw.sh', @()),
  @('E27', 'Seccion 13 - firewall nftables', @($E), 'e27_fw_conf.sh', @()),
  @('E28', 'Seccion 13 - reglas aplicadas', @($E), 'e28_fw_ruleset.sh', @()),
  @('E29', 'Pruebas P3 P4 y P10 con firewall', @($C), 'e29_P3_P10.sh', @()),
  @('E30', 'Registro FW-DROP-COM', @($E), 'e30_log.sh', @()),
  @('E32', 'Versiones del software', @($E, $S, $C), 'e32_versiones.sh', @()),
  @('E34', 'Paso 12 - correccion C4 y NAT44 en kit-edge', @($E), 'e34_c4_nat44.sh', @()),
  @('E35', 'Paso 12 - salida a Internet de cliente-com por NAT44', @($C), 'e35_nat44_com.sh', @()),
  @('E36', 'Paso 13 - configuracion de cliente-cli (VLAN 10)', @($L), 'e36_cli_conf.sh', @()),
  @('E37', 'Paso 13 - pruebas de la clinica desde cliente-cli', @($L), 'e37_clinica.sh', @()),
  @('E38', 'Politica completa - clinica frente a comunidad', @($L, $C), 'e38_comparacion.sh', @()),
  @('E39', 'VirtualBox - las cuatro VM', @(), '', @($VB, 'VBoxManage list runningvms', "VBoxManage showvminfo cliente-cli --machinereadable | Select-String '^(memory|nic[12]=|intnet1|macaddress[12]|Forwarding)'")),
  @('E40', 'Paso 14 - cliente-adm en la VLAN 99', @($A), 'e40_adm.sh', @()),
  @('E41', 'Tabla 16 - matriz desde administracion, clinica y comunidad', @($A, $L, $C), 'e41_matriz.sh', @()),
  @('E42', 'Paso 15 - enrutamiento por origen en kit-srv', @($S), 'e42_ruta_origen.sh', @()),
  @('E43', 'Paso 16 - NTP con chrony en kit-edge', @($E), 'e43_chrony.sh', @()),
  @('E44', 'Paso 16 - clientes de NTP', @($S, $L, $A, $C), 'e44_ntp_clientes.sh', @()),
  @('E45', 'Paso 17 - DHCPv6 sin estado desde cliente-cli', @($L), 'e45_dhcpv6.sh', @()),
  @('E46', 'Paso 18 - Squid en kit-edge', @($E), 'e46_squid.sh', @()),
  @('E47', 'Paso 18 - Squid explicito desde kit-srv', @($S, $E), 'e47_squid_prueba.sh', @()),
  @('E48', 'O2 - radvd reload frente a restart', @($E), 'e48_O2.sh', @()),
  @('E49', 'O5 - contador de descartes de la comunidad', @($E, $C, $E), 'e49_O5.sh', @()),
  @('E50', 'RD5 - reinicio de las cinco VM', @($E, $S, $C, $L, $A), 'e50_rd5.sh', @()),
  @('E51', 'VirtualBox - las cinco VM', @(), '', @($VB, 'VBoxManage list runningvms', "VBoxManage showvminfo cliente-adm --machinereadable | Select-String '^(memory|intnet1|macaddress[12]|Forwarding)'")),
  @('E52', 'Firewall alineado con la Tabla 16', @($E), 'e52_fw.sh', @())
)
foreach ($x in $lista) {
  if ($Solo.Count -and ($Solo -notcontains $x[0])) { continue }
  $a = @{ Titulo = "$($x[0]) $($x[1])"; Out = "evidencias\capturas\$($x[0]).png"; Cols = 120; Lines = 60 }
  if ($x[2].Count) { $a.Ports = $x[2]; $a.Script = "lab\cap\$($x[3])" }
  if ($x[4].Count) { $a.Local = $x[4] }
  & "$PSScriptRoot\captura.ps1" @a
}
