// Cámara y lectura de códigos (QR, EAN-13, EAN-8) con zxing-wasm.
// Solo lee lo que está dentro del marco, para no confundir los QR vecinos de la hoja (RN-16, D-37).
(function () {
  "use strict";

  ZXingWASM.prepareZXingModule({
    overrides: { locateFile: function (path, prefix) { return path.endsWith(".wasm") ? "js/vendor/" + path : prefix + path; } }
  });

  var OPCIONES = { formats: ["QRCode", "EAN13", "EAN8"], tryHarder: true, maxNumberOfSymbols: 1 };

  // el: { video, marco, visor }. alLeer(texto|null) se llama en cada lectura.
  function Escaner(el, alLeer) {
    this.el = el;
    this.alLeer = alLeer;
    this.activo = false;
    this.zoom = 2;
    this.zoomReal = false;
    this.lienzo = document.createElement("canvas");
    this.ctx = this.lienzo.getContext("2d", { willReadFrequently: true });
    this.vistoEn = 0;
  }

  Escaner.prototype.iniciar = function () {
    var self = this;
    if (this.activo) return Promise.resolve();
    if (this.iniciando) return this.iniciando;
    this.quiere = true;
    this.iniciando = navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment", width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false
    }).then(function (stream) {
      if (!self.quiere) { stream.getTracks().forEach(function (t) { t.stop(); }); throw new Error("parado"); }
      self.stream = stream;
      self.el.video.srcObject = stream;
      return self.el.video.play();
    }).then(function () {
      self.iniciando = null;
      self.activo = true;
      self.ponerZoom(self.zoom);
      self.bucle();
    }, function (e) { self.iniciando = null; throw e; });
    return this.iniciando;
  };

  Escaner.prototype.parar = function () {
    this.quiere = false;
    this.activo = false;
    if (this.stream) this.stream.getTracks().forEach(function (t) { t.stop(); });
    this.stream = null;
    this.el.video.srcObject = null;
  };

  // Zoom real de la cámara si Safari lo permite; si no, ampliación de la imagen.
  Escaner.prototype.ponerZoom = function (z) {
    this.zoom = z;
    var pista = this.stream && this.stream.getVideoTracks()[0];
    var cap = pista && pista.getCapabilities ? pista.getCapabilities() : {};
    this.zoomReal = false;
    if (cap.zoom) {
      pista.applyConstraints({ advanced: [{ zoom: Math.min(Math.max(z, cap.zoom.min), cap.zoom.max) }] }).catch(function () {});
      this.zoomReal = true;
    }
    this.el.video.style.transform = this.zoomReal ? "" : "scale(" + z + ")";
  };

  Escaner.prototype.recorte = function () {
    var video = this.el.video, vw = video.videoWidth, vh = video.videoHeight;
    if (!vw) return null;
    var cw = video.clientWidth, ch = video.clientHeight;
    var escala = Math.max(cw / vw, ch / vh) * (this.zoomReal ? 1 : this.zoom);
    var r = this.el.marco.getBoundingClientRect(), v = this.el.visor.getBoundingClientRect();
    var x = (r.left - v.left - (cw - vw * escala) / 2) / escala;
    var y = (r.top - v.top - (ch - vh * escala) / 2) / escala;
    var lado = r.width / escala;
    this.lienzo.width = Math.round(lado); this.lienzo.height = Math.round(lado);
    this.ctx.drawImage(video, x, y, lado, lado, 0, 0, this.lienzo.width, this.lienzo.height);
    return this.ctx.getImageData(0, 0, this.lienzo.width, this.lienzo.height);
  };

  Escaner.prototype.bucle = function () {
    var self = this;
    if (!this.activo) return;
    var img = this.recorte();
    if (!img) { setTimeout(function () { self.bucle(); }, 150); return; }
    ZXingWASM.readBarcodes(img, OPCIONES).then(function (res) {
      var ahora = Date.now();
      if (res.length && res[0].isValid) {
        self.vistoEn = ahora;
        self.alLeer(res[0].text.trim());
      } else if (ahora - self.vistoEn > 800) {
        self.alLeer(null);
      }
      setTimeout(function () { self.bucle(); }, 60);
    }).catch(function () { setTimeout(function () { self.bucle(); }, 500); });
  };

  window.Escaner = Escaner;
})();
