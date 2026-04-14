from sqlalchemy import text
from services.embeddings import embed_query
from langchain_groq import ChatGroq
from langchain.schema import HumanMessage, SystemMessage, AIMessage
import os

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
TOP_K = 5   # Number of similar chunks to retrieve


def retrieve_chunks(db, query: str, top_k: int = TOP_K) -> list[dict]:
    """Find top-k most similar chunks using cosine similarity."""
    query_embedding = embed_query(query)

    results = db.execute(
        text("""
            SELECT
                c.content,
                d.filename,
                c.chunk_index,
                1 - (c.embedding <=> :embedding::vector) AS similarity
            FROM chunks c
            JOIN documents d ON d.id = c.document_id
            ORDER BY c.embedding <=> :embedding::vector
            LIMIT :top_k
        """),
        {"embedding": str(query_embedding), "top_k": top_k}
    ).fetchall()

    return [
        {
            "content": row[0],
            "filename": row[1],
            "chunk_index": row[2],
            "similarity": round(float(row[3]), 4)
        }
        for row in results
    ]


def get_chat_history(db, session_id: str) -> list:
    """Fetch previous messages for a session."""
    rows = db.execute(
        text("""
            SELECT role, content FROM chat_history
            WHERE session_id = :session_id
            ORDER BY created_at ASC
            LIMIT 10
        """),
        {"session_id": session_id}
    ).fetchall()
    return [{"role": row[0], "content": row[1]} for row in rows]


def save_message(db, session_id: str, role: str, content: str):
    """Save a message to chat history."""
    # Ensure session exists
    db.execute(
        text("""
            INSERT INTO sessions (id) VALUES (:id)
            ON CONFLICT (id) DO UPDATE SET last_active = NOW()
        """),
        {"id": session_id}
    )
    db.execute(
        text("""
            INSERT INTO chat_history (session_id, role, content)
            VALUES (:session_id, :role, :content)
        """),
        {"session_id": session_id, "role": role, "content": content}
    )
    db.commit()


def generate_answer(db, session_id: str, question: str) -> dict:
    """Full RAG pipeline: retrieve → build prompt → generate answer."""

    # 1. Retrieve relevant chunks
    chunks = retrieve_chunks(db, question)

    if not chunks:
        return {
            "answer": "No documents found in the database. Please upload some documents first.",
            "sources": [],
            "session_id": session_id
        }

    # 2. Build context from retrieved chunks
    context = "\n\n---\n\n".join([
        f"[Source: {c['filename']}, Chunk {c['chunk_index']}]\n{c['content']}"
        for c in chunks
    ])

    # 3. Fetch chat history
    history = get_chat_history(db, session_id)

    # 4. Build messages for Groq
    llm = ChatGroq(
        api_key=GROQ_API_KEY,
        model_name="llama3-8b-8192",
        temperature=0.2,
        max_tokens=1024,
        streaming=False
    )

    system_prompt = f"""You are a helpful document assistant. Answer questions based ONLY on the provided context.
If the answer is not in the context, say "I couldn't find that in the uploaded documents."
Be concise and accurate.

CONTEXT:
{context}
"""

    messages = [SystemMessage(content=system_prompt)]

    # Add chat history
    for msg in history[-6:]:   # Last 3 exchanges
        if msg["role"] == "user":
            messages.append(HumanMessage(content=msg["content"]))
        else:
            messages.append(AIMessage(content=msg["content"]))

    # Add current question
    messages.append(HumanMessage(content=question))

    # 5. Generate answer
    response = llm.invoke(messages)
    answer = response.content

    # 6. Save to history
    save_message(db, session_id, "user", question)
    save_message(db, session_id, "assistant", answer)

    return {
        "answer": answer,
        "sources": chunks,
        "session_id": session_id
    }
