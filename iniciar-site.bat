@echo off
chcp 65001 >nul
cls

echo.
echo ╔══════════════════════════════════════════╗
echo ║   🎨 CANVA PRO - Loja com PIX           ║
echo ╚══════════════════════════════════════════╝
echo.

echo Verificando Node.js...
node --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Node.js não está instalado!
    echo.
    echo Por favor, instale Node.js em: https://nodejs.org/
    pause
    exit /b 1
)

echo ✅ Node.js encontrado
echo.

echo Iniciando servidor...
echo.
echo 📍 Acesse: http://localhost:3001
echo 💳 PIX integrado com SyncPayments
echo.
echo Pressione Ctrl+C para parar o servidor
echo.

timeout /t 2 /nobreak
node server.js

pause
