import sys
import os

# Tambahkan folder agentic_ai ke path
sys.path.append(os.path.join(os.getcwd(), 'agentic_ai'))

from agent_v2 import run_autonomous_agent
import time

def test_features():
    user_query = "Bagaimana cara meningkatkan omzet warung nasi di Jakarta?"
    
    print("\n--- TEST 1: First Run (Should be Live LLM) ---")
    start_time = time.time()
    responses = list(run_autonomous_agent(user_query, thread_id="test-session", interactive=False))
    end_time = time.time()
    
    full_response = "".join(responses)
    print(f"Response received in {end_time - start_time:.2f}s")
    print(f"Response Preview: {full_response[:100]}...")
    
    print("\n--- TEST 2: Second Run (Should be CACHE HIT) ---")
    start_time = time.time()
    responses_cache = list(run_autonomous_agent(user_query, thread_id="test-session", interactive=False))
    end_time = time.time()
    
    full_response_cache = "".join(responses_cache)
    print(f"Response received in {end_time - start_time:.2f}s")
    if "[CACHE HIT]" in full_response_cache:
        print("SUCCESS: Semantic Cache is working!")
    else:
        print("FAILURE: Cache miss or not implemented correctly.")
    
    print("\n--- TEST 3: MCP Tool Check ---")
    # Kita tidak bisa cek internal state dengan mudah dari generator, 
    # tapi kita bisa cek log output jika kita jalankan di terminal.
    # Kita asumsikan discover_mcp_tools sudah dipanggil di initial_state.
    print("MCP Discovery log should have appeared above if MCP_SERVER_URL is set.")

if __name__ == "__main__":
    test_features()
