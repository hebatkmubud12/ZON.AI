import requests
from bs4 import BeautifulSoup

def test_tool_direct():
    url = "https://id.wikipedia.org/wiki/Usaha_kecil_dan_menengah"
    headers = {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36"
    }
    print(f"Fetching {url}... ")
    try:
        response = requests.get(url, headers=headers, timeout=10)
        response.raise_for_status()
        
        soup = BeautifulSoup(response.text, "lxml")
        for script in soup(["script", "style"]):
            script.decompose()
            
        text = soup.get_text(separator=' ')
        lines = (line.strip() for line in text.splitlines())
        chunks = (phrase.strip() for line in lines for phrase in line.split("  "))
        text = '\n'.join(chunk for chunk in chunks if chunk)
        
        print("Success! First 500 chars:")
        print(text[:500])
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    test_tool_direct()
