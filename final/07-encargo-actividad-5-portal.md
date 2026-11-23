# Encargo · Actividad 5: portal por categorías con búsqueda local

**Para:** compañero/a responsable de la interfaz
**Entrega:** 30/11/2026 (la sustentación es el 3/12)
**Tiempo estimado:** 6 a 8 horas

---

## Mensaje para enviar

> Hola. Te paso la actividad 5 del proyecto final de Infra II: el menú del portal cautivo pasa a ser un **portal por categorías (Salud, Educación, Ocio) con búsqueda local**. Es lo que pide la rúbrica de la Fase 3 en "Interfaz de usuario", donde el nivel máximo es "dashboard profesional, categorizado y con búsqueda local de contenidos".
>
> Se trabaja en el repositorio `kit-salud-lab-t04` (https://github.com/DanielTRUJILLO2/kit-salud-lab-t04), en la carpeta `interfaz/paginas/`, que ya tiene las páginas actuales del portal como punto de partida. Solo se tocan archivos HTML, CSS, JS y un JSON. No hay que tocar nginx, Python, el firewall ni Ansible. Todo tiene que funcionar **sin Internet** (nada de CDN, Google Fonts ni librerías externas) y en celulares.
>
> El paso a paso, lo que debe llevar y cómo se prueba está en `kit-salud-lab-t04/final/07-encargo-actividad-5-portal.md`. Lo necesito para el 30/11. Cualquier duda me escribes.

---

## 1. Contexto en 1 minuto

- El kit tiene una red Wi-Fi abierta para la comunidad (`SaludMovil-Comunidad`). Al conectarse, el celular ve el **portal cautivo**: primero las condiciones (`condiciones.html`) y, después de tocar **Acepto**, el **menú** (`inicio.html`).
- El servidor (una Raspberry Pi 5) entrega esas páginas con nginx en `http://portal.salud.movil`. Las sirve **tal cual** desde la carpeta `paginas/`: cualquier archivo nuevo que pongas ahí se publica solo.
- Hoy el menú tiene 3 botones (biblioteca, videos, prerregistro) y un recuadro con el estado de los servicios. La tarea es convertirlo en un portal por categorías con buscador.

## 2. Qué tienes que entregar

| Archivo (en `interfaz/paginas/` del repositorio `kit-salud-lab-t04`) | Acción |
|---|---|
| `inicio.html` | **Modificar**: nueva estructura con buscador y 3 categorías |
| `catalogo.json` | **Crear**: lista de todos los contenidos, con su categoría y palabras clave |
| `buscar.js` | **Crear**: búsqueda instantánea en el catálogo y filtro por categoría |
| `estilo.css` | **Agregar al final** las clases nuevas (sin cambiar las que existen) |
| `ilustraciones/*.svg` | Opcional: íconos nuevos, dibujados a mano o con licencia libre |
| `interfaz/capturas/` | 4 capturas en celular (paso 10) |

## 3. Reglas que no se pueden romper

1. **Sin Internet.** Nada externo: ni CDN, ni Google Fonts, ni Bootstrap, ni jQuery, ni íconos remotos. Solo HTML, CSS y JavaScript propios. La fuente Lexend ya está en `fuentes/`.
2. **No tocar `condiciones.html`** ni el botón **Acepto**.
3. **Conservar estos textos exactos**, porque las pruebas automáticas los buscan:
   - En `inicio.html`: la frase **`Ya tiene acceso`** (prueba P05).
   - El enlace **`http://portal.salud.movil/`** para volver al menú.
   - El enlace a **`http://ca.salud.movil/`** con la explicación del certificado.
4. **Conservar el recuadro de estado** (`<details class="estado" id="estado">` con los ids `estado-punto`, `estado-resumen`, `estado-lista` y `estado-aviso`) y `<script src="/estado.js" defer>`. `estado.js` los usa; si cambia un id, deja de funcionar.
5. **Misma apariencia del kit:** usar `estilo.css` y sus variables (`--tinta`, `--lila`, `--lila-hondo`, `--pildora`, `--gris`, `--blanco`) y las clases existentes (`.panel`, `.servicios`, `.icono`, `.texto`, `.desc`, `.nota`, `.hoja`).
6. **Sin llamadas a otros servidores desde JavaScript** (`fetch` solo a `/catalogo.json`, que es del mismo portal). Para buscar dentro de la biblioteca se **navega** a la página de búsqueda de Kiwix (paso 5), no se pide por `fetch`.
7. **Todo en español sencillo**, para personas sin experiencia técnica. Sin nombres de programas (no decir "Kiwix" ni "Jellyfin" al usuario).
8. **Celular primero:** la pantalla de referencia mide 360 px de ancho. Botones de al menos 44 px de alto, texto de al menos 16 px, sin barra de desplazamiento horizontal.
9. **Accesible:** `label` en el buscador, `aria-label` donde no haya texto visible, foco visible al navegar con teclado y contraste suficiente (las variables del CSS ya lo cumplen).
10. **Sin datos personales** y sin `localStorage` de lo que la persona busca.

## 4. Qué contenido va en cada categoría

Estos son los contenidos que ya existen en el kit. Las direcciones marcadas con **[CONFIRMAR]** se comprueban en el paso 8, con el kit encendido.

| Categoría | Título para el usuario | Descripción corta | Dirección |
|---|---|---|---|
| **Salud** | Enciclopedia médica | Enfermedades, síntomas y cuidados (Wikipedia médica) | `http://biblioteca.salud.movil/content/wikipedia_es_medicine_maxi_2026-07/` **[CONFIRMAR]** |
| Salud | Videos de salud | Lavado de manos, vacunas y lactancia | `http://videos.salud.movil/` |
| Salud | Guías de salud | Documentos para leer y descargar | `http://documentos.salud.movil/salud/` |
| Salud | Prerregistro para la consulta | Llene sus datos mientras espera | `https://registro.salud.movil/` |
| **Educación** | Enciclopedia para niños y niñas | Artículos fáciles de leer (Vikidia) | `http://biblioteca.salud.movil/content/vikidia_es_all_maxi_2026-09/` **[CONFIRMAR]** |
| Educación | Simulaciones de ciencias | Experimentos interactivos de física, química y matemáticas (PhET) | `http://biblioteca.salud.movil/content/phet_es_all_2026-08/` **[CONFIRMAR]** |
| Educación | Documentos educativos | Material para leer y descargar | `http://documentos.salud.movil/educacion/` |
| **Ocio** | Videos y cuentos | Animaciones y fábulas para toda la familia | `http://videos.salud.movil/` |
| Ocio | Documentos de ocio | Cuentos y lecturas | `http://documentos.salud.movil/ocio/` |

Los videos piden un usuario: se toca **comunidad** y luego **Iniciar sesión**, sin contraseña. Pon esa indicación como nota debajo de las tarjetas de videos.

## 5. Paso a paso

### Paso 1 · Preparar el entorno (15 min)

1. Clona el repositorio y crea tu rama: `git clone https://github.com/DanielTRUJILLO2/kit-salud-lab-t04.git`, `cd kit-salud-lab-t04`, `git switch -c feat/portal-categorias`.
2. Abre la carpeta `interfaz/paginas/` en VS Code (ya tiene las páginas actuales del portal).
3. Para verla en el navegador, en esa carpeta ejecuta:
   ```powershell
   python -m http.server 8080
   ```
   y abre `http://localhost:8080/inicio.html`. (El recuadro de estado dirá "Sin datos": es normal fuera del kit.)
4. En el navegador, abre las herramientas de desarrollo (F12) y activa la vista de celular (Ctrl+Shift+M) con 360 × 740.

### Paso 2 · Crear `catalogo.json` (45 min)

Un arreglo de objetos, uno por contenido de la tabla de la sección 4. Formato:

```json
{
  "categorias": [
    { "id": "salud", "nombre": "Salud", "descripcion": "Cuidar la salud de la familia" },
    { "id": "educacion", "nombre": "Educación", "descripcion": "Aprender a cualquier edad" },
    { "id": "ocio", "nombre": "Ocio", "descripcion": "Videos y cuentos para disfrutar" }
  ],
  "contenidos": [
    {
      "id": "enciclopedia-medica",
      "categoria": "salud",
      "titulo": "Enciclopedia médica",
      "descripcion": "Enfermedades, síntomas y cuidados",
      "url": "http://biblioteca.salud.movil/content/wikipedia_es_medicine_maxi_2026-07/",
      "icono": "libro",
      "palabras": ["enfermedad", "síntoma", "fiebre", "dengue", "diarrea", "embarazo", "vacuna", "medicamento"]
    }
  ]
}
```

- `palabras`: entre 6 y 15 por contenido, en minúsculas, las que usaría una persona de la comunidad (no términos técnicos). Son las que encuentra el buscador.
- `icono`: uno de `libro`, `video`, `documento`, `formulario`, `ciencia`, `cuento` (paso 3).
- Valida el JSON en <https://jsonlint.com> o con `python -m json.tool catalogo.json`.

### Paso 3 · Reestructurar `inicio.html` (2 h)

Estructura, en este orden de arriba a abajo:

1. **Barra superior** (`<header class="barra">`): se conserva igual.
2. **Saludo**: se conserva `<h1><span class="saludo">Hola.</span> Ya tiene acceso</h1>` y la frase "Elija lo que quiere usar. Todo funciona aunque no haya Internet."
3. **Buscador** (nuevo):
   ```html
   <form class="buscador" role="search" action="http://biblioteca.salud.movil/search" method="get">
     <label for="q">¿Qué está buscando?</label>
     <input id="q" name="pattern" type="search" placeholder="Ej.: fiebre, vacunas, cuentos" autocomplete="off">
     <button type="submit">Buscar en la biblioteca</button>
   </form>
   <p class="nota" id="resultado-busqueda" aria-live="polite"></p>
   ```
   - Mientras la persona escribe, `buscar.js` **filtra las tarjetas** del catálogo (búsqueda local instantánea).
   - Al tocar **Buscar en la biblioteca**, el formulario abre la búsqueda de texto completo de la biblioteca en `http://biblioteca.salud.movil/search?pattern=<texto>` **[CONFIRMAR en el paso 8]**.
4. **Pestañas o botones de categoría** (nuevo): "Todo", "Salud", "Educación", "Ocio". Pueden ser `<button>` con `aria-pressed`. Al tocar una, se muestran solo sus tarjetas.
5. **Las tres secciones** (nuevo), cada una con `<h2>` y una lista `<ul class="servicios">` con las tarjetas. Usa el mismo formato de tarjeta del menú actual:
   ```html
   <li data-categoria="salud" data-id="enciclopedia-medica">
     <a href="URL">
       <span class="icono">SVG</span>
       <span class="texto"><strong>Título</strong><span class="desc">Descripción</span></span>
     </a>
   </li>
   ```
   **Importante:** las tarjetas van **escritas en el HTML** (no generadas solo con JavaScript), para que el menú funcione aunque el teléfono tenga JavaScript desactivado. `buscar.js` solo las muestra u oculta.
6. **Mensaje "sin resultados"** (nuevo): "No encontramos eso en el kit. Pruebe con otra palabra o busque en la biblioteca."
7. **Recuadro de estado**: se conserva igual (regla 4).
8. **Notas finales**: se conservan las de volver al menú y la del certificado (regla 3), más la nota de los videos (usuario **comunidad**).

**Íconos.** Reutiliza los SVG de línea que ya están en el `inicio.html` actual (libro, video, formulario) y dibuja con el mismo estilo (`fill="none" stroke="currentColor" stroke-width="1.8"`, 24 × 24) los que falten: documento, ciencia, cuento. Deben ir **dentro del HTML** (SVG en línea), no como archivo externo, para que tomen el color del tema.

### Paso 4 · Escribir `buscar.js` (1 h 30)

Comportamiento:

1. Al cargar la página, `fetch('/catalogo.json')`. Si falla, no hace nada: las tarjetas del HTML siguen visibles (falla segura).
2. Une cada tarjeta del HTML (`data-id`) con su entrada del catálogo.
3. Al escribir en `#q` (evento `input`):
   - Normaliza el texto: minúsculas y **sin tildes** (`texto.normalize('NFD').replace(/[̀-ͯ]/g, '')`), para que "vacunacion" encuentre "vacunación".
   - Una tarjeta coincide si **cada palabra** escrita aparece en su título, descripción o `palabras`.
   - Muestra las que coinciden y oculta las demás (`hidden`). Oculta el `<h2>` de una categoría que quede vacía.
   - Escribe en `#resultado-busqueda` cuántos contenidos encontró ("3 contenidos encontrados"), para lectores de pantalla.
   - Si no hay ninguno, muestra el mensaje "sin resultados".
4. Al tocar un botón de categoría, filtra por `data-categoria` (combinado con el texto, si hay).
5. **Atajo opcional:** si la URL trae `#salud`, `#educacion` u `#ocio`, abre directamente esa categoría (útil para los carteles con código QR).
6. Sin librerías, con `defer`, en menos de 150 líneas, con comentarios en español.

Agrégalo al final de `inicio.html`: `<script src="/buscar.js" defer></script>`.

### Paso 5 · Estilos nuevos en `estilo.css` (45 min)

Agrega **al final** del archivo, sin cambiar lo que existe:

- `.buscador`: el campo y el botón uno debajo del otro en el celular y lado a lado desde 600 px.
- `.categorias`: fila de botones con desplazamiento horizontal propio si no caben (no de toda la página), y el estado activo con `aria-pressed="true"` (fondo `--tinta`, texto `--blanco`).
- `.categoria h2` con un ícono pequeño o una línea de color.
- `[hidden] { display: none !important; }`, para que ocultar funcione aunque una clase ponga `display`.
- En pantallas de 900 px o más, las tarjetas de cada categoría en **2 columnas** (`grid-template-columns: repeat(2, 1fr)`).

### Paso 6 · Revisión en tu PC (30 min)

| Revisa | Cómo | Debe pasar |
|---|---|---|
| Sin recursos externos | F12 → Red (Network), recargar | Todas las peticiones a `localhost` |
| Búsqueda local | Escribir "fiebre", "VACUNACION", "cuento" | Aparecen las tarjetas correctas, sin importar tildes ni mayúsculas |
| Sin resultados | Escribir "zzzz" | Mensaje de sin resultados |
| Categorías | Tocar cada botón | Solo esa categoría; "Todo" vuelve a mostrar todo |
| Sin JavaScript | F12 → Ctrl+Shift+P → "Disable JavaScript", recargar | Las 9 tarjetas se ven y los enlaces funcionan |
| Celular | Vista de 360 px | Sin desplazamiento horizontal; botones fáciles de tocar |
| Teclado | Tab por toda la página | Se ve el foco en cada elemento |
| Accesibilidad | F12 → Lighthouse → Accesibilidad | 90 o más |
| Textos obligatorios | Ctrl+F | "Ya tiene acceso", `portal.salud.movil`, `ca.salud.movil` |

### Paso 7 · "Documentos" en el estado de los servicios (ya hecho)

Ya está agregado en `implementacion/network/ansible/roles/kit01_portal/defaults/main.yml`: el recuadro de estado mostrará "Documentos" cuando se despliegue. No tienes que hacer nada.

### Paso 8 · Confirmar las direcciones reales en el kit (30 min, con el kit encendido)

Desde un PC Linux o macOS conectado a `SaludMovil-Clinica` (o por SSH en la Pi), en la carpeta donde está tu `catalogo.json`:

```bash
# Nombres de los libros de la biblioteca (para las URL /content/<nombre>/)
curl -s http://biblioteca.salud.movil/catalog/v2/entries | grep -o '<name>[^<]*</name>'
# Búsqueda de texto completo en todos los libros
curl -s -o /dev/null -w '%{http_code}\n' "http://biblioteca.salud.movil/search?pattern=fiebre"
# Cada URL del catálogo debe responder 200 (o 302 en videos, que lleva al inicio de sesión)
for u in $(python3 -c "import json;print(' '.join(c['url'] for c in json.load(open('catalogo.json'))['contenidos']))"); do
  echo "$(curl -sk -o /dev/null -w '%{http_code}' "$u") $u"
done
```

Si el nombre de un libro o la ruta de búsqueda no coincide, corrige `catalogo.json`, las tarjetas de `inicio.html` y el `action` del buscador. Anota en la entrega qué cambiaste.

### Paso 9 · Desplegar (lo hace quien tiene el Ansible; 10 min)

```bash
bash kit-salud-lab-t04/implementacion/aplicar.sh ~/kitsalud   # copia interfaz/paginas al repositorio network
cd ~/kitsalud/platform/ansible
ansible-playbook playbooks/portal.yml
```

El rol copia la carpeta `paginas/` a `/usr/share/kitsalud-portal/` en la Pi; nginx sirve los archivos nuevos enseguida. No toca el firewall ni el servicio que autoriza la MAC.

### Paso 10 · Probar en el kit y guardar la evidencia (45 min)

1. Celular conectado a `SaludMovil-Comunidad` → aceptar → debe aparecer el portal nuevo.
2. Buscar "fiebre": debe filtrar en el portal y, con **Buscar en la biblioteca**, mostrar resultados de la enciclopedia médica.
3. Abrir una tarjeta de cada categoría.
4. **Con el cable de Internet del kit desconectado**, repetir 1 a 3: todo debe funcionar igual (criterio "modo desconectado").
5. Prueba automática del portal, desde la máquina de control:
   ```bash
   cd docs/pruebas/scripts
   ./en-netns.sh --sin-portal
   ./en-netns.sh P05-portal.sh --aceptar
   ```
   Debe terminar con 0 fallas.

**Capturas para la presentación** (celular, vertical):

1. Portal completo con las 3 categorías.
2. Búsqueda "fiebre" filtrando tarjetas.
3. Resultados de la búsqueda en la biblioteca.
4. La misma búsqueda con Internet desconectado (que se vea el aviso de "sin Internet" del celular).

Guárdalas en `interfaz/capturas/` con nombres `01-portal.png`, `02-busqueda.png`, `03-biblioteca.png`, `04-sin-internet.png`.

## 6. Criterios de aceptación (lista para marcar)

- [ ] Las 3 categorías (Salud, Educación, Ocio) con los 9 contenidos de la sección 4.
- [ ] Búsqueda instantánea en el portal, sin importar tildes ni mayúsculas, con mensaje de sin resultados.
- [ ] Búsqueda de texto completo en la biblioteca desde el mismo buscador.
- [ ] Filtro por categoría y atajo `#salud`, `#educacion` u `#ocio`.
- [ ] Funciona sin JavaScript (las tarjetas se ven) y sin Internet.
- [ ] Ningún recurso externo (pestaña Red de F12).
- [ ] Textos obligatorios intactos y recuadro de estado funcionando, con "Documentos" agregado.
- [ ] 360 px sin desplazamiento horizontal; Lighthouse Accesibilidad ≥ 90.
- [ ] `P05-portal.sh --aceptar` sin fallas.
- [ ] Las 4 capturas guardadas.

## 7. Qué me entregas

1. Un pull request en `kit-salud-lab-t04` desde la rama `feat/portal-categorias`, con los archivos de `interfaz/` (ver `interfaz/README.md`).
2. Las 4 capturas.
3. Un párrafo corto: qué se hizo, qué URL tuviste que corregir en el paso 8 y cualquier cosa que no funcionó. Ese párrafo va al documento final, en la parte de "Interfaz de usuario", así que escríbelo como resultado real (lo probado), no como plan.

## 8. Qué no hacer

- No usar frameworks (React, Vue, Bootstrap, Tailwind) ni nada que se descargue de Internet.
- No cambiar `condiciones.html`, `portal.py`, `portal.nginx.j2` ni el firewall.
- No pedir datos a la persona (el portal no recoge nada; el prerregistro es aparte).
- No poner nombres de programas ni direcciones IP en lo que ve el usuario.
