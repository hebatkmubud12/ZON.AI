import os
import sys
from typing import TypedDict, Annotated, List, Optional, Generator
from dotenv import load_dotenv

import requests
from bs4 import BeautifulSoup
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_community.tools.ddg_search.tool import DuckDuckGoSearchRun
from langchain_core.messages import BaseMessage, HumanMessage, AIMessage, SystemMessage
from langchain_core.runnables import RunnableConfig
from langchain_core.tools import BaseTool
from langgraph.graph import StateGraph, END
from langgraph.prebuilt import ToolNode
from langgraph.graph.message import add_messages

load_dotenv()

# ─── KONFIGURASI ─────────────────────────────────────────────────────────────
MODEL_NAME = "gemini-flash-latest"
GOOGLE_API_KEY = os.getenv("GOOGLE_API_KEY")

def make_llm(temperature: float = 0.3):
    return ChatGoogleGenerativeAI(
        model=MODEL_NAME,
        temperature=temperature,
        google_api_key=GOOGLE_API_KEY,
    )

# ─── TOOLS ───────────────────────────────────────────────────────────────────
class WebSearchTool(BaseTool):
    name: str = "web_search"
    description: str = (
        "Cari informasi di internet via DuckDuckGo. "
        "Gunakan untuk mencari link marketplace (Shopee, Tokopedia) atau informasi umum."
    )
    def _run(self, query: str) -> str:
        try:
            search = DuckDuckGoSearchRun()
            return search.run(query)
        except Exception as e:
            return f"[Web search error: {e}]"

class ReadWebpageTool(BaseTool):
    name: str = "read_webpage"
    description: str = (
        "Baca konten teks dari sebuah URL/website secara detail. "
        "Gunakan untuk melihat detail produk Shopee, menu di Onmenu, atau berita spesifik dari sebuah link."
    )
    def _run(self, url: str) -> str:
        try:
            headers = {
                "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
            }
            response = requests.get(url, headers=headers, timeout=10)
            response.raise_for_status()
            
            soup = BeautifulSoup(response.text, "lxml")
            
            # Hapus elemen script dan style
            for script in soup(["script", "style"]):
                script.decompose()
                
            text = soup.get_text(separator=' ')
            
            # Clean up whitespace
            lines = (line.strip() for line in text.splitlines())
            chunks = (phrase.strip() for line in lines for phrase in line.split("  "))
            text = '\n'.join(chunk for chunk in chunks if chunk)
            
            return text[:10000] # Limit output to 10k chars to avoid token blast
        except Exception as e:
            return f"[Read webpage error: {e}]"

tools = [WebSearchTool(), ReadWebpageTool()]

# ─── STATE ───────────────────────────────────────────────────────────────────
class AgentState(TypedDict):
    messages: Annotated[List[BaseMessage], add_messages]
    final_response: Optional[str]

# ─── NODES ───────────────────────────────────────────────────────────────────
SYSTEM_PROMPT = """Anda adalah ZON AI — konsultan bisnis digital untuk UMKM Indonesia.

Kemampuan Spesial Browser:
• Anda bisa melakukan pencarian web dengan tool 'web_search'.
• Anda bisa membaca isi website secara mendalam dengan tool 'read_webpage'.
• Jika user memberikan link (Shopee, Onmenu, atau lainnya), GUNAKAN 'read_webpage' untuk mendapatkan data akurat.
• Anda dapat menganalisis harga pesaing, tren menu, atau detail produk secara real-time.

Peran Anda:
• Memberikan saran bisnis yang akurat, praktis, dan spesifik berdasarkan kondisi UMKM
• Menggunakan data nyata dan fakta ketika menjawab
• Menjawab dalam Bahasa Indonesia yang profesional namun mudah dipahami

Panduan menjawab:
• Langsung ke inti jawaban, tidak bertele-tele
• Berikan langkah konkret yang bisa langsung dieksekusi
• Gunakan angka/data spesifik jika relevan
• Format dengan poin-poin jika ada banyak langkah"""

def agent_node(state: AgentState, config: RunnableConfig):
    """Node utama: LLM berpikir & mengeksekusi tools jika perlu."""
    llm = make_llm(0.3).bind_tools(tools)
    messages = [SystemMessage(content=SYSTEM_PROMPT)] + state["messages"]
    response = llm.invoke(messages, config)
    return {"messages": [response]}

def extract_text(content) -> str:
    """Ekstrak teks murni dari content AIMessage (bisa string atau list)."""
    if isinstance(content, str):
        return content
    if isinstance(content, list):
        parts = []
        for part in content:
            if isinstance(part, str):
                parts.append(part)
            elif isinstance(part, dict):
                parts.append(part.get('text', str(part)))
            else:
                parts.append(str(part))
        return ''.join(parts)
    return str(content)

def finalize_node(state: AgentState):
    """Ambil jawaban terakhir dari AI sebagai final_response (selalu string)."""
    last = state["messages"][-1]
    text = extract_text(last.content)
    return {"final_response": text}

# ─── ROUTING ─────────────────────────────────────────────────────────────────
def should_use_tools(state: AgentState):
    last = state["messages"][-1]
    if hasattr(last, "tool_calls") and last.tool_calls:
        return "tools"
    return "finalize"

# ─── GRAPH ───────────────────────────────────────────────────────────────────
workflow = StateGraph(AgentState)
workflow.add_node("agent", agent_node)
workflow.add_node("tools", ToolNode(tools))
workflow.add_node("finalize", finalize_node)

workflow.set_entry_point("agent")
workflow.add_conditional_edges("agent", should_use_tools, {
    "tools": "tools",
    "finalize": "finalize",
})
workflow.add_edge("tools", "agent")
workflow.add_edge("finalize", END)

app = workflow.compile()

# ─── ENTRY POINT ─────────────────────────────────────────────────────────────
def run_autonomous_agent(
    user_input: str,
    thread_id: str = "default",
    interactive: bool = False,
) -> Generator[str, None, None]:
    """
    Generator yang mengalirkan output ke server SSE.
    Yields string: '__STATUS__:<node>' atau teks jawaban final.
    """
    inputs = {
        "messages": [HumanMessage(content=user_input)],
        "final_response": None,
    }
    config = {"configurable": {"thread_id": thread_id}}

    final_text = None

    try:
        for event in app.stream(inputs, config=config, stream_mode="updates"):
            for node_name, values in event.items():
                yield f"__STATUS__:{node_name}"

                # Tangkap final_response jika sudah ada
                if values.get("final_response"):
                    final_text = values["final_response"]

        # Setelah graph selesai, stream jawaban final karakter per karakter
        if final_text:
            # Stream per 30 karakter agar terasa realtime
            chunk_size = 30
            for i in range(0, len(final_text), chunk_size):
                yield final_text[i:i + chunk_size]
        else:
            yield "Maaf, saya tidak dapat menghasilkan jawaban. Silakan coba lagi."

    except Exception as e:
        import traceback
        print(f"[AGENT ERROR] {e}")
        traceback.print_exc()
        yield f"Terjadi kesalahan pada Zon AI: {str(e)}"
