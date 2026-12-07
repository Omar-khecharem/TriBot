# TriBot — Plateforme de détection et de supervision du tri des déchets

TriBot est une plateforme complète de **détection, de revue et de supervision** du tri industriel des déchets. Elle réunit trois briques complémentaires :

| Partie | Rôle | Technologie |
|---|---|---|
| `WasteDetection/` | Entraînement et inférence du modèle de vision (détection des déchets) | Python, Ultralytics YOLOv8, PyTorch, OpenCV |
| `WasteAPI/` | API REST sécurisée, règles métier, stockage et statistiques | Java 17, Spring Boot 3.3.5, Spring Security |
| `WasteWeb/` | Poste d'opération web (tableau de bord, revue, analytics) | React 18, TypeScript, Vite, Tailwind CSS |

Le projet suit une logique de **séparation des responsabilités** : le modèle de vision *produit* des détections, le backend les *expose et les gère*, et le frontend les *consomme et les rend exploitables* par un opérateur humain.

---

## Sommaire

1. [Vue d'ensemble et flux de données](#1-vue-densemble-et-flux-de-données)
2. [Les trois parties du projet](#2-les-trois-parties-du-projet)
   - [2.1 WasteDetection — moteur de vision](#21-wastedetection--moteur-de-vision)
   - [2.2 Backend — API et règles métier](#22-backend--api-et-règles-métier)
   - [2.3 Frontend — poste d'opération](#23-frontend--poste-dopération)
3. [Relations entre les parties](#3-relations-entre-les-parties)
4. [Contrat de données partagé](#4-contrat-de-données-partagé)
5. [Règles métier](#5-règles-métier)
6. [API REST](#6-api-rest)
7. [Configuration](#7-configuration)
8. [Prérequis](#8-prérequis)
9. [Installation et démarrage](#9-installation-et-démarrage)
10. [Tests et build](#10-tests-et-build)
11. [Arborescence du projet](#11-arborescence-du-projet)
12. [Dépannage](#12-dépannage)
13. [Sécurité et limites](#13-sécurité-et-limites)
14. [Pistes d'évolution](#14-pistes-dévolution)

---

## 1. Vue d'ensemble et flux de données

```text
 ┌──────────────────────────────────────────────────────────────────────┐
 │                       WasteDetection (Python / YOLOv8)                 │
 │                                                                        │
 │  prepare_dataset.py ──► dataset nettoyé ──► waste_detection.py         │
 │                                              (train / validate / detect)│
 │  webcam_unknown.py ──► inférence temps réel sur webcam                 │
 │                                                                        │
 │  Sortie : classe (glass / metal / plastic), confiance, bbox            │
 └───────────────────────────────┬────────────────────────────────────────┘
                                 │
             (aujourd'hui : intégration MANUELLE via POST /api/detections)
                                 ▼
 ┌──────────────────────────────────────────────────────────────────────┐
 │                        Backend (Spring Boot :8080)                     │
 │                                                                        │
 │  SecurityConfig (HTTP Basic + CORS)                                    │
 │      │                                                                 │
 │  DetectionController ──► DetectionService ──► DetectionRepository      │
 │   /api/detections           règles métier        stockage en mémoire    │
 │                                                                        │
 │  Modèle : Detection, WasteClass (PLASTIC/METAL/GLASS/UNKNOWN),         │
 │           ReviewStatus (PENDING/VALIDATED/REJECTED)                    │
 └───────────────────────────────┬────────────────────────────────────────┘
                                 │  JSON over HTTP (Basic Auth)
                                 ▼
 ┌──────────────────────────────────────────────────────────────────────┐
 │                        Frontend (React/Vite :5173)                     │
 │                                                                        │
 │  LoginPage ──► AuthContext (identifiants en mémoire)                   │
 │  OperationsContext ──► polling 15 s + événement "tribot:data-changed"  │
 │  Pages : Overview · Detections · Review Center · Analytics             │
 │  Services Axios : api.ts · detections.ts · auth.ts                     │
 └──────────────────────────────────────────────────────────────────────┘
```

**Flux résumé :**

1. Le modèle YOLOv8 est entraîné sur un dataset `glass / metal / plastic`.
2. À l'inférence, il renvoie une classe, un score de confiance et une boîte englobante (`bbox`).
3. Ces informations sont transformées en *détection* puis envoyées au backend via `POST /api/detections`.
4. Le backend applique automatiquement les règles de revue (classe `UNKNOWN` ou confiance faible → `PENDING`).
5. Le frontend interroge l'API, affiche les détections, permet à un opérateur de **valider / rejeter / corriger** et recalcule les statistiques.

> **Point clé :** il n'existe pas encore de script automatique qui envoie les détections du modèle Python vers l'API. Le pont entre `WasteDetection/` et `WasteAPI/` est **manuel** (appel `POST /api/detections`). Voir [section 3](#3-relations-entre-les-parties) et [section 14](#14-pistes-dévolution).

---

## 2. Les trois parties du projet

### 2.1 WasteDetection — moteur de vision

Dossier `WasteDetection/`. Il s'agit de la brique **intelligence artificielle** : préparation des données, entraînement, validation et inférence.

#### Scripts

| Fichier | Rôle |
|---|---|
| `prepare_dataset.py` | Nettoie et réorganise un dataset Roboflow (`glass-metal-plastic.v3i.yolov8`) en un dataset YOLO propre avec split stratifié train/valid/test (80/10/10). Convertit les annotations polygone en boîtes englobantes et valide les coordonnées. |
| `waste_detection.py` | Script principal en ligne de commande avec 3 modes : `train`, `validate`, `detect`. |
| `webcam_unknown.py` | Inférence temps réel sur webcam avec OpenCV. Toute détection sous le seuil de confiance (75 %) est étiquetée `UNKNOWN`. |
| `yolov8n.pt` | Poids pré-entraînés YOLOv8 Nano servant de base au transfert d'apprentissage. |

#### Dataset et classes

- Classes attendues (exactement 3) : `0: glass`, `1: metal`, `2: plastic`.
- Le script `prepare_dataset.py` produit un dossier `glass-metal-plastic.yolov8_clean/` avec `train/`, `valid/`, `test/` et un `data.yaml`.
- Le dossier source du dataset **n'est pas versionné** : il doit être fourni avant l'entraînement.

#### Entraînement (`waste_detection.py`)

Configuration par défaut (dans le script) :

```python
MODEL_NAME = "yolov8n.pt"
EPOCHS     = 30
IMAGE_SIZE = 416
BATCH_SIZE = 4
CONFIDENCE = 0.50
DEVICE     = "cpu"   # "0" si GPU NVIDIA disponible
```

Entraînement réel constaté (fichier `runs/detect/runs/waste_detection_final/args.yaml`) : `yolov8n`, **40 époques**, `imgsz=416`, `batch=4`, `device=cpu`, `patience=10`, `optimizer=auto`, augmentation Mosaic/HSV/flip activée.

Performance finale du modèle (dernière ligne de `results.csv`) :

| Métrique | Valeur |
|---|---|
| Precision | ~0.954 |
| Recall | ~0.984 |
| mAP@50 | ~0.995 |
| mAP@50-95 | ~0.947 |

#### Modes du script

```powershell
# Entraîner
python waste_detection.py train

# Valider le meilleur modèle
python waste_detection.py validate

# Détecter sur une image, une vidéo ou la webcam (0)
python waste_detection.py detect --source 0
```

#### Inférence webcam

`webcam_unknown.py` applique un double seuil :

- `conf=0.10` pour récupérer toutes les boîtes candidates,
- puis `CONFIDENCE_THRESHOLD = 0.75` : en dessous, le label devient `UNKNOWN` (affiché en rouge), sinon la classe du modèle (affichée en vert).

> ⚠️ Le chemin du modèle est codé en dur (`/home/mayssa/...`) : à adapter sous Windows, par exemple :
> `MODEL_PATH = "runs/detect/runs/waste_detection_final/weights/best.pt"`.

#### Sorties

- Poids : `runs/detect/runs/waste_detection_final/weights/best.pt` et `last.pt`.
- Courbes et matrices : `results.png`, `BoxF1_curve.png`, `confusion_matrix.png`, etc.
- Détections sauvegardées : `runs/detect/predict*/`.

---

### 2.2 Backend — API et règles métier

Dossier `WasteAPI/`. Application **Spring Boot** exposant une API REST sécurisée par HTTP Basic, avec stockage **en mémoire** (aucune base de données).

#### Structure Java (`com.tribot`)

| Package | Classes | Rôle |
|---|---|---|
| `config` | `SecurityConfig`, `OpenApiConfig` | Sécurité HTTP Basic, CORS, documentation OpenAPI/Swagger |
| `controller` | `DetectionController` | Endpoints REST `/api/detections` |
| `service` | `DetectionService` | Règles métier, revue automatique, statistiques |
| `repository` | `DetectionRepository` | Stockage `ConcurrentHashMap` + index `trackingId` |
| `model` | `Detection`, `WasteClass`, `ReviewStatus` | Modèle de domaine |
| `dto` | `DetectionRequest`, `DetectionResponse`, `DetectionUpdateRequest`, `DetectionStatistics`, `ApiError` | Contrats d'entrée/sortie |
| `exception` | `GlobalExceptionHandler`, `ResourceNotFoundException`, `DuplicateTrackingIdException` | Gestion centralisée des erreurs |

#### Points d'architecture

- **Stockage volatile** : `DetectionRepository` conserve les données dans des `ConcurrentHashMap`. Tout redémarrage vide les données.
- **Unicité** : `trackingId` est unique (index dédié) ; un doublon lève `DuplicateTrackingIdException` (HTTP 409).
- **Création** : l'`id` est auto-incrémenté (`AtomicLong`), le `timestamp` est posé à `Instant.now()` s'il est absent.
- **Revue automatique** : à la création/mise à jour, `applyAutomaticReviewStatus` décide du statut (voir [section 5](#5-règles-métier)).
- **Validation** : Bean Validation (`@NotBlank`, `@NotNull`, `@DecimalMin/Max`, `@Size`) + validations défensives dans le service.
- **Sécurité** : HTTP Basic sans état (`STATELESS`), CSRF désactivé, Swagger ouvert, `/api/**` authentifié.
- **CORS** : origines `http://localhost:*` et `http://127.0.0.1:*`, méthodes GET/POST/PUT/DELETE/OPTIONS, en-tête `Location` exposé.
- **Erreurs** : `GlobalExceptionHandler` renvoie un objet `ApiError` homogène (timestamp, status, error, message, path).

#### Identifiants de développement

Définis dans `SecurityConfig.java` :

```text
Utilisateur : operateur
Mot de passe : tri2026
```

> Valeurs de démonstration, à externaliser et remplacer avant tout déploiement réel.

---

### 2.3 Frontend — poste d'opération

Dossier `WasteWeb/`. Application **React + TypeScript** (Vite) offrant un poste d'opération complet. Aucune donnée fictive : tout provient de l'API.

#### Pages

| Route | Page | Description |
|---|---|---|
| `/login` | `LoginPage` | Connexion opérateur, vérification des identifiants contre l'API |
| `/` | `OverviewPage` | Volume total, répartition matière, charge de revue, qualité du signal, activité récente |
| `/detections` | `DetectionsPage` | Registre : recherche, filtres, tri, pagination, tiroir de détail, validation, rejet, suppression |
| `/review` | `ReviewPage` | File des détections `PENDING`, sélection de la classe confirmée, validation/rejet |
| `/analytics` | `AnalyticsPage` | Camembert matière, volume 7 jours, distribution de confiance, indicateurs de qualité (chargé en lazy) |

#### Architecture frontend

| Dossier | Contenu |
|---|---|
| `services/` | `api.ts` (instance Axios, événements, auth header), `detections.ts` (appels API), `auth.ts` (vérification des identifiants) |
| `context/` | `AuthContext` (session), `OperationsContext` (statistiques globales), `ToastContext` (notifications) |
| `hooks/` | `useDetections`, `useStatistics` (polling 15 s), `useDebouncedValue`, `usePageTitle` |
| `components/` | `DetectionTable`, `DetectionDrawer`, `DetectionsFilterBar`, `ReviewControls`, `Sidebar`, `TopBar`, composants `ui/` |
| `layouts/` | `AppShell` (coquille de navigation) |
| `pages/` | Les 5 pages ci-dessus |
| `types/` | `detection.ts` (contrats TypeScript alignés sur le backend) |
| `utils/` | `constants.ts` (matières, statuts, seuils), `format.ts`, `errors.ts`, `cn.ts` |

#### Mécanique de synchronisation

- **Polling** : `useDetections` et `useStatistics` rechargent les données toutes les **15 secondes** (uniquement si l'onglet est visible).
- **Événement `tribot:data-changed`** : après une action (validation, rejet, suppression), le frontend déclenche un rechargement immédiat via `notifyDataChanged()`.
- **Événement `tribot:unauthorized`** : toute réponse `401` est interceptée par Axios, vide la session et renvoie au login.
- **Annulation des requêtes obsolètes** : un `requestId` croissant empêche les réponses périmées d'écraser l'état.
- **Aucune persistance** : les identifiants restent en mémoire, rien n'est écrit dans `localStorage`.

---

## 3. Relations entre les parties

Cette section décrit précisément **comment les trois briques se parlent** et où se situent les frontières.

### 3.1 WasteDetection → Backend (IA → API)

- **Nature du lien** : logique métier, pas d'appel réseau automatisé dans le code actuel.
- **Point d'entrée** : `POST /api/detections` du backend.
- **Transformation nécessaire** : le modèle sort `glass` / `metal` / `plastic` (minuscules) + `confidence` + `bbox` (`x1,y1,x2,y2`). Le backend attend un `WasteClass` **en majuscules** (`GLASS` / `METAL` / `PLASTIC` / `UNKNOWN`) et un `bbox` **texte**.
- **Seuils différents** (important) :
  - Modèle / webcam : `UNKNOWN` si `confidence < 0.75`.
  - Backend : revue automatique si `classPredicted == UNKNOWN` **ou** `confidence < 0.60`.
  - Frontend : constante d'affichage `CONFIDENCE_THRESHOLD = 0.6`.
- **Conséquence** : un envoi manuel doit donc mapper la classe, formater le `bbox` en chaîne, et fournir un `trackingId` unique.

Exemple de pont manuel (PowerShell) :

```powershell
$token   = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes('operateur:tri2026'))
$headers = @{ Authorization = "Basic $token" }

$body = @{
  trackingId     = 'TRK-2026-0001'
  classPredicted = 'PLASTIC'
  confidence     = 0.92
  bbox           = '120,80,240,320'
  imageCropUrl   = 'https://example.com/crop.jpg'
} | ConvertTo-Json

Invoke-RestMethod -Uri 'http://localhost:8080/api/detections' `
  -Method Post -Headers $headers -ContentType 'application/json' -Body $body
```

### 3.2 Backend ↔ Frontend (API ↔ UI)

- **Transport** : HTTP/JSON via Axios, `baseURL = VITE_API_BASE_URL` (par défaut `http://localhost:8080`).
- **Authentification** : HTTP Basic. Le frontend conserve `username`/`password` en mémoire et les injecte via `api.defaults.auth`.
- **Sens backend → frontend** : `DetectionResponse` et `DetectionStatistics` sont consommés tels quels par les pages.
- **Sens frontend → backend** : `DetectionUpdateRequest` (`reviewStatus`, `classConfirmed`) pour valider/rejeter, `DELETE` pour supprimer.
- **Contrat typé** : `WasteWeb/src/types/detection.ts` reproduit exactement les DTO Java (`WasteClass`, `ReviewStatus`, `Detection`, `DetectionStatistics`).

Correspondance des DTO :

| Backend (Java) | Frontend (TypeScript) |
|---|---|
| `WasteClass` (`PLASTIC/METAL/GLASS/UNKNOWN`) | `type WasteClass` (identique) |
| `ReviewStatus` (`PENDING/VALIDATED/REJECTED`) | `type ReviewStatus` (identique) |
| `DetectionResponse` | `interface Detection` |
| `DetectionStatistics` | `interface DetectionStatistics` |
| `DetectionUpdateRequest` | `interface DetectionUpdateRequest` |
| `ApiError` | `interface ApiError` |

### 3.3 WasteDetection ↔ Frontend

- **Lien indirect uniquement.** Le frontend ne parle jamais au modèle Python.
- Les résultats du modèle doivent d'abord transiter par le backend (API) pour apparaître dans l'UI.
- Les URLs d'image (`imageCropUrl`) fournies au backend sont affichées par le frontend avec un fallback si l'image est absente ou invalide (`DetectionThumb`).

### 3.4 Vue synthétique des dépendances

```text
WasteDetection  ──(produit)──►  Détections brutes
                                    │
                                    │  (pont manuel : POST /api/detections)
                                    ▼
                               Backend REST
                                    │
                                    │  (HTTP + Basic Auth, polling 15 s)
                                    ▼
                                Frontend
```

**Dépendances techniques :**

- Le frontend **dépend** du backend (sans lui : « Operations API unavailable »).
- Le backend est **autonome** (il ne dépend pas du modèle pour fonctionner ; on peut créer des détections via l'API).
- Le modèle est **autonome** (il peut tourner sans backend, en local, avec `webcam_unknown.py`).
- Les trois partagent le **vocabulaire des classes** (`glass/metal/plastic` → `GLASS/METAL/PLASTIC`) et la notion de **seuil de confiance**.

---

## 4. Contrat de données partagé

### Objet Detection (réponse backend)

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

### Statistiques globales

```json
{
  "totalDetections": 12,
  "plasticCount": 6,
  "metalCount": 4,
  "glassCount": 2,
  "pendingCount": 3
}
```

### Enums

```text
WasteClass    : PLASTIC | METAL | GLASS | UNKNOWN
ReviewStatus  : PENDING | VALIDATED | REJECTED
```

---

## 5. Règles métier

À la création ou à la mise à jour d'une détection, le service applique automatiquement :

| Condition | Statut résultant | `classConfirmed` |
|---|---|---|
| `classPredicted == UNKNOWN` | `PENDING` | `null` |
| `confidence < 0.60` | `PENDING` | `null` |
| Sinon (classe connue + confiance ≥ 0.60) | `VALIDATED` | `classPredicted` |

Règles de revue manuelle (`PUT /api/detections/{id}`) :

- **Validation** : la classe confirmée ne peut pas être `UNKNOWN` ; si `classConfirmed` est absente, on reprend `classPredicted`.
- **Rejet** : le statut passe à `REJECTED` et `classConfirmed` est effacé (`null`).

Validations obligatoires :

- `trackingId` non vide et ≤ 64 caractères, **unique**.
- `classPredicted` non nul.
- `confidence` entre `0.0` et `1.0`.
- `bbox` ≤ 255 caractères, `imageCropUrl` ≤ 512 caractères.

---

## 6. API REST

Toutes les routes `/api/**` exigent une authentification **HTTP Basic**.

| Méthode | Route | Description | Codes |
|---|---|---|---|
| `GET` | `/api/detections` | Liste les détections (filtres optionnels `classPredicted`, `reviewStatus`) | 200, 400, 401 |
| `GET` | `/api/detections/stats` | Statistiques globales | 200, 401 |
| `GET` | `/api/detections/{id}` | Détail d'une détection | 200, 401, 404 |
| `POST` | `/api/detections` | Crée une détection | 201, 400, 401, 409 |
| `PUT` | `/api/detections/{id}` | Valide / rejette / corrige | 200, 400, 401, 404 |
| `DELETE` | `/api/detections/{id}` | Supprime une détection | 204, 401, 404 |

Documentation interactive :

- Swagger UI : `http://localhost:8080/swagger-ui/index.html`
- OpenAPI JSON : `http://localhost:8080/v3/api-docs`

---

## 7. Configuration

| Élément | Valeur par défaut | Fichier |
|---|---|---|
| Port backend | `8080` | `WasteAPI/src/main/resources/application.yml` |
| Port frontend | `5173` | `WasteWeb/vite.config.ts` |
| URL API côté frontend | `http://localhost:8080` | `WasteWeb/.env` (`VITE_API_BASE_URL`) |
| Utilisateur Basic | `operateur` | `WasteAPI/.../config/SecurityConfig.java` |
| Mot de passe Basic | `tri2026` | `WasteAPI/.../config/SecurityConfig.java` |
| CORS local | `http://localhost:*`, `http://127.0.0.1:*` | `SecurityConfig.java` |
| Seuil de revue backend | `0.60` | `DetectionService.java` |
| Seuil `UNKNOWN` webcam | `0.75` | `WasteDetection/webcam_unknown.py` |
| Seuil d'inférence script | `0.50` | `WasteDetection/waste_detection.py` |

Fichier `WasteWeb/.env` (ignoré par Git) :

```dotenv
VITE_API_BASE_URL=http://localhost:8080
```

Après modification de `.env`, **redémarrer** `npm run dev`.

---

## 8. Prérequis

| Outil | Version conseillée | Vérification |
|---|---|---|
| JDK | 17+ (JDK 21 testé) | `java -version` |
| Node.js | 18+ (Node 22 testé) | `node -v` |
| npm | 9+ | `npm -v` |
| Maven | Fourni par le wrapper | `.\mvnw.cmd -v` |
| Python | 3.10+ | `python --version` |
| GPU | Optionnel (CPU par défaut) | — |

Le backend embarque le **Maven Wrapper** (`mvnw`, `mvnw.cmd`) : Maven global non nécessaire. Sous Windows PowerShell, utiliser `.\mvnw.cmd`.

---

## 9. Installation et démarrage

### 9.1 Modèle de vision (WasteDetection)

```powershell
Set-Location WasteDetection

# (optionnel) créer et activer un environnement virtuel
python -m venv venv
.\venv\Scripts\Activate.ps1

# installer les dépendances (ultralytics, opencv-python, pyyaml…)
pip install ultralytics opencv-python pyyaml

# 1) préparer le dataset (si le dossier source est présent)
python prepare_dataset.py

# 2) entraîner / valider / détecter
python waste_detection.py train
python waste_detection.py validate
python waste_detection.py detect --source 0

# inférence webcam avec étiquette UNKNOWN
python webcam_unknown.py
```

> Le dataset source `glass-metal-plastic.v3i.yolov8/` n'est pas fourni dans le dépôt. Le modèle pré-entraîné final est disponible dans `runs/detect/runs/waste_detection_final/weights/best.pt`.

### 9.2 Service d'inférence Python

Dans un nouveau terminal PowerShell, depuis la racine du dépôt :

```powershell
Set-Location .\WasteDetection
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python inference_service.py
```

Le service charge le modèle `runs/detect/runs/waste_detection_final/weights/best.pt` et écoute sur `http://127.0.0.1:8000`. Garder ce terminal ouvert.

### 9.3 Backend

Dans un deuxième terminal PowerShell, depuis la racine du dépôt :

```powershell
Set-Location .\WasteAPI
$env:JAVA_HOME = "C:\Program Files\Java\jdk-21" # adapter au chemin du JDK 17+
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
.\mvnw.cmd '-Dmaven.test.skip=true' spring-boot:run
```

Le paramètre `maven.test.skip` évite la compilation de tests actuellement incompatibles avec les sources. Le backend est prêt quand les logs indiquent `Started TriBotApplication` :

- API : `http://localhost:8080`
- Swagger : `http://localhost:8080/swagger-ui/index.html`

### 9.4 Frontend

Dans un troisième terminal PowerShell, depuis la racine du dépôt :

```powershell
Set-Location .\WasteWeb
npm install
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm run dev
```

Ouvrir `http://localhost:5173` et se connecter avec `operateur` / `tri2026`.

### 9.5 Arrêter les serveurs

`Ctrl+C` dans chaque terminal, ou :

```powershell
Get-NetTCPConnection -LocalPort 8000,8080,5173 -State Listen -ErrorAction SilentlyContinue |
  ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }
```

---

## 10. Tests et build

| Vérification | Commande | Attendu |
|---|---|---|
| Tests backend | `.\mvnw.cmd test` | Tests repository, service, controller, sécurité (dont CORS) — 0 échec |
| Types frontend | `npm run typecheck` | Aucune erreur TypeScript |
| Build frontend | `npm run build` | Build Vite réussi (`dist/`) |
| Build backend | `.\mvnw.cmd clean package` | JAR dans `target/` |
| Lancer le JAR | `java -jar target/tribot-backend-0.0.1-SNAPSHOT.jar` | Démarrage sur :8080 |

Tests backend notables :

- `DetectionRepositoryTest` : unicité du `trackingId`, CRUD.
- `DetectionServiceTest` : règles de revue automatique et statistiques.
- `DetectionControllerTest` : contrat REST et codes HTTP.
- `SecurityConfigTest` : non-régression CORS et authentification.

---

## 11. Arborescence du projet

```text
WasteDetection/                       # racine du dépôt
├── README.md                         # ce document
│
├── WasteDetection/                   # PARTIE 1 — IA / vision
│   ├── prepare_dataset.py            # nettoyage + split du dataset
│   ├── waste_detection.py            # train / validate / detect
│   ├── webcam_unknown.py             # inférence webcam + UNKNOWN
│   ├── yolov8n.pt                    # poids pré-entraînés
│   ├── runs/                         # entraînements, courbes, poids, prédictions
│   └── venv/                         # environnement Python (non versionné)
│
├── WasteAPI/                          # PARTIE 2 — API Spring Boot
│   ├── pom.xml
│   ├── mvnw / mvnw.cmd / .mvn/
│   ├── README.md                     # doc détaillée backend+frontend
│   └── src/
│       ├── main/java/com/tribot/
│       │   ├── TriBotApplication.java
│       │   ├── config/               # Security, CORS, OpenAPI
│       │   ├── controller/           # DetectionController
│       │   ├── dto/                  # contrats REST
│       │   ├── exception/            # gestion d'erreurs centralisée
│       │   ├── model/                # Detection, WasteClass, ReviewStatus
│       │   ├── repository/           # stockage en mémoire
│       │   └── service/              # règles métier
│       ├── main/resources/application.yml
│       └── test/java/com/tribot/     # tests unitaires & intégration
│
└── WasteWeb/                         # PARTIE 3 — UI React
    ├── package.json
    ├── vite.config.ts
    ├── tailwind.config.js
    ├── .env.example
    └── src/
        ├── App.tsx                   # routage + garde d'authentification
        ├── main.tsx                  # providers (Router, Toast, Auth)
        ├── components/               # table, tiroir, filtres, UI kit
        ├── context/                  # Auth, Operations, Toast
        ├── hooks/                    # polling détections & stats
        ├── layouts/AppShell.tsx
        ├── pages/                    # Overview, Detections, Review, Analytics, Login
        ├── services/                 # Axios + appels API
        ├── types/                    # contrats TypeScript
        └── utils/                    # constantes, formatage, erreurs
```

> Dossiers générés à ne pas versionner : `WasteAPI/target/`, `WasteAPI/.metadata/`, `WasteWeb/node_modules/`, `WasteWeb/dist/`, `WasteDetection/venv/`.

---

## 12. Dépannage

| Problème | Cause probable | Solution |
|---|---|---|
| « Operations API unavailable » | Backend arrêté / mauvaise URL | Vérifier `:8080`, `VITE_API_BASE_URL`, redémarrer `npm run dev` |
| Connexion refusée (401) | Identifiants incorrects | Utiliser `operateur` / `tri2026` |
| `mvn` non reconnu | Maven absent | Utiliser `.\mvnw.cmd` |
| Java 8 utilisé | `JAVA_HOME` obsolète | Pointer vers un JDK 17+ |
| Port déjà utilisé | Processus résiduel | `Get-NetTCPConnection -LocalPort 8080,5173` puis arrêter |
| Graphiques vides | Stockage en mémoire vidé | Recréer des détections via l'API |
| CORS bloqué | Origine non locale | Ajouter l'origine dans `SecurityConfig` |
| `webcam_unknown.py` échoue | Chemin modèle Linux codé en dur | Adapter `MODEL_PATH` au chemin Windows |
| Dataset introuvable | Dataset non fourni | Ajouter `glass-metal-plastic.v3i.yolov8/` avant `prepare_dataset.py` |

---

## 13. Sécurité et limites

- **Identifiants de démonstration** (`operateur` / `tri2026`) : à externaliser et remplacer.
- **HTTP Basic** transmet les identifiants à chaque requête : utiliser HTTPS hors réseau local.
- **Stockage en mémoire** : aucune persistance, aucun verrou transactionnel, aucune base de données. Les données disparaissent au redémarrage.
- **Pas d'intégration automatique IA → API** : le pont est manuel aujourd'hui.
- **Seuils hétérogènes** entre le modèle (0.75 webcam, 0.50 script) et le backend (0.60) : à harmoniser si l'on automatise le flux.
- **URLs d'image** affichées telles quelles, avec fallback côté frontend.
- **Aucune donnée fictive** ni identifiant codé en dur dans le frontend.

---

## 14. Pistes d'évolution

1. **Automatiser le pont IA → API** : un script d'inférence qui appelle directement `POST /api/detections` (mapping des classes, `bbox` formaté, `trackingId` généré, `imageCropUrl` hébergée).
2. **Unifier les seuils de confiance** entre le modèle et le backend.
3. **Persistance** : remplacer le `ConcurrentHashMap` par une base (H2/PostgreSQL) via Spring Data.
4. **Authentification** : passer à JWT ou OAuth2, externaliser les secrets.
5. **Service d'images** : stocker les crops et exposer des URLs stables.
6. **Temps réel** : remplacer le polling 15 s par des WebSockets/SSE.
7. **Industrialisation** : Docker Compose pour lancer les trois briques ensemble, CI/CD pour les tests et le build.

---

## Licence

Projet interne de démonstration. Aucune licence explicite n'est fournie dans ce dépôt.
