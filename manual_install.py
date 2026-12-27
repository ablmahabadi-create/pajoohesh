import urllib.request
import zipfile
import os
import sys

# Download corsheaders from PyPI
url = "https://files.pythonhosted.org/packages/c/corsheaders/corsheaders-4.6.2-py2.py3-none-any.whl"
print(f"Downloading corsheaders from {url}")

try:
    urllib.request.urlretrieve(url, "corsheaders.whl")
    print("Download complete")
    
    # Install the wheel
    install_cmd = rf"E:\project\PajouhNama\pajouhnama-backend\.venv\Scripts\pip install --force-reinstall corsheaders.whl"
    print(f"Running: {install_cmd}")
    
    # Try using subprocess
    import subprocess
    result = subprocess.run(install_cmd, shell=True, capture_output=True, text=True)
    print("STDOUT:", result.stdout)
    print("STDERR:", result.stderr)
    
    # Test import
    import importlib
    try:
        import corsheaders
        print("SUCCESS: corsheaders is now installed!")
    except ImportError:
        print("FAILED: corsheaders still not importable")
        
except Exception as e:
    print(f"Error: {e}")