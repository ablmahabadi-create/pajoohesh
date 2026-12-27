#!/usr/bin/env python3
import subprocess
import sys
import os

venv_python = os.path.join(os.getcwd(), "pajouhnama-backend", ".venv", "Scripts", "python.exe")
if not os.path.exists(venv_python):
    venv_python = sys.executable

packages = ["corsheaders", "drf-spectacular"]

print(f"Using Python: {venv_python}")
print(f"Installing packages: {packages}")

result = subprocess.run(
    [venv_python, "-m", "pip"] + packages,
    capture_output=True, text=True,
    cwd=r"E:\project\PajouhNama\pajouhnama-backend"
)

print("STDOUT:", result.stdout)
if result.stderr:
    print("STDERR (first 500 chars):", result.stderr[:500])
print("Return code:", result.returncode)

# Verify installation
for pkg in packages:
    import_result = subprocess.run(
        [venv_python, "-c", f"import {pkg}"],
        capture_output=True, text=True,
        cwd=r"E:\project\PajouhNama\pajouhnama-backend"
    )
    print(f"{pkg} importable: {import_result.returncode == 0}")
    if import_result.stdout:
        print(f"  stdout: {import_result.stdout.strip()}")
    if import_result.stderr and import_result.returncode != 0:
        print(f"  stderr: {import_result.stderr.strip()[:200]}")