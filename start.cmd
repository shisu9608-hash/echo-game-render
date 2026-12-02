@echo off
setlocal
cd /d "%~dp0"

set "NODE=%USERPROFILE%\.dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe"
if not exist "%NODE%" set "NODE=node"

start "echo-server" /min "%NODE%" server.mjs 8848
timeout /t 2 >nul
start "" "http://127.0.0.1:8848/"

echo.
echo   服务器已起在 http://127.0.0.1:8848/
echo.
echo   同一台电脑：再开一个浏览器窗口，打开同一个地址，选另一个身份。
echo   两台电脑：  一方点「创建联机房间」，把六位房间码给对方。
echo               对方在浏览器里打开 http://你的地址:8848/ 输入房间码。
echo               跨机器需要把这个端口暴露出去（见 README）。
echo.
echo   关掉那个最小化的黑窗口就停了服务。
pause
