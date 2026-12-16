import os
import sys
import webbrowser

# Delegate to backend/server.py
base_dir = os.path.dirname(os.path.abspath(__file__))
backend_dir = os.path.join(base_dir, 'backend')
sys.path.insert(0, backend_dir)

try:
    import server
    print(f"[*] Starting Al Ahly Momkn UAT Backend Server...")
    try:
        webbrowser.open("http://localhost:8787")
    except Exception:
        pass
    server.main()
except Exception as e:
    print(f"[!] Error starting backend: {e}")
    input("Press Enter to exit...")
