@echo off
REM Abre el prototipo web de Gym Coopernal con un servidor local (jwebserver, incluido en Java 18 o superior).
REM Asi funciona igual en Edge, Chrome y Firefox. Para detener el servidor, cierra la ventana "Servidor Gym Coopernal".
cd /d "%~dp0"
start "Servidor Gym Coopernal" jwebserver -p 8080 -d "%CD%"
timeout /t 2 >nul
start "" "http://localhost:8080/login.html"
