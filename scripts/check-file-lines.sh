#!/usr/bin/env bash
set -euo pipefail

MAX_LINES=500
FAILED=0

while IFS= read -r file; do
  lines=$(wc -l < "$file")
  if [ "$lines" -gt "$MAX_LINES" ]; then
    echo "FAIL: $file has $lines lines (max $MAX_LINES)"
    FAILED=1
  fi
done < <(find apps packages workers scripts -type f \( -name "*.ts" -o -name "*.tsx" -o -name "*.py" -o -name "*.css" \) \
  ! -path "*/node_modules/*" ! -path "*/dist/*" ! -path "*/.venv/*" ! -path "*/build/*" 2>/dev/null)

if [ "$FAILED" -ne 0 ]; then
  echo "Line limit check failed. Split files over $MAX_LINES lines by responsibility."
  exit 1
fi

echo "OK: all source files are <= $MAX_LINES lines."
