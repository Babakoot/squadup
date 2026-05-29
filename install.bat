@echo off
echo.
echo  ====================================
echo   SquadUp MVP - Installation
echo  ====================================
echo.

cd /d "%~dp0"

echo  Installation des dependances...
"C:\Program Files\nodejs\npm.cmd" install

echo.
echo  ====================================
echo   Installation terminee !
echo   Lance maintenant : start.bat
echo  ====================================
echo.
pause
