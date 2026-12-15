@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Meals
where node >nul 2>nul
if errorlevel 1 (
  echo Necesitas instalar Node.js ^(version LTS^). Se abre la pagina de descarga.
  echo Instalalo, cierra esta ventana y vuelve a abrir este archivo.
  start https://nodejs.org
  pause
  exit /b 1
)
if not exist node_modules\express (
  echo Instalando por primera vez, tarda un minuto...
  call npm install --omit=dev
  if errorlevel 1 goto fallo
)
if not exist data\leanmeals.db (
  call node --disable-warning=ExperimentalWarning seed.js
  if errorlevel 1 goto fallo
)
start "" cmd /c "timeout /t 3 >nul & start http://localhost:3000"
echo.
echo Meals funcionando en http://localhost:3000   ^(cierra esta ventana para apagarlo^)
node --disable-warning=ExperimentalWarning server.js
pause
exit /b

:fallo
echo.
echo Algo ha fallado. Haz una captura de esta ventana y envia el error.
pause
exit /b 1
