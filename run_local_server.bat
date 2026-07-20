@echo off
cd /d "%~dp0"
echo.
echo  심야식당 프로토타입 서버를 시작합니다.
echo  브라우저에서 http://localhost:8000 로 접속하세요.
echo  종료하려면 이 창에서 Ctrl+C를 누르세요.
echo.
py -m http.server 8000 2>nul
if errorlevel 1 python -m http.server 8000
pause
