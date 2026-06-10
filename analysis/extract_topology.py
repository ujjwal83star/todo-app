#!/usr/bin/env python3
"""
extract_topology.py — topology extractor shim for the todo-app React codebase.

Python is not installed in this environment; this shim delegates to the
Node.js implementation (extract_topology.mjs) which is equivalent.

To run:
  python3 analysis/extract_topology.py   # delegates to node
  node    analysis/extract_topology.mjs  # run directly
"""
import subprocess, sys, os, pathlib

script = pathlib.Path(__file__).with_suffix(".mjs")
result = subprocess.run(["node", str(script)], cwd=str(script.parent.parent))
sys.exit(result.returncode)
