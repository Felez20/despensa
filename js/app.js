// Arranque de la app: entrar, navegación entre secciones.
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };

  function mostrar(sesion) {
    $("entrar").hidden = !!sesion;
    $("app").hidden = !sesion;
    if (sesion) {
      $("usuarioActual").textContent = sesion.user.email;
      comprobarConexion();
    }
  }

  function comprobarConexion() {
    Datos.categorias().then(function (cats) {
      $("estadoConexion").textContent = "Conectado a la base de datos · " + cats.length + " categorías.";
    }).catch(function (e) {
      $("estadoConexion").textContent = "Sin conexión con la base de datos (" + e.message + ").";
    });
  }

  // Entrar
  $("formEntrar").addEventListener("submit", function (ev) {
    ev.preventDefault();
    $("errorEntrar").textContent = "";
    Datos.entrar($("correo").value.trim(), $("clave").value).catch(function () {
      $("errorEntrar").textContent = "Correo o contraseña incorrectos.";
    });
  });

  $("btnSalir").addEventListener("click", function () { Datos.salir(); });

  // Barra inferior
  document.querySelectorAll(".barra button").forEach(function (b) {
    b.addEventListener("click", function () {
      document.querySelectorAll(".seccion").forEach(function (s) { s.hidden = s.id !== b.dataset.ir; });
      document.querySelectorAll(".barra button").forEach(function (x) { x.classList.toggle("activo", x === b); });
    });
  });

  Datos.alCambiarSesion(mostrar);
  Datos.sesion().then(mostrar);
})();
