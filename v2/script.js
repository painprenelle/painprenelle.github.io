/* ==========================================================================
   Painprenelle — v2
   --------------------------------------------------------------------------
   Les réglages (congés, horaires, saison du marché, email) ne se modifient
   plus ici : ils viennent de _data/reglages.yml, modifiable depuis
   l'administration du site (/v2/admin/). La page les injecte dans
   window.REGLAGES (voir _includes/v2/footer.html).
   ========================================================================== */

(() => {
  "use strict";

  const REGLAGES = window.REGLAGES || {};
  // « 8h30 » → 8.5
  const heure = (t, defaut) => {
    const m = /^(\d{1,2})h(\d{2})?$/.exec(String(t || "").trim());
    return m ? Number(m[1]) + Number(m[2] || 0) / 60 : defaut;
  };
  const VENDREDI = { debut: heure(REGLAGES.vendredi?.debut, 16), fin: heure(REGLAGES.vendredi?.fin, 20) };
  const ATELIER = { debut: heure(REGLAGES.samediAtelier?.debut, 8.5), fin: heure(REGLAGES.samediAtelier?.fin, 12.5) };
  const MARCHE = {
    debut: heure(REGLAGES.marche?.debut, 9), fin: heure(REGLAGES.marche?.fin, 13),
    debutMois: Number(REGLAGES.marche?.debutMois) || 4, finMois: Number(REGLAGES.marche?.finMois) || 10,
  };

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  const hhmm = (h) => {
    const m = Math.round((h % 1) * 60);
    return Math.floor(h) + "h" + (m ? String(m).padStart(2, "0") : "");
  };
  const dateLongue = (d) => `${JOURS[d.getDay()]} ${d.getDate()} ${MOIS[d.getMonth()]}`;

  /* ---------- Calendrier ---------- */

  const parseJour = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const ferme = REGLAGES.fermeture || null;
  const fermeDu = ferme && parseJour(ferme.du);
  const fermeAu = ferme && new Date(parseJour(ferme.au).getTime() + 86400000 - 1);
  const estEnConge = (d) => !!ferme && d >= fermeDu && d <= fermeAu;
  const estSaisonMarche = (d) => {
    const m = d.getMonth() + 1;
    return MARCHE.debutMois <= MARCHE.finMois
      ? m >= MARCHE.debutMois && m <= MARCHE.finMois
      : m >= MARCHE.debutMois || m <= MARCHE.finMois;
  };

  // Créneau de vente d'un jour donné, ou null.
  function creneau(d) {
    if (d.getDay() === 5) {
      return { debut: VENDREDI.debut, fin: VENDREDI.fin };
    }
    if (d.getDay() === 6) {
      return estSaisonMarche(d)
        ? { debut: MARCHE.debut, fin: MARCHE.fin }
        : { debut: ATELIER.debut, fin: ATELIER.fin };
    }
    return null;
  }

  const aHeure = (d, h) => { const x = new Date(d); x.setHours(Math.floor(h), Math.round((h % 1) * 60), 0, 0); return x; };

  // Les n prochains créneaux (en sautant les congés), à partir de `depuis`.
  function prochainsCreneaux(depuis, n) {
    const out = [];
    const d = new Date(depuis); d.setHours(0, 0, 0, 0);
    for (let i = 0; i < 60 && out.length < n; i++, d.setDate(d.getDate() + 1)) {
      const c = creneau(d);
      if (!c || estEnConge(d) || aHeure(d, c.fin) <= depuis) continue;
      out.push({ ...c, date: new Date(d) });
    }
    return out;
  }

  /* ---------- Bandeau d'annonce ---------- */

  const now = new Date();
  const annonce = $("[data-annonce]");
  if (annonce && ferme && now <= fermeAu) {
    annonce.innerHTML = "<strong>Congés —</strong> ";
    annonce.append(ferme.message || "");
    annonce.hidden = false;
  }

  /* ---------- Statut ouvert / fermé ---------- */

  function majStatut() {
    const t = new Date();
    const el = $$("[data-statut]");
    if (!el.length) return;
    let state, texte;
    const c = creneau(t);
    if (estEnConge(t)) {
      state = "holiday";
      texte = `En congé jusqu'au ${dateLongue(parseJour(ferme.au))}`;
    } else if (c && t >= aHeure(t, c.debut) && t < aHeure(t, c.fin)) {
      state = "open";
      texte = `Ouvert maintenant · jusqu'à ${hhmm(c.fin)}`;
    } else {
      const [p] = prochainsCreneaux(t, 1);
      state = "closed";
      if (p) {
        const demain = new Date(t); demain.setDate(t.getDate() + 1);
        const quand = p.date.toDateString() === t.toDateString() ? "aujourd'hui"
          : p.date.toDateString() === demain.toDateString() ? "demain"
          : JOURS[p.date.getDay()];
        texte = `Fermé · prochaine vente ${quand} à ${hhmm(p.debut)}`;
      } else {
        texte = "Fermé pour le moment";
      }
    }
    el.forEach((s) => { s.dataset.state = state; $(".txt", s).textContent = texte; });
  }
  majStatut();
  setInterval(majStatut, 60000);

  // Carte « aujourd'hui » et saison en cours dans les horaires.
  $$(".day[data-jour]").forEach((day) => {
    if (Number(day.dataset.jour) === now.getDay() && !estEnConge(now)) day.classList.add("is-today");
  });
  const saison = estSaisonMarche(now) ? "ete" : "hiver";
  $$("[data-saison]").forEach((s) => {
    const actuel = s.dataset.saison === saison;
    s.classList.toggle("is-dim", !actuel);
    const badge = $(".season-badge", s);
    if (badge) badge.hidden = !actuel;
  });

  /* ---------- En-tête & navigation ---------- */

  const header = $(".site-header");
  const onScroll = () => header && header.classList.toggle("is-scrolled", window.scrollY > 8);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });

  const toggle = $(".nav-toggle");
  const nav = $(".nav");
  if (toggle && nav) {
    const fermer = () => { nav.classList.remove("is-open"); toggle.setAttribute("aria-expanded", "false"); };
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(open));
    });
    $$("a", nav).forEach((a) => a.addEventListener("click", fermer));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") fermer(); });
  }

  $$("[data-annee]").forEach((el) => { el.textContent = now.getFullYear(); });

  /* ---------- Carte Google Maps, chargée seulement au clic ---------- */

  $$("[data-carte]").forEach((box) => {
    const btn = $("[data-carte-afficher]", box);
    if (!btn) return;
    btn.addEventListener("click", () => {
      const f = document.createElement("iframe");
      f.src = box.dataset.carte;
      f.title = "Painprenelle sur la carte";
      f.referrerPolicy = "no-referrer-when-downgrade";
      box.replaceChildren(f);
    });
  });

  /* ---------- Commande : prépare un email dans la messagerie du client ---------- */

  const commande = $("[data-commande]");
  if (commande) {
    const suite = $("[data-commande-suite]", commande);
    const copier = $("[data-commande-copier]", commande);
    const email = commande.dataset.email || REGLAGES.email || "info@painprenelle.be";
    const preparer = () => {
      const nom = commande.elements.nom.value.trim();
      const tel = commande.elements.telephone.value.trim();
      const texte = commande.elements.commande.value.trim();
      const sujet = `Commande de ${nom}`;
      const corps = `Bonjour,\n\nVoici ma commande :\n${texte}\n\nNom : ${nom}${tel ? `\nTéléphone : ${tel}` : ""}\n\nMerci !`;
      return { sujet, corps };
    };
    commande.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!commande.reportValidity()) return;
      const { sujet, corps } = preparer();
      window.location.href = `mailto:${email}?subject=${encodeURIComponent(sujet)}&body=${encodeURIComponent(corps)}`;
      if (suite) suite.hidden = false;
    });
    if (copier) {
      copier.addEventListener("click", async () => {
        const { sujet, corps } = preparer();
        const tout = `À : ${email}\nObjet : ${sujet}\n\n${corps}`;
        try {
          await navigator.clipboard.writeText(tout);
          copier.textContent = "Commande copiée ✓";
        } catch (err) {
          window.prompt("Copiez ce texte :", tout);
        }
      });
    }
  }

  /* ---------- Vidéo YouTube, chargée seulement au clic ---------- */

  $$("[data-video]").forEach((box) => {
    const btn = $("[data-video-lancer]", box);
    const m = /(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/.exec(box.dataset.video || "");
    if (!btn || !m) return;
    btn.addEventListener("click", () => {
      const f = document.createElement("iframe");
      f.src = `https://www.youtube-nocookie.com/embed/${m[1]}?autoplay=1&rel=0`;
      f.title = btn.getAttribute("aria-label") || "Vidéo";
      f.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
      f.allowFullscreen = true;
      btn.replaceWith(f);
    });
  });

  /* ---------- Apparition au défilement ---------- */

  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    $$(".reveal, .stat").forEach((el) => io.observe(el));
  } else {
    $$(".reveal, .stat").forEach((el) => el.classList.add("is-in"));
  }

  /* ---------- Sommaire actif (page « Notre pain ») ---------- */

  const tocLinks = $$(".toc a[href^='#']");
  if (tocLinks.length && "IntersectionObserver" in window) {
    const map = new Map(tocLinks.map((a) => [a.getAttribute("href").slice(1), a]));
    const spy = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        tocLinks.forEach((a) => a.classList.remove("is-active"));
        const a = map.get(e.target.id);
        if (a) a.classList.add("is-active");
      });
    }, { rootMargin: "-30% 0px -60% 0px" });
    map.forEach((_, id) => { const s = document.getElementById(id); if (s) spy.observe(s); });
  }
})();
