import subprocess
import sys

# Try installing with the virtual environment's pip
venv_pip = r"E:\project\PajouhNama\pajouhnama-backend\.venv\Scripts\pip.exe"
result = subprocess.run([venv_pip, "install", "corsheaders"], 
                       capture_output=True, text=True, 
                       cwd=r"E:\project\PajouhNama\pajouhnama-backend")
print("STDOUT:", result.stdout)
print("STDERR:", result.stderr)
print("Return code:", result.returncode)