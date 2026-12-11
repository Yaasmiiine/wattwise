# WattWise — prototype

Plateforme web de suivi et d’optimisation de la consommation électrique (prototype MegaHackathon).

> **Toutes les données sont simulées.** Aucun compteur ni aucune prise connectée réelle n’est relié au prototype ; les montants sont des estimations de démonstration.

```
Project Wattwise/
├── backend/    API Node.js + Express (auth, appareils, analyse, budget, simulation)
├── frontend/   Application React + Vite + Recharts
├── scripts/    Script de lancement en développement
└── render.yaml Déploiement en un clic sur Render
```

## Fonctionnalités

| Page | Contenu |
|---|---|
| Accueil | Problème, solution, fonctionnement, accès à la démo |
| Connexion / Inscription | Vraie authentification (mots de passe hachés, jetons signés) |
| Dashboard | KPI (kWh, coût en DH, évolution, budget restant), courbe, répartition par appareil, puissance « en direct » simulée, alertes, recommandations |
| Appareils | Liste, recherche, filtres, **ajout / modification / suppression** |
| Consommation | 7 jours / 30 jours / 12 mois, comparaison avec la période précédente, vue tableau |
| AI Insights | Détection d’une hausse inhabituelle (règle : 3 derniers jours ≥ +35 % vs 14 jours précédents), explication, causes possibles, action recommandée |
| Recommandations | Conseils issus de règles prédéfinies, chiffrés en kWh et en DH |
| Budget | Saisie du budget et du seuil d’alerte, dépense estimée, projection de fin de mois, prix du kWh par tranche |

### Prix du kWh (méthode par tranche)

1. **Consommation moyenne** : moyenne quotidienne des 7 derniers jours complets.
2. **Consommation mensuelle prévue** = consommation déjà enregistrée ce mois-ci + moyenne × jours restants.
3. **Tranche applicable** : la tranche du barème du fournisseur qui contient cette consommation prévue.
4. **Prix du kWh** = prix de cette tranche, appliqué à toute la consommation du mois (coûts, budget, économies).

Si la prévision dépasse de peu le seuil d’une tranche moins chère, WattWise affiche une alerte « Changement de tranche tarifaire » et une recommandation chiffrée pour repasser sous le seuil. Le barème (`backend/src/simulation.js`, constante `TARIFF`) est simplifié et sert uniquement à la démonstration.

### Langues

L’interface est disponible en **français** (par défaut), en **anglais** et en **arabe**. En arabe, la mise en page passe de droite à gauche. Le sélecteur de langue se trouve dans la barre supérieure, sur la page d’accueil et sur les pages de connexion. Les textes générés par le serveur (explications, alertes, recommandations, erreurs) sont traduits eux aussi : le frontend envoie la langue dans l’en-tête `X-Lang`. Les traductions se trouvent dans `frontend/src/i18n/` et `backend/src/i18n.js`.

**Compte de démonstration :** `demo@wattwise.ma` / `demo1234`. Le foyer de démo contient 12 appareils et une anomalie sur le chauffe-eau. Le menu utilisateur propose « Réinitialiser la démo ».

## Lancer en local

Prérequis : **Node.js 20.19 ou plus récent**.

```bash
npm run install:all   # installe backend + frontend
npm run dev           # backend sur :4000, frontend sur http://localhost:5173
```

Autres commandes :

```bash
npm test              # tests de l'API
npm run build         # compile le frontend (frontend/dist)
npm start             # lance le backend, qui sert aussi le frontend compilé → http://localhost:4000
```

## Héberger le projet

### Option A — un seul service sur Render (recommandé)

Le backend sert l’API **et** le frontend compilé : pas de CORS ni d’URL à configurer.

1. Poussez ce dossier sur un dépôt GitHub.
2. Sur [render.com](https://render.com) : **New → Blueprint**, puis choisissez le dépôt. Le fichier `render.yaml` configure tout (build `npm run build`, démarrage `npm start`, `JWT_SECRET` généré automatiquement).
3. Ouvrez l’URL fournie par Render.

Sans Blueprint : **New → Web Service**, avec la commande de build `npm run build` et la commande de démarrage `npm start`. Ajoutez la variable `JWT_SECRET` (une longue chaîne aléatoire).

Cette option convient aussi à Railway, Fly.io ou un VPS : `npm run build` puis `npm start`.

### Option B — frontend et backend séparés

- **Backend** (Render, Railway…) : dossier racine `backend`, commande de démarrage `npm start`. Variables : `JWT_SECRET`, et `CORS_ORIGIN=https://votre-frontend.vercel.app`.
- **Frontend** (Vercel, Netlify) : dossier racine `frontend`, commande de build `npm run build`, dossier de sortie `dist`. Variable : `VITE_API_URL=https://votre-backend.onrender.com`. Les fichiers `vercel.json` et `public/_redirects` gèrent déjà les routes de l’application.

### Bon à savoir

- Les comptes et appareils sont stockés dans un fichier JSON (`backend/data/db.json`). Sur les offres gratuites, le disque est effacé à chaque redéploiement. Le compte démo est recréé automatiquement au démarrage.
- Une instance Render gratuite se met en veille : la première requête peut prendre environ 30 à 50 secondes. Ouvrez le site quelques minutes avant la présentation.

## Variables d’environnement

| Variable | Où | Rôle |
|---|---|---|
| `PORT` | backend | Port d’écoute (défaut : 4000) |
| `JWT_SECRET` | backend | Secret de signature des sessions (**obligatoire en production**) |
| `CORS_ORIGIN` | backend | Origines autorisées, séparées par des virgules (vide = toutes) |
| `DATA_DIR` | backend | Dossier de la base JSON |
| `VITE_API_URL` | frontend | URL du backend si le frontend est hébergé séparément |

Modèles : `backend/.env.example` et `frontend/.env.example`.

## API (résumé)

`GET /api/health` · `POST /api/auth/register` · `POST /api/auth/login` · `GET /api/auth/me` · `GET /api/dashboard?period=7d|30d|12m` · `GET /api/consumption?period=…` · `GET /api/live` · `GET|POST /api/devices` · `PUT|DELETE /api/devices/:id` · `GET /api/insights` · `GET /api/recommendations` · `GET|PUT /api/budget` · `POST /api/demo/reset`

## Évolutions prévues

Connexion réelle à des prises intelligentes (Wi-Fi / MQTT) et à un compteur, stockage MySQL (ou migration de l’API vers Laravel), modèles Python de prévision et de détection d’anomalies, assistant conversationnel.
