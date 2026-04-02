import os
import sys
from dotenv import load_dotenv

# Tambahkan folder agentic_ai ke path
sys.path.append(os.path.join(os.path.dirname(__file__), 'agentic_ai'))

from agent_v2 import run_autonomous_agent

load_dotenv()

def test_agent_browsing():
    print("Testing Zon AI Browser Access...")
    
    # Test query that should trigger read_webpage
    user_input = "Tolong baca artikel ini dan berikan ringkasannya: https://id.wikipedia.org/wiki/Usaha_kecil_dan_menengah"
    
    print(f"User: {user_input}\n")
    print("Zon AI is thinking...")
    
    for chunk in run_autonomous_agent(user_input):
        if chunk.startswith("__STATUS__"):
            print(f" [Status]: {chunk.replace('__STATUS__:', '')}")
        else:
            print(chunk, end="", flush=True)

if __name__ == "__main__":
    test_agent_browsing()
