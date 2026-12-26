// Règles du 301 / 501 : même logique que Flechettes/Moteur.swift (garder les deux pareils).
// Flèche : {s: secteur (0 manqué, 1-20, 25), m: 1 simple, 2 double, 3 triple}
// Événements : {t:"f", s, m} flèche ; {t:"t", p: points, n: flèches si fini, sinon null} total ; {t:"s"} manche suivante.
(function (racine) {
  "use strict";
  const F = (s, m) => ({ s, m });
  const valeur = f => f.s * f.m;
  const estDouble = f => f.s > 0 && f.m === 2;
  const court = f => f.s === 0 ? "–" : f.s === 25 ? (f.m === 2 ? "Bull" : "25") : ["", "", "D", "T"][f.m] + f.s;

  function calculer(partie) {
    const r = partie.reglages, nb = partie.joueurs.length;
    const e = {
      fiches: partie.joueurs.map(() => ({
        reste: r.depart, ouvert: !r.entreeDouble, manches: 0, points: 0, nb: 0,
        meilleur: 0, nb100: 0, nb180: 0, fin: 0
      })),
      actif: partie.premier, premier: partie.premier, enCours: [],
      resteDebut: r.depart, ouvertDebut: !r.entreeDouble,
      manche: 1, gagnantManche: null, gagnantPartie: null, dernierJoueur: null, dernierTour: null
    };
    const commencer = j => {
      e.actif = j; e.enCours = [];
      e.resteDebut = e.fiches[j].reste; e.ouvertDebut = e.fiches[j].ouvert;
    };
    const finir = (brule, nbFleches, gagne) => {
      const j = e.actif, f = e.fiches[j];
      if (brule) { f.reste = e.resteDebut; f.ouvert = e.ouvertDebut; }
      const points = e.resteDebut - f.reste;
      f.points += points; f.nb += nbFleches;
      f.meilleur = Math.max(f.meilleur, points);
      if (points === 180) f.nb180++;
      if (points >= 100) f.nb100++;
      e.dernierJoueur = j; e.dernierTour = { points, brule };
      if (gagne) {
        f.fin = Math.max(f.fin, points); f.manches++;
        e.gagnantManche = j; e.enCours = []; e.resteDebut = 0;
        if (f.manches >= r.manches) e.gagnantPartie = j;
      } else commencer((j + 1) % nb);
    };
    for (const ev of partie.evenements) {
      if (ev.t === "s") {
        if (e.gagnantManche === null || e.gagnantPartie !== null) continue;
        for (const f of e.fiches) { f.reste = r.depart; f.ouvert = !r.entreeDouble; }
        e.premier = (e.premier + 1) % nb; e.manche++;
        e.gagnantManche = e.dernierTour = e.dernierJoueur = null;
        commencer(e.premier);
        continue;
      }
      if (e.gagnantManche !== null) continue;
      const f = e.fiches[e.actif];
      if (ev.t === "f") {
        e.enCours.push(F(ev.s, ev.m));
        if (!f.ouvert && estDouble(ev)) f.ouvert = true;
        if (f.ouvert) f.reste -= valeur(ev);
        if (f.reste === 0 && (!r.sortieDouble || estDouble(ev))) finir(false, e.enCours.length, true);
        else if (f.reste <= 0 || (r.sortieDouble && f.reste === 1)) finir(true, 3, false);
        else if (e.enCours.length === 3) finir(false, 3, false);
      } else {
        e.enCours = [];
        if (ev.p > 0) f.ouvert = true;
        f.reste = e.resteDebut - ev.p;
        if (f.reste === 0 && ev.n) finir(false, ev.n, true);
        else finir(f.reste <= 0 || (r.sortieDouble && f.reste === 1), 3, false);
      }
    }
    e.pointsEnCours = e.resteDebut - e.fiches[e.actif].reste;
    e.flechesRestantes = 3 - e.enCours.length;
    return e;
  }

  const suite = Array.from({ length: 20 }, (_, i) => 20 - i);
  const simples = suite.map(s => F(s, 1)).concat(F(25, 1));
  const triples = suite.map(s => F(s, 3));
  const bull = F(25, 2);
  const doubles = [20, 16, 8, 12, 18, 10, 4, 14, 6, 2, 19, 17, 15, 13, 11, 9, 7, 5, 3, 1].map(s => F(s, 2)).concat(bull);
  const toutes = simples.concat(triples, doubles);

  const totaux = new Set();
  {
    const v = [...new Set(toutes.map(valeur).concat(0))];
    for (const a of v) for (const b of v) for (const c of v) totaux.add(a + b + c);
  }

  function chemin(reste, n, dbl) {
    const finales = dbl ? doubles : toutes;
    if (n === 1) { const f = finales.find(x => valeur(x) === reste); return f ? [f] : null; }
    if (n === 2) {
      for (const groupe of [simples, triples, [bull]])
        for (const fin of finales) {
          const a = groupe.find(x => valeur(x) + valeur(fin) === reste);
          if (a) return [a, fin];
        }
      return null;
    }
    for (const a of triples.concat(simples, bull)) {
      if (valeur(a) >= reste) continue;
      const s = chemin(reste - valeur(a), n - 1, dbl);
      if (s) return [a].concat(s);
    }
    return null;
  }
  /** Chemin conseillé pour finir avec au plus n flèches, ou null. */
  function conseil(reste, n, dbl) {
    if (reste <= 0 || reste > 180) return null;
    for (let i = 1; i <= n; i++) { const c = chemin(reste, i, dbl); if (c) return c; }
    return null;
  }

  const M = { F, valeur, estDouble, court, calculer, conseil, totaux };
  if (typeof module !== "undefined" && module.exports) module.exports = M; else racine.Moteur = M;
})(this);
