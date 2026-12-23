# Gestion des absences et des notes

Mini-projet **DevOps II – Groupe 9** (FPL Larache – Université Abdelmalek Essaâdi)
Auteurs : Soufiane Mouaddine, Ahmed Hourri

Application web de gestion des absences et des notes, déployée avec une chaîne DevOps complète : Git, CI/CD, Docker, Kubernetes, Nagios.

## 1. Fonctionnalités

| Rôle | Actions |
|---|---|
| Enseignant | Saisir et modifier les absences et les notes |
| Étudiant | Consulter ses propres absences, notes et le résumé (seuil d'absences) |
| Administration | Exporter les absences et les notes en CSV |

## 2. Architecture

```
Navigateur ──► web (Nginx, NodePort 30080) ──/api/──► api (Node.js, ClusterIP) ──► postgres (PVC)
                                                         ▲
                                       ConfigMap (config) + Secret (mots de passe)

Nagios ──► http://localhost:30080/api/health  (alerte si l'application ne répond plus)
```

- **web** : pages HTML/CSS/JS servies par Nginx, qui relaie `/api/` vers l'API (même origine, pas de CORS).
- **api** : Node.js 24 + Express 5, authentification JWT (8 h), mots de passe hachés (bcryptjs).
- **postgres** : PostgreSQL 17, données sur un volume persistant.

## 3. Structure du dépôt

```
backend/          API Node.js (src/, tests/, scripts/seed.js, Dockerfile)
frontend/         Interface web (public/, nginx.conf, Dockerfile)
db/init.sql       Schéma de la base
k8s/              Manifests Kubernetes (ConfigMap, Secret, Deployments, Services, PVC)
nagios/absences.cfg   Supervision (hôte + service HTTP /health)
.github/workflows/ci-cd.yml   Pipeline GitHub Actions
docker-compose.yml   Lancement local (db + api + web)
.env.example      Modèle de variables d'environnement
```

## 4. Lancer en local (Docker Compose)

```bash
cp .env.example .env        # puis renseigner les valeurs (ne jamais commiter .env)
docker compose up --build -d
```

- Interface : http://localhost:8081
- Données de démonstration : `node backend/scripts/seed.js` (dans le conteneur api ou en local)

Comptes de démonstration (mot de passe `Test1234`) :
`admin@example.com`, `prof@example.com`, `etudiant1@example.com`, `etudiant2@example.com`

## 5. Tests

```bash
cd backend
npm ci
npm test        # Jest + Supertest : 15 tests
```

## 6. CI/CD (GitHub Actions)

À chaque push sur `main` :
1. **test** : `npm ci` puis `npm test` ;
2. **build-and-push** : construction des images `api` et `web` et publication sur GitHub Container Registry
   (`ghcr.io/mouaddine/gestion-absences-notes-api` et `...-web`) avec les tags `sha-xxxxxxx` et `latest`.

Le déploiement est manuel (cluster local) : changer le tag d'image dans `k8s/api.yaml` ou `k8s/web.yaml`, puis `kubectl apply -f`.

## 7. Déploiement Kubernetes (kind)

```bash
kind create cluster --name absences
kubectl create namespace absences

# Secret créé à partir d'un fichier local NON versionné (k8s/secret.env : DB_PASSWORD, JWT_SECRET)
kubectl -n absences create secret generic absences-secret --from-env-file=k8s/secret.env

kubectl apply -f k8s/
kubectl -n absences get pods
```

Accès à l'application : http://localhost:30080 (seul point d'entrée ; l'API et la base restent internes).

## 8. Défi technique : configuration externalisée

- **ConfigMap `absences-config`** : paramètres non sensibles (`DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `PORT`, `MAX_ABSENCES`).
- **Secret `absences-secret`** : `DB_PASSWORD`, `JWT_SECRET`.
- Aucun secret dans le code, dans Git ni dans les images Docker (`.env` et `k8s/secret.env` sont dans `.gitignore`).
- Les valeurs sont injectées dans le pod via `envFrom` **au démarrage** : un changement demande un redémarrage du pod, **sans reconstruire l'image**.

Exemple : modifier `MAX_ABSENCES`

```bash
kubectl -n absences patch configmap absences-config --type merge -p '{"data":{"MAX_ABSENCES":"5"}}'
kubectl -n absences rollout restart deployment api
```

> Un `kubectl patch` ne modifie que le cluster. Pour garder le fichier cohérent, modifier aussi `k8s/configmap.yaml`.

## 9. Supervision (Nagios Core)

Fichier `nagios/absences.cfg` : hôte `absences-app` et service « HTTP /health »
(`check_http -p 30080 -u /api/health`, vérification toutes les minutes, 2 tentatives avant alerte CRITICAL).
Interface : `http://localhost:8888/nagios4/`.

## 10. Scénario de démonstration

1. **Changer un paramètre** : modifier `MAX_ABSENCES` dans le ConfigMap, redémarrer l'API, constater le nouveau seuil dans le dossier étudiant.
2. **Provoquer une panne** : mettre un mauvais `DB_PASSWORD` dans le Secret, redémarrer l'API : l'application devient indisponible.
3. **Détection** : Nagios passe le service « HTTP /health » en CRITICAL et envoie l'alerte.
4. **Réparation** : recréer le Secret avec le bon mot de passe, redémarrer l'API :

```bash
kubectl -n absences create secret generic absences-secret --from-env-file=k8s/secret.env --dry-run=client -o yaml | kubectl apply -f -
kubectl -n absences rollout restart deployment api
```

## 11. Choix de sécurité et limites

- Mots de passe hachés (bcryptjs), JWT à durée limitée, accès contrôlé par rôle sur chaque route.
- Export CSV protégé contre l'injection de formules.
- Un Secret Kubernetes est encodé en base64, **pas chiffré** : en production, utiliser un chiffrement au repos ou un gestionnaire de secrets externe.
- Déploiement manuel (cluster local) ; l'interface Nagios est ouverte aux adresses locales sans mot de passe (acceptable pour la démonstration).
