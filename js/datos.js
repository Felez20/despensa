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

  // Nombre del dispositivo para los movimientos («iPhone», «iPad», «Mac»).
  function dispositivo() {
    var d = localStorage.getItem("despensa.dispositivo");
    if (d) return d;
    var ua = navigator.userAgent;
    if (/iPhone/.test(ua)) d = "iPhone";
    else if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) d = "iPad";
    else if (/Macintosh/.test(ua)) d = "Mac";
    else d = "Navegador";
    return d;
  }

  function rpc(nombre, args) {
    return sb.rpc(nombre, args).then(comprobar);
  }

  window.Datos = {
    dispositivo: dispositivo,

    // ---------- Cuentas ----------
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

    // ---------- Configuración ----------
    categorias: function () {
      return sb.from("categorias").select("*").order("orden").order("nombre").then(comprobar);
    },
    ubicaciones: function () {
      return sb.from("ubicaciones").select("*").order("orden").order("nombre").then(comprobar);
    },
    guardarCategoria: function (c) {
      var q = c.id ? sb.from("categorias").update(c).eq("id", c.id) : sb.from("categorias").insert(c);
      return q.select().single().then(comprobar);
    },
    guardarUbicacion: function (u) {
      var q = u.id ? sb.from("ubicaciones").update(u).eq("id", u.id) : sb.from("ubicaciones").insert(u);
      return q.select().single().then(comprobar);
    },

    // ---------- Productos ----------
    // Productos con sus lotes. Por defecto, solo los activos.
    productos: function (incluirInactivos) {
      var q = sb.from("productos").select("*, existencias(*, codigos_barras(marca))").order("nombre");
      if (!incluirInactivos) q = q.eq("activo", true);
      return q.then(comprobar);
    },
    producto: function (id) {
      return sb.from("productos").select("*, existencias(*, codigos_barras(marca))").eq("id", id).single().then(comprobar);
    },
    crearProducto: function (p) {
      return sb.from("productos").insert(p).select().single().then(comprobar);
    },
    editarProducto: function (id, cambios) {
      return sb.from("productos").update(cambios).eq("id", id).select().single().then(comprobar);
    },

    // ---------- Movimientos (siempre por las funciones de la base de datos) ----------
    // o: { producto, tipo, cantidad, zona, lote, caducidad, raciones, origen, codigo, formato }
    registrar: function (o) {
      var args = {
        p_producto: o.producto, p_tipo: o.tipo, p_cantidad: o.cantidad,
        p_zona: o.zona || null, p_lote: o.lote || null, p_caducidad: o.caducidad || null,
        p_raciones: o.raciones || null, p_origen: o.origen || "qr", p_codigo: o.codigo || null,
        p_dispositivo: dispositivo(), p_formato: o.formato || null
      };
      args.p_peso = o.peso || null;     // siempre: así solo encaja la versión con peso (D-44)
      return rpc("registrar_movimiento", args);
    },
    congelar: function (producto, cantidad, lote) {
      return rpc("congelar", { p_producto: producto, p_cantidad: cantidad, p_lote: lote || null, p_dispositivo: dispositivo() });
    },

    // ---------- Códigos de barras ----------
    codigoBarras: function (codigo) {
      return sb.from("codigos_barras").select("*").eq("codigo", codigo).maybeSingle().then(comprobar);
    },

    codigosDeProducto: function (id) {
      return sb.from("codigos_barras").select("*").eq("producto_id", id).order("codigo").then(comprobar);
    },
    editarCodigo: function (codigo, cambios) {
      return sb.from("codigos_barras").update(cambios).eq("codigo", codigo).select().single().then(comprobar);
    },
    quitarCodigo: function (codigo) {
      return sb.from("codigos_barras").delete().eq("codigo", codigo).then(comprobar);
    },
    guardarCodigo: function (c) {
      return sb.from("codigos_barras").insert(c).select().single().then(comprobar);
    },
    // Nombre sugerido por Open Food Facts. Solo se envía el número del código.
    buscarOpenFoodFacts: function (codigo) {
      var ctl = new AbortController();
      setTimeout(function () { ctl.abort(); }, 5000);
      return fetch("https://world.openfoodfacts.org/api/v2/product/" + encodeURIComponent(codigo) +
                   ".json?fields=product_name,product_name_es,brands", { signal: ctl.signal })
        .then(function (r) { return r.ok ? r.json() : null; })
        .then(function (j) {
          if (!j || !j.product) return null;
          return { nombre: j.product.product_name_es || j.product.product_name || "", marca: (j.product.brands || "").split(",")[0].trim() };
        })
        .catch(function () { return null; });
    },

    // ---------- Lista ----------
    anadirALista: function (producto, cantidad, texto) {
      return rpc("anadir_a_lista", { p_producto: producto || null, p_texto: texto || null, p_cantidad: cantidad || null });
    },
    lineasPendientes: function () {
      return sb.from("lista_compra").select("*").eq("estado", "pendiente").order("creado_en").then(comprobar);
    },
    revisarLista: function () { return rpc("revisar_lista", {}); },
    guardarPropuesta: function (categoria, piezas) { return rpc("guardar_propuesta", { p_categoria: categoria, p_piezas: piezas }); },
    marcarComprado: function (linea, cantidad, raciones) {
      return rpc("marcar_comprado", { p_linea: linea, p_cantidad: cantidad || null, p_raciones: raciones || null, p_dispositivo: dispositivo() });
    },
    quitarDeLista: function (linea) { return rpc("quitar_de_lista", { p_linea: linea }); },
    cambiarCantidadLista: function (linea, cantidad) { return rpc("cambiar_cantidad_lista", { p_linea: linea, p_cantidad: cantidad }); }
  };
})();
