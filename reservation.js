(function () {
  var params = new URLSearchParams(window.location.search);
  var nom = params.get("p") || "Stage de pilotage";
  var prix = params.get("prix");
  var avecCheque = params.get("cheque") === "1";
  var fixe = params.get("fixe");
  var options = (params.get("o") || "").split("|").filter(Boolean).map(function (x) {
    var t = x.split("~");
    return { nom: t[0], prix: Number(t[1]) };
  });
  if (!options.length && prix) {
    options = [{ nom: "", prix: Number(prix) }];
  }
  var optionChoisie = 0;
  var quantite = 1;
  var mois = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  var jours = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  var creneaux = ["09h00", "10h00", "11h00", "12h00", "14h00", "15h00", "16h00", "17h00"];
  var aujourdhui = new Date();
  aujourdhui.setHours(0, 0, 0, 0);
  var vue = new Date(aujourdhui.getFullYear(), aujourdhui.getMonth(), 1);
  var jourChoisi = null;
  var heureChoisie = null;

  var elNom = document.getElementById("eia-resa-nom");
  var elPrix = document.getElementById("eia-resa-prix");
  var elMois = document.getElementById("eia-cal-mois");
  var elJours = document.getElementById("eia-cal-jours");
  var elCreneaux = document.getElementById("eia-creneaux");
  var elCreneauxTitre = document.getElementById("eia-creneaux-titre");
  var elRecap = document.getElementById("eia-resa-recap");
  var elReserver = document.getElementById("eia-resa-reserver");
  var elFormulaire = document.getElementById("eia-resa-formulaire");
  var elConfirmation = document.getElementById("eia-resa-confirmation");
  var elConfirmTexte = document.getElementById("eia-resa-confirm-texte");

  var elOptions = document.getElementById("eia-resa-options");
  var elQuantite = document.getElementById("eia-resa-quantite");
  var elQte = document.getElementById("eia-qte");
  var elPayer = document.getElementById("eia-resa-payer");

  elNom.textContent = nom;

  function total() {
    return options.length ? options[optionChoisie].prix * quantite : 0;
  }

  function texteChoix() {
    var o = options.length && options[optionChoisie].nom ? " · " + options[optionChoisie].nom : "";
    var q = quantite > 1 ? " × " + quantite : "";
    return nom + o + q;
  }

  function majPrix() {
    if (avecCheque) {
      elPrix.textContent = "Réglé avec votre chèque cadeau";
    } else {
      elPrix.textContent = options.length ? total() + " €" : "";
    }
    elQte.textContent = quantite;
  }

  function afficherOptions() {
    elOptions.innerHTML = "";
    if (options.length < 2) {
      return;
    }
    options.forEach(function (o, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "eia-resa-option" + (i === optionChoisie ? " eia-choisi" : "");
      b.innerHTML = "<span></span><strong></strong>";
      b.firstChild.textContent = o.nom;
      b.lastChild.textContent = o.prix + " €";
      b.addEventListener("click", function () {
        optionChoisie = i;
        afficherOptions();
        majPrix();
        majRecap();
      });
      elOptions.appendChild(b);
    });
  }

  document.getElementById("eia-qte-moins").addEventListener("click", function () {
    if (quantite > 1) {
      quantite--;
      majPrix();
      majRecap();
    }
  });

  document.getElementById("eia-qte-plus").addEventListener("click", function () {
    if (quantite < 20) {
      quantite++;
      majPrix();
      majRecap();
    }
  });

  if (avecCheque) {
    elQuantite.hidden = true;
    if (elPayer) {
      elPayer.textContent = "Valider avec mon chèque";
    }
  }
  document.title = "Réserver : " + nom + " - Circuit EIA Pont-l'Évêque";

  function texteDate(d) {
    return jours[d.getDay()] + " " + d.getDate() + " " + mois[d.getMonth()] + " " + d.getFullYear();
  }

  function majRecap() {
    if (fixe) {
      elRecap.textContent = texteChoix() + " · " + fixe + (avecCheque || !options.length ? "" : " · " + total() + " €");
      elReserver.disabled = false;
    } else if (jourChoisi && heureChoisie) {
      elRecap.textContent = texteChoix() + " · " + texteDate(jourChoisi) + " à " + heureChoisie + (avecCheque || !options.length ? "" : " · " + total() + " €");
      elReserver.disabled = false;
    } else if (jourChoisi) {
      elRecap.textContent = "Choisissez un horaire pour le " + texteDate(jourChoisi) + ".";
      elReserver.disabled = true;
    } else {
      elRecap.textContent = "Choisissez une date dans le calendrier.";
      elReserver.disabled = true;
    }
  }

  function afficherCreneaux() {
    elCreneaux.innerHTML = "";
    if (!jourChoisi) {
      elCreneauxTitre.textContent = "Horaires disponibles";
      return;
    }
    elCreneauxTitre.textContent = "Horaires du " + texteDate(jourChoisi);
    creneaux.forEach(function (h) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "eia-creneau" + (h === heureChoisie ? " eia-choisi" : "");
      b.textContent = h;
      b.addEventListener("click", function () {
        heureChoisie = h;
        afficherCreneaux();
        majRecap();
      });
      elCreneaux.appendChild(b);
    });
  }

  function afficherMois() {
    elMois.textContent = mois[vue.getMonth()] + " " + vue.getFullYear();
    elJours.innerHTML = "";
    var decalage = (vue.getDay() + 6) % 7;
    for (var i = 0; i < decalage; i++) {
      var vide = document.createElement("span");
      vide.className = "eia-cal-vide";
      elJours.appendChild(vide);
    }
    var nb = new Date(vue.getFullYear(), vue.getMonth() + 1, 0).getDate();
    for (var j = 1; j <= nb; j++) {
      (function (n) {
        var d = new Date(vue.getFullYear(), vue.getMonth(), n);
        var b = document.createElement("button");
        b.type = "button";
        b.className = "eia-cal-jour";
        b.textContent = n;
        if (d < aujourdhui) {
          b.disabled = true;
        }
        if (jourChoisi && d.getTime() === jourChoisi.getTime()) {
          b.className += " eia-choisi";
        }
        b.addEventListener("click", function () {
          jourChoisi = d;
          heureChoisie = null;
          afficherMois();
          afficherCreneaux();
          majRecap();
        });
        elJours.appendChild(b);
      })(j);
    }
  }

  document.getElementById("eia-cal-prec").addEventListener("click", function () {
    var prec = new Date(vue.getFullYear(), vue.getMonth() - 1, 1);
    if (prec >= new Date(aujourdhui.getFullYear(), aujourdhui.getMonth(), 1)) {
      vue = prec;
      afficherMois();
    }
  });

  document.getElementById("eia-cal-suiv").addEventListener("click", function () {
    vue = new Date(vue.getFullYear(), vue.getMonth() + 1, 1);
    afficherMois();
  });

  elReserver.addEventListener("click", function () {
    elConfirmTexte.textContent = fixe ? texteChoix() + ", le " + fixe + (avecCheque || !options.length ? "." : ". Total : " + total() + " €.") : texteChoix() + ", le " + texteDate(jourChoisi) + " à " + heureChoisie + (avecCheque || !options.length ? "." : ". Total : " + total() + " €.");
    elFormulaire.hidden = true;
    elConfirmation.hidden = false;
    elConfirmation.scrollIntoView({ behavior: "smooth", block: "center" });
  });

  document.getElementById("eia-resa-modifier").addEventListener("click", function () {
    elConfirmation.hidden = true;
    elFormulaire.hidden = false;
  });

  if (fixe) {
    document.querySelector(".eia-resa-grille").style.display = "none";
    elReserver.textContent = "Inscrire mon équipe";
  }
  afficherOptions();
  majPrix();
  afficherMois();
  afficherCreneaux();
  majRecap();
})();
