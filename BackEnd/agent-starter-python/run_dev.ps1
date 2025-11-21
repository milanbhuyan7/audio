# Set UTF-8 encoding for PowerShell
$env:PYTHONIOENCODING = "utf-8"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

# Run the agent in dev mode
uv run python src/agent.py dev
