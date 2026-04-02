import os
import sys
import json
from flask import Flask, request, jsonify, send_from_directory, Response, stream_with_context
from flask_cors import CORS

# Tambahkan folder agentic_ai ke path agar bisa import agent_v2
sys.path.append(os.path.join(os.path.dirname(__file__), 'agentic_ai'))

from agent_v2 import run_autonomous_agent

app = Flask(__name__, static_folder='.')
CORS(app, resources={r"/api/*": {
    "origins": "*",
    "allow_headers": ["Content-Type"],
    "supports_credentials": False
}})

# ── ROUTES STATUS ──
@app.route('/api/status', methods=['GET'])
def status():
    return jsonify({"status": "online", "agent": "ZON AI"})

# ── ROUTE CHAT API ──
@app.route('/api/chat', methods=['POST'])
def chat():
    data = request.json
    user_input = data.get('message')
    thread_id = data.get('thread_id', 'default-web-session')

    if not user_input:
        return jsonify({"error": "Message is required"}), 400

    def generate():
        try:
            # run_autonomous_agent sekarang adalah generator
            for chunk in run_autonomous_agent(
                user_input=user_input, 
                thread_id=thread_id, 
                interactive=False
            ):
                if chunk:
                    yield f"data: {json.dumps({'response': chunk, 'thread_id': thread_id})}\n\n"
        except GeneratorExit:
            # User menutup browser/stream sebelum selesai
            print(f"[INFO] Chat stream dikelola/ditutup oleh user.")
        except Exception as e:
            import traceback
            err_msg = str(e)
            print(f"CRITICAL ERROR in chat streaming: {err_msg}")
            traceback.print_exc()
            # Tampilkan pesan error ke user
            yield f"data: {json.dumps({'error': f'Zon AI Error: {err_msg}'})}\n\n"

    return Response(stream_with_context(generate()), mimetype='text/event-stream')

# ── SERVE FRONTEND ──
@app.route('/')
def index():
    return send_from_directory('.', 'index.html')

@app.route('/<path:path>')
def serve_static(path):
    return send_from_directory('.', path)

if __name__ == '__main__':
    print("====================================================")
    print("  ZON AI FULL STACK SERVER STARTING...")
    port = int(os.environ.get("PORT", 5000))
    print(f"  URL: http://localhost:{port}")
    print("====================================================")
    app.run(host='0.0.0.0', port=port, debug=True)
