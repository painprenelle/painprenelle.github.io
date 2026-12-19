# Mettre la v2 en ligne (remplacer l'ancien site Mobirise)

Durée : environ 10 minutes. Le site est remplacé en une seule fois, environ 2 minutes après le push.
Retour en arrière possible à tout moment (voir la fin).

Cette procédure a été répétée sur une copie du dépôt le 19/12/2026 : pages, images, administration et redirections fonctionnaient.

## Avant de commencer

- **Ne plus publier depuis Mobirise.** Une publication Mobirise écraserait le nouveau site. À partir de maintenant, on modifie le contenu dans l'administration uniquement.
- **Prévenir Caroline** que l'administration change d'adresse : `/v2/admin/` devient **https://www.painprenelle.be/admin/**. Son jeton reste valable, elle n'a rien à refaire.
- **Vérifier une dernière fois** https://www.painprenelle.be/v2/ (les congés, les prix, les textes).

## Les commandes

Dans Git Bash, à la racine du dépôt. Le bloc s'arrête à la première erreur (`set -e`).

```bash
set -e
git switch master
git pull                                   # récupère les dernières modifs faites dans le CMS

# 0. Sauvegarde de l'ancien site (pour pouvoir revenir en arrière)
git tag ancien-site-mobirise
git push origin ancien-site-mobirise

# 1. Retirer l'ancien site Mobirise (le dossier Logo/ est gardé)
git rm -r -q assets fonts history backup.zip project.mobirise publish-hashes.json \
  index.html index2.html page2.html presentation.html video.html \
  log.htm errors.htm sitemap.htm sitemap.txt sitemap.xml sitemap.xml.gz \
  rss.xml rss.xml.gz screenshot.png

# 2. Déplacer la v2 à la racine
git mv v2/index.html v2/presentation.html v2/confidentialite.html \
  v2/style.css v2/script.js v2/fonts v2/img v2/admin .
git mv v2/REDESIGN.md REDESIGN.md
git mv v2/MISE-EN-LIGNE.md MISE-EN-LIGNE.md

# 3. Les adresses /v2/... deviennent /...
sed -i 's#/v2/#/#g' _data/*.yml admin/config.yml admin/preview.js script.js \
  index.html presentation.html confidentialite.html

# 4. Autoriser Google à indexer les pages (l'administration reste en noindex)
sed -i '/Version de prévisualisation/d; /<meta name="robots" content="noindex">/d' \
  index.html presentation.html confidentialite.html

# 5. Les anciennes adresses renvoient vers l'accueil
for f in index2.html page2.html video.html; do
  printf '<!DOCTYPE html><meta charset="utf-8"><title>Painprenelle</title><meta http-equiv="refresh" content="0; url=/"><link rel="canonical" href="https://www.painprenelle.be/"><a href="/">Painprenelle</a>\n' > "$f"
done

# 6. Nouveau plan du site pour Google
printf '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>https://www.painprenelle.be/</loc></url>\n  <url><loc>https://www.painprenelle.be/presentation.html</loc></url>\n  <url><loc>https://www.painprenelle.be/confidentialite.html</loc></url>\n</urlset>\n' > sitemap.xml
printf 'User-agent: *\nDisallow: /admin/\nSitemap: https://www.painprenelle.be/sitemap.xml\n' > robots.txt

# 7. Contrôle : rien ne doit s'afficher entre les deux lignes
echo "--- restes de /v2/ :"
grep -rn "/v2/" --include=*.yml --include=*.html --include=*.js --include=*.css . \
  | grep -v "_includes/v2/\|include v2/" || true
echo "---"

git add -A
git commit -m "Mise en ligne de la v2 à la place de l'ancien site Mobirise"
git push
```

Le fichier `CNAME` (nom de domaine) et `google5920ccaf3ce4c172.html` (vérification Google Search Console) restent en place : ne pas les supprimer.

## Après le push (2 minutes plus tard)

Ouvrir chaque adresse, en rechargeant avec Ctrl+F5 :

- [ ] https://www.painprenelle.be/ : accueil, photos, prix, statut « Ouvert / Fermé »
- [ ] https://www.painprenelle.be/presentation.html : les 6 chapitres, la vidéo se lance au clic
- [ ] https://www.painprenelle.be/confidentialite.html
- [ ] https://www.painprenelle.be/video.html : renvoie vers l'accueil
- [ ] Le formulaire de commande : « Commander par email » ouvre la messagerie avec la commande remplie ; l'envoyer et vérifier qu'elle arrive dans info@painprenelle.be
- [ ] https://www.painprenelle.be/admin/ : se connecter, modifier un détail, enregistrer, vérifier sur le site 2 minutes plus tard
- [ ] Facultatif : dans Google Search Console, soumettre `https://www.painprenelle.be/sitemap.xml`

Si une page affiche une erreur, l'état de la publication se trouve dans le dépôt GitHub, onglet **Actions** (ou Settings, puis Pages).

## Retour en arrière

Si quelque chose ne va pas, on annule le commit de mise en ligne. L'ancien site revient en 2 minutes :

```bash
git switch master && git pull
git revert --no-edit HEAD     # si la mise en ligne est le dernier commit
git push
```

Si d'autres commits ont été faits depuis (par exemple des modifications dans le CMS), utiliser `git log` pour trouver celui qui s'appelle « Mise en ligne de la v2… », puis lancer `git revert <son numéro>`. L'ancien site complet reste aussi disponible dans le tag `ancien-site-mobirise`.

## Bon à savoir

- **Après le passage, plus de `/v2/`** : les images envoyées depuis le CMS vont dans `img/uploads/`.
- **Les noms internes `_includes/v2/` restent tels quels**, c'est normal : ce sont des noms de dossiers internes, pas des adresses du site.
- **Formulaire de commande :** il n'utilise plus aucun service externe. Il prépare un email que le client envoie depuis sa propre messagerie.
