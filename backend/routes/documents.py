from fastapi import APIRouter, UploadFile, File, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text
from db.database import get_db
from services.ingestion import ingest_document

router = APIRouter(prefix="/documents", tags=["documents"])

ALLOWED_TYPES = ["application/pdf", "text/plain"]
MAX_SIZE = 10 * 1024 * 1024  # 10 MB


@router.post("/upload")
async def upload_document(file: UploadFile = File(...), db: Session = Depends(get_db)):
    # Validate file type
    if file.content_type not in ALLOWED_TYPES and not file.filename.endswith((".pdf", ".txt")):
        raise HTTPException(status_code=400, detail="Only PDF and TXT files are supported.")

    # Read file
    file_bytes = await file.read()

    # Validate size
    if len(file_bytes) > MAX_SIZE:
        raise HTTPException(status_code=400, detail="File too large. Max size is 10MB.")

    try:
        result = ingest_document(db, file.filename, file_bytes, file.content_type)
        return {"success": True, "data": result}
    except ValueError as e:
        raise HTTPException(status_code=422, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Ingestion failed: {str(e)}")


@router.get("/")
def list_documents(db: Session = Depends(get_db)):
    rows = db.execute(
        text("SELECT id, filename, file_size, total_chunks, uploaded_at FROM documents ORDER BY uploaded_at DESC")
    ).fetchall()
    return [
        {
            "id": r[0],
            "filename": r[1],
            "file_size": r[2],
            "total_chunks": r[3],
            "uploaded_at": r[4].isoformat() if r[4] else None
        }
        for r in rows
    ]


@router.delete("/{doc_id}")
def delete_document(doc_id: int, db: Session = Depends(get_db)):
    db.execute(text("DELETE FROM documents WHERE id = :id"), {"id": doc_id})
    db.commit()
    return {"success": True, "message": f"Document {doc_id} deleted."}
