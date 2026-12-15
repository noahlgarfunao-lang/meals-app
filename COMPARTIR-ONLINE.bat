@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Meals online (temporal)
where node >nul 2>nul || (echo Instala Node.js LTS primero: https://nodejs.org & pause & exit /b 1)
if not exist node_modules\express (call npm install --omit=dev)
if not exist data\leanmeals.db (call node --disable-warning=ExperimentalWarning seed.js)
if not exist cloudflared.exe (
  echo Descargando cloudflared ^(una sola vez, unos 30 MB^)...
  curl -L -o cloudflared.exe https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe
)
set TRUST_PROXY=1
set DEMO_AUTOVERIFY=1
start "Meals servidor" cmd /k node --disable-warning=ExperimentalWarning server.js
echo.
echo Espera unos 20 segundos. Abajo saldra una direccion https://algo.trycloudflare.com : esa es la que compartes.
echo Funciona mientras esta ventana y la del servidor sigan abiertas y el PC encendido.
timeout /t 20 >nul
cloudflared.exe tunnel --url http://localhost:3000
pause
