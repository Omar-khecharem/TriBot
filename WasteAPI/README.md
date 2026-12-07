# TriBot — Intelligent Waste Operations Center

Application full-stack de supervision et de revue des détections de déchets. Le backend expose une API REST sécurisée par HTTP Basic ; le frontend fournit un poste d'opération complet pour consulter les détections, traiter la file de revue et lire les indicateurs matière.

- **Backend** : Java 17+, Spring Boot 3.3.5, Spring Security, validation, springdoc/OpenAPI.
- **Frontend** : React 18, TypeScript, Vite 5, Tailwind CSS 3, React Router 6, Axios, Recharts, Lucide.
- **Stockage** : en mémoire (les données sont perdues au redémarrage du backend).
- **Authentification** : HTTP Basic, session sans état.
- **Aucune donnée fictive** : le frontend affiche uniquement les données renvoyées par l'API.

## Fonctionnalités

- **Overview** : volume total, répartition matière, charge de revue, qualité du signal et activité récente.
- **Detections** : recherche par tracking ID, filtres matériau/statut, tri, pagination, détail en tiroir, validation, rejet et suppression.
- **Review Center** : file des détections `PENDING`, sélection du matériau confirmé, validation ou rejet avec mise à jour immédiate.
- **Analytics** : répartition matière, volume sur sept jours, distribution de confiance et indicateurs de qualité.
- **Session opérateur** : connexion réelle à l'API, identifiants conservés en mémoire uniquement, déconnexion automatique sur `401`.
- **Résilience UI** : polling toutes les 15 secondes, annulation des requêtes obsolètes, états de chargement, erreurs, confirmations, toasts et fallback d'image.
- **Responsive** : navigation mobile, tableaux adaptatifs, tiroirs et panneaux de revue utilisables sur petit écran.

## Prérequis

| Outil | Version conseillée | Vérification |
|---|---|---|
| JDK | 17 ou plus (JDK 21 testé) | `java -version` |
| Node.js | 18 ou plus (Node 22 testé) | `node -v` |
| npm | 9 ou plus | `npm -v` |
| Maven | Fourni par le wrapper `mvnw.cmd` | `.\mvnw.cmd -v` |

Maven global n'est pas nécessaire : le projet contient le **Maven Wrapper** (`mvnw`, `mvnw.cmd`) qui télécharge Maven 3.9.9 au premier lancement.

Sous Windows PowerShell, utilisez toujours `.\mvnw.cmd` (et non `mvnw` seul).

## Démarrage rapide

Le projet se lance dans **deux terminaux**.

### Terminal 1 — Backend

```powershell
Set-Location C:\Users\PC OMAR\Desktop\TriBot
$env:JAVA_HOME = "C:\Program Files\Java\jdk-21"
.\mvnw.cmd spring-boot:run
```

Si `JAVA_HOME` pointe déjà vers un JDK 17+, la première ligne peut être omise.

Le backend est prêt quand les logs indiquent `Started TriBotApplication`. Il écoute sur :

- API : `http://localhost:8080`
- Swagger UI : `http://localhost:8080/swagger-ui/index.html`
- OpenAPI JSON : `http://localhost:8080/v3/api-docs`

### Terminal 2 — Frontend

```powershell
Set-Location C:\Users\PC OMAR\Desktop\TriBot\frontend

# Première installation uniquement
npm install
if (-not (Test-Path .env)) { Copy-Item .env.example .env }

# À chaque lancement
npm run dev
```

Ouvrir ensuite :

```text
http://localhost:5173
```

### Connexion locale

```text
Utilisateur : operateur
Mot de passe : tri2026
```

Ces identifiants sont les valeurs de développement définies dans `SecurityConfig`. Elles doivent être remplacées avant tout déploiement réel.

## Commandes du quotidien

Toutes les commandes backend se lancent depuis la racine du projet. Les commandes frontend se lancent depuis `WasteWeb/`.

| Action | Commande |
|---|---|
| Lancer le backend en développement | `.\mvnw.cmd spring-boot:run` |
| Lancer le frontend en développement | `npm run dev` |
| Installer les dépendances frontend | `npm install` |
| Vérifier les types TypeScript | `npm run typecheck` |
| Construire le frontend | `npm run build` |
| Prévisualiser le build frontend | `npm run preview` |
| Lancer les tests backend | `.\mvnw.cmd test` |
| Construire le JAR backend | `.\mvnw.cmd clean package` |
| Lancer le JAR construit | `& "$env:JAVA_HOME\bin\java.exe" -jar target\tribot-backend-0.0.1-SNAPSHOT.jar` |

### Arrêter les serveurs

Dans chaque terminal, utiliser `Ctrl+C`.

Pour retrouver et arrêter les processus qui écoutent sur les ports du projet :

```powershell
Get-NetTCPConnection -LocalPort 8080,5173 -State Listen -ErrorAction SilentlyContinue |
  ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }
```

## Accès et configuration

| Élément | Valeur par défaut | Fichier |
|---|---|---|
| Port backend | `8080` | `src/main/resources/application.yml` |
| Port frontend | `5173` | `WasteWeb/vite.config.ts` |
| URL de l'API côté frontend | `http://localhost:8080` | `WasteWeb/.env` |
| Utilisateur Basic | `operateur` | `src/main/java/com/tribot/config/SecurityConfig.java` |
| Mot de passe Basic | `tri2026` | `src/main/java/com/tribot/config/SecurityConfig.java` |
| CORS local | `http://localhost:*`, `http://127.0.0.1:*` | `src/main/java/com/tribot/config/SecurityConfig.java` |

### Fichier `.env` du frontend

`WasteWeb/.env` est ignoré par Git. Pour une nouvelle installation :

```powershell
Set-Location WasteWeb
Copy-Item .env.example .env
```

Contenu attendu :

```dotenv
VITE_API_BASE_URL=http://localhost:8080
```

Après une modification de `.env`, redémarrer `npm run dev` : Vite lit les variables au démarrage.

### Changer les ports

- Backend : modifier `server.port` dans `application.yml`.
- Frontend : modifier `server.port` dans `WasteWeb/vite.config.ts`.
- Puis mettre à jour `VITE_API_BASE_URL` dans `WasteWeb/.env`.

Les origines CORS autorisent n'importe quel port local `localhost` / `127.0.0.1`. Une origine réseau ou un domaine de production doit être ajouté explicitement dans `SecurityConfig`.

## API REST

Toutes les routes `/api/**` exigent une authentification HTTP Basic.

| Méthode | Route | Description |
|---|---|---|
| `GET` | `/api/detections` | Liste les détections ; filtres optionnels `classPredicted`, `reviewStatus`. |
| `GET` | `/api/detections/{id}` | Retourne une détection. |
| `GET` | `/api/detections/stats` | Statistiques globales. |
| `POST` | `/api/detections` | Crée une détection (`201 Created` + `Location`). |
| `PUT` | `/api/detections/{id}` | Valide, rejette ou corrige une détection. |
| `DELETE` | `/api/detections/{id}` | Supprime une détection (`204 No Content`). |

### Modèles principaux

```json
{
  "id": 1,
  "timestamp": "2026-12-05T17:39:37Z",
  "trackingId": "TRK-2026-0001",
  "classPredicted": "PLASTIC",
  "confidence": 0.92,
  "bbox": "120,80,240,320",
  "imageCropUrl": "https://example.com/crop.jpg",
  "reviewStatus": "VALIDATED",
  "classConfirmed": "PLASTIC"
}
```

```json
{
  "totalDetections": 12,
  "plasticCount": 6,
  "metalCount": 4,
  "glassCount": 2,
  "pendingCount": 3
}
```

### Règles de revue

- `classPredicted = UNKNOWN` → `PENDING`.
- `confidence < 0.60` → `PENDING`.
- Sinon, la détection est `VALIDATED` automatiquement avec `classConfirmed = classPredicted`.
- Une validation manuelle exige une classe confirmée différente de `UNKNOWN`.
- Un rejet passe le statut à `REJECTED` et efface `classConfirmed`.

### Exemple PowerShell authentifié

```powershell
$token = [Convert]::ToBase64String(
  [Text.Encoding]::UTF8.GetBytes('operateur:tri2026')
)
$headers = @{ Authorization = "Basic $token" }

Invoke-RestMethod `
  -Uri 'http://localhost:8080/api/detections/stats' `
  -Headers $headers
```

### Créer une détection

```powershell
$body = @{
  trackingId     = 'TRK-2026-0001'
  classPredicted = 'PLASTIC'
  confidence     = 0.92
  bbox           = '120,80,240,320'
  imageCropUrl   = 'https://example.com/crop.jpg'
} | ConvertTo-Json

Invoke-RestMethod `
  -Uri 'http://localhost:8080/api/detections' `
  -Method Post `
  -Headers $headers `
  -ContentType 'application/json' `
  -Body $body
```

### Valider une détection

```powershell
$review = @{
  reviewStatus  = 'VALIDATED'
  classConfirmed = 'METAL'
} | ConvertTo-Json

Invoke-RestMethod `
  -Uri 'http://localhost:8080/api/detections/1' `
  -Method Put `
  -Headers $headers `
  -ContentType 'application/json' `
  -Body $review
```

## Architecture

```text
TriBot/
├─ pom.xml
├─ mvnw / mvnw.cmd
├─ .mvn/wrapper/
├─ src/
│  ├─ main/java/com/tribot/
│  │  ├─ config/        Security, CORS, OpenAPI
│  │  ├─ controller/    Endpoints REST
│  │  ├─ dto/           Contrats d'entrée/sortie
│  │  ├─ exception/     Gestion centralisée des erreurs
│  │  ├─ model/         Detection, WasteClass, ReviewStatus
│  │  ├─ repository/    Stockage en mémoire
│  │  └─ service/       Règles métier et statistiques
│  ├─ main/resources/   application.yml
│  └─ test/java/        Tests repository, service, controller, sécurité
└─ WasteWeb/
   ├─ src/
   │  ├─ components/    Table, tiroir, filtres, navigation, UI
   │  ├─ context/       Auth, opérations, toasts
   │  ├─ hooks/         Polling, détections, statistiques
   │  ├─ layouts/       AppShell
   │  ├─ pages/         Overview, Detections, Review, Analytics, Login
   │  ├─ services/      Client Axios et appels API
   │  ├─ types/         Types TypeScript
   │  └─ utils/         Formatage, erreurs, constantes
   ├─ .env.example
   ├─ tailwind.config.js
   └─ vite.config.ts
```

### Flux frontend

1. `LoginPage` vérifie les identifiants avec `GET /api/detections/stats`.
2. Les identifiants sont conservés en mémoire et ajoutés à Axios (`defaults.auth`).
3. Les hooks interrogent l'API toutes les 15 secondes et écoutent l'événement global `tribot:data-changed`.
4. Une réponse `401` déclenche `tribot:unauthorized`, ce qui vide la session et renvoie au login.
5. Aucune donnée n'est écrite dans `localStorage`.

## Tests et vérification

| Vérification | Commande | Résultat attendu |
|---|---|---|
| Tests backend | `.\mvnw.cmd test` | 48 tests, 0 échec |
| Types frontend | `npm run typecheck` | Aucune erreur |
| Build frontend | `npm run build` | Build Vite réussi |
| Build backend | `.\mvnw.cmd clean package` | JAR dans `target/` |
| CORS | Préflight `OPTIONS` depuis `localhost:5173` | `200` + `Access-Control-Allow-Origin` |

Le backend contient notamment un test de non-régression CORS dans `SecurityConfigTest`.

## Dépannage

### `mvn` n'est pas reconnu

Utiliser le wrapper :

```powershell
.\mvnw.cmd -v
.\mvnw.cmd spring-boot:run
```

### Java 8 est utilisé par erreur

```powershell
$env:JAVA_HOME = "C:\Program Files\Java\jdk-21"
& "$env:JAVA_HOME\bin\java.exe" -version
```

Le backend nécessite Java 17 ou plus. Adapter le chemin si le JDK est installé ailleurs.

### Port déjà utilisé

```powershell
Get-NetTCPConnection -LocalPort 8080,5173 -State Listen -ErrorAction SilentlyContinue |
  Select-Object LocalPort, OwningProcess
```

Arrêter le processus concerné ou changer le port dans la configuration.

### Le frontend affiche « Operations API unavailable »

- Vérifier que le backend écoute sur `http://localhost:8080`.
- Vérifier `WasteWeb/.env` et `VITE_API_BASE_URL`.
- Redémarrer `npm run dev` après toute modification de `.env`.
- Vérifier le CORS si l'application n'est pas ouverte via `localhost` ou `127.0.0.1`.

### Connexion refusée (`401`)

- Vérifier l'utilisateur et le mot de passe.
- Vérifier que le backend a bien démarré avec la configuration actuelle.
- En cas de changement des identifiants dans `SecurityConfig`, redémarrer le backend.

### Les graphiques sont vides

Le stockage est en mémoire. Après un redémarrage du backend, toutes les détections sont perdues. Créer des détections via l'API ou le flux de détection pour alimenter les vues.

### CORS bloqué depuis une autre machine

Les origines autorisées sont limitées à `localhost` et `127.0.0.1`. Ajouter l'origine réelle dans `corsConfigurationSource()` puis redémarrer le backend.

## Notes de sécurité et limites

- Les identifiants `operateur` / `tri2026` sont des valeurs de développement. Les remplacer et les externaliser avant production.
- HTTP Basic transmet les identifiants à chaque requête. Utiliser HTTPS en dehors d'un environnement local.
- Le stockage est en mémoire : aucune persistance, aucun verrou transactionnel, aucune base de données.
- Les URLs d'image sont fournies par le backend et affichées telles quelles ; le frontend applique un fallback si l'image est absente ou invalide.
- Le frontend n'embarque ni données de démonstration ni identifiants codés en dur.
- Le build frontend est séparé en chunks, avec Analytics chargé à la demande.

## Licence

Projet interne de démonstration. Aucune licence explicite n'est fournie dans ce dépôt.
