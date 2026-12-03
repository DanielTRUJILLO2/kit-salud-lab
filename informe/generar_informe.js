// Genera el informe del laboratorio T04 en Word a partir de las evidencias y del repositorio.
// Uso: node informe/generar_informe.js   (desde la carpeta infraestructura)
const fs = require("fs");
const path = require("path");
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, WidthType, ShadingType,
  AlignmentType, HeadingLevel, BorderStyle, Header, Footer, PageNumber, TableOfContents,
  LevelFormat, PageBreak, ImageRun,
} = require("docx");

const ROOT = path.resolve(__dirname, "..");
const EV = path.join(ROOT, "evidencias");
const REPO = path.join(ROOT, "repo");
const OUT = path.join(ROOT, process.env.INFORME_OUT || "docs/Informe_Laboratorio_T04_Infraestructura_II.docx");

const FONT = "Times New Roman";
const MONO = "Consolas";
const AZUL = "1F4E79";
const CAB = "DCE6F1";
const W = 9360; // ancho útil (carta, márgenes de 1")

// ---------- Registro de evidencias (orden = orden de aparición) ----------
// [clave, captura PNG en evidencias/capturas, título, equipo, registro de texto relacionado]
const EVIDENCIAS = [
  ["versiones", "E32.png", "Versiones de los paquetes en las tres VM", "kit-edge, kit-srv y cliente-com", "28_versiones_software.txt"],
  ["vbox", "E00.png", "Administrador de VirtualBox con las tres VM del laboratorio en ejecución", "Anfitrión (VirtualBox)", ""],
  ["vms", "E01.png", "Versión de VirtualBox, VM registradas y VM en ejecución", "Anfitrión (VBoxManage)", ""],
  ["consolas", "E33.png", "Pantalla de cada VM en VirtualBox con sus interfaces", "kit-edge, kit-srv y cliente-com", ""],
  ["instal", "E02.png", "Sistema instalado en kit-edge: versión, kernel, memoria, disco y usuario", "kit-edge", "00_instalacion_kit-edge.txt"],
  ["p2base", "E03.png", "Paso 2: paquetes, módulo 8021q, GRUB y nombres eth0/eth1", "kit-edge", "01_paso2_preparar_base.txt"],
  ["p3adapt", "E04.png", "Paso 3: adaptadores de kit-edge en VirtualBox", "Anfitrión (VBoxManage)", "02_paso3_adaptadores_kit-edge.txt"],
  ["p3verif", "E05.png", "Paso 3: interfaces eth0 y eth1 después del cambio de adaptadores", "kit-edge", "03_paso3_verificar_eth0_eth1.txt"],
  ["p4clon", "E06.png", "Paso 4: clones con MAC nuevas, memoria y puertos SSH", "Anfitrión (VBoxManage)", "04_paso4_clones.txt"],
  ["p4fix", "E08.png", "Paso 4: registro original del procedimiento de la guía y de la corrección C2 (machine-id)", "Anfitrión (registro de cliente-com y kit-edge)", "05_paso4_identidad_cliente-com.txt, 05b_…, 05c_…"],
  ["p4ident", "E07.png", "Paso 4: identidad propia de cada VM (hostname, machine-id, huella SSH y MAC)", "kit-edge, kit-srv y cliente-com", "06_paso4_verificacion_clones.txt"],
  ["p5conf", "E09.png", "Paso 5: subinterfaces VLAN y reenvío en kit-edge", "kit-edge", "07_paso5_kit-edge_config.txt"],
  ["p5verif", "E10.png", "Paso 5: VLAN activas, etiqueta 802.1Q y reenvío habilitado", "kit-edge", "08_paso5_kit-edge_verificacion.txt"],
  ["p6", "E11.png", "Paso 6: dnsmasq como servidor DHCPv4", "kit-edge", "09_paso6_dnsmasq.txt"],
  ["p7conf", "E12.png", "Paso 7: configuración de radvd", "kit-edge", "10_paso7_radvd.txt"],
  ["p7test", "E13.png", "Paso 7: prueba de sintaxis y estado de radvd", "kit-edge", "10_paso7_radvd.txt"],
  ["p8", "E14.png", "Paso 8: Unbound como resolvedor DNS", "kit-edge", "11_paso8_unbound.txt"],
  ["p9redconf", "E15.png", "Paso 9: red de kit-srv con una IP por servicio", "kit-srv", "12_paso9_kit-srv_red_config.txt"],
  ["p9redverif", "E16.png", "Paso 9: direcciones, rutas y conectividad de kit-srv hacia kit-edge", "kit-srv", "13_paso9_kit-srv_red_verificacion.txt"],
  ["p9bind", "E17.png", "Paso 9: BIND9, revisión de la configuración y consultas A/AAAA", "kit-srv", "14_paso9_kit-srv_bind9.txt"],
  ["p9zona", "E18.png", "Paso 9: archivo de zona salud.movil", "kit-srv", "14_paso9_kit-srv_bind9.txt"],
  ["p9nginx", "E19.png", "Paso 9: servidor web de prueba con una IP por servicio", "kit-srv", "15_paso9_kit-srv_nginx.txt"],
  ["p9cadena", "E20.png", "Paso 9: resolución a través de Unbound hacia BIND9 (y hallazgo C4)", "kit-edge", "16_paso9_kit-edge_unbound_hacia_bind.txt"],
  ["p10conf", "E21.png", "Paso 10: configuración de red de cliente-com", "cliente-com", "17_paso10_cliente-com_config.txt"],
  ["P1ini", "E22.png", "Prueba P1: registro de la primera ejecución y de la corrección C3", "Anfitrión (registro de cliente-com)", "18_prueba_P1_cliente-com.txt, 19_paso10_correccion_eth1_sin_RA.txt"],
  ["P1ra", "E23.png", "Prueba P1: anuncio de router (RA) de kit-edge recibido en cliente-com", "cliente-com", "20_prueba_P1_captura_RA.txt"],
  ["P1fin", "E24.png", "Prueba P1: estado final de cliente-com", "cliente-com", "21_prueba_P1_cliente-com_final.txt"],
  ["P2", "E25.png", "Prueba P2: nombres A y AAAA y acceso por nombre", "cliente-com", "22_prueba_P2_cliente-com.txt"],
  ["P3sinfw", "E26.png", "Prueba P3 (antes): sin firewall la comunidad llega a pacientes", "kit-edge y cliente-com", "22_prueba_P2_cliente-com.txt"],
  ["fwconf", "E27.png", "Sección 13: archivo nftables.conf y revisión de sintaxis", "kit-edge", "23_seccion13_firewall_config.txt"],
  ["fwapl", "E28.png", "Sección 13: reglas aplicadas", "kit-edge", "24_seccion13_firewall_aplicar.txt"],
  ["P3", "E29.png", "Pruebas P3, P4 y P10 con el firewall aplicado", "cliente-com", "25_prueba_P3_P4_P10_cliente-com.txt"],
  ["log", "E30.png", "Registro FW-DROP-COM de los intentos bloqueados", "kit-edge", "26_prueba_P3_P10_log_FW-DROP-COM.txt"],
  ["rd5", "E31.png", "Arranque automático de los servicios tras reiniciar las tres VM", "kit-edge, kit-srv y cliente-com", "27_reinicio_completo_RD5.txt"],
  ["c4nat", "E34.png", "Ampliación: corrección C4 aplicada y NAT44 en kit-edge", "kit-edge", "29_paso12_kit-edge_C4_NAT44.txt"],
  ["natcom", "E35.png", "Ampliación: cliente-com sale a Internet por kit-edge y pacientes sigue bloqueado", "cliente-com", ""],
  ["clivb", "E39.png", "Ampliación: las cuatro VM en ejecución y adaptadores de cliente-cli", "Anfitrión (VBoxManage)", ""],
  ["cliconf", "E36.png", "Ampliación: identidad y red de cliente-cli (VLAN 10)", "cliente-cli", "30_paso13_cliente-cli_config.txt"],
  ["clipr", "E37.png", "Ampliación: pruebas de la clínica desde cliente-cli", "cliente-cli", "31_prueba_clinica_cliente-cli.txt"],
  ["polit", "E38.png", "Ampliación: la misma consulta desde la clínica y desde la comunidad", "cliente-cli y cliente-com", ""],
  ["vb5", "E51.png", "Servicios: las cinco VM en ejecución y adaptadores de cliente-adm", "Anfitrión (VBoxManage)", ""],
  ["adm", "E40.png", "Servicios: cliente-adm en la VLAN 99", "cliente-adm", "32_paso14_cliente-adm_config.txt"],
  ["fw16", "E52.png", "Servicios: firewall y NAT44 alineados con la Tabla 16", "kit-edge", "33_firewall_tabla16.txt"],
  ["rorig", "E42.png", "Servicios: enrutamiento por origen en kit-srv (corrección C5)", "kit-srv", "34_paso15_kit-srv_ruta_origen.txt"],
  ["matriz", "E41.png", "Servicios: matriz de flujos desde administración, clínica y comunidad", "cliente-adm, cliente-cli y cliente-com", "35_matriz_2224/2225/2226.txt"],
  ["chrony", "E43.png", "Servicios: NTP con chrony en kit-edge", "kit-edge", "36_paso16_chrony_kit-edge.txt"],
  ["ntpcli", "E44.png", "Servicios: clientes de NTP", "kit-srv, cliente-cli, cliente-adm y cliente-com", "37_paso16_ntp_clientes.txt"],
  ["dhcp6", "E45.png", "Servicios: DHCPv6 sin estado desde cliente-cli", "cliente-cli", "38_paso17_dhcpv6_radvd.txt, 39_prueba_dhcpv6_cliente-cli.txt"],
  ["squid", "E46.png", "Servicios: Squid en kit-edge", "kit-edge", "40_paso18_squid.txt"],
  ["squidpr", "E47.png", "Servicios: Squid como proxy explícito de kit-srv", "kit-srv y kit-edge", "41_prueba_squid_kit-srv.txt"],
  ["o2", "E48.png", "Servicios: RA de radvd con reload y con restart (O2)", "kit-edge", "43_prueba_O2_radvd_reload.txt"],
  ["o5", "E49.png", "Servicios: contador de descartes de la comunidad (O5)", "kit-edge y cliente-com", ""],
  ["rd5b", "E50.png", "Servicios: estado de las cinco VM después de reiniciar", "Las cinco VM", "44_reinicio_RD5_ampliacion.txt"],
];
const CAP = path.join(EV, "capturas");
const EVN = {};
EVIDENCIAS.forEach((e, i) => (EVN[e[0]] = i + 1));
const ev = (k) => `Evidencia ${EVN[k]}`;
// Comprobar que todas las capturas existen
for (const e of EVIDENCIAS) if (!fs.existsSync(path.join(CAP, e[1]))) throw new Error("Falta " + e[1]);
function pngSize(f) { const b = fs.readFileSync(f); return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) }; }

// ---------- Utilidades de formato ----------
function runs(text, base = {}) {
  // **negrita** y `código` en línea
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/).filter(Boolean).map((t) => {
    if (t.startsWith("**")) return new TextRun({ ...base, text: t.slice(2, -2), bold: true });
    if (t.startsWith("`")) return new TextRun({ ...base, text: t.slice(1, -1), font: MONO, size: (base.size || 22) - 2 });
    return new TextRun({ ...base, text: t });
  });
}
const P = (text, opts = {}) =>
  new Paragraph({ alignment: AlignmentType.JUSTIFIED, spacing: { after: 120, line: 264 }, ...opts, children: runs(text, opts.run || {}) });
const H1 = (t, pageBreak = false) =>
  new Paragraph({
    heading: HeadingLevel.HEADING_1, pageBreakBefore: pageBreak,
    border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: AZUL, space: 4 } },
    children: [new TextRun(t)],
  });
const H2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(t)] });
const H3 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_3, children: [new TextRun(t)] });
const bullets = (items) =>
  items.map((t) => new Paragraph({ numbering: { reference: "vinetas", level: 0 }, spacing: { after: 60, line: 264 }, alignment: AlignmentType.JUSTIFIED, children: runs(t) }));
let numInst = 0;
const numbered = (items) => {
  numInst++;
  return items.map((t) => new Paragraph({ numbering: { reference: "numeros", level: 0, instance: numInst }, spacing: { after: 60, line: 264 }, alignment: AlignmentType.JUSTIFIED, children: runs(t) }));
};

let tablaN = 0;
function tabla(headers, rows, widths, caption) {
  const total = widths.reduce((a, b) => a + b, 0);
  if (total !== W) throw new Error(`Anchos de tabla suman ${total} (${caption})`);
  const borde = { style: BorderStyle.SINGLE, size: 4, color: "A6A6A6" };
  const borders = { top: borde, bottom: borde, left: borde, right: borde };
  const juntar = rows.length <= 12;
  const celda = (txt, w, header, fill, keep) =>
    new TableCell({
      width: { size: w, type: WidthType.DXA }, borders,
      shading: header ? { fill: CAB, type: ShadingType.CLEAR, color: "auto" } : fill ? { fill, type: ShadingType.CLEAR, color: "auto" } : undefined,
      margins: { top: 50, bottom: 50, left: 90, right: 90 },
      children: String(txt).split("\n").map((l) => new Paragraph({ keepNext: !!keep, spacing: { after: 0, line: 240 }, children: runs(l, { size: 18, bold: header || undefined }) })),
    });
  const out = [
    new Table({
      width: { size: W, type: WidthType.DXA }, columnWidths: widths,
      rows: [
        new TableRow({ tableHeader: true, cantSplit: true, children: headers.map((h, i) => celda(h, widths[i], true, undefined, true)) }),
        ...rows.map((r, ri) => new TableRow({ cantSplit: true, children: r.map((c, i) => celda(c, widths[i], false, r._fill, ri < rows.length - 1 ? juntar : true)) })),
      ],
    }),
  ];
  if (caption) {
    tablaN++;
    out.push(new Paragraph({ spacing: { before: 60, after: 200 }, children: [new TextRun({ text: `Tabla ${tablaN}. `, bold: true, size: 18 }), ...runs(caption, { size: 18 })] }));
  } else out.push(new Paragraph({ spacing: { after: 120 }, children: [] }));
  return out;
}

function codigo(lines, keep) {
  return lines.map((l, i) =>
    new Paragraph({
      keepNext: keep ? i < lines.length - 1 : (i < 4 || i >= lines.length - 2), keepLines: true,
      shading: { type: ShadingType.CLEAR, fill: "F2F2F2", color: "auto" },
      border: { left: { style: BorderStyle.SINGLE, size: 12, color: AZUL, space: 6 } },
      spacing: { before: 0, after: 0, line: 228 },
      indent: { left: 120 },
      children: [new TextRun({ text: l.length ? l : " ", font: MONO, size: 15 })],
    }));
}

function limpiar(texto) {
  let omitido = false;
  const lines = texto.replace(/\t/g, "    ").split("\n").map((l) => l.replace(/\s+$/, ""))
    .filter((l) => {
      if (/^\s+% Total|^\s+Dload\s+Upload/.test(l) || l.includes("\r")) { omitido = true; return false; }
      return true;
    });
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
  return { lines, omitido };
}

function evidencia(k, nota) {
  const e = EVIDENCIAS.find((x) => x[0] === k);
  const f = path.join(CAP, e[1]);
  const { w, h } = pngSize(f);
  const ancho = Math.min(624, w); // 6,5 pulgadas a 96 ppp
  const alto = Math.round((h * ancho) / w);
  return [
    new Paragraph({
      keepNext: true, spacing: { before: 160, after: 60 },
      children: [new TextRun({ text: `Evidencia ${EVN[k]}. `, bold: true, color: AZUL, size: 20 }), new TextRun({ text: e[2], bold: true, size: 20 })],
    }),
    new Paragraph({
      keepNext: true, alignment: AlignmentType.CENTER, spacing: { before: 0, after: 0 },
      children: [new ImageRun({ type: "png", data: fs.readFileSync(f), transformation: { width: ancho, height: alto },
        altText: { title: `Evidencia ${EVN[k]}`, description: e[2], name: e[1] } })],
    }),
    new Paragraph({ keepLines: true,
      spacing: { before: 60, after: 200 },
      children: runs(`Equipo: ${e[3]}. Captura: \`evidencias/capturas/${e[1]}\`.` + (e[4] ? ` Registro de texto: \`${e[4]}\`.` : "") + (nota ? " " + nota : ""), { size: 17, italics: true, color: "404040" }),
    }),
  ];
}

const conf = (rel) => limpiar(fs.readFileSync(path.join(REPO, rel), "utf8")).lines;
const resultado = (t) => P("**Resultado.** " + t);

// ---------- Portada ----------
const portada = [
  new Paragraph({ spacing: { before: 600, after: 0 }, alignment: AlignmentType.CENTER, children: [new TextRun({ text: "Universidad Icesi", size: 32, bold: true, color: "4F5BD5", font: FONT })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 1400 }, children: [new TextRun({ text: "Facultad de Ingeniería, Diseño y Ciencias Aplicadas", size: 20, font: FONT })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 120 }, children: [new TextRun({ text: "Infraestructura de red y servicios para el kit móvil de atención primaria en salud", size: 32, bold: true })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 80 }, children: [new TextRun({ text: "Informe del laboratorio virtual de red (tarea T04)", size: 26 })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 1200 }, children: [new TextRun({ text: "Ejecución de la guía, pruebas P1, P2, P3, P4 y P10 y evidencias", size: 22, italics: true })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 80 }, children: [new TextRun({ text: "Presentado por", bold: true })] }),
  ...["Adri Jhoanny Martinez Murillo A00400842", "Daniel Stiven Trujillo Marín A00398810", "Angy Maria Hurtado Osorio A00401755"].map((n) => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 0 }, children: [new TextRun(n)] })),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 600, after: 80 }, children: [new TextRun({ text: "Docente", bold: true })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun("Andrés Navarro Cadavid")] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 400, after: 80 }, children: [new TextRun({ text: "Asignatura", bold: true })] }),
  new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun("Infraestructura II · Proyecto Final 2026-2")] }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 1200 }, children: [new TextRun("Cali, Valle del Cauca – Colombia")] }),
  new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun("11 de noviembre de 2026")] }),
];

// ---------- Cuerpo ----------
const c = [];
c.push(new Paragraph({ pageBreakBefore: true, children: [new TextRun({ text: "Tabla de contenido", bold: true, size: 32 })], alignment: AlignmentType.CENTER, spacing: { after: 200 } }));
c.push(new TableOfContents("Tabla de contenido", { hyperlink: true, headingStyleRange: "1-2" }));

// 1
c.push(H1("1. Introducción", true));
c.push(P("Este informe documenta la ejecución completa de la **guía del laboratorio virtual (T04)** del proyecto final de Infraestructura II. El laboratorio reproduce en máquinas virtuales la base de red del kit móvil de atención primaria en salud propuesta en la primera entrega: cuatro VLAN con kit-edge como enrutador, DHCPv4 y anuncios IPv6, un resolvedor DNS con la zona interna `salud.movil` y un servidor web con una dirección IP por servicio. También se aplicó el primer firewall (sección 13 de la guía, opcional) para probar el aislamiento de la red de comunidad."));
c.push(P("La tarea T04 forma parte del cronograma de la primera entrega (Tabla 34) y su cierre corresponde al hito **H5 (11/11)**: «VLAN, DHCP, RA, DNS y nftables funcionando en el laboratorio virtual». El laboratorio es además el respaldo previsto en el supuesto **S11**: si el hardware no llega a tiempo, la prueba de concepto se hace en máquinas virtuales, y las configuraciones, que son archivos de texto, se copian después a la Raspberry Pi 5 y al Mini PC."));
c.push(P(`Todas las pruebas pasaron: P1, P2, P3, P4 y P10, el registro de los intentos bloqueados y el arranque automático de los servicios. Durante la ejecución se encontraron **cuatro errores en la guía** que impedían obtener el resultado esperado o dejaban la configuración en un estado incorrecto. Se corrigieron, se documentan en la sección 7 y cada uno tiene su evidencia. El informe contiene ${EVIDENCIAS.length} evidencias numeradas en orden de aparición, todas como **capturas de pantalla** de la consola o de VirtualBox; el Anexo A trae el índice completo.`));

// 2
c.push(H1("2. Objetivos"));
c.push(P("**Objetivo general.** Construir y verificar en VirtualBox el laboratorio de red del kit siguiendo la guía T04, y dejar evidencias (capturas de pantalla y registros de texto) de cada paso y de cada prueba que sirvan para el informe del proyecto y para el montaje en hardware real."));
c.push(P("**Objetivos específicos.**", { spacing: { after: 60 } }));
c.push(...numbered([
  "Crear las máquinas virtuales `kit-edge`, `kit-srv` y `cliente-com` con la configuración de la guía.",
  "Configurar en kit-edge las VLAN 10, 20, 30 y 99, el reenvío IPv4 e IPv6, DHCPv4 (dnsmasq), anuncios IPv6 (radvd) y el resolvedor Unbound.",
  "Configurar en kit-srv la zona `salud.movil` (BIND9) y un servidor web de prueba con una IP por servicio.",
  "Ejecutar las pruebas P1 y P2 desde el cliente de la comunidad y, con el firewall aplicado, las pruebas P3, P4 y P10.",
  "Registrar las desviaciones y los errores de la guía, con la corrección propuesta para cada uno.",
  "Guardar las configuraciones finales en el repositorio técnico (entregable E7), sin contraseñas.",
]));

// 3
c.push(H1("3. Entorno del laboratorio"));
c.push(H2("3.1 Equipo anfitrión y software"));
c.push(...tabla(["Elemento", "Valor"], [
  ["Equipo anfitrión", "Windows 11 Home 10.0.26200, Intel Core i7-1260P (12.ª gen.), 15,6 GB de RAM"],
  ["Virtualizador", "Oracle VirtualBox 7.2.16 r174877"],
  ["Imagen de instalación", "`debian-12.15.0-amd64-netinst.iso`, SHA-256 `cd4462c0…56e9af17`, verificado contra el archivo SHA256SUMS oficial"],
  ["Sistema invitado", "Debian GNU/Linux 12.15 (bookworm), kernel 6.1.0-54-amd64"],
  ["kit-edge", "dnsmasq 2.90, radvd 2.19, Unbound 1.17.1, nftables 1.0.6, vlan 2.0.5, tcpdump 4.99.3"],
  ["kit-srv", "BIND 9.18.49, nginx 1.22.1"],
  ["cliente-com", "isc-dhcp-client 4.4.3, curl 7.88.1, dig (bind9-dnsutils) 9.18.49"],
  ["Acceso de gestión", "OpenSSH de Windows hacia cada VM por el reenvío de puertos del NAT de VirtualBox"],
], [2400, 6960], `Equipo y software del laboratorio (fuente: ${ev("versiones")}).`));
c.push(...evidencia("versiones"));

c.push(H2("3.2 Máquinas virtuales"));
c.push(P("Se crearon las tres VM obligatorias de la guía. `cliente-cli`, que es opcional, se agregó después como ampliación (sección 6.6). Cada VM tiene dos adaptadores: el 1 conectado a la red interna `trunk`, que lleva las VLAN etiquetadas con 802.1Q, y el 2 conectado a NAT para la gestión por SSH desde Windows y la salida a Internet de la propia VM."));
c.push(...tabla(["VM", "Rol", "RAM", "Adaptador 1 (eth0)", "Adaptador 2 (eth1)", "SSH en Windows"], [
  ["kit-edge", "Router, DHCP, RA, DNS y firewall", "1 GB", "Red interna `trunk`, MAC 08:00:27:E6:98:F3", "NAT, MAC 08:00:27:DB:4F:D8", "127.0.0.1:2222"],
  ["kit-srv", "Zona DNS y servidor web", "1,5 GB", "Red interna `trunk`, MAC 08:00:27:EF:C2:8B", "NAT, MAC 08:00:27:CB:6C:07", "127.0.0.1:2223"],
  ["cliente-com", "Celular de la comunidad (VLAN 30)", "1 GB", "Red interna `trunk`, MAC 08:00:27:55:FB:A2", "NAT, MAC 08:00:27:09:7D:5C", "127.0.0.1:2224"],
  ["cliente-cli", "Estación clínica (VLAN 10), ampliación", "1 GB", "Red interna `trunk`, MAC 08:00:27:3E:B7:D2", "NAT, MAC 08:00:27:FC:04:F8", "127.0.0.1:2225"],
  ["cliente-adm", "Equipo de administración (VLAN 99), ampliación", "1 GB", "Red interna `trunk`, MAC 08:00:27:14:A2:18", "NAT, MAC 08:00:27:39:EB:25", "127.0.0.1:2226"],
], [1250, 1900, 700, 2160, 1950, 1400], "Máquinas virtuales. Todas con 1 CPU, BIOS sin EFI, disco dinámico de 8 GB, adaptadores Intel PRO/1000 MT Desktop y modo promiscuo «Permitir todo» en el adaptador 1."));
c.push(P(`El administrador de VirtualBox muestra las tres VM del laboratorio en estado «Corriendo», junto a otras VM del equipo que no forman parte de T04. En el panel de detalles de cliente-com se ve el adaptador 1 en la red interna «trunk» y el adaptador 2 en NAT (${ev("vbox")}). La misma información se obtiene con VBoxManage (${ev("vms")}), y la pantalla de cada VM muestra su hostname y sus interfaces (${ev("consolas")}).`));
c.push(...evidencia("vbox"));
c.push(...evidencia("vms"));
c.push(...evidencia("consolas"));

c.push(H2("3.3 Plan de direcciones"));
c.push(P("Se usó el mismo plan de la primera entrega (sección 6.2 del informe)."));
c.push(...tabla(["VLAN", "Segmento", "IPv4", "IPv6 (ULA)", "kit-edge", "DHCPv4"], [
  ["10", "Clínica", "10.77.10.0/24", "fd4b:2c91:7e08:10::/64", ".1 y ::1", ".100 a .199 (12 h)"],
  ["20", "Servidores", "10.77.20.0/24", "fd4b:2c91:7e08:20::/64", ".1 y ::1", "Sin DHCP"],
  ["30", "Comunidad", "10.77.30.0/24", "fd4b:2c91:7e08:30::/64", ".1 y ::1", ".50 a .250 (2 h)"],
  ["99", "Administración", "10.77.99.0/24", "fd4b:2c91:7e08:99::/64", ".1 y ::1", ".100 a .150 (12 h)"],
], [700, 1500, 1600, 2560, 1200, 1800], "Plan de direcciones del laboratorio."));
c.push(...tabla(["Nombre", "IPv4", "IPv6", "Servicio en el laboratorio"], [
  ["pacientes.salud.movil", "10.77.20.11", "fd4b:2c91:7e08:20::11", "nginx: «pacientes (prueba)»"],
  ["biblioteca.salud.movil", "10.77.20.12", "fd4b:2c91:7e08:20::12", "nginx: «biblioteca (prueba)»"],
  ["registro.salud.movil", "10.77.20.13", "fd4b:2c91:7e08:20::13", "nginx: «registro (prueba)»"],
  ["archivos.salud.movil", "10.77.20.14", "fd4b:2c91:7e08:20::14", "Dirección reservada (sin servicio)"],
  ["ns1.salud.movil", "10.77.20.15", "fd4b:2c91:7e08:20::15", "BIND9, zona autoritativa"],
  ["ntp.salud.movil", "10.77.20.1", "fd4b:2c91:7e08:20::1", "Registro en la zona; NTP fuera del alcance de T04"],
  ["kit-srv (equipo base)", "10.77.20.10 / 10.77.99.10", "…:20::10 / …:99::10", "Direcciones del equipo"],
], [2400, 2000, 2400, 2560], "Direcciones de servicio en kit-srv (VLAN 20)."));

// 4
c.push(H1("4. Metodología"));
c.push(H2("4.1 Ejecución y formato de las evidencias"));
c.push(P("Cada paso de la guía se escribió en un script de texto (carpeta `lab/`) con los mismos comandos y archivos de la guía. Los scripts se enviaron por SSH desde Windows y se ejecutaron como root en la VM que corresponde. El script auxiliar `lab/kssh.sh` hace la conexión y, antes de la salida de cada comando, imprime el prompt (`root@equipo:~#`) y el comando, para que cada evidencia muestre en qué equipo se ejecutó, qué se ejecutó y qué respondió."));
c.push(P("**Capturas de pantalla.** Cada evidencia de este informe es una captura real de la ventana de Windows PowerShell del equipo anfitrión. En ella se ve la conexión a la VM (`ssh -p PUERTO …`, seguida de `sudo -i`, que equivale al `su -` de la guía), el prompt de root del equipo (`root@kit-edge:~#`, `root@kit-srv:~#` o `root@cliente-com:~#`), cada comando y su salida completa. El script `lab/captura.ps1` abre la ventana, ejecuta los comandos y guarda la imagen de la ventana; `lab/capturar_todo.ps1` toma todas las capturas en orden. Se añadieron también capturas del administrador de VirtualBox y de la pantalla de cada VM."));
c.push(P("**Registros de texto.** Durante la ejecución original, la salida de cada paso se guardó además como texto en la carpeta `evidencias/` (el formato que pide la sección 14 de la guía). Las capturas se tomaron sobre el laboratorio ya montado, el 11 de noviembre de 2026 entre las 23:50 y las 24:00 (hora de Colombia, UTC−5). Dos situaciones ya no se pueden repetir porque se corrigieron: el machine-id duplicado (C2) y la ruta IPv6 por defecto del NAT (C3). Para ellas, la captura muestra en pantalla el registro de texto guardado en el momento. La contraseña del laboratorio no aparece en ninguna captura."));
c.push(H2("4.2 Orden de trabajo"));
c.push(...numbered([
  "Crear e instalar `kit-edge` (paso 1) y prepararla como VM base (paso 2).",
  "Cambiar los adaptadores (paso 3) y clonar `kit-srv` y `cliente-com` (paso 4).",
  "Configurar kit-edge: VLAN, dnsmasq, radvd y Unbound (pasos 5 a 8).",
  "Configurar kit-srv: red, BIND9 y nginx (paso 9).",
  "Configurar cliente-com y ejecutar P1 y P2 (paso 10).",
  "Aplicar el firewall y ejecutar P3, P4 y P10 (sección 13).",
  "Reiniciar todas las VM y repetir las verificaciones (arranque automático).",
  "Copiar las configuraciones al repositorio (sección 14).",
]));
c.push(H2("4.3 Desviaciones respecto de la guía"));
c.push(P("Las siguientes son decisiones de ejecución y no cambian el diseño. Los errores de la guía se tratan aparte, en la sección 7."));
c.push(...tabla(["#", "Desviación", "Motivo"], [
  ["D1", "Debian se instaló de forma desatendida (`VBoxManage unattended install` con el archivo de respuestas `lab/debian_preseed_kit.cfg`), con las mismas respuestas del paso 1: hostname `kit-edge`, dominio `salud.movil`, una sola partición, solo «SSH server» y «standard system utilities», y GRUB en `/dev/sda`.", "Instalar sin manejar la consola gráfica y poder repetir la instalación de forma idéntica."],
  ["D2", "El usuario de laboratorio entra por SSH con una llave y tiene `sudo` sin contraseña. Esto reemplaza al `su -` interactivo de la guía.", "Ejecutar los pasos por script y capturar la salida. Solo aplica al laboratorio: el kit real usará cuentas individuales y SSH solo desde la VLAN 99."],
  ["D3", "Se usó Debian 12.15, la última versión de la rama 12.", "La guía pide «debian-12.x»."],
  ["D4", "`cliente-cli` no se creó en la ejecución inicial; se agregó el 12 de noviembre, clonándolo de `cliente-com` (sección 6.6).", "Es opcional en la guía. Se añadió para probar la otra mitad de la política de la VLAN 20."],
  ["D5", "El firewall se aplicó con una reversión automática a los 120 s si no se confirmaba el acceso.", "Es la medida preventiva del riesgo R5 (error de configuración). No hizo falta revertir."],
  ["D6", "Los archivos se copiaron al repositorio con `ssh … cat` en lugar de `scp`.", "Mismo resultado, sin dar permisos de lectura adicionales."],
], [600, 5160, 3600], "Desviaciones de ejecución."));

// 5
c.push(H1("5. Ejecución de la guía paso a paso", true));
c.push(H2("5.1 Paso 1: crear la VM base kit-edge"));
c.push(P("Se creó la VM con los valores de la tabla del paso 1: 1024 MB de RAM, 1 procesador, sin EFI, disco de 8 GB sin preasignar en el controlador SATA, y el adaptador 1 en NAT con la regla `ssh` TCP 127.0.0.1:2222 → 22. La instalación desatendida (D1) tardó unos 16 minutos y terminó con el sistema arrancando desde el disco y respondiendo por SSH."));
c.push(resultado("Debian 12.15 quedó instalado con hostname `kit-edge.salud.movil`, 1,8 GB usados del disco de 8 GB y el usuario de laboratorio en el grupo `sudo`. No aparecieron los errores comunes del paso 1 («No root file system is defined» ni iPXE)."));
c.push(...evidencia("instal"));

c.push(H2("5.2 Paso 2: preparar la VM base"));
c.push(P("Se instalaron `sudo`, `vlan`, `dnsutils`, `tcpdump`, `curl` y `ethtool`. Además se agregó `8021q` a `/etc/modules`, se cambió `GRUB_CMDLINE_LINUX` para nombrar las interfaces `eth0` y `eth1`, se ejecutó `update-grub` y se escribió el archivo de red base."));
c.push(resultado("El `grep` muestra exactamente `GRUB_CMDLINE_LINUX=\"net.ifnames=0 biosdevname=0\"`, como pide la guía."));
c.push(...evidencia("p2base"));

c.push(H2("5.3 Paso 3: cambiar los adaptadores de la base"));
c.push(P("Con la VM apagada se movió el adaptador 1 a la red interna `trunk` (Intel PRO/1000 MT Desktop, modo promiscuo «Permitir todo») y se le quitó la regla de reenvío. Se habilitó el adaptador 2 en NAT con la regla `ssh` 2222 → 22."));
c.push(...evidencia("p3adapt"));
c.push(resultado("`eth0` aparece UP sin dirección IPv4 y el módulo 8021q está cargado. **Hallazgo C1:** `eth1` recibió **10.0.3.15** y no 10.0.2.15 como dice la guía. VirtualBox asigna la red 10.0.(n+1).0/24 al NAT del adaptador n, y aquí el NAT es el adaptador 2. Esto importa en el paso 10 (sección 7)."));
c.push(...evidencia("p3verif"));

c.push(H2("5.4 Paso 4: clonar"));
c.push(P("Se crearon dos clones completos de kit-edge, `kit-srv` y `cliente-com`, con MAC nuevas en todos los adaptadores. Antes de encenderlos se cambió el puerto SSH del adaptador 2 (2223 y 2224), y kit-srv quedó con 1,5 GB de RAM."));
c.push(...evidencia("p4clon"));
c.push(P("En cada clon se ejecutó el bloque de la guía: `hostnamectl`, `sed` sobre `/etc/hosts`, regenerar `machine-id` y regenerar las claves SSH. En kit-srv se usó desde el principio el procedimiento corregido (ver más abajo)."));
c.push(P(`En cliente-com se aplicó el procedimiento **tal como está en la guía**. El registro guardado en ese momento (${ev("p4fix")}, primera parte) muestra el hostname heredado (kit-edge) antes del cambio y la línea «Initializing machine ID from D-Bus machine ID»: \`systemd-machine-id-setup\` **no generó un ID nuevo**, lo copió de \`/var/lib/dbus/machine-id\`, que también venía clonado. Así, cliente-com quedó con el mismo machine-id de kit-edge (\`25281f94…\`). Es el **hallazgo C2**.`));
c.push(P("La corrección consiste en borrar también `/var/lib/dbus/machine-id` y enlazarlo a `/etc/machine-id`. Con eso, el sistema informa «Initializing machine ID from random generator». Se aplicó en cliente-com y en kit-edge (segunda y tercera parte de la misma evidencia)."));
c.push(...evidencia("p4fix"));
c.push(resultado("Las tres VM tienen hostname, `/etc/hosts`, machine-id, huella SSH y MAC distintos, y en las tres `/var/lib/dbus/machine-id` es un enlace a `/etc/machine-id`."));
c.push(...evidencia("p4ident"));

c.push(H2("5.5 Paso 5: kit-edge, VLAN y reenvío"));
c.push(P("Se configuraron las subinterfaces `eth0.10`, `eth0.20`, `eth0.30` y `eth0.99` con sus direcciones IPv4 e IPv6, y se activó el reenvío en `/etc/sysctl.d/99-kit.conf`."));
c.push(...evidencia("p5conf"));
c.push(resultado("Después del reinicio aparecen las 4 subinterfaces con sus direcciones, `eth0.30` informa `vlan protocol 802.1Q id 30` y el reenvío vale 1 en las dos familias."));
c.push(...evidencia("p5verif"));

c.push(H2("5.6 Paso 6: DHCPv4 con dnsmasq"));
c.push(P("Se instaló dnsmasq con `/etc/dnsmasq.d/kit.conf`. La opción `port=0` deja el DNS a cargo de Unbound."));
c.push(resultado("`dnsmasq --test` responde «syntax check OK». El servicio queda activo y sus últimas líneas de registro muestran las opciones que entregó a cliente-com: máscara, dominio `salud.movil`, DNS y router 10.77.30.1. El archivo define los tres rangos (VLAN 10, 30 y 99) con concesiones de 12 h, 2 h y 12 h."));
c.push(...evidencia("p6"));

c.push(H2("5.7 Paso 7: anuncios IPv6 con radvd"));
c.push(P("Se instaló radvd con `/etc/radvd.conf` para las VLAN 10, 30 y 99. La configuración anuncia el router con tiempo de vida 0, el prefijo /64, la ruta `fd4b:2c91:7e08::/48` (RFC 4191) y el servidor RDNSS. En la VLAN 20 no se anuncia nada."));
c.push(...evidencia("p7conf"));
c.push(resultado("La sintaxis es correcta («syntax ok») y el servicio queda activo. radvd muestra un aviso no bloqueante sobre `AdvRDNSSLifetime` (observación O3)."));
c.push(...evidencia("p7test"));

c.push(H2("5.8 Paso 8: DNS con Unbound"));
c.push(P("Se instaló Unbound con `/etc/unbound/unbound.conf.d/kit.conf`: escucha en las 8 direcciones de kit-edge y reenvía la zona `salud.movil` a `ns1` (10.77.20.15)."));
c.push(resultado("`unbound-checkconf` responde «no errors», el servicio está activo y `ss` muestra el puerto 53 en las direcciones 10.77.x.1 y fd4b:…::1, como espera la guía."));
c.push(...evidencia("p8"));

c.push(H2("5.9 Paso 9: kit-srv (red, zona DNS y servidor web)"));
c.push(P("Se configuró la VLAN 20 con las seis direcciones IPv4 y las seis IPv6 de servicio, la VLAN 99 de gestión y las rutas hacia `10.77.0.0/16` y `fd4b:2c91:7e08::/48` a través de kit-edge."));
c.push(...evidencia("p9redconf"));
c.push(resultado("kit-srv llega a kit-edge por la VLAN 20 en IPv4 e IPv6, sin pérdidas. Esto confirma que las tramas 802.1Q pasan por la red interna de VirtualBox y que no hizo falta ninguna de las soluciones de la tabla «Problemas frecuentes» (ethtool o redes internas por VLAN)."));
c.push(...evidencia("p9redverif"));
c.push(P("Se instaló BIND9 con la zona `salud.movil` (serial 2026111101). Escucha solo en `ns1` y no hace recursión."));
c.push(...evidencia("p9bind"));
c.push(...evidencia("p9zona"));
c.push(P("Se instaló nginx con un servidor virtual por dirección IP de servicio. Cada dirección, en IPv4 y en IPv6, responde con el nombre de su servicio."));
c.push(...evidencia("p9nginx"));
c.push(P("Desde kit-edge se comprobó la cadena completa de resolución, de Unbound hacia BIND9, en IPv4 e IPv6. La última consulta revela el **hallazgo C4**: Unbound no responde en `127.0.0.1` («connection refused») aunque `access-control` lo permite, porque falta `interface: 127.0.0.1`."));
c.push(...evidencia("p9cadena"));

c.push(H2("5.10 Paso 10: cliente de la comunidad"));
c.push(P("Se configuró en cliente-com la VLAN 30 con DHCPv4 y autoconfiguración IPv6, y se activó `accept_ra_rt_info_max_plen = 48` para que el cliente acepte la opción de ruta de los RA. Por el hallazgo C1, `eth1` se configuró con **10.0.3.15/24** en lugar del 10.0.2.15 de la guía; con el valor original se habría perdido el acceso SSH a la VM."));
c.push(...evidencia("p10conf"));

// 6
c.push(H1("6. Pruebas de aceptación", true));
c.push(H2("6.1 Prueba P1: el cliente recibe IPv4, IPv6, DNS y puerta de enlace"));
c.push(P("**Criterio de la guía:** dirección IPv4 entre 10.77.30.50 y 10.77.30.250; ruta por defecto IPv4 vía 10.77.30.1; `nameserver 10.77.30.1` y `search salud.movil`; dirección IPv6 que empiece por `fd4b:2c91:7e08:30:`; ruta `fd4b:2c91:7e08::/48` de origen `ra` y **ninguna** ruta IPv6 por defecto."));
c.push(P(`En la primera ejecución (${ev("P1ini")}, registro guardado en ese momento) se cumplieron todos los puntos menos el último. Aparece una ruta IPv6 por defecto \`via fe80::2 dev eth1 proto ra\` y una dirección \`fd17:…\` en eth1. Ninguna de las dos viene de kit-edge: las anuncia el NAT de VirtualBox en la interfaz de gestión, porque la guía configura eth1 solo para IPv4 y Linux sigue aceptando anuncios IPv6 en ella. Es el **hallazgo C3**.`));
c.push(P("Para corregirlo se desactivó la aceptación de RA y la autoconfiguración en eth1 (en `/etc/sysctl.d/99-lab.conf`) y se borraron la ruta y la dirección que había dejado el NAT. La segunda parte de la evidencia muestra esa corrección."));
c.push(...evidencia("P1ini"));
c.push(P(`Para mostrar qué anuncia kit-edge, desde cliente-com se envió una solicitud de router con \`rdisc6 eth0.30\` y se leyó la respuesta. El RA tiene **router lifetime 0 s** (kit-edge no se anuncia como router por defecto), el prefijo \`fd4b:2c91:7e08:30::/64\` con las banderas on-link y autoconfiguración, la **ruta fd4b:2c91:7e08::/48 con 1800 s** y el **RDNSS fd4b:2c91:7e08:30::1 con 1800 s**. Es lo que exige la sección 6.5 del informe de diseño. En la ejecución original, una captura con tcpdump mientras se reiniciaba radvd mostró además el RA de **despedida**, con la ruta /48 y el RDNSS en 0 s (observación O2; registro \`20_prueba_P1_captura_RA.txt\`).`));
c.push(...evidencia("P1ra"));
c.push(...evidencia("P1fin"));
c.push(resultado("**P1 aprobada.** IPv4 10.77.30.134/24, ruta por defecto vía 10.77.30.1, `nameserver 10.77.30.1` y `search salud.movil`, dirección SLAAC `fd4b:2c91:7e08:30:a00:27ff:fe55:fba2`, ruta /48 de origen `ra` y ninguna ruta IPv6 por defecto. Hay ping a kit-edge en las dos familias."));

c.push(H2("6.2 Prueba P2: nombres A y AAAA y acceso por nombre"));
c.push(resultado(`**P2 aprobada.** \`pacientes\` resuelve a 10.77.20.11 y a \`fd4b:2c91:7e08:20::11\`; el registro AAAA de \`biblioteca\` también se obtiene consultando a Unbound por IPv6; \`curl http://biblioteca.salud.movil\` devuelve «biblioteca (prueba)» sin escribir la IP, y la respuesta DNS viene de 10.77.30.1 (Unbound en kit-edge).`));
c.push(...evidencia("P2"));
c.push(P(`Como anticipa la guía, **sin firewall** la comunidad también llega a \`pacientes\`. Para mostrarlo se quitaron temporalmente las reglas de kit-edge (\`nft flush ruleset\`), se probó desde cliente-com, que recibió «pacientes (prueba)» en IPv4 y en IPv6, y se volvieron a aplicar con \`systemctl restart nftables\`. Este es el problema que resuelve la sección 13 y que verifica la prueba P3.`));
c.push(...evidencia("P3sinfw"));

c.push(H2("6.3 Firewall de kit-edge (sección 13 de la guía)"));
c.push(P("Se escribió `/etc/nftables.conf` con la versión reducida del Anexo A.1 del informe. Se revisó la sintaxis con `nft -c` antes de aplicarlo y se aplicó con reversión automática (D5). El acceso SSH por eth1 siguió funcionando, así que la reversión no se activó."));
c.push(...evidencia("fwconf"));
c.push(P("Con las reglas aplicadas, `nft list ruleset` muestra la tabla `inet fw` con política `drop` en `input` y `forward`, y la regla de registro `FW-DROP-COM` al final de `forward`."));
c.push(...evidencia("fwapl"));

c.push(H2("6.4 Pruebas P3, P4 y P10"));
c.push(...tabla(["Prueba", "Comando en cliente-com", "Esperado", "Obtenido", "Estado"], [
  ["P3, acceso bloqueado", "`curl -m 5 http://10.77.20.11`", "Sin respuesta", "Timeout, código 28", "Aprobada"],
  ["P3, por nombre", "`curl -m 5 http://pacientes.salud.movil`", "Sin respuesta", "Timeout, código 28", "Aprobada"],
  ["P4, acceso permitido", "`curl -s http://biblioteca.salud.movil`", "«biblioteca (prueba)»", "«biblioteca (prueba)»", "Aprobada"],
  ["P4, acceso permitido", "`curl -s http://registro.salud.movil`", "«registro (prueba)»", "«registro (prueba)»", "Aprobada"],
  ["P10, IPv6 bloqueado", "`curl -6 -m 5 http://[fd4b:2c91:7e08:20::11]`", "Sin respuesta", "Timeout, código 28", "Aprobada"],
  ["P10, IPv6 permitido", "`curl -6 -s http://[fd4b:2c91:7e08:20::12]`", "«biblioteca (prueba)»", "«biblioteca (prueba)»", "Aprobada"],
], [1600, 3260, 1500, 1700, 1300], `Resultado de las pruebas con el firewall aplicado (${ev("P3")}).`));
c.push(...evidencia("P3"));
c.push(P(`En kit-edge, los intentos bloqueados quedan en el registro del kernel con el prefijo \`FW-DROP-COM\`, en IPv4 (DST=10.77.20.11) y en IPv6 (DST=fd4b:2c91:7e08:0020::0011). La captura filtra los intentos hacia \`pacientes\`; el registro completo también muestra intentos de cliente-com hacia servidores NTP públicos (UDP 123) que se bloquean (observación O4).`));
c.push(...evidencia("log"));

c.push(H2("6.5 Arranque automático (requisito RD5)"));
c.push(P("Se reiniciaron las tres VM (`systemctl reboot`) sin tocar nada más y, apenas respondieron por SSH, se repitieron las verificaciones principales. `uptime` muestra que llevaban menos de un minuto encendidas."));
c.push(resultado("dnsmasq, radvd, unbound y nftables (kit-edge), y named y nginx (kit-srv), arrancan solos. nginx escucha en sus IP de servicio sin el problema de arranque previsto en la tabla de problemas frecuentes. El cliente recupera su configuración, resuelve nombres y `pacientes` sigue bloqueado."));
c.push(...evidencia("rd5"));

c.push(H2("6.6 Ampliación: correcciones aplicadas, NAT44 y cliente de la clínica"));
c.push(P("El 12 de noviembre se cerraron los pendientes que había dejado la ejecución inicial. Primero se aplicó en kit-edge la **corrección C4**: Unbound ahora escucha también en `127.0.0.1` y `::1`, y kit-edge se resuelve a sí mismo. Después se agregó al firewall el **NAT44**: una tabla `ip nat` con `masquerade` por `eth1` para las direcciones 10.77.0.0/16, y una regla en `forward` que deja salir a Internet a las VLAN 10, 30 y 99. Se aplicó con la misma reversión automática de 120 s (D5) y no hizo falta revertir."));
c.push(...evidencia("c4nat"));
c.push(resultado("cliente-com, que tiene su ruta por defecto en 10.77.30.1, ya sale a Internet a través de kit-edge (ping a 1.1.1.1 y HTTP 200 desde deb.debian.org). La regla de NAT44 no abre nada hacia la VLAN 20: `pacientes` sigue bloqueado para la comunidad."));
c.push(...evidencia("natcom"));
c.push(P("Por último se creó **cliente-cli**, la estación clínica de la VLAN 10. Se apagó cliente-com, se clonó (clonación completa y MAC nuevas) y el clon quedó con el puerto SSH 2225. En el clon se cambió la identidad con el procedimiento corregido C2 y la red pasó de `eth0.30` a `eth0.10`; `eth1` conserva 10.0.3.15 y las líneas de C3."));
c.push(...evidencia("clivb"));
c.push(...evidencia("cliconf"));
c.push(resultado("cliente-cli recibe 10.77.10.174 (rango .100 a .199), ruta por defecto vía 10.77.10.1, `nameserver 10.77.10.1`, una dirección SLAAC `fd4b:2c91:7e08:10:` y la ruta /48. Desde la clínica **sí** se llega a `pacientes` por IPv4 e IPv6, también a `biblioteca` y `registro`, y hay salida a Internet."));
c.push(...evidencia("clipr"));
c.push(P(`La última captura pone lado a lado las dos mitades de la política: la misma consulta a \`pacientes\` responde desde la clínica (código 0) y se bloquea desde la comunidad (código 28), mientras que \`biblioteca\` responde en las dos. Con esto la política de la VLAN 20 queda probada completa.`));
c.push(...evidencia("polit"));

c.push(H2("6.7 Servicios: Tabla 16, VLAN 99, NTP, DHCPv6 y Squid"));
c.push(P("Después de la ampliación se atendieron los pendientes en orden de prioridad, tomando como referencia la matriz de flujos (Tabla 16) y los Anexos A.1 y A.2 de la primera entrega. Se creó **cliente-adm** en la VLAN 99 (clon de cliente-cli, puerto SSH 2226), con lo que el laboratorio tiene un cliente en cada VLAN que recibe clientes."));
c.push(...evidencia("vb5"));
c.push(...evidencia("adm"));
c.push(P("**Firewall según la Tabla 16.** El NAT44 de la sección 6.6 dejaba salir todo desde las VLAN 10, 30 y 99. Se ajustó al diseño: la clínica y la administración salen a Internet solo por TCP 80 y 443, la comunidad no sale hasta que el portal la autorice, y hacia kit-edge se abren solo los puertos de cada VLAN: DHCPv6 (547) en todas, NTP (123) en 10, 20 y 99, Squid explícito (3128) en 20 y 99, y portal (2050) y Squid interceptado (3129) en la comunidad. La regla de registro de la comunidad se separó en dos: una registra con límite de tasa y otra descarta con su propio contador (O5). Se aplicó con `lab/fw_push.sh`, que revisa la sintaxis y revierte solo a los 120 s si no se confirma."));
c.push(...evidencia("fw16"));
c.push(P("**Hallazgo C5: enrutamiento asimétrico.** Desde cliente-adm, `pacientes` no respondía aunque la regla de administración lo permite. kit-srv tiene una dirección en la VLAN 99 (10.77.99.10), así que su respuesta a 10.77.99.137 salía directo por `eth0.99` y no volvía por kit-edge. kit-edge veía el inicio de la conexión pero no la respuesta, y descartaba el resto como `ct state invalid`. Se corrigió con **enrutamiento por origen** en kit-srv: lo que sale de una dirección de la VLAN 20 hacia otra VLAN usa la tabla 20, cuya ruta pasa por kit-edge. Las respuestas de la propia dirección de gestión (10.77.99.10) siguen saliendo directo."));
c.push(...evidencia("rorig"));
c.push(resultado("La matriz se cumple desde las tres VLAN de clientes. **Administración:** SSH a kit-edge y a kit-srv, `pacientes` y salida a Internet por HTTPS. **Clínica:** `pacientes` e Internet, sin SSH. **Comunidad:** sin SSH, sin `pacientes` y sin Internet hasta que exista el portal. El ping hacia Internet queda bloqueado en todas, porque la Tabla 16 solo permite TCP 80 y 443."));
c.push(...evidencia("matriz"));
c.push(P("**NTP.** Se instaló chrony en kit-edge (`ntp.salud.movil` = 10.77.20.1 y fd4b:2c91:7e08:20::1). Se sincroniza con servidores públicos y, con `local stratum 10`, sigue entregando su hora si se pierde Internet. Solo atiende a las VLAN 10, 20 y 99. Para usar su propio resolvedor, kit-edge pasó a `nameserver 127.0.0.1`, con `supersede` en `dhclient.conf` para que no lo cambie el DHCP de eth1. Esto es posible gracias a C4 y fue necesario porque los DNS que había entregado el NAT de VirtualBox dejaron de responder."));
c.push(...evidencia("chrony"));
c.push(resultado("kit-srv, cliente-cli y cliente-adm sincronizan con kit-edge (los clientes por IPv6, a través del nombre `ntp.salud.movil`). cliente-com no se sincroniza, porque la Tabla 16 no le da NTP. Esto resuelve la observación O4."));
c.push(...evidencia("ntpcli"));
c.push(P("**DHCPv6 sin estado.** dnsmasq responde ahora a las solicitudes de información (Information-Request) en las VLAN 10, 30 y 99 con el DNS de la VLAN y el dominio `salud.movil`. radvd activa la bandera O (other config) para avisar que hay información por DHCPv6. Las direcciones siguen llegando por SLAAC."));
c.push(...evidencia("dhcp6"));
c.push(P("**Squid.** Se instaló Squid 5.7 en kit-edge con la configuración del Anexo A.2: puerto 3128 explícito para servidores y administración, y puerto 3129 interceptado para la comunidad. La caché en disco es de 1 GB en el laboratorio, contra 40 GB en el diseño. Antes de usarlo se verificó, como pide el informe, que el paquete incluye el almacén `aufs` y las políticas `heap`."));
c.push(...evidencia("squid"));
c.push(resultado("kit-srv usa Squid para `apt`. La primera descarga de un paquete .deb fue MISS (0,44 s) y la segunda, HIT desde memoria (0,02 s). Están en el registro de texto 41; la captura se tomó después, con el objeto ya en caché. HTTPS pasa como túnel (CONNECT)."));
c.push(...evidencia("squidpr"));
c.push(P("**Observaciones O2, O3 y O5.** Se capturaron los RA que envía radvd. Con `systemctl reload radvd` no hay RA de despedida; con `restart` aparece uno con la ruta /48 y el RDNSS en 0 s (O2 verificada). El aviso de O3 sale con cualquier valor de `AdvRDNSSLifetime`: se probaron 1800, 3600, 7200 y 65535 s, con y sin `MaxRtrAdvInterval`. Es un falso positivo de radvd 2.19 y no cambia nada. Con la regla separada, el contador de descartes de la comunidad suma todos los intentos, aunque el registro siga limitado (O5)."));
c.push(...evidencia("o2"));
c.push(...evidencia("o5"));
c.push(resultado("Después de reiniciar las cinco VM arrancan solos dnsmasq, radvd, Unbound, nftables, chrony y Squid en kit-edge, y named y nginx en kit-srv. También se mantienen la regla de origen de kit-srv, el resolvedor local de kit-edge y la matriz de flujos."));
c.push(...evidencia("rd5b"));
c.push(P("**Portal cautivo: pendiente.** nodogsplash no tiene paquete en Debian 12 y habría que compilarlo desde el código fuente de GitHub. Ese paso quedó en espera de autorización y no se hizo, así que el redireccionamiento de la comunidad a Squid (3129) y su salida a Internet siguen cerrados, como pide el diseño para clientes no autorizados."));

c.push(H2("6.8 Resumen de resultados"));
c.push(...tabla(["Prueba", "Qué se verificó", "Resultado", "Evidencias"], [
  ["P1", "IPv4 por DHCP, IPv6 por SLAAC, DNS, puerta de enlace, ruta /48 por RA y ninguna ruta IPv6 por defecto", "Aprobada (después de C3)", `${EVN.P1ini}, ${EVN.P1ra}, ${EVN.P1fin}`],
  ["P2", "Registros A y AAAA, consulta por IPv6 y acceso web por nombre", "Aprobada", `${EVN.P2}`],
  ["P3", "La comunidad no llega a `pacientes`, ni por IP ni por nombre", "Aprobada", `${EVN.P3sinfw}, ${EVN.P3}, ${EVN.log}`],
  ["P4", "La comunidad sí llega a `biblioteca` y `registro`", "Aprobada", `${EVN.P3}`],
  ["P10", "La misma política se cumple en IPv6", "Aprobada", `${EVN.P3}, ${EVN.log}`],
  ["Registro", "Los intentos bloqueados quedan en `FW-DROP-COM`", "Aprobada", `${EVN.log}`],
  ["RD5", "Los servicios arrancan solos después de reiniciar", "Aprobada", `${EVN.rd5}`],
  ["Clínica", "La VLAN 10 recibe su configuración y sí llega a `pacientes` (IPv4 e IPv6)", "Aprobada", `${EVN.clipr}, ${EVN.polit}`],
  ["NAT44", "Los clientes salen a Internet por kit-edge sin abrir la VLAN 20", "Aprobada", `${EVN.c4nat}, ${EVN.natcom}`],
  ["Tabla 16", "Administración, clínica y comunidad tienen exactamente los flujos del diseño", "Aprobada (después de C5)", `${EVN.fw16}, ${EVN.rorig}, ${EVN.matriz}`],
  ["NTP", "kit-edge sirve la hora a las VLAN 10, 20 y 99, y no a la comunidad", "Aprobada", `${EVN.chrony}, ${EVN.ntpcli}`],
  ["DHCPv6", "Información sin estado (DNS y dominio) por DHCPv6", "Aprobada", `${EVN.dhcp6}`],
  ["Squid", "Proxy explícito con caché para servidores", "Aprobada", `${EVN.squid}, ${EVN.squidpr}`],
  ["Portal", "Autorización de la comunidad con nodogsplash", "Pendiente", "—"],
], [1000, 4560, 2000, 1800], "Resumen de las pruebas del laboratorio."));

// 7
c.push(H1("7. Hallazgos: correcciones necesarias en la guía", true));
c.push(P("Los cinco problemas siguientes son de la guía, no del diseño (C5 apareció al probar la VLAN 99). Los pasos 3 en adelante nunca se habían ejecutado completos (como advierte la propia guía), y estos son los resultados que salieron distintos de lo esperado. Se recomienda incorporar las correcciones a la próxima versión de la guía."));
c.push(...tabla(["#", "Paso", "Problema observado", "Corrección propuesta", "Evid."], [
  ["C1", "3 y 10", "El NAT del **adaptador 2** entrega 10.0.3.15, no 10.0.2.15 (VirtualBox usa 10.0.(n+1).0/24 para el adaptador n). Con la IP de la guía, cliente-com queda fuera de su red NAT y se pierde el SSH.", "En el paso 3, decir «eth1 con 10.0.3.15». En el paso 10, usar `address 10.0.3.15/24`.", `${EVN.p3verif}, ${EVN.p10conf}`],
  ["C2", "4", "`rm /etc/machine-id` + `systemd-machine-id-setup` copia el ID clonado de `/var/lib/dbus/machine-id`. cliente-com quedó con el mismo machine-id que kit-edge.", "`rm -f /etc/machine-id /var/lib/dbus/machine-id`, luego `systemd-machine-id-setup` y `ln -sf /etc/machine-id /var/lib/dbus/machine-id`.", `${EVN.p4fix}, ${EVN.p4ident}`],
  ["C3", "10", "El NAT de VirtualBox anuncia IPv6 en eth1. El cliente obtiene una ruta IPv6 por defecto vía `fe80::2` y P1 falla en «ninguna ruta IPv6 por defecto».", "Añadir a `/etc/sysctl.d/99-lab.conf`: `net.ipv6.conf.eth1.accept_ra = 0` y `net.ipv6.conf.eth1.autoconf = 0`.", `${EVN.P1ini}, ${EVN.P1fin}`],
  ["C4", "8", "Unbound permite `127.0.0.0/8` pero no escucha en 127.0.0.1. kit-edge no puede usarse a sí mismo como resolvedor.", "Añadir `interface: 127.0.0.1` e `interface: ::1` a `kit.conf`. Aplicado y comprobado.", `${EVN.p9cadena}, ${EVN.c4nat}`],
  ["C5", "9", "kit-srv tiene dirección en la VLAN 99 y responde a administración sin pasar por kit-edge. El firewall descarta esas conexiones como inválidas.", "Enrutamiento por origen en kit-srv: `ip rule from 10.77.20.0/24 lookup 20` con la ruta 10.77.0.0/16 vía 10.77.20.1 (y lo mismo en IPv6).", `${EVN.rorig}, ${EVN.matriz}`],
], [550, 750, 3500, 3460, 1100], "Errores de la guía detectados al ejecutarla y su corrección."));

// 8
c.push(H1("8. Observaciones técnicas"));
c.push(P("Además de los errores, la ejecución dejó observaciones que conviene llevar al informe del proyecto y tener en cuenta en el montaje en hardware real.", { keepNext: true }));
c.push(...tabla(["#", "Observación", "Implicación"], [
  ["O1", "El RA incluye RDNSS, pero el cliente Debian con ifupdown no lo usa: `resolv.conf` muestra solo 10.77.30.1, que llega por DHCPv4.", "Un cliente solo IPv6 necesitaría `rdnssd` o systemd-networkd. Android sí usa el RDNSS, que es lo que justifica el informe (§6.6). Conviene probarlo con teléfonos en la fase 2."],
  ["O2", "Al reiniciar radvd, este envía primero un RA de despedida con la ruta /48 y el RDNSS en 0 s, y los clientes pierden la ruta /48 hasta el siguiente RA.", "Verificado (sección 6.7): `systemctl reload radvd` no envía el RA de despedida. En mantenimiento, usar `reload` en lugar de `restart`."],
  ["O3", "radvd avisa que `AdvRDNSSLifetime` es menor o igual que 2 × `MaxRtrAdvInterval`.", "Falso positivo de radvd 2.19: aparece con cualquier valor (se probó hasta 65535 s). No requiere cambios."],
  ["O4", "El cliente intenta sincronizar la hora con servidores NTP públicos (UDP 123) y el firewall lo bloquea y lo registra.", "Resuelto en la sección 6.7: chrony en kit-edge sirve `ntp.salud.movil` a las VLAN 10, 20 y 99."],
  ["O5", "La regla `limit rate 5/minute log … drop` solo coincide mientras no se supera el límite. Lo que lo excede se descarta igual por la política `drop`, pero no se cuenta.", "Aplicado: una regla registra con límite y otra descarta con contador propio, que cuenta todos los intentos."],
  ["O7", "kit-srv tiene dirección en la VLAN 99 y responde directo a administración sin pasar por kit-edge (enrutamiento asimétrico, C5). El firewall descarta esas conexiones como inválidas.", "Enrutamiento por origen en kit-srv (tabla 20). En el kit real se debe repetir, o bien quitar la dirección de gestión de kit-srv en la VLAN 99."],
  ["O6", "Las tramas 802.1Q pasan por la red interna de VirtualBox con Intel PRO/1000 MT y modo promiscuo «Permitir todo», sin `ethtool -K … rxvlan off`.", "El laboratorio sirve tal cual para probar VLAN. No hace falta la alternativa de una red interna por VLAN."],
], [550, 4400, 4410], "Observaciones técnicas del laboratorio."));

// 9
c.push(H1("9. Relación con el informe de la primera entrega"));
c.push(H2("9.1 Requisitos y decisiones que el laboratorio comprueba"));
c.push(...tabla(["Elemento del informe", "Qué demuestra el laboratorio"], [
  ["RD2: dual-stack con políticas equivalentes", "La misma política de la VLAN 30 hacia la VLAN 20 se cumple en IPv4 y en IPv6 (P3 y P10)."],
  ["RD3: cuatro segmentos con política explícita", "Las VLAN 10, 20, 30 y 99 funcionan, con denegación por defecto en `forward`."],
  ["RD5: arranque solo y diagnóstico por logs", "Los servicios arrancan solos tras reiniciar y los bloqueos quedan en el registro del kernel."],
  ["RD6: configuración reproducible y sin contraseñas", "Las configuraciones están en `repo/` y los pasos en `lab/`. No hay contraseñas en ninguno de los dos."],
  ["RD10: servicios por nombre en salud.movil", "Los nombres resuelven en A y AAAA a través de Unbound y BIND9 (P2)."],
  ["D2: plan 10.77.ID.0/24 y ULA por VLAN", "El plan se aplicó sin cambios."],
  ["D7: una IP por servicio", "Permite permitir `biblioteca` y `registro` y bloquear `pacientes` en la misma VLAN 20."],
  ["§6.5: RA con tiempo de vida 0 y ruta /48 (RFC 4191)", "Capturado en el RA y aprendido por el cliente Linux con `accept_ra_rt_info_max_plen = 48` (P1)."],
  ["R5 (error de configuración) y R8 (falta de hardware)", "La reversión automática del firewall y el laboratorio virtual funcionan como medidas preventivas."],
], [3600, 5760], "Elementos del diseño comprobados en el laboratorio."));
c.push(H2("9.2 Diferencias que se deben reflejar en el informe"));
c.push(...bullets([
  "**Anuncios IPv6.** El informe (D4 y §6.6) asigna RA y DHCPv6 a dnsmasq. El laboratorio usa **radvd**, porque permite anunciar la opción de ruta /48 que pide §6.5. Hay que actualizar D4, §6.6, la Tabla 10 y la Tabla 29.",
  "**DHCPv6 sin estado.** El informe lo ofrece y el laboratorio no lo prueba (la guía lo deja como mejora). La prueba P1 se apoyó en SLAAC, que R1 acepta.",
  "**Puerto 80 desde la clínica.** En el laboratorio la VLAN 10 tiene permitido el puerto 80 además del 443, porque los servicios de prueba no tienen certificado. En el kit real se mantiene la regla del Anexo A.1, solo 443.",
  "**Puerta de enlace de kit-srv y SSH.** En el laboratorio, kit-srv sale a Internet por su NAT y el SSH entra por el NAT de VirtualBox (regla «solo laboratorio»). En el kit real la puerta de enlace es kit-edge y el SSH solo se permite desde la VLAN 99.",
  "**Unbound.** Hay que agregar `interface: 127.0.0.1` y `interface: ::1` al Anexo A.3 (corrección C4).",
]));

// 10
c.push(H1("10. Limitaciones y trabajo pendiente"));
c.push(...bullets([
  "**Portal cautivo.** nodogsplash no está en los repositorios de Debian 12 y hay que compilarlo desde el código fuente. Falta autorizar esa compilación. Mientras tanto la comunidad no tiene Internet. También queda pendiente comprobar cómo convive con nftables y si controla IPv6 (sección 10.4 de la primera entrega).",
  "**Squid interceptado.** Está configurado (puerto 3129), pero la redirección del HTTP de la comunidad se activará junto con el portal, para que solo pase el tráfico de clientes autorizados.",
  "**NUT.** Depende del hardware (UPS) y queda para el montaje real.",
  "**Dispositivos reales.** Solo se probaron clientes Linux. El comportamiento de Android, iOS y Windows ante el RDNSS y la opción de ruta (verificación técnica de la Tabla 39) queda para las pruebas con teléfonos.",
  "**Hardware.** Las configuraciones se deben repetir en la Raspberry Pi 5 y el Mini PC (T11), donde cambian los nombres de las interfaces y el switch real reemplaza a la red interna de VirtualBox.",
]));

// 11
c.push(H1("11. Conclusiones"));
c.push(P("El laboratorio virtual T04 quedó construido y funcionando, con lo que se cumple el hito H5 del cronograma. La segmentación en cuatro VLAN con kit-edge como router on a stick, el DHCPv4, los anuncios IPv6 con la ruta /48 y sin ruta por defecto, el resolvedor Unbound con la zona interna en BIND9 y la política de la comunidad en IPv4 e IPv6 funcionan según el diseño de la primera entrega, y quedan respaldados por capturas de pantalla numeradas y por registros de texto que se pueden repetir con los scripts de `lab/`."));
c.push(P("El aporte principal de esta ejecución fue encontrar cuatro errores de la guía (C1 a C4) que, sin corregir, dejaban sin acceso al cliente, duplicaban identificadores entre VM, hacían fallar P1 o impedían que kit-edge se resolviera a sí mismo. Con las correcciones de la sección 7, la guía queda lista para que cualquier integrante del grupo reproduzca el laboratorio, y las configuraciones de `repo/` pueden pasar al hardware real."));
c.push(P("Las correcciones C1 a C4 ya están incorporadas a la guía (con un historial de cambios). kit-edge aplica la matriz de flujos de la Tabla 16 en las tres VLAN de clientes y presta NTP, DHCPv6 sin estado y Squid, y el enrutamiento por origen de kit-srv (C5) cierra el caso de la VLAN 99. Los siguientes pasos son el portal cautivo (con la redirección de la comunidad a Squid), llevar al informe del proyecto las diferencias de la sección 9.2 y el hallazgo C5, y pasar al hardware."));

// Anexo A
c.push(H1("Anexo A. Índice de evidencias", true));
c.push(P("Las evidencias se numeran en el orden en que aparecen en el informe. Las capturas están en `evidencias/capturas/` y los registros de texto en `evidencias/`."));
c.push(...tabla(["N.°", "Descripción", "Equipo", "Captura", "Registro de texto"],
  EVIDENCIAS.map((e, i) => [String(i + 1), e[2], e[3], "`" + e[1] + "`", e[4] ? "`" + e[4] + "`" : "—"]),
  [500, 3360, 1700, 900, 2900], "Índice de evidencias."));

// Anexo B
c.push(H1("Anexo B. Archivos de configuración del repositorio", true));
c.push(P("Estas son las configuraciones finales copiadas de las VM a la carpeta `repo/`, organizada por máquina como pide la sección 14 de la guía (entregable E7). Ninguna contiene contraseñas. cliente-com incluye las correcciones C1 y C3."));
const archivos = [
  ["kit-edge", ["/etc/network/interfaces", "/etc/sysctl.d/99-kit.conf", "/etc/dnsmasq.d/kit.conf", "/etc/radvd.conf", "/etc/unbound/unbound.conf.d/kit.conf", "/etc/nftables.conf", "/etc/chrony/conf.d/kit.conf", "/etc/squid/squid.conf", "/etc/dhcp/dhclient.conf.kit-fragmento"]],
  ["kit-srv", ["/etc/network/interfaces", "/etc/bind/named.conf.options", "/etc/bind/named.conf.local", "/etc/bind/db.salud.movil", "/etc/nginx/conf.d/kit.conf", "/etc/systemd/timesyncd.conf.d/kit.conf", "/etc/apt/apt.conf.d/01proxy-kit"]],
  ["cliente-com", ["/etc/network/interfaces", "/etc/sysctl.d/99-lab.conf"]],
  ["cliente-cli", ["/etc/network/interfaces", "/etc/sysctl.d/99-lab.conf", "/etc/systemd/timesyncd.conf.d/kit.conf"]],
  ["cliente-adm", ["/etc/network/interfaces", "/etc/sysctl.d/99-lab.conf", "/etc/systemd/timesyncd.conf.d/kit.conf"]],
];
let anexoN = 0;
for (const [vm, fs_] of archivos) {
  c.push(H2(`B.${++anexoN} ${vm}`));
  for (const f of fs_) {
    c.push(new Paragraph({ keepNext: true, spacing: { before: 140, after: 60 }, children: runs(`\`repo/${vm}${f}\``, { bold: true, size: 20 }) }));
    const l = conf(vm + f);
    c.push(...codigo(l, l.length <= 30));
  }
}

// Anexo C
c.push(H1("Anexo C. Scripts para reproducir el laboratorio", true));
c.push(P("La carpeta `lab/` tiene un script por paso de la guía. Se ejecutan desde Git Bash en Windows con `lab/kssh.sh PUERTO evidencias/archivo.txt < lab/script.sh`, que ejecuta el script como root en la VM del puerto indicado y guarda la salida. Las capturas se repiten con `powershell -File lab\\capturar_todo.ps1` desde la carpeta del proyecto."));
c.push(...tabla(["Script", "Contenido"], [
  ["`debian_preseed_kit.cfg`", "Respuestas del instalador de Debian para la instalación desatendida (D1)."],
  ["`kssh.sh`, `waitssh.sh`", "Ejecución remota como root con formato de evidencia, y espera a que una VM responda por SSH."],
  ["`paso2_base.sh`", "Paso 2: herramientas, 8021q, GRUB y red base."],
  ["`paso4_clon.sh`", "Paso 4: identidad de cada clon, con la corrección C2."],
  ["`paso5_edge_vlan.sh`, `paso5_verif.sh`", "Paso 5: VLAN y reenvío, y su verificación."],
  ["`paso6_dnsmasq.sh`, `paso7_radvd.sh`, `paso8_unbound.sh`", "Pasos 6 a 8 en kit-edge."],
  ["`paso9_srv_red.sh`, `paso9_srv_verif.sh`, `paso9_srv_bind.sh`, `paso9_srv_nginx.sh`", "Paso 9 en kit-srv."],
  ["`paso10_cliente_corr.sh`", "Paso 10 con la corrección C1. `paso10_cliente.sh` es la versión original de la guía."],
  ["`prueba_P1.sh`, `prueba_P2.sh`, `prueba_P3_P10.sh`", "Pruebas de aceptación desde cliente-com."],
  ["`paso11_firewall.sh`, `paso11_aplicar.sh`", "Sección 13: firewall y aplicación con reversión automática."],
  ["`paso12_edge_c4_nat44.sh`, `prueba_nat44.sh`", "Ampliación: corrección C4 y NAT44 en kit-edge (con reversión automática), y prueba de salida a Internet."],
  ["`paso13_cliente_cli.sh`, `prueba_clinica.sh`", "Ampliación: identidad y red de cliente-cli, y pruebas desde la clínica."],
  ["`paso14_cliente_adm.sh`, `fw_push.sh`, `prueba_matriz.sh`", "cliente-adm (VLAN 99), aplicación del firewall con reversión automática y prueba de la matriz de flujos."],
  ["`paso15_srv_ruta_origen.sh`", "Enrutamiento por origen en kit-srv (C5)."],
  ["`paso16_ntp_chrony.sh`, `paso16a_edge_resolv.sh`, `paso16b_ntp_clientes.sh`", "NTP con chrony en kit-edge, resolvedor local de kit-edge y clientes de NTP."],
  ["`paso17_dhcpv6_radvd.sh`, `prueba_dhcpv6.sh`", "DHCPv6 sin estado en dnsmasq, bandera O en radvd y prueba desde el cliente."],
  ["`paso18_squid.sh`, `prueba_squid_explicito.sh`", "Squid según el Anexo A.2 y prueba del proxy explícito."],
  ["`prueba_O2_radvd.sh`", "RA de radvd con reload y con restart."],
  ["`captura.ps1`, `capturar_todo.ps1`, `cap/*.sh`", "Capturas de pantalla de las evidencias: abre una ventana de PowerShell, ejecuta los comandos de `cap/` en la VM y guarda la imagen de la ventana."],
], [4000, 5360], "Scripts del laboratorio."));
c.push(P("La contraseña de laboratorio y la llave SSH se guardan fuera del proyecto (carpeta `.ssh` del usuario), según las reglas de seguridad de la guía."));

// ---------- Documento ----------
const encabezado = new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: "A6A6A6", space: 2 } }, children: [new TextRun({ text: "Infraestructura II · Proyecto Final 2026-2 · Laboratorio virtual T04", size: 16, color: "595959" })] })] });
const pie = new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: [PageNumber.CURRENT], size: 18 })] })] });

const doc = new Document({
  creator: "Grupo Infraestructura II",
  title: "Informe del laboratorio virtual T04",
  features: { updateFields: true },
  styles: {
    default: {
      document: { run: { font: FONT, size: 22 } },
      heading1: { run: { font: FONT, size: 30, bold: true, color: "000000" }, paragraph: { spacing: { before: 360, after: 160 }, keepNext: true, keepLines: true } },
      heading2: { run: { font: FONT, size: 25, bold: true, color: "000000" }, paragraph: { spacing: { before: 240, after: 100 }, keepNext: true, keepLines: true } },
      heading3: { run: { font: FONT, size: 22, bold: true }, paragraph: { spacing: { before: 160, after: 80 }, keepNext: true } },
    },
  },
  numbering: {
    config: [
      { reference: "vinetas", levels: [{ level: 0, format: LevelFormat.BULLET, text: "•", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 270 } } } }] },
      { reference: "numeros", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 540, hanging: 300 } } } }] },
    ],
  },
  sections: [{
    properties: { titlePage: true, page: { size: { width: 12240, height: 15840 }, margin: { top: 1440, bottom: 1440, left: 1440, right: 1440 } } },
    headers: { default: encabezado, first: new Header({ children: [new Paragraph("")] }) },
    footers: { default: pie, first: new Footer({ children: [new Paragraph("")] }) },
    children: [...portada, ...c],
  }],
});

Packer.toBuffer(doc).then((buf) => { fs.writeFileSync(OUT, buf); console.log("OK:", OUT, buf.length, "bytes;", EVIDENCIAS.length, "evidencias;", tablaN, "tablas"); });
