(function () {
  var dernier = window.scrollY;
  var caseMenu = document.getElementById("eia-menu-ouvert");
  window.addEventListener("scroll", function () {
    var y = window.scrollY;
    var menuOuvert = caseMenu && caseMenu.checked;
    if (!menuOuvert && y > dernier && y > 120) {
      document.body.classList.add("eia-cache-menu");
    } else if (y < dernier - 4 || y <= 120) {
      document.body.classList.remove("eia-cache-menu");
    }
    dernier = y;
  }, { passive: true });
})();

(function () {
  var diapo = document.querySelector(".eia-diapo");
  if (!diapo) return;
  var vues = diapo.querySelectorAll(".eia-diapo-vue");
  var zonePoints = diapo.querySelector(".eia-diapo-points");
  var points = [];
  var actuel = 0;
  var minuteur = null;

  function montrer(n) {
    actuel = (n + vues.length) % vues.length;
    for (var i = 0; i < vues.length; i++) {
      vues[i].classList.toggle("eia-actif", i === actuel);
      if (points[i]) points[i].classList.toggle("eia-actif", i === actuel);
    }
  }

  function relancer() {
    clearInterval(minuteur);
    minuteur = setInterval(function () { montrer(actuel + 1); }, 3000);
  }

  if (zonePoints) {
    for (var i = 0; i < vues.length; i++) {
      (function (n) {
        var b = document.createElement("button");
        b.type = "button";
        b.setAttribute("aria-label", "Photo " + (n + 1));
        b.addEventListener("click", function () { montrer(n); relancer(); });
        zonePoints.appendChild(b);
        points.push(b);
      })(i);
    }
  }

  diapo.querySelector(".eia-diapo-prec").addEventListener("click", function () { montrer(actuel - 1); relancer(); });
  diapo.querySelector(".eia-diapo-suiv").addEventListener("click", function () { montrer(actuel + 1); relancer(); });
  diapo.addEventListener("mouseenter", function () { clearInterval(minuteur); });
  diapo.addEventListener("mouseleave", relancer);

  montrer(0);
  relancer();
})();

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
    minuteur = setTimeout(function () { montrer(actuel + 1); relancer(); }, actuel < 2 ? 3000 : 2000);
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
