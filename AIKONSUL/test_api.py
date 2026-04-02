import os
import sys
# Tambahkan folder agentic_ai ke path
sys.path.append(r'd:\AGENTIC AI\agentic_ai')

from agent_v2 import run_autonomous_agent

try:
    print("\n--- TEST 1: SIMPLE GREETING ---")
    res1 = run_autonomous_agent("halo", thread_id="test-acc-1", interactive=False)
    print(f"RESULT 1: {res1}")

    print("\n--- TEST 2: COMPLEX STRATEGY ---")
    res2 = run_autonomous_agent("Bagaimana strategi meningkatkan omzet toko sate?", thread_id="test-acc-2", interactive=False)
    print(f"RESULT 2: {res2}")
except Exception as e:
    import traceback
    traceback.print_exc()
