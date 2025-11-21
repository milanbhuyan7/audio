@echo off
REM WARNING: Console mode does not work on Windows due to signal handling limitations
REM Use dev mode instead: run_dev.bat
REM Or use WSL for console mode: wsl uv run python src/agent.py console

echo.
echo ERROR: Console mode is not supported on Windows
echo.
echo Windows has signal handling limitations that prevent console mode from working.
echo.
echo Please use one of these alternatives:
echo   1. Dev mode (recommended):  run_dev.bat
echo   2. WSL console mode:        wsl uv run python src/agent.py console
echo.
echo See WINDOWS_SETUP.md for more information
exit /b 1
