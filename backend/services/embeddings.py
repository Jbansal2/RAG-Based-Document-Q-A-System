from sentence_transformers import SentenceTransformer
import numpy as np

# Free, local model — no API key needed for embeddings
# 384-dimensional embeddings, fast and accurate
_model = None

def get_model():
    global _model
    if _model is None:
        print("Loading embedding model (first time only)...")
        _model = SentenceTransformer("all-MiniLM-L6-v2")
        print("Embedding model loaded.")
    return _model

def embed_texts(texts: list[str]) -> list[list[float]]:
    """Embed a list of texts. Returns list of 384-dim vectors."""
    model = get_model()
    embeddings = model.encode(texts, show_progress_bar=False, normalize_embeddings=True)
    return embeddings.tolist()

def embed_query(query: str) -> list[float]:
    """Embed a single query string."""
    return embed_texts([query])[0]
