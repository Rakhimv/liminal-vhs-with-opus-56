@echo off
rem Runs the game on the NVIDIA GPU with the browser frame cap removed
set "C=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
set "U=file:///%~dp0Liminal.html"
set "U=%U:\=/%"
start "" "%C%" --user-data-dir="%~dp0.chrome-profile" --no-first-run --no-default-browser-check --start-fullscreen --force_high_performance_gpu --use-angle=d3d11 --disable-gpu-vsync --disable-frame-rate-limit --app="%U%"
