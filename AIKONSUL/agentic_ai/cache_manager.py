import os
from langchain_community.vectorstores import FAISS
from langchain_google_genai import GoogleGenerativeAIEmbeddings
from langchain_core.documents import Document

CACHE_DIR = os.path.join(os.path.dirname(__file__), "cache_db")

class SemanticCache:
    def __init__(self):
        try:
            self.embeddings = GoogleGenerativeAIEmbeddings(model="models/text-embedding-004")
            if os.path.exists(CACHE_DIR):
                self.vector_store = FAISS.load_local(CACHE_DIR, self.embeddings, allow_dangerous_deserialization=True)
            else:
                self.vector_store = None
        except Exception as e:
            print(f"[CACHE WARNING] Could not initialize SemanticCache embeddings: {e}")
            self.embeddings = None
            self.vector_store = None

    def get_cache(self, query, threshold=0.95):
        if not self.vector_store or not self.embeddings:
            return None
        try:
            results = self.vector_store.similarity_search_with_score(query, k=1)
            if results:
                doc, score = results[0]
                if score < 0.1:
                    return doc.metadata.get("answer")
        except Exception as e:
            print(f"[CACHE WARNING] get_cache error: {e}")
        return None

    def add_cache(self, query, answer):
        if not self.embeddings:
            return
        try:
            doc = Document(page_content=query, metadata={"answer": answer})
            if self.vector_store:
                self.vector_store.add_documents([doc])
            else:
                self.vector_store = FAISS.from_documents([doc], self.embeddings)
            self.vector_store.save_local(CACHE_DIR)
        except Exception as e:
            print(f"[CACHE WARNING] add_cache error: {e}")
