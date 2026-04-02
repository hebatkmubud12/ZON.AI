from langchain_google_genai import ChatGoogleGenerativeAI
import os
from dotenv import load_dotenv

load_dotenv()
try:
    llm = ChatGoogleGenerativeAI(model='gemini-2.0-flash', api_key=os.getenv('GOOGLE_API_KEY'))
    res = llm.invoke("Halo")
    print("SUCCESS: " + res.content)
except Exception as e:
    print(f"ERROR: {e}")
