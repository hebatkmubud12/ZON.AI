import os
import sys
import time
# Tambahkan folder agentic_ai ke path
sys.path.append(r'd:\AGENTIC AI\agentic_ai')

from agent_v2 import run_autonomous_agent

start_time = time.time()
print("\n--- STRATEGY TEST: BUSINESS ANALYSIS ---")
res_gen = run_autonomous_agent("Berikan analisa pasar UMKM di Indonesia tahun 2026", thread_id="turbo-test-2", interactive=False)
res_content = ""
for chunk in res_gen:
    print(chunk, end="", flush=True)
    res_content += chunk
end_time = time.time()

print(f"\n\nRESULT COMPLETED.")
print(f"TIME TAKEN: {end_time - start_time:.2f} seconds")
