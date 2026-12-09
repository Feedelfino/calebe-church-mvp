from typing import Optional
from fastapi import FastAPI, HTTPException
from fastapi.responses import Response
from pydantic import BaseModel
from app.services.ocr_service import process_receipt_ocr
from app.services.pdf_service import SermonPdfRequest, render_sermon_pdf_bytes

app = FastAPI(title="Calebe Church ERP - Analytics & Documents Service", version="2.0.0")


class OcrRequest(BaseModel):
    receipt_path: str
    raw_text: Optional[str] = None


@app.get("/health")
def health_check():
    return {"status": "ok", "service": "server-analytics"}


@app.post("/internal/ocr")
def extract_receipt_ocr(payload: OcrRequest):
    try:
        return process_receipt_ocr(
            receipt_path=payload.receipt_path,
            raw_text=payload.raw_text,
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@app.post("/internal/sermons/pdf")
def generate_sermon_pdf(payload: SermonPdfRequest):
    pdf_bytes = render_sermon_pdf_bytes(payload)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="sermao-oficial.pdf"'},
    )
