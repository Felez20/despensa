// Acceso a datos: lo único que habla con Supabase.
// Las pantallas llaman a estas funciones y nunca a Supabase directamente.
(function () {
  "use strict";
  var cfg = window.DESPENSA_CONFIG;
  var sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseKey, {
    auth: { persistSession: true, autoRefreshToken: true }  // la sesión queda abierta en cada dispositivo
  });

  function comprobar(res) {
    if (res.error) throw res.error;
    return res.data;
  }

  window.Datos = {
    // Cuentas
    sesion: function () {
      return sb.auth.getSession().then(function (r) { return r.data.session; });
    },
    entrar: function (correo, clave) {
      return sb.auth.signInWithPassword({ email: correo, password: clave }).then(comprobar);
    },
    salir: function () { return sb.auth.signOut(); },
    alCambiarSesion: function (fn) {
      sb.auth.onAuthStateChange(function (_evento, sesion) { fn(sesion); });
    },

    // Consultas
    categorias: function () {
      return sb.from("categorias").select("*").order("orden").then(comprobar);
    }
  };
})();
