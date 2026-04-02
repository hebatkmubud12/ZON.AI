import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(__file__), 'agentic_ai'))

print("Testing agent_v2...")
try:
    from agent_v2 import run_autonomous_agent
    print("Import OK. Running agent...")
    for chunk in run_autonomous_agent("Apa tips meningkatkan penjualan UMKM?", "test-direct"):
        print(f"CHUNK: {repr(chunk[:80])}")
    print("Test PASSED.")
except Exception as e:
    import traceback
    print(f"FAILED: {e}")
    traceback.print_exc()
