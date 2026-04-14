# 📄 RAG-Based Document Q&A System

Ask questions about your documents using **Groq LLM** + **pgvector** semantic search.  
Upload PDFs/TXTs → Get instant AI-powered answers grounded in your files.

## 🛠️ Tech Stack

| Layer | Tool |
|---|---|
| LLM | Groq (llama3-8b-8192) — free & fast |
| Embeddings | all-MiniLM-L6-v2 (local, no API cost) |
| Vector DB | PostgreSQL + pgvector |
| Backend | FastAPI + LangChain |
| Frontend | React + Vite + Tailwind CSS |
| Container | Docker + Docker Compose |


## 🚀 Setup

### Step 1 — Get Groq API Key (free)
1. Go to [https://console.groq.com](https://console.groq.com)
2. Sign up → Create API Key
3. Copy the key

### Step 2 — Add key to .env
```
GROQ_API_KEY=your_key_here
```

### Step 3 — Run
```bash
docker-compose up --build
```

First run takes ~3-5 mins (downloads embedding model).

### Step 4 — Open
- **Frontend:** http://localhost:3000
- **API Docs:** http://localhost:8000/docs

## 💬 How to Use

1. Click **Upload Document** in the sidebar
2. Upload a PDF or TXT (max 10MB)
3. Wait for chunking + embedding (few seconds)
4. Type your question in the chat box
5. Get AI answers with **source citations** showing which file + similarity %

## 🛑 Stop
```bash
docker-compose down        # Stop
docker-compose down -v     # Stop + delete DB
```
