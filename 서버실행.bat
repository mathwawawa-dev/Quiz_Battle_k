@echo off
chcp 65001 >nul
cd /d "%~dp0"
title Quiz Battle K Server (5173)
echo.
echo [Quiz Battle K] 로컬 개발 서버를 시작합니다... (호스트 + 크롬북 손님 접속 허용)
echo 종료하려면 Ctrl+C를 누르거나 이 창을 닫으세요.
echo.
npm run dev -- --host --port 5173
pause
