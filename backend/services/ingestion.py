from pypdf import PdfReader
from sqlalchemy import text
from services.embeddings import embed_texts
import io

CHUNK_SIZE = 500      # characters per chunk
CHUNK_OVERLAP = 50    # overlap between chunks


def extract_text_from_pdf(file_bytes: bytes) -> str:
    reader = PdfReader(io.BytesIO(file_bytes))
    text = ""
    for page in reader.pages:
        page_text = page.extract_text()
        if page_text:
            text += page_text + "\n"
    return text.strip()


def extract_text_from_txt(file_bytes: bytes) -> str:
    return file_bytes.decode("utf-8", errors="ignore").strip()


def chunk_text(text: str) -> list[str]:
    """Split text into overlapping chunks."""
    chunks = []
    start = 0
    while start < len(text):
        end = start + CHUNK_SIZE
        chunk = text[start:end].strip()
        if chunk:
            chunks.append(chunk)
        start += CHUNK_SIZE - CHUNK_OVERLAP
    return chunks


def ingest_document(db, filename: str, file_bytes: bytes, content_type: str) -> dict:
    """Full ingestion pipeline: extract → chunk → embed → store."""

    # 1. Extract text
    if content_type == "application/pdf" or filename.endswith(".pdf"):
        raw_text = extract_text_from_pdf(file_bytes)
    else:
        raw_text = extract_text_from_txt(file_bytes)

    if not raw_text:
        raise ValueError("Could not extract text from document.")

    # 2. Chunk
    chunks = chunk_text(raw_text)
    if not chunks:
        raise ValueError("No chunks generated.")

    # 3. Store document metadata
    result = db.execute(
        text("""
            INSERT INTO documents (filename, file_size, total_chunks)
            VALUES (:filename, :file_size, :total_chunks)
            RETURNING id
        """),
        {"filename": filename, "file_size": len(file_bytes), "total_chunks": len(chunks)}
    )
    doc_id = result.fetchone()[0]

    # 4. Embed all chunks
    embeddings = embed_texts(chunks)

    # 5. Store chunks with embeddings
    for i, (chunk, embedding) in enumerate(zip(chunks, embeddings)):
        db.execute(
            text("""
                INSERT INTO chunks (document_id, chunk_index, content, embedding)
                VALUES (:doc_id, :chunk_index, :content, :embedding)
            """),
            {
                "doc_id": doc_id,
                "chunk_index": i,
                "content": chunk,
                "embedding": str(embedding)
            }
        )

    db.commit()

    return {
        "document_id": doc_id,
        "filename": filename,
        "total_chunks": len(chunks),
        "characters": len(raw_text)
    }
