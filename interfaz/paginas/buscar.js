// Búsqueda local y filtro por categoría del portal. Sin librerías.
// Las tarjetas ya están escritas en inicio.html: este archivo solo las muestra
// u oculta. Si algo falla, el menú sigue viéndose completo (falla segura).
(function () {
  var campo = document.getElementById("q");
  var resultado = document.getElementById("resultado-busqueda");
  var sinResultados = document.getElementById("sin-resultados");
  var barra = document.getElementById("categorias");
  var botones = Array.prototype.slice.call(document.querySelectorAll("[data-filtro]"));
  var tarjetas = Array.prototype.slice.call(document.querySelectorAll("li[data-id]"));
  var secciones = Array.prototype.slice.call(document.querySelectorAll(".categoria"));
  var notas = Array.prototype.slice.call(document.querySelectorAll("[data-para]"));
  if (!campo || !tarjetas.length) { return; }

  var categoria = "todo";
  var indice = {}; // id de la tarjeta -> texto donde se busca, sin tildes ni mayúsculas

  // Minúsculas y sin tildes: "vacunacion" encuentra "vacunación"
  function normalizar(texto) {
    var t = String(texto || "").toLowerCase();
    return t.normalize ? t.normalize("NFD").replace(/[̀-ͯ]/g, "") : t;
  }

  // Texto de respaldo: lo que se ve en la tarjeta
  tarjetas.forEach(function (li) {
    indice[li.getAttribute("data-id")] = normalizar(li.textContent);
  });

  // Cuenta en palabras para lectores de pantalla
  function contar(n) {
    return n === 0 ? "No hay contenidos"
      : n === 1 ? "1 contenido encontrado" : n + " contenidos encontrados";
  }

  function filtrar() {
    var palabras = normalizar(campo.value).split(/\s+/).filter(Boolean);
    var visibles = 0;
    tarjetas.forEach(function (li) {
      var texto = indice[li.getAttribute("data-id")];
      var enCategoria = categoria === "todo" || li.getAttribute("data-categoria") === categoria;
      var coincide = palabras.every(function (p) { return texto.indexOf(p) >= 0; });
      li.hidden = !(enCategoria && coincide);
      if (!li.hidden) { visibles++; }
    });
    // Una categoría sin tarjetas visibles esconde también su título
    secciones.forEach(function (s) {
      s.hidden = !s.querySelector("li[data-id]:not([hidden])");
    });
    // Las notas (por ejemplo la de los videos) siguen a su tarjeta
    notas.forEach(function (n) {
      var tarjeta = document.querySelector('li[data-id="' + n.getAttribute("data-para") + '"]');
      n.hidden = !tarjeta || tarjeta.hidden;
    });
    sinResultados.hidden = visibles > 0;
    resultado.textContent = (palabras.length || categoria !== "todo") ? contar(visibles) : "";
  }

  function elegir(nombre) {
    categoria = nombre;
    botones.forEach(function (b) {
      b.setAttribute("aria-pressed", b.getAttribute("data-filtro") === nombre ? "true" : "false");
    });
    filtrar();
  }

  // Mejora la búsqueda con las palabras del catálogo. Si no carga, sigue el texto de las tarjetas
  function cargarCatalogo() {
    fetch("/catalogo.json", { cache: "no-store" })
      .then(function (r) { return r.json(); })
      .then(function (datos) {
        datos.contenidos.forEach(function (c) {
          if (indice.hasOwnProperty(c.id)) {
            indice[c.id] = normalizar([c.titulo, c.descripcion].concat(c.palabras || []).join(" "));
          }
        });
        filtrar();
      })
      .catch(function () {});
  }

  campo.addEventListener("input", filtrar);
  botones.forEach(function (b) {
    b.addEventListener("click", function () { elegir(b.getAttribute("data-filtro")); });
  });
  if (barra) { barra.hidden = false; } // sin JavaScript los botones no se muestran

  // Atajo para los códigos QR: inicio.html#salud, #educacion u #ocio
  var atajo = location.hash.replace("#", "");
  if (botones.some(function (b) { return b.getAttribute("data-filtro") === atajo; })) { elegir(atajo); }

  cargarCatalogo();
})();
