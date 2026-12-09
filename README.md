# TriBot — Plateforme de détection et de supervision du tri des déchets

TriBot est une plateforme complète de **détection en temps réel**, de **revue humaine** et de **supervision** du tri des déchets. Elle combine trois services :

| Service | Rôle | Technologie | Port |
|---|---|---|---|
| `WasteDetection/` | Modèle de vision (détection des déchets) + service d'inférence | Python, FastAPI, Ultralytics YOLOv8, OpenCV | `8000` |
| `WasteAPI/` | API REST sécurisée, règles métier, persistance, statistiques | Java 17+, Spring Boot 3.3.5, Spring Security, H2 | `8080` |
| `WasteWeb/` | Poste d'opération web (caméra live, registre, revue, analytics) | React 18, TypeScript, Vite, Tailwind CSS | `5173` |

Dépôt GitHub : **https://github.com/Omar-khecharem/TriBot**

---

## Sommaire

1. [Fonctionnalités](#1-fonctionnalités)
2. [Architecture et flux de données](#2-architecture-et-flux-de-données)
3. [Prérequis](#3-prérequis)
4. [Installation pas à pas (débutant)](#4-installation-pas-à-pas-débutant)
5. [Démarrage rapide (run-all.bat)](#5-démarrage-rapide-run-allbat)
6. [Démarrage manuel (3 terminaux)](#6-démarrage-manuel-3-terminaux)
7. [Compte de démonstration](#7-compte-de-démonstration)
8. [Configuration](#8-configuration)
9. [Utiliser l'application](#9-utiliser-lapplication)
10. [API REST](#10-api-rest)
11. [Tests et build](#11-tests-et-build)
12. [Structure du projet](#12-structure-du-projet)
13. [Dépannage](#13-dépannage)
14. [Publier / mettre à jour le projet sur GitHub](#14-publier--mettre-à-jour-le-projet-sur-github)
15. [Sécurité et limites](#15-sécurité-et-limites)

---

## 1. Fonctionnalités

- **Détection live par webcam** : le navigateur capture des images, les envoie au backend, qui les transmet au service Python YOLOv8.
- **Suivi des objets (tracking)** : chaque objet détecté reçoit un identifiant suivi dans le temps.
- **Vignettes de détection** : chaque objet enregistré conserve son image recadrée (data URL JPEG stockée en base).
- **Registre des détections** : recherche, filtres par matière et par statut, tri, pagination, détail.
- **Revue humaine** : valider, rejeter ou corriger la matière d'une détection.
- **Historique des décisions** : liste des dernières décisions avec heure et vignette.
- **Suppression de l'historique** : bouton « Clear history » pour effacer toutes les détections et décisions.
- **Analytics** : répartition des matières, activité, distribution de confiance, indicateurs de qualité.
- **Monitoring système** : état des services (Python, backend, base de données).
- **Persistance réelle** : base H2 sur fichier, les données survivent au redémarrage.

---

## 2. Architecture et flux de données

```text
┌────────────────────────────┐   images (webcam)   ┌────────────────────────────┐
│  WasteWeb (React, :5173)   │ ──────────────────► │  WasteAPI (Spring, :8080)  │
│  caméra + suivi + revue    │ ◄────────────────── │  règles métier + H2        │
└────────────────────────────┘   JSON (Basic Auth) └─────────────┬──────────────┘
                                                                  │ multipart
                                                                  ▼
                                                   ┌────────────────────────────┐
                                                   │ WasteDetection (:8000)     │
                                                   │ FastAPI + YOLOv8           │
                                                   └────────────────────────────┘
```

- Le **frontend** ne parle jamais directement au modèle Python.
- Le **backend** est le seul service qui persiste les données (base H2 dans `WasteAPI/data/`).
- Le **service Python** est sans état : il reçoit une image et renvoie les prédictions.

---

## 3. Prérequis

Un PC Windows 10/11 suffit. Il n'est **pas nécessaire** d'installer Maven : le projet embarque le *Maven Wrapper* (`mvnw.cmd`).

| Outil | Version conseillée | Téléchargement | Vérification |
|---|---|---|---|
| Git | Dernière version | https://git-scm.com/download/win | `git --version` |
| Node.js (inclut npm) | 20 LTS ou 22 LTS | https://nodejs.org/ | `node -v` et `npm -v` |
| JDK (Java) | 17 ou 21 (21 conseillé) | https://adoptium.net/ | `java -version` |
| Python | 3.10 à 3.13 (3.13 testé) | https://www.python.org/downloads/windows/ | `python --version` |
| Webcam | — | — | Pour la détection live |
| Éditeur (optionnel) | VS Code | https://code.visualstudio.com/ | — |

> **Important Windows** : après chaque installation, **fermez puis rouvrez** PowerShell (ou le terminal) pour que les commandes soient reconnues.

---

## 4. Installation pas à pas (débutant)

Cette section suppose que vous partez d'un PC vierge. Suivez les étapes dans l'ordre.

### 4.1 Installer Git

1. Téléchargez Git pour Windows : https://git-scm.com/download/win
2. Lancez l'installateur et cliquez sur **Next** à chaque écran (les options par défaut conviennent).
3. Ouvrez **PowerShell** et vérifiez :

```powershell
git --version
```

Vous devez voir quelque chose comme `git version 2.x.x`.

### 4.2 Installer Node.js

1. Téléchargez la version **LTS** : https://nodejs.org/
2. Installez en laissant les options par défaut (npm est inclus).
3. Fermez puis rouvrez PowerShell, puis vérifiez :

```powershell
node -v
npm -v
```

> Si `npm` n'est pas reconnu, redémarrez le PC ou rouvrez le terminal.

### 4.3 Installer Java (JDK 21)

1. Téléchargez **Eclipse Temurin 21 (LTS)** : https://adoptium.net/
2. Installez-le (notez le dossier d'installation, par exemple `C:\Program Files\Eclipse Adoptium\jdk-21.0.x-hotspot`).
3. Vérifiez l'installation :

```powershell
java -version
```

La sortie doit indiquer une version `17` ou `21`. Si vous voyez `1.8` ou `1.7`, c'est un vieux Java : définissez `JAVA_HOME` (étape suivante).

**Définir `JAVA_HOME` (fortement conseillé)** — adaptez le chemin :

```powershell
$env:JAVA_HOME = "C:\Program Files\Eclipse Adoptium\jdk-21.0.x-hotspot"
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
java -version
```

Pour le rendre permanent (recommandé) :

1. Ouvrez le menu Démarrer → tapez **variables d'environnement** → **Modifier les variables d'environnement système**.
2. Cliquez sur **Variables d'environnement…**.
3. Dans « Variables système », cliquez **Nouvelle…** :
   - Nom : `JAVA_HOME`
   - Valeur : le dossier du JDK (sans `\bin`).
4. Sélectionnez la variable `Path` → **Modifier…** → **Nouveau** → saisissez `%JAVA_HOME%\bin` → **OK**.
5. Fermez et rouvrez PowerShell, puis `java -version`.

> Vous pouvez aussi utiliser un JDK fourni par VS Code (dossier `.jdks`), mais `JAVA_HOME` doit pointer vers un JDK **17+**.

### 4.4 Installer Python

1. Téléchargez Python 3.11, 3.12 ou 3.13 : https://www.python.org/downloads/windows/
2. **Cochez impérativement** ✅ **« Add python.exe to PATH »** au premier écran, puis **Install Now**.
3. Fermez et rouvrez PowerShell, puis vérifiez :

```powershell
python --version
pip --version
```

> Si `python` ouvre le Microsoft Store, c'est le raccourci « App execution alias ». Désactivez-le dans **Paramètres → Applications → Paramètres avancés des applications → Alias d'exécution d'application**, puis réinstallez Python en cochant « Add to PATH ».

### 4.5 Récupérer le projet

**Option A — avec Git (recommandé)**

```powershell
cd "C:\Users\VotreNom\Desktop"
git clone https://github.com/Omar-khecharem/TriBot.git
cd TriBot
```

**Option B — sans Git**

1. Ouvrez https://github.com/Omar-khecharem/TriBot
2. Cliquez sur **Code → Download ZIP**
3. Décompressez l'archive, puis ouvrez un terminal dans le dossier `TriBot`.

### 4.6 Installer les dépendances Python

Ouvrez PowerShell **dans le dossier du projet** :

```powershell
cd WasteDetection
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

> Si PowerShell refuse d'activer l'environnement virtuel (« l'exécution de scripts est désactivée »), lancez une fois :
>
> ```powershell
> Set-ExecutionPolicy -Scope CurrentUser -ExecutionPolicy RemoteSigned
> ```
>
> Puis relancez `.\.venv\Scripts\Activate.ps1`.
>
> Sous `cmd.exe`, utilisez `.venv\Scripts\activate.bat`.

Le modèle entraîné est déjà fourni à l'emplacement :
`WasteDetection/runs/detect/runs/waste_detection_final/weights/best.pt`.
Vous pouvez le remplacer ou définir `YOLO_MODEL_PATH` (voir [Configuration](#8-configuration)).

### 4.7 Configurer le frontend

Le fichier `WasteWeb/.env` indique l'adresse du backend. Créez-le à partir de l'exemple si nécessaire :

```powershell
cd ..\WasteWeb
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

Contenu attendu :

```dotenv
VITE_API_BASE_URL=http://localhost:8080
```

### 4.8 Installer les dépendances Node (première fois)

```powershell
npm install
```

---

## 5. Démarrage rapide (run-all.bat)

Le plus simple pour un débutant : **double-cliquez sur `run-all.bat`** à la racine du projet.

Le script :

1. détecte un environnement Python (`.venv`, `venv` ou Python global) ;
2. détecte `JAVA_HOME` (JDK 21/20/17) ;
3. installe `npm install` si `node_modules` est absent ;
4. crée `WasteWeb/.env` s'il manque ;
5. ouvre 3 fenêtres : **Python (8000)**, **Spring Boot (8080)**, **Vite (5173)** ;
6. ouvre le navigateur sur http://localhost:5173.

> Laissez les 3 fenêtres ouvertes. Fermer une fenêtre arrête le service correspondant.

---

## 6. Démarrage manuel (3 terminaux)

Utile si vous voulez voir les logs ou relancer un service isolément.

### Terminal 1 — Service d'inférence Python (port 8000)

```powershell
cd WasteDetection
.\.venv\Scripts\Activate.ps1
python inference_service.py
```

Attendu : le service charge le modèle et écoute sur `http://127.0.0.1:8000`.
Vérification : ouvrez http://localhost:8000/health → `{"status":"ok", ...}`.

### Terminal 2 — Backend Spring Boot (port 8080)

```powershell
cd WasteAPI
$env:JAVA_HOME = "C:\Program Files\Eclipse Adoptium\jdk-21.0.x-hotspot"  # adaptez
$env:Path = "$env:JAVA_HOME\bin;$env:Path"
.\mvnw.cmd -DskipTests spring-boot:run
```

Attendu : `Started TriBotApplication` dans les logs.

- API : http://localhost:8080
- Swagger : http://localhost:8080/swagger-ui/index.html

### Terminal 3 — Frontend Vite (port 5173)

```powershell
cd WasteWeb
npm run dev
```

Ouvrez http://localhost:5173.

### Arrêter les services

`Ctrl+C` dans chaque terminal, ou :

```powershell
Get-NetTCPConnection -LocalPort 8000,8080,5173 -State Listen -ErrorAction SilentlyContinue |
  ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }
```

---

## 7. Compte de démonstration

Défini dans `WasteAPI/src/main/java/com/tribot/config/SecurityConfig.java` :

```text
Utilisateur : operateur
Mot de passe : tri2026
```

> Identifiants de démonstration : à remplacer et externaliser avant tout déploiement réel.

---

## 8. Configuration

| Élément | Valeur par défaut | Où |
|---|---|---|
| Port Python | `8000` | `WasteDetection/inference_service.py` (variable `INFERENCE_PORT`) |
| Port backend | `8080` | `WasteAPI/src/main/resources/application.yml` |
| Port frontend | `5173` | `WasteWeb/vite.config.ts` |
| URL API frontend | `http://localhost:8080` | `WasteWeb/.env` |
| Utilisateur / mot de passe | `operateur` / `tri2026` | `SecurityConfig.java` |
| Seuil de revue backend | `0.60` | `application.yml` (`TRIBOT_REVIEW_CONFIDENCE_THRESHOLD`) |
| Base de données | fichier H2 | `WasteAPI/data/tribot.mv.db` |
| Modèle YOLO | `runs/.../best.pt` | `YOLO_MODEL_PATH` (variable d'environnement) |

Variables utiles du service Python :

```powershell
$env:YOLO_MODEL_PATH  = "C:\chemin\vers\best.pt"
$env:YOLO_DEVICE      = "cpu"     # ou "0" pour un GPU NVIDIA CUDA
$env:YOLO_IMAGE_SIZE  = "416"
$env:INFERENCE_PORT   = "8000"
```

---

## 9. Utiliser l'application

1. Connectez-vous avec `operateur` / `tri2026`.
2. Page **Overview** : démarrez la caméra, lancez la détection live, sélectionnez des objets, puis **Save selected**.
3. Page **Detections** : retrouvez le registre, les vignettes, les filtres et le détail.
4. Page **Review Center** : validez ou rejetez les détections incertaines. La section **Recent decisions** affiche l'historique et propose le bouton **Clear history**.
5. Page **Analytics** : analysez la répartition des matières et la qualité du modèle.
6. Page **System Monitor** : vérifiez l'état des services.

> Le bouton **Clear history** supprime **définitivement** toutes les détections et décisions de revue. Une confirmation est demandée.

---

## 10. API REST

Toutes les routes `/api/**` exigent une authentification **HTTP Basic**.

| Méthode | Route | Description |
|---|---|---|
| `GET` | `/api/detections` | Liste des détections (filtres `classPredicted`, `reviewStatus`) |
| `GET` | `/api/detections/stats` | Statistiques globales |
| `GET` | `/api/detections/history?limit=8` | Dernières décisions de revue |
| `GET` | `/api/detections/{id}` | Détail d'une détection |
| `POST` | `/api/detections` | Créer une détection |
| `PUT` | `/api/detections/{id}` | Valider / rejeter / corriger |
| `DELETE` | `/api/detections/{id}` | Supprimer une détection |
| `DELETE` | `/api/detections` | **Supprimer tout l'historique** |
| `POST` | `/api/vision/infer` | Inférence d'une image (proxy vers Python) |
| `POST` | `/api/vision/detections` | Enregistrer des détections issues du live |

Exemple PowerShell :

```powershell
$token = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes('operateur:tri2026'))
$headers = @{ Authorization = "Basic $token" }

# Lister
Invoke-RestMethod -Uri 'http://localhost:8080/api/detections' -Headers $headers
```

Documentation interactive : http://localhost:8080/swagger-ui/index.html

---

## 11. Tests et build

| Vérification | Commande | Dossier |
|---|---|---|
| Types + build frontend | `npm run typecheck` puis `npm run build` | `WasteWeb` |
| Compilation backend | `.\mvnw.cmd -DskipTests compile` | `WasteAPI` |
| Tests backend | `.\mvnw.cmd test` | `WasteAPI` |
| Tests Python | `python -m pytest` | `WasteDetection` |
| Build backend (JAR) | `.\mvnw.cmd clean package` | `WasteAPI` |

Lancer le JAR produit :

```powershell
java -jar target/tribot-backend-0.0.1-SNAPSHOT.jar
```

---

## 12. Structure du projet

```text
TriBot/
├── README.md
├── run-all.bat                     # lanceur Windows des 3 services
│
├── WasteDetection/                 # IA / vision
│   ├── inference_service.py        # service FastAPI (port 8000)
│   ├── waste_detection.py          # train / validate / detect
│   ├── webcam_unknown.py           # démo webcam avec classe UNKNOWN
│   ├── prepare_dataset.py          # préparation du dataset
│   ├── requirements.txt
│   ├── tests/                      # tests pytest
│   ├── yolov8n.pt                  # poids de base
│   └── runs/detect/runs/waste_detection_final/weights/best.pt
│
├── WasteAPI/                       # backend Spring Boot
│   ├── mvnw / mvnw.cmd / .mvn/     # Maven Wrapper (Maven non requis)
│   ├── pom.xml
│   └── src/main/java/com/tribot/
│       ├── config/                 # Security, CORS, OpenAPI
│       ├── controller/             # DetectionController
│       ├── dto/                    # contrats REST
│       ├── model/                  # Detection, WasteClass, ReviewStatus
│       ├── repository/             # JPA + store
│       ├── service/                # règles métier
│       └── vision/                 # proxy Python + sauvegarde live
│
└── WasteWeb/                       # frontend React
    ├── package.json
    ├── vite.config.ts
    ├── .env.example
    └── src/
        ├── pages/                  # Overview, Detections, Review, Analytics, System
        ├── components/
        ├── hooks/
        ├── services/
        ├── context/
        ├── lib/
        └── types/
```

> Ne sont **pas** versionnés : `node_modules/`, `dist/`, `target/`, `venv/`, `.venv/`, `WasteAPI/data/`, les datasets et les sorties d'entraînement (`runs/`, sauf `best.pt`).

---

## 13. Dépannage

| Problème | Cause probable | Solution |
|---|---|---|
| `python` n'est pas reconnu | Python absent du PATH | Réinstaller en cochant « Add python.exe to PATH », rouvrir le terminal |
| `python` ouvre le Microsoft Store | Alias d'exécution Windows | Désactiver l'alias puis réinstaller Python |
| `npm` n'est pas reconnu | Node pas encore dans le PATH | Redémarrer le PC / rouvrir PowerShell |
| Activation venv bloquée | Politique PowerShell | `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` |
| `java -version` affiche 1.8 | Mauvais Java dans le PATH | Définir `JAVA_HOME` vers un JDK 17/21 |
| Backend ne démarre pas | Port 8080 occupé | Arrêter l'ancien processus (voir ci-dessous) |
| « Operations API unavailable » | Backend arrêté / mauvaise URL | Vérifier `:8080` et `WasteWeb/.env` |
| 401 à la connexion | Identifiants incorrects | `operateur` / `tri2026` |
| Webcam indisponible | Permission navigateur / caméra occupée | Autoriser la caméra, fermer les autres applications |
| Modèle introuvable | `best.pt` absent ou mauvais chemin | Vérifier `runs/.../best.pt` ou définir `YOLO_MODEL_PATH` |
| Vignettes absentes | Détection enregistrée avant le correctif | Enregistrer de nouvelles détections depuis le live |
| Réinitialiser la base | Données de test à effacer | `Clear history` ou arrêter le backend et supprimer `WasteAPI/data/tribot.mv.db` |

Libérer un port occupé :

```powershell
Get-NetTCPConnection -LocalPort 8080 -State Listen -ErrorAction SilentlyContinue |
  ForEach-Object { Stop-Process -Id $_.OwningProcess -Force }
```

---

## 14. Publier / mettre à jour le projet sur GitHub

Le dépôt cible est : **https://github.com/Omar-khecharem/TriBot**

### 14.1 Se placer dans le dossier du projet

```powershell
cd "C:\chemin\vers\TriBot"
```

### 14.2 Vérifier ce qui sera publié

```powershell
git status
```

Assurez-vous que les dossiers lourds ou sensibles **ne sont pas** listés :
`node_modules/`, `dist/`, `target/`, `venv/`, `.venv/`, `WasteAPI/data/`, `WasteWeb/.env`.

Le fichier `WasteWeb/.env` est ignoré : seul `.env.example` est publié.

### 14.3 Premier envoi (dépôt déjà initialisé)

Si le dossier possède déjà un dépôt Git avec le bon `origin` :

```powershell
git add .
git commit -m "Description de vos changements"
git branch -M main
git push -u origin main
```

Si le dépôt distant n'est pas encore configuré :

```powershell
git init
git remote add origin https://github.com/Omar-khecharem/TriBot.git
git add .
git commit -m "Initial commit"
git branch -M main
git push -u origin main
```

Si le dépôt distant existe déjà et est vide, utilisez plutôt :

```powershell
git remote add origin https://github.com/Omar-khecharem/TriBot.git
git pull origin main --allow-unrelated-histories
git push -u origin main
```

### 14.4 Authentification GitHub

GitHub **n'accepte plus le mot de passe du compte** en HTTPS. Utilisez un **Personal Access Token (PAT)** :

1. GitHub → **Settings** → **Developer settings** → **Personal access tokens** → **Tokens (classic)**.
2. **Generate new token (classic)**, cochez le scope **`repo`**, générez et copiez le token.
3. Lors du `git push`, saisissez :
   - **Username** : votre nom d'utilisateur GitHub (`Omar-khecharem`)
   - **Password** : collez le **token** (pas votre mot de passe)

Alternative avec GitHub CLI :

```powershell
winget install --id GitHub.cli
gh auth login
gh repo view Omar-khecharem/TriBot
```

> Ne publiez **jamais** un token, un mot de passe ou un fichier `.env` dans le dépôt.

### 14.5 Mises à jour suivantes

```powershell
git add .
git commit -m "Votre message"
git push
```

Si le serveur refuse car le dépôt distant a avancé :

```powershell
git pull --rebase origin main
git push
```

### 14.6 Fichiers volumineux

Le modèle `best.pt` (~6 Mo) est inclus. Pour des fichiers **> 100 Mo**, utilisez **Git LFS** :

```powershell
git lfs install
git lfs track "*.pt"
git add .gitattributes
git commit -m "Track model weights with Git LFS"
```

### 14.7 Vérifier le résultat

Ouvrez https://github.com/Omar-khecharem/TriBot et vérifiez que les trois dossiers (`WasteDetection`, `WasteAPI`, `WasteWeb`) et le `README.md` sont présents.

---

## 15. Sécurité et limites

- **Identifiants de démonstration** (`operateur` / `tri2026`) : à externaliser avant production.
- **HTTP Basic** : utiliser HTTPS hors réseau local.
- **Base H2** : adaptée à la démonstration ; pour la production, migrer vers PostgreSQL.
- **Images stockées en base** : les vignettes sont des data URLs (base64). Pour de gros volumes, préférer un stockage objet (S3/MinIO).
- **Secrets** : ne jamais versionner `.env`, tokens ou clés.
- **Modèle** : les performances dépendent du dataset et des conditions d'éclairage.

<p align="center">
  <strong>ENIG × ISIMG</strong>
  <br/>
  <sub>Developed by Omar Khecharem & Mayssa AbdElHak</sub>
  <br/>
  <sub>Academic Collaboration</sub>
  <br/><br/>
  <sub>Made with 💖</sub>
</p>

---

## Licence

Projet de démonstration / académique. Aucune licence explicite n'est fournie.
