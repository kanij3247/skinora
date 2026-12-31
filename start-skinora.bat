@echo off
setlocal
title Skinora Launcher

rem ============================================================
rem  Skinora - start the website on this computer
rem  Double-click this file. It will:
rem    1. check that MongoDB (the database) is running
rem    2. open the BACKEND  in its own window  (port 5000)
rem    3. open the FRONTEND in its own window  (port 5173)
rem    4. open http://localhost:5173 in your browser
rem  It never changes your data, settings or code.
rem  Optional: start-skinora.bat nobrowser   (skip step 4)
rem ============================================================

rem Always work from the folder this file is in
cd /d "%~dp0"

echo.
echo  ==============================================
echo    SKINORA - starting your website
echo  ==============================================
echo.

rem ---------- Check 1: Node.js / npm installed ----------
where npm >nul 2>&1
if errorlevel 1 goto :no_node
echo  [OK]   Node.js and npm found

rem ---------- Check 2: project packages installed ----------
if not exist "server\node_modules\" goto :no_packages
if not exist "client\node_modules\" goto :no_packages
echo  [OK]   Project packages installed

rem ---------- Check 3: backend settings file exists ----------
if not exist "server\.env" goto :no_env
echo  [OK]   Settings file server\.env found

rem ---------- Check 4: MongoDB is running ----------
sc query MongoDB 2>nul | find "RUNNING" >nul
if not errorlevel 1 goto :mongo_ok
rem Not running as a Windows service - maybe started another way?
netstat -ano | findstr /R /C:":27017 .*LISTENING" >nul
if not errorlevel 1 goto :mongo_ok
goto :no_mongo
:mongo_ok
echo  [OK]   MongoDB database is running
echo.

rem ---------- Start the BACKEND (port 5000) ----------
netstat -ano | findstr /R /C:":5000 .*LISTENING" >nul
if not errorlevel 1 (
  echo  [SKIP] Backend is already running on port 5000
  goto :frontend
)
echo  [....] Starting backend in a new window...
start "Skinora Backend - port 5000 - keep this window open" /D "%~dp0." cmd /k npm run dev:server

rem Wait up to 40 seconds for the backend to be ready
set /a WAITED=0
:wait_backend
ping -n 2 127.0.0.1 >nul
set /a WAITED+=1
netstat -ano | findstr /R /C:":5000 .*LISTENING" >nul
if not errorlevel 1 goto :backend_ready
if %WAITED% GEQ 40 goto :backend_slow
goto :wait_backend
:backend_ready
echo  [OK]   Backend is ready on http://localhost:5000
goto :frontend
:backend_slow
echo  [WARN] The backend has not started after 40 seconds.
echo         Look at the "Skinora Backend" window for an error message.
echo         Starting the frontend anyway...

:frontend
rem ---------- Start the FRONTEND (port 5173) ----------
netstat -ano | findstr /R /C:":5173 .*LISTENING" >nul
if not errorlevel 1 (
  echo  [SKIP] Frontend is already running on port 5173
  goto :done
)
echo  [....] Starting frontend in a new window...
start "Skinora Frontend - port 5173 - keep this window open" /D "%~dp0." cmd /k npm run dev:client

set /a WAITED=0
:wait_frontend
ping -n 2 127.0.0.1 >nul
set /a WAITED+=1
netstat -ano | findstr /R /C:":5173 .*LISTENING" >nul
if not errorlevel 1 goto :frontend_ready
if %WAITED% GEQ 40 goto :frontend_slow
goto :wait_frontend
:frontend_ready
echo  [OK]   Frontend is ready on http://localhost:5173
goto :done
:frontend_slow
echo  [WARN] The frontend has not started after 40 seconds.
echo         Look at the "Skinora Frontend" window for an error message.

:done
echo.
echo  ==============================================
echo    Skinora is running!
echo.
echo    Website:  http://localhost:5173
echo    Admin:    http://localhost:5173/admin
echo.
echo    Keep the two server windows open while you use the site.
echo    To stop the website, close those two windows.
echo  ==============================================
echo.
if /i not "%~1"=="nobrowser" start "" "http://localhost:5173"
echo  This launcher window can be closed now.
pause
exit /b 0

rem ================= Error messages =================
:no_node
echo  [ERROR] Node.js / npm was not found.
echo          Install Node.js 20 or newer from https://nodejs.org
echo          then double-click this file again.
goto :fail

:no_packages
echo  [ERROR] The project packages are not installed yet.
echo          Open a terminal in this folder and run:
echo              npm run install:all
echo          then double-click this file again.
goto :fail

:no_env
echo  [ERROR] The settings file server\.env is missing.
echo          Copy server\.env.example to server\.env and fill in your values
echo          as explained in README.md, then double-click this file again.
goto :fail

:no_mongo
echo  [ERROR] MongoDB is NOT running, so the website cannot start.
echo.
echo          How to start it:
echo           1. Press the Windows key, type  Services  and open it.
echo           2. Find  MongoDB Server  in the list.
echo           3. Right-click it and choose  Start.
echo          Or open PowerShell as Administrator and run:  net start MongoDB
echo.
echo          Then double-click this file again.
goto :fail

:fail
echo.
echo  Nothing was started. Your data has not been changed.
echo.
pause
exit /b 1
