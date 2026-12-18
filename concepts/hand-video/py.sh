#!/bin/bash
# Runs a python script in the WSL venv from this folder: bash py.sh script.py args
cd "$(dirname "$0")" && exec ~/handsplat-venv/bin/python "$@"
