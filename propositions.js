(function () {
  var zone = document.querySelector(".eia-p2");
  if (!zone) return;
  var vues = zone.querySelectorAll(".eia-p2-vue");
  var onglets = zone.querySelectorAll(".eia-p2-onglet");
  var actuel = 0;
  var minuteur = null;

  function montrer(n) {
    actuel = (n + vues.length) % vues.length;
    for (var i = 0; i < vues.length; i++) {
      vues[i].classList.toggle("eia-actif", i === actuel);
      if (onglets[i]) {
        onglets[i].classList.remove("eia-actif");
        void onglets[i].offsetWidth;
        onglets[i].classList.toggle("eia-actif", i === actuel);
      }
    }
  }

  function relancer() {
    clearTimeout(minuteur);
    minuteur = setTimeout(function () { montrer(actuel + 1); relancer(); }, actuel === 0 ? 3000 : 2000);
  }

  for (var i = 0; i < onglets.length; i++) {
    (function (n) {
      onglets[n].addEventListener("mouseenter", function () { clearTimeout(minuteur); montrer(n); });
      onglets[n].addEventListener("mouseleave", relancer);
    })(i);
  }

  montrer(0);
  relancer();
})();
