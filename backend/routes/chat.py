from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from sqlalchemy import text
from pydantic import BaseModel
from db.database import get_db
from services.rag import generate_answer, get_chat_history
import uuid

router = APIRouter(prefix="/chat", tags=["chat"])


class ChatRequest(BaseModel):
    question: str
    session_id: str = None


@router.post("/")
def chat(req: ChatRequest, db: Session = Depends(get_db)):
    if not req.question.strip():
        raise HTTPException(status_code=400, detail="Question cannot be empty.")

    # Create new session if not provided
    session_id = req.session_id or str(uuid.uuid4())

    try:
        result = generate_answer(db, session_id, req.question)
        return {"success": True, "data": result}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/history/{session_id}")
def chat_history(session_id: str, db: Session = Depends(get_db)):
    history = get_chat_history(db, session_id)
    return {"session_id": session_id, "messages": history}


@router.delete("/history/{session_id}")
def clear_history(session_id: str, db: Session = Depends(get_db)):
    db.execute(text("DELETE FROM chat_history WHERE session_id = :id"), {"id": session_id})
    db.commit()
    return {"success": True, "message": "Chat history cleared."}
