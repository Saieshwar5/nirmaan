#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
python3 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
echo "CAD worker venv ready. To install full OpenCASCADE B-Rep kernel:"
echo "  source workers/cad/.venv/bin/activate && pip install build123d"
