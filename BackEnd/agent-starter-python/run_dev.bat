@echo off
REM Set UTF-8 encoding for Windows console
chcp 65001 >nul
set PYTHONIOENCODING=utf-8

REM Run the agent in dev mode
uv run python src/agent.py dev
