@echo off
set NODE_TLS_REJECT_UNAUTHORIZED=0
cd /d "C:\Users\PC HOME\codegeist-sprintpulse\sprintpulse-mcp"
(echo SprintPulse Dev) | node "C:\Users\PC HOME\AppData\Roaming\npm\node_modules\@forge\cli\out\bin\cli.js" register "sprintpulse-mcp" --accept-terms
