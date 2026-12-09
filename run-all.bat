@echo off
setlocal EnableExtensions
title TriBot - Launch Pad
chcp 65001 >nul

set "ROOT=%~dp0"

set "PYTHON_CMD=python"
if exist "%ROOT%WasteDetection\venv\Scripts\python.exe" set "PYTHON_CMD=%ROOT%WasteDetection\venv\Scripts\python.exe"
if exist "%ROOT%WasteDetection\.venv\Scripts\python.exe" set "PYTHON_CMD=%ROOT%WasteDetection\.venv\Scripts\python.exe"

if exist "C:\Program Files\Java\jdk-21\bin\java.exe" set "JAVA_HOME=C:\Program Files\Java\jdk-21"
if not defined JAVA_HOME if exist "C:\Program Files\Java\jdk-17\bin\java.exe" set "JAVA_HOME=C:\Program Files\Java\jdk-17"
if not defined JAVA_HOME if exist "C:\Program Files\Java\jdk-20\bin\java.exe" set "JAVA_HOME=C:\Program Files\Java\jdk-20"
if not defined JAVA_HOME if exist "%USERPROFILE%\.jdks\ms-17.0.18\bin\java.exe" set "JAVA_HOME=%USERPROFILE%\.jdks\ms-17.0.18"

if not defined JAVA_HOME (
  where java >nul 2>nul
  if errorlevel 1 (
    echo [ERREUR] Java introuvable. Installez un JDK 17 ou 21 :
    echo     https://adoptium.net
    echo Puis definissez JAVA_HOME vers le dossier du JDK.
    pause
    exit /b 1
  )
  echo [ATTENTION] JAVA_HOME non defini : le Java du PATH sera utilise.
  echo             Verifiez qu'il s'agit bien d'un JDK 17+ et non de Java 8.
)

echo.
echo ==================================================
echo    TriBot - demarrage des 3 services
echo ==================================================
echo    Python inference : http://localhost:8000
echo    Spring backend   : http://localhost:8080
echo    Web frontend     : http://localhost:5173
if defined JAVA_HOME echo    JAVA_HOME        : %JAVA_HOME%
echo ==================================================
echo.

if not exist "%ROOT%WasteDetection\inference_service.py" (
  echo [ERREUR] Dossier WasteDetection introuvable a cote de ce fichier.
  pause
  exit /b 1
)
if not exist "%ROOT%WasteAPI\mvnw.cmd" (
  echo [ERREUR] Dossier WasteAPI introuvable a cote de ce fichier.
  pause
  exit /b 1
)
if not exist "%ROOT%WasteWeb\package.json" (
  echo [ERREUR] Dossier WasteWeb introuvable a cote de ce fichier.
  pause
  exit /b 1
)

if not exist "%ROOT%WasteDetection\venv\Scripts\python.exe" if not exist "%ROOT%WasteDetection\.venv\Scripts\python.exe" (
  where python >nul 2>nul
  if errorlevel 1 (
    echo [ERREUR] Python introuvable. Installez Python 3.10+ puis :
    echo     cd WasteDetection
    echo     python -m venv .venv
    echo     .venv\Scripts\pip install -r requirements.txt
    pause
    exit /b 1
  )
)

where npm >nul 2>nul
if errorlevel 1 (
  echo [ERREUR] Node.js / npm introuvable. Installez Node.js 18+ puis relancez.
  pause
  exit /b 1
)

if not exist "%ROOT%WasteWeb\.env" if exist "%ROOT%WasteWeb\.env.example" (
  copy /Y "%ROOT%WasteWeb\.env.example" "%ROOT%WasteWeb\.env" >nul
)

if not exist "%ROOT%WasteWeb\node_modules" (
  echo Installation des dependances frontend [npm install]...
  pushd "%ROOT%WasteWeb"
  call npm install
  popd
)

echo [1/3] Lancement du service d'inference Python...
start "TriBot - Python Inference" /D "%ROOT%WasteDetection" cmd /k "%PYTHON_CMD%" inference_service.py
timeout /t 2 >nul

echo [2/3] Lancement du backend Spring Boot...
start "TriBot - Spring Backend" /D "%ROOT%WasteAPI" cmd /k mvnw.cmd spring-boot:run
timeout /t 2 >nul

echo [3/3] Lancement du frontend Vite...
start "TriBot - Web Frontend" /D "%ROOT%WasteWeb" cmd /k npm run dev
timeout /t 6 >nul

echo Ouverture du navigateur sur http://localhost:5173
start "" http://localhost:5173

echo.
echo Les 3 services tournent dans leurs propres fenetres.
echo Fermez une fenetre pour arreter le service correspondant.
echo.
pause
endlocal
