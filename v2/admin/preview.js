/* ==========================================================================
   Painprenelle — aperçus de l'administration (Sveltia CMS)
   --------------------------------------------------------------------------
   Chaque page de l'administration montre à droite un aperçu qui reprend la
   feuille de style du site. Le rendu final est fait par Jekyll
   (v2/index.html, v2/presentation.html) : garder les deux cohérents.
   `html` (HTM), `CMS`, `marked` et `DOMPurify` sont fournis par Sveltia CMS.
   ========================================================================== */

(() => {
  "use strict";

  /* ---------- Styles ---------- */

  CMS.registerPreviewStyle("/v2/fonts/fonts.css");
  CMS.registerPreviewStyle("/v2/style.css");
  CMS.registerPreviewStyle(
    `
    .reveal { opacity: 1 !important; transform: none !important; }
    .stat .bar i { width: var(--v) !important; }
    .toc { display: none; }
    .chapters { grid-template-columns: 1fr !important; }
    .announce[hidden] { display: none; }
    .apercu-alertes { margin: 0; padding: 16px 20px; background: #fff4e5; border-bottom: 3px solid #e0a040; font: 500 0.95rem/1.45 Figtree, sans-serif; color: #5a3a10; }
    .apercu-alertes ul { margin: 6px 0 0; padding-left: 1.2em; }
    .apercu-ok { margin: 0; padding: 10px 20px; background: #eaf3e6; color: #2f5130; font: 500 0.9rem Figtree, sans-serif; }
    .apercu-masque { opacity: 0.45; position: relative; }
    .apercu-masque::after { content: "Masqué sur le site"; position: absolute; top: 12px; right: 12px; background: #333; color: #fff; padding: 4px 10px; border-radius: 99px; font: 600 0.75rem Figtree, sans-serif; }
    .apercu-icone { display: contents; }
    `,
    { raw: true },
  );

  /* ---------- Outils ---------- */

  const JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : "");

  const donnees = (entry) => {
    const d = entry.get("data");
    return d && d.toJS ? d.toJS() : {};
  };
  const image = (getAsset, chemin) => {
    if (!chemin) return "";
    try {
      const a = getAsset(chemin);
      if (a) return a.url || String(a) || chemin;
    } catch (e) { /* chemin externe */ }
    return chemin;
  };
  const md = (s) => {
    const src = String(s || "");
    if (window.marked && window.DOMPurify) return DOMPurify.sanitize(marked.parse(src));
    return src.split(/\n{2,}/).map((p) => `<p>${p.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c])}</p>`).join("");
  };
  const mdInline = (s) => md(s).replace(/^\s*<p>/, "").replace(/<\/p>\s*$/, "");
  const prix = (n) => {
    const c = Math.round(Number(n || 0) * 100);
    const r = c % 100;
    return `${Math.floor(c / 100)}${r ? "," + String(r).padStart(2, "0") : ""} €`;
  };
  const heureOk = (t) => /^\d{1,2}h(\d{2})?$/.test(String(t || "").trim());
  const jour = (s) => {
    if (!s) return null;
    const [y, m, d] = String(s).slice(0, 10).split("-").map(Number);
    return y ? new Date(y, m - 1, d) : null;
  };
  const dateLongue = (d) => `${JOURS[d.getDay()]} ${d.getDate()} ${MOIS[d.getMonth()]} ${d.getFullYear()}`;

  const ICONES = {
    epi: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 36V12"/><path d="M20 14c-4-1-6-4-6-8 4 1 6 4 6 8zM20 14c4-1 6-4 6-8-4 1-6 4-6 8zM20 22c-4-1-6-4-6-8 4 1 6 4 6 8zM20 22c4-1 6-4 6-8-4 1-6 4-6 8zM20 30c-4-1-6-4-6-8 4 1 6 4 6 8zM20 30c4-1 6-4 6-8-4 1-6 4-6 8z"/></svg>',
    meule: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="20" cy="15" rx="14" ry="5"/><path d="M6 15v5c0 2.8 6.3 5 14 5s14-2.2 14-5v-5"/><ellipse cx="20" cy="15" rx="3" ry="1"/><path d="M6 25v5c0 2.8 6.3 5 14 5s14-2.2 14-5v-5"/></svg>',
    levain: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 14h18v16a4 4 0 0 1-4 4H15a4 4 0 0 1-4-4z"/><path d="M9 14h22"/><circle cx="17" cy="22" r="1.5"/><circle cx="23" cy="26" r="1.2"/><circle cx="21" cy="19" r="1"/><path d="M16 9c0-2 2-2 2-4M22 9c0-2 2-2 2-4"/></svg>',
    feu: '<svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 35c-6 0-10-4-10-10 0-6 6-9 6-16 4 3 5 6 5 9 1-2 3-3 3-6 4 4 6 8 6 13 0 6-4 10-10 10z"/><path d="M20 35c-3 0-4-2-4-5 0-3 4-5 4-8 2 2 4 5 4 8s-1 5-4 5z"/></svg>',
    horloge: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>',
    lieu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></svg>',
    velo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="17" r="3"/><circle cx="18" cy="17" r="3"/><path d="M6 17l4-8h5l3 8M9 9h-2M14 9l-2-3h-2"/></svg>',
    sac: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7h18M6 7v12h12V7M9 7V5h6v2"/></svg>',
  };
  const Icone = ({ nom }) => html`<span className="apercu-icone" dangerouslySetInnerHTML=${{ __html: ICONES[nom] || ICONES.horloge }}></span>`;

  const Alertes = ({ liste, ok }) =>
    liste.length
      ? html`<div className="apercu-alertes"><strong>À vérifier avant d'enregistrer :</strong><ul>${liste.map((a, i) => html`<li key=${i}>${a}</li>`)}</ul></div>`
      : ok
        ? html`<p className="apercu-ok">${ok}</p>`
        : null;

  /* ---------- Congés & horaires ---------- */

  const Reglages = ({ entry }) => {
    const r = donnees(entry);
    const c = r.conges || {};
    const v = r.vendredi || {};
    const at = r.samedi_atelier || {};
    const ma = r.samedi_marche || {};
    const alertes = [];
    const auj = new Date(); auj.setHours(0, 0, 0, 0);
    const du = jour(c.du), au = jour(c.au);
    let bandeau = false, ok = "";

    if (c.actif) {
      if (!du || !au) alertes.push("Congés activés mais il manque la date « Du » ou « Au » : le bandeau ne s'affichera pas.");
      else if (au < du) alertes.push(`La date de fin (${dateLongue(au)}) est avant la date de début (${dateLongue(du)}).`);
      else if (au < auj) alertes.push(`Ces congés sont terminés (fin le ${dateLongue(au)}) : le bandeau ne s'affiche plus.`);
      else {
        bandeau = true;
        ok = du <= auj
          ? `Congés en cours : le site affiche « En congé jusqu'au ${dateLongue(au)} ».`
          : `Bandeau visible dès l'enregistrement. Fermeture du ${dateLongue(du)} au ${dateLongue(au)}.`;
      }
      if (!String(c.message || "").trim()) alertes.push("Le message du bandeau est vide.");
    } else {
      ok = "Pas de congés affichés.";
    }
    [["Vendredi", v], ["Samedi atelier", at], ["Samedi marché", ma]].forEach(([nom, x]) => {
      if (!heureOk(x.debut) || !heureOk(x.fin)) alertes.push(`${nom} : écrire les heures comme 16h ou 8h30.`);
    });
    const dm = Number(ma.debut_mois) || 4, fm = Number(ma.fin_mois) || 10;
    const hDeb = MOIS[fm % 12], hFin = MOIS[(dm + 10) % 12];

    return html`
      <div>
        <${Alertes} liste=${alertes} ok=${ok} />
        <div className="announce" role="status" hidden=${!bandeau}><strong>Congés —</strong> ${c.message}</div>
        <section className="section section--tint" id="horaires">
          <div className="wrap">
            <div className="section-head">
              <div><span className="eyebrow">Quand & où</span><h2>Horaires & retrait</h2></div>
            </div>
            <div className="schedule">
              <article className="day">
                <h3>Vendredi</h3>
                <div className="slot">
                  <span className="time">${v.debut} – ${v.fin}</span>
                  <span className="what"><small>Atelier & dépôts</small>${v.texte}
                    ${(v.depots || []).length ? html`<span className="depots">${v.depots.map((d, i) => html`<span key=${i}>${d}</span>`)}</span>` : null}
                  </span>
                </div>
              </article>
              <article className="day">
                <h3>Samedi</h3>
                <div className="slot">
                  <span className="time">${at.debut} – ${at.fin}</span>
                  <span className="what"><small>${cap(hDeb)} → ${hFin}</small>${at.texte}</span>
                </div>
                <div className="slot">
                  <span className="time">${ma.debut} – ${ma.fin}</span>
                  <span className="what"><small>${cap(MOIS[dm - 1])} → ${MOIS[fm - 1]}</small>${ma.texte}</span>
                </div>
              </article>
            </div>
          </div>
        </section>
        <footer className="site-footer">
          <div className="wrap">
            <div className="footer-grid">
              <div><h4>Contact</h4><ul><li>${r.email}</li><li>@${r.instagram}</li></ul></div>
              <div><h4>Adresse</h4><address>${(r.adresse || {}).rue}<br />${(r.adresse || {}).localite}<br />Belgique</address></div>
              <div><h4>Horaires</h4><ul><li>Vendredi · ${v.debut}–${v.fin}</li><li>Samedi · matin</li></ul></div>
            </div>
          </div>
        </footer>
      </div>
    `;
  };

  /* ---------- Nos pains ---------- */

  const CADRAGE = { haut: "50% 25%", bas: "50% 70%" };

  const Pain = ({ p, getAsset }) => html`
    <article className=${"bread" + (p.masquer ? " apercu-masque" : "")}>
      <figure>
        <img src=${image(getAsset, p.photo)} alt=${p.photo_description || p.nom || ""} style=${CADRAGE[p.photo_cadrage] ? { objectPosition: CADRAGE[p.photo_cadrage] } : undefined} />
        ${p.etiquette ? html`<span className=${"tag" + (p.etiquette_couleur === "ble" ? " tag--wheat" : "")}>${p.etiquette}</span>` : null}
      </figure>
      <div className="bread-body">
        <h3>${p.nom}${p.precision ? html` <small>${p.precision}</small>` : null}</h3>
        <p className="ingredients">${p.ingredients}</p>
        <div className="sizes">
          ${(p.formats || []).map((f, i) => html`<div key=${i} className="size"><span className="label">${f.libelle}</span><span className="price">${prix(f.prix)}</span></div>`)}
        </div>
      </div>
    </article>
  `;

  const Pains = ({ entry, getAsset }) => {
    const liste = donnees(entry).liste || [];
    const alertes = [];
    liste.forEach((p, i) => {
      const nom = p.nom || `Pain n° ${i + 1}`;
      if (!p.photo) alertes.push(`${nom} : pas de photo.`);
      if (!(p.formats || []).length) alertes.push(`${nom} : aucun format ni prix.`);
      (p.formats || []).forEach((f) => { if (!(Number(f.prix) > 0)) alertes.push(`${nom} (${f.libelle || "?"}) : prix manquant ou à 0.`); });
    });
    const visibles = liste.filter((p) => !p.masquer).length;
    return html`
      <div>
        <${Alertes} liste=${alertes} ok=${`${visibles} pain(s) affiché(s) sur le site${liste.length > visibles ? `, ${liste.length - visibles} masqué(s)` : ""}.`} />
        <section className="section" id="pains">
          <div className="wrap">
            <div className="section-head"><div><span className="eyebrow">La boulangerie</span><h2>Nos pains</h2></div></div>
            <div className="breads">${liste.map((p, i) => html`<${Pain} key=${i} p=${p} getAsset=${getAsset} />`)}</div>
          </div>
        </section>
      </div>
    `;
  };

  /* ---------- Page d'accueil ---------- */

  const Accueil = ({ entry, getAsset }) => {
    const a = donnees(entry);
    const brut = String(a.titre || "").replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]).replace(/\*([^*]+)\*/g, "<em>$1</em>");
    const titre = window.DOMPurify ? DOMPurify.sanitize(brut) : brut;
    return html`
      <div>
        <section className="hero">
          <div className="wrap">
            <div>
              <span className="eyebrow">${a.sur_titre}</span>
              <h1 dangerouslySetInnerHTML=${{ __html: titre }}></h1>
              <p className="lead">${a.intro}</p>
              <div className="hero-actions"><span className="btn">Commander mon pain</span><span className="btn btn--ghost">Voir les pains</span></div>
            </div>
            <div className="hero-media">
              <div className="photo"><img src=${image(getAsset, a.photo)} alt=${a.photo_description || ""} /></div>
              <div className="sticker"></div>
              ${a.note_photo ? html`<div className="note">${a.note_photo}</div>` : null}
            </div>
          </div>
        </section>
        <section className="values">
          <div className="wrap"><ul>
            ${(a.valeurs || []).map((v, i) => html`<li key=${i}><${Icone} nom=${v.icone} /><span>${v.titre}<small>${v.texte}</small></span></li>`)}
          </ul></div>
        </section>
        <section className="section">
          <div className="wrap">
            <div className="section-head"><div><span className="eyebrow">La boulangerie</span><h2>Nos pains</h2></div><p className="muted">${a.pains_intro}</p></div>
            <div className="breads">
              <div className="bread-cta">
                <span className="hand" style=${{ fontSize: "1.6rem" }}>${a.pains_encart_accroche}</span>
                <h3>${a.pains_encart_titre}</h3>
                <p>${a.pains_encart_texte}</p>
              </div>
            </div>
          </div>
        </section>
        <section className="section section--tint">
          <div className="wrap">
            <div className="section-head"><div><span className="eyebrow">Quand & où</span><h2>Infos pratiques</h2></div></div>
            <ul className="info-list">
              ${(a.infos_pratiques || []).map((i, k) => html`<li key=${k}><${Icone} nom=${i.icone} /><p dangerouslySetInnerHTML=${{ __html: mdInline(i.texte) }}></p></li>`)}
            </ul>
          </div>
        </section>
        <section className="section section--green">
          <div className="wrap story">
            <div className="story-photos">
              <img src=${image(getAsset, a.histoire_photo_1)} alt=${a.histoire_photo_1_description || ""} />
              <img src=${image(getAsset, a.histoire_photo_2)} alt=${a.histoire_photo_2_description || ""} />
            </div>
            <div>
              <span className="eyebrow">Qui est Painprenelle ?</span>
              <blockquote>${a.citation}<cite>${a.citation_auteur}</cite></blockquote>
              <p className="lead">${a.histoire_resume}</p>
            </div>
          </div>
        </section>
        <section className="section">
          <div className="wrap order">
            <div className="order-intro"><span className="eyebrow">Commander</span><h2>Pour passer commande</h2><p className="lead">${a.commande_intro}</p></div>
          </div>
        </section>
      </div>
    `;
  };

  /* ---------- Notre histoire ---------- */

  const NUMS = ["un.", "deux.", "trois.", "quatre.", "cinq.", "six.", "sept.", "huit.", "neuf.", "dix.", "onze.", "douze."];

  const Bloc = ({ b, premier, getAsset }) => {
    switch (b.type) {
      case "texte": {
        const prose = html`<div className=${"prose" + (premier ? "" : " no-drop")} dangerouslySetInnerHTML=${{ __html: md(b.texte) }}></div>`;
        return b.portrait
          ? html`<div className="split">${prose}<figure className="portrait"><img src=${image(getAsset, b.portrait)} alt=${b.portrait_description || ""} /></figure></div>`
          : prose;
      }
      case "chiffres":
        return html`<div className="stats">${(b.chiffres || []).map((s, i) => html`<div key=${i} className="stat"><b>${s.valeur}%</b><span>${s.texte}</span><div className="bar"><i style=${{ "--v": `${Number(s.valeur) || 0}%` }}></i></div></div>`)}</div>`;
      case "citation":
        return html`<blockquote className="quote"><div dangerouslySetInnerHTML=${{ __html: md(b.texte) }}></div>${b.auteur ? html`<footer>— ${b.auteur}${b.ouvrage ? html`, <cite>${b.ouvrage}</cite>` : null}</footer>` : null}</blockquote>`;
      case "comparaison":
        return html`<div className="compare">
          <div className="good"><h4>${b.gauche_titre}</h4><ul>${(b.gauche_points || []).map((p, i) => html`<li key=${i}>${p}</li>`)}</ul>${b.gauche_chiffre ? html`<span className="big">${b.gauche_chiffre}</span>` : null}</div>
          <div className="bad"><h4>${b.droite_titre}</h4><ul>${(b.droite_points || []).map((p, i) => html`<li key=${i}>${p}</li>`)}</ul>${b.droite_chiffre ? html`<span className="big">${b.droite_chiffre}</span>` : null}</div>
        </div>`;
      case "intertitre":
        return html`<h3 style=${{ marginTop: "40px" }}>${b.texte}</h3>`;
      case "cartes":
        return html`<div className="benefits">${(b.cartes || []).map((c, i) => html`<div key=${i} className="benefit"><h4>${c.titre}</h4><p>${c.texte}</p></div>`)}</div>`;
      case "manuscrit":
        return html`<p className="hand" style=${{ fontSize: "2rem", marginTop: "-8px" }}>${b.texte}</p>`;
      case "video":
        return html`<figure className="figure-wide video"><div className="video-play"><img src=${image(getAsset, b.image)} alt="" /><span className="play"></span></div><figcaption>${b.legende ? `${b.legende} · ` : ""}Vidéo YouTube, chargée seulement si vous cliquez.</figcaption></figure>`;
      case "photo":
        return html`<figure className="figure-wide"><img src=${image(getAsset, b.photo)} alt=${b.photo_description || ""} />${b.legende ? html`<figcaption>${b.legende}</figcaption>` : null}</figure>`;
      default:
        return null;
    }
  };

  const Histoire = ({ entry, getAsset }) => {
    const h = donnees(entry);
    const chapitres = h.chapitres || [];
    const ancres = chapitres.map((c) => c.ancre).filter(Boolean);
    const alertes = [];
    if (new Set(ancres).size !== ancres.length) alertes.push("Deux chapitres ont la même ancre : le sommaire ne saura pas où aller.");
    chapitres.forEach((c, i) => { if (!(c.blocs || []).length) alertes.push(`Le chapitre « ${c.titre || i + 1} » est vide.`); });
    return html`
      <div>
        <${Alertes} liste=${alertes} />
        <section className="page-hero">
          <img src=${image(getAsset, h.photo)} alt=${h.photo_description || ""} />
          <div className="wrap"><span className="eyebrow">${h.sur_titre}</span><h1>${h.titre}</h1><p className="lead">${h.intro}</p></div>
        </section>
        <section className="section">
          <div className="wrap chapters">
            <div>
              ${chapitres.map((c, i) => html`
                <article key=${i} className="chapter">
                  <span className="num">${NUMS[i] || `${i + 1}.`}</span>
                  <h2>${c.titre}</h2>
                  ${(c.blocs || []).map((b, j) => html`<${Bloc} key=${j} b=${b} premier=${j === 0} getAsset=${getAsset} />`)}
                </article>
              `)}
            </div>
          </div>
        </section>
        <section className="section section--green cta-band">
          <div className="wrap"><span className="eyebrow">${h.appel_sur_titre}</span><h2>${h.appel_titre}</h2><p className="lead">${h.appel_texte}</p></div>
        </section>
      </div>
    `;
  };

  CMS.registerPreviewTemplate("reglages", Reglages);
  CMS.registerPreviewTemplate("pains", Pains);
  CMS.registerPreviewTemplate("accueil", Accueil);
  CMS.registerPreviewTemplate("histoire", Histoire);

  /* ---------- Confidentialité ---------- */

  const Confidentialite = ({ entry }) => {
    const c = donnees(entry);
    return html`
      <section className="section legal">
        <div className="wrap">
          <h1>${c.titre}</h1>
          <div className="prose no-drop" dangerouslySetInnerHTML=${{ __html: md(c.texte) }}></div>
        </div>
      </section>
    `;
  };
  CMS.registerPreviewTemplate("confidentialite", Confidentialite);
})();
