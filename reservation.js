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
  var bas = nom.toLowerCase();
  var activite = "gt";
  if (/bapt[êe]me|exige/.test(bas) && !/karting/.test(bas)) activite = "bapteme";
  else if (/caterham|lotus elise$|lotus elise\b(?!.*250)/.test(bas)) activite = "radio";
  else if (/junior/.test(bas) && /kart/.test(bas)) activite = "kart-enfant";
  else if (/laser/.test(bas) && !/karting/.test(bas)) activite = "laser";
  else if (/quad|buggy|randonn/.test(bas) && !/karting/.test(bas)) activite = "quad";
  else if (/kart|grand prix/.test(bas)) activite = "kart-adulte";
  var REGLES = {
    "gt": { pas: 20, texte: "Important : présentez-vous 30 min avant l'horaire de votre session." },
    "bapteme": { pas: 10, max: 2, texte: "Important : présentez-vous 15 min avant l'horaire de votre baptême." },
    "radio": { pas: 20, max: 5, texte: "Important : présentez-vous 30 min avant l'horaire de votre session." },
    "kart-adulte": { pas: 30, max: 20, texte: "Important : présentez-vous 30 min avant le début de votre session. Pour un groupe de plus de 20 pilotes, appelez le 02 31 64 39 01." },
    "kart-enfant": { max: 10, texte: "Important : présentez-vous 30 min avant le début de votre session. Pour un groupe de plus de 10 enfants, appelez le 02 31 64 39 01." },
    "quad": { pas: 30, max: 12, texte: "Important : présentez-vous 30 min avant le départ de votre balade." },
    "laser": { pas: 30, max: 10, min: 5, texte: "5 participants minimum. Pour un groupe de plus de 10 participants, appelez le 02 31 64 39 01. Présentez-vous 30 min avant l'horaire." }
  };
  var regle = REGLES[activite];
  var STOCK_QUAD = { adulte: 12, junior: 4, buggy: 3 };
  var typeQuad = /buggy/.test(bas) ? "buggy" : (/junior/.test(bas) ? "junior" : "adulte");
  var groupeEnfants = typeQuad !== "adulte";

  function hm(m) {
    var h = Math.floor(m / 60), mn = m % 60;
    return (h < 10 ? "0" : "") + h + "h" + (mn < 10 ? "0" : "") + mn;
  }

  function hasard(d, m, sel) {
    var x = Math.sin(d.getFullYear() * 400 + d.getMonth() * 31 + d.getDate() + m * 7.13 + sel) * 10000;
    return x - Math.floor(x);
  }

  function nbCreneaux() {
    var o = options.length ? options[optionChoisie].nom : "";
    if (activite === "gt" || activite === "radio") return /2\s*[×x]/.test(o) ? 2 : 1;
    if (activite === "kart-adulte") return /3\s*[×x]/.test(o) ? 2 : 1;
    if (activite === "laser") return /2\s*[×x]/.test(o) ? 2 : 1;
    return 1;
  }

  function capacite(d) {
    if (activite === "gt") return d.getDay() >= 1 && d.getDay() <= 3 ? 1 : 2;
    return regle.max;
  }

  function plages() {
    var l = [];
    [[600, 750], [840, 1080]].forEach(function (p) {
      for (var m = p[0]; m < p[1]; m += regle.pas) l.push(m);
    });
    return l;
  }

  function occupes(d, m, cap) {
    if (activite === "kart-adulte" || activite === "quad" || activite === "laser") return Math.floor(hasard(d, m, 2) * (cap - 2));
    return Math.floor(Math.pow(hasard(d, m, 2), 4) * (cap + 1));
  }

  function creneauxDuJour(d) {
    var liste = [];
    if (activite === "kart-enfant") {
      var we = d.getDay() === 0 || d.getDay() === 6;
      var double = /2\s*[×x]/.test(options.length ? options[optionChoisie].nom : "");
      [705, we ? 985 : 990].forEach(function (m, i) {
        var pris = Math.floor(hasard(d, m, 1) * 9);
        var c = { m: m, libre: regle.max - pris, total: regle.max };
        if (double && we && i === 1) c.cache = true;
        liste.push(c);
      });
      return liste;
    }
    var cap = capacite(d);
    var n = nbCreneaux();
    var ms = plages();
    ms.forEach(function (m, i) {
      var c = { m: m, total: cap };
      var pris = occupes(d, m, cap);
      c.libre = cap - pris;
      if (activite === "gt" && hasard(d, m, 3) < 0.08) c.raison = "Ce modèle est déjà réservé";
      if (activite === "quad") {
        var g = hasard(d, m, 4);
        if (pris > 0 && ((g < 0.5) !== groupeEnfants)) c.raison = groupeEnfants ? "Balade adultes déjà prévue" : "Balade avec enfants déjà prévue";
        c.libre = Math.min(c.libre, STOCK_QUAD[typeQuad]);
      }
      if (n > 1) {
        var suivant = ms[i + 1];
        if (suivant === undefined || suivant !== m + regle.pas) c.cache = true;
        var debut = m < 780 ? 600 : 840;
        if ((m - debut) % (regle.pas * n) !== 0) c.cache = true;
        else c.libre = Math.min(c.libre, cap - occupes(d, suivant, cap));
      }
      liste.push(c);
    });
    return liste;
  }

  function finCreneau(m) {
    var duree = activite === "kart-enfant" ? 30 : regle.pas * nbCreneaux();
    return hm(m + duree);
  }

  var minimum = regle.min || 1;
  var maximum = activite === "quad" ? STOCK_QUAD[typeQuad] : (regle.max || capacite(new Date()));
  if (activite === "gt") maximum = 2;
  quantite = Math.max(quantite, minimum);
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
    if (typeof afficherCreneaux === "function" && jourChoisi && !fixe) {
      heureChoisie = null;
      afficherCreneaux();
    }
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
    if (quantite > minimum) {
      quantite--;
      majPrix();
      majRecap();
    }
  });

  document.getElementById("eia-qte-plus").addEventListener("click", function () {
    if (quantite < maximum) {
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

  function plageChoisie() {
    var p = heureChoisie.split("h");
    return "de " + heureChoisie + " à " + finCreneau(Number(p[0]) * 60 + Number(p[1]));
  }

  function majRecap() {
    if (fixe) {
      elRecap.textContent = texteChoix() + " · " + fixe + (avecCheque || !options.length ? "" : " · " + total() + " €");
      elReserver.disabled = false;
    } else if (jourChoisi && heureChoisie) {
      elRecap.textContent = texteChoix() + " · " + texteDate(jourChoisi) + " " + plageChoisie() + (avecCheque || !options.length ? "" : " · " + total() + " €");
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
    var groupes = {};
    creneauxDuJour(jourChoisi).forEach(function (cr) {
      if (cr.cache) return;
      var moment = cr.m < 780 ? "Matin" : "Après-midi";
      if (!groupes[moment]) {
        var titre = document.createElement("p");
        titre.className = "eia-creneaux-groupe";
        titre.textContent = moment;
        var grille = document.createElement("div");
        grille.className = "eia-creneaux";
        elCreneaux.appendChild(titre);
        elCreneaux.appendChild(grille);
        groupes[moment] = grille;
      }
      var h = hm(cr.m);
      var b = document.createElement("button");
      b.type = "button";
      var ok = !cr.raison && cr.libre >= quantite;
      b.className = "eia-creneau" + (h === heureChoisie ? " eia-choisi" : "") + (ok && cr.libre <= 3 ? " eia-peu" : "");
      b.disabled = !ok;
      var info = !ok ? "Complet" : (cr.libre <= 3 ? (cr.libre > 1 ? "Plus que " + cr.libre : "Dernière place") : "Disponible");
      b.textContent = h;
      if (!ok) b.title = "Complet";
      b.addEventListener("click", function () {
        heureChoisie = h;
        afficherCreneaux();
        majRecap();
      });
      groupes[moment].appendChild(b);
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
    elConfirmTexte.textContent = fixe ? texteChoix() + ", le " + fixe + (avecCheque || !options.length ? "." : ". Total : " + total() + " €.") : texteChoix() + ", le " + texteDate(jourChoisi) + " " + plageChoisie() + (avecCheque || !options.length ? "." : ". Total : " + total() + " €.");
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
  var elRegle = document.getElementById("eia-resa-regle");
  if (elRegle) elRegle.textContent = fixe ? "Important : présentez-vous à 9h00 pour l'accueil des pilotes." : regle.texte;
  afficherOptions();
  majPrix();
  afficherMois();
  afficherCreneaux();
  majRecap();
})();
