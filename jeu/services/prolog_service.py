import subprocess
from pathlib import Path
import os
import json

class PrologService:
    def __init__(self):
        self.prolog_file = Path(__file__).parent.parent / 'prolog' / 'jeu.pl'
        
    def query(self, query, data=None):
        if data:
            # Créer un fichier temporaire avec les données
            temp_file = "temp_query.pl"
            with open(temp_file, 'w') as f:
                f.write(f":- [{str(self.prolog_file)}].\n")
                f.write(f"query({json.dumps(data)}, Result), writeln(Result).")
            
            cmd = ['swipl', '-q', '-t', f'consult("{temp_file}"), query({json.dumps(data)}, Result), writeln(Result), halt.']
        else:
            cmd = ['swipl', '-q', '-s', str(self.prolog_file), '-g', query, '-t', 'halt']
        
        try:
            result = subprocess.run(cmd, capture_output=True, text=True, timeout=10)
            if result.returncode == 0:
                return result.stdout.strip()
            return None
        except Exception as e:
            print(f"Erreur Prolog: {e}")
            return None
        finally:
            if 'temp_file' in locals() and os.path.exists(temp_file):
                os.remove(temp_file)

# Instance globale
prolog_service = PrologService()
