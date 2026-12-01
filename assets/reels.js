/* Reels en el sitio (1 dic 2026). Cada video se carga solo cuando está cerca de la pantalla (no gasta datos),
   se reproduce en silencio y en bucle mientras se ve, y se pausa al salir. Un toque en «Toca para oír» activa el
   sonido de ese video y silencia los demás. Con «Reducir movimiento» no arrancan solos: se reproducen al tocarlos. */
(function () {
  var vids = [].slice.call(document.querySelectorAll(".reel video[data-src]"));
  if (!vids.length) return;
  var reduce = false;
  try { reduce = matchMedia("(prefers-reduced-motion: reduce)").matches; } catch (e) {}

  function cargar(v) { if (!v.getAttribute("src")) { v.setAttribute("src", v.dataset.src); v.load(); } }
  function intentar(v) { var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  function soloEste(v) {
    vids.forEach(function (o) {
      if (o !== v) { o.muted = true; var b = o.parentNode.querySelector(".reel-sound"); if (b) { b.textContent = "🔊 Toca para oír"; b.setAttribute("aria-pressed", "false"); } }
    });
  }

  vids.forEach(function (v) {
    var btn = v.parentNode.querySelector(".reel-sound");
    if (btn) btn.addEventListener("click", function () {
      cargar(v);
      if (v.muted || v.paused) {
        soloEste(v); v.muted = false; intentar(v);
        btn.textContent = "🔇 Silenciar"; btn.setAttribute("aria-pressed", "true");
      } else {
        v.muted = true; btn.textContent = "🔊 Toca para oír"; btn.setAttribute("aria-pressed", "false");
        if (reduce) v.pause();
      }
    });
    v.addEventListener("click", function () { if (btn) btn.click(); });
  });

  if (!("IntersectionObserver" in window)) { vids.forEach(function (v) { cargar(v); }); return; }
  // Precarga un poco antes de que entre a pantalla
  var cerca = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { cargar(e.target); cerca.unobserve(e.target); } });
  }, { rootMargin: "300px 0px" });
  // Reproduce en silencio mientras se ve al menos 40 %; pausa al salir
  var vista = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var v = e.target;
      if (e.intersectionRatio >= 0.4) { if (!reduce || !v.muted) { cargar(v); intentar(v); } }
      else if (!v.paused) { v.pause(); }
    });
  }, { threshold: [0, 0.4, 1] });
  vids.forEach(function (v) { cerca.observe(v); vista.observe(v); });

  // Respaldo (navegador de Instagram y otros donde el observador falla): al hacer scroll revisa qué video
  // está a la vista, lo carga y lo reproduce; los que salen se pausan.
  var pend = false;
  function revisar() {
    pend = false; var H = window.innerHeight || document.documentElement.clientHeight;
    var W = window.innerWidth || document.documentElement.clientWidth;
    vids.forEach(function (v) {
      var r = v.getBoundingClientRect(); if (!r.height) return;
      var vis = Math.max(0, Math.min(r.bottom, H) - Math.max(r.top, 0)) / r.height;
      var visX = Math.max(0, Math.min(r.right, W) - Math.max(r.left, 0)) / (r.width || 1);
      if (r.top < H + 300 && r.bottom > -300) cargar(v);
      if (vis >= 0.4 && visX >= 0.55) { if ((!reduce || !v.muted) && v.paused) intentar(v); }
      else if (!v.paused) v.pause();
    });
  }
  function pedir() { if (!pend) { pend = true; if (window.requestAnimationFrame) window.requestAnimationFrame(revisar); else setTimeout(revisar, 16); } }
  addEventListener("scroll", pedir, { passive: true }); addEventListener("resize", pedir);
  [].forEach.call(document.querySelectorAll(".reels"), function (c) { c.addEventListener("scroll", pedir, { passive: true }); });
  setTimeout(revisar, 600);
})();
