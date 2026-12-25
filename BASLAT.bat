@echo off
rem Siteyi bu bilgisayarda acar. Kamera ve kart, cift tiklanan dosyada degil, bu adreste calisir.
cd /d "%~dp0"
title AFI
if not exist "afi\sunucu.ps1" goto :olmadi
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0afi\sunucu.ps1"
if %errorlevel%==0 goto :eof

rem PowerShell engelliyse Python ile dene
where py >nul 2>nul
if errorlevel 1 goto :olmadi
start "" cmd /c "timeout /t 2 >nul & start http://localhost:8140/"
py -3 -m http.server 8140 --bind 127.0.0.1
goto :eof

:olmadi
echo.
echo Baslatici calismadi.
echo Zip dosyasini once bir klasore cikar, sonra o klasordeki BASLAT.bat dosyasina tikla.
echo Okul bilgisayarinda PowerShell kapaliysa ogretmenine haber ver.
echo.
pause
