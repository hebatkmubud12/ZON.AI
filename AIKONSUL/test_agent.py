import sys
import os
sys.path.append(os.path.join(os.path.dirname(__file__), 'agentic_ai'))
from agent_v2 import run_autonomous_agent

for chunk in run_autonomous_agent("Halo", thread_id="test1", interactive=False):
    print("CHUNK:", chunk)
