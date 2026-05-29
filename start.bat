@echo off
echo.
echo  ====================================
echo   SquadUp MVP - Demarrage
echo  ====================================
echo.
echo  Ouvre ton navigateur sur :
echo.
echo    http://localhost:3001
echo.
echo  Compte demo : axel@demo.com / demo123
echo.
echo  (Ferme cette fenetre pour arreter)
echo  ====================================
echo.

cd /d "%~dp0"
"C:\Program Files\nodejs\node.exe" server/server.js
pause
