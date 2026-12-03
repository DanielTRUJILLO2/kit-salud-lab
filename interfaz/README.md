# Interfaz del portal (actividad 5)

**Estado:** ✅ hecho (PR #1, 23/11/2026) y en la Pi en `portal.salud.movil`. Capturas en el celular: `../evidencias/final/celular/`

Aquí se construye el portal por categorías (Salud, Educación, Ocio) con búsqueda local. El encargo completo, con las reglas, el paso a paso y los criterios de aceptación, está en [`../final/07-encargo-actividad-5-portal.md`](../final/07-encargo-actividad-5-portal.md).

## Qué hay en esta carpeta

| Ruta | Qué es | Quién la cambia |
|---|---|---|
| `paginas/` | **Punto de partida:** copia de las páginas actuales del portal (`inicio.html`, `condiciones.html`, `estilo.css`, `estado.js`, fuente e ilustraciones) | La persona responsable |
| `paginas/inicio.html` | Menú después de aceptar las condiciones | **Se reestructura** |
| `paginas/catalogo.json` | Catálogo de contenidos | **Se crea** |
| `paginas/buscar.js` | Búsqueda y filtro por categoría | **Se crea** |
| `paginas/estilo.css` | Estilos del kit | **Solo se agrega al final** |
| `paginas/condiciones.html`, `estado.js`, `fuentes/`, `fondo.svg` | Página de condiciones, estado de los servicios, fuente Lexend | **No se tocan** |
| `capturas/` | Las 4 capturas en celular (portal, búsqueda, biblioteca, sin Internet) | La persona responsable |

## Cómo trabajar

```powershell
git clone https://github.com/DanielTRUJILLO2/kit-salud-lab-t04.git
cd kit-salud-lab-t04
git switch -c feat/portal-categorias
cd interfaz/paginas
python -m http.server 8080
```

Abrir `http://localhost:8080/inicio.html` y, en el navegador, F12 → vista de celular (Ctrl+Shift+M) a 360 × 740.

Al terminar:

```powershell
git add interfaz
git commit -m "Agrega el portal por categorías con búsqueda local"
git push -u origin feat/portal-categorias
```

y abrir un pull request hacia `main` con el párrafo de resultados de la sección 7 del encargo.

## Cómo llega al kit

`../implementacion/aplicar.sh` copia `interfaz/paginas/` a `network/kit01/portal/paginas/`, y `ansible-playbook playbooks/portal.yml` la publica en la Raspberry Pi. No hace falta cambiar nginx ni el firewall.
