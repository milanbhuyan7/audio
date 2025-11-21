# WARNING: Console mode does not work on Windows due to signal handling limitations
# Use dev mode instead: .\run_dev.ps1
# Or use WSL for console mode: wsl uv run python src/agent.py console

Write-Host "ERROR: Console mode is not supported on Windows" -ForegroundColor Red
Write-Host ""
Write-Host "Windows has signal handling limitations that prevent console mode from working." -ForegroundColor Yellow
Write-Host ""
Write-Host "Please use one of these alternatives:" -ForegroundColor Cyan
Write-Host "  1. Dev mode (recommended):  .\run_dev.ps1" -ForegroundColor Green
Write-Host "  2. WSL console mode:        wsl uv run python src/agent.py console" -ForegroundColor Green
Write-Host ""
Write-Host "See WINDOWS_SETUP.md for more information" -ForegroundColor Cyan
exit 1
