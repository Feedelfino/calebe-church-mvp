from fastapi.testclient import TestClient
from pypdf import PdfReader
import io
from app.main import app

client = TestClient(app)


def test_extract_ocr_from_receipt_text_saida():
    response = client.post(
        "/internal/ocr",
        json={
            "receipt_path": "/uploads/nota-energia.pdf",
            "raw_text": "COMPROVANTE DE PAGAMENTO PIX - CEMIG ENERGIA\nData: 08/12/2026\nValor Pago: R$ 420,50",
        },
    )

    assert response.status_code == 200
    data = response.json()
    assert data["extracted_date"].startswith("2026-12-08")
    assert data["extracted_amount"] == 420.50
    assert data["type"] == "SAIDA"
    assert data["confidence"] >= 0.9


def test_extract_ocr_from_receipt_text_entrada():
    response = client.post(
        "/internal/ocr",
        json={
            "receipt_path": "/uploads/deposito-dizimo.pdf",
            "raw_text": "COMPROVANTE DE DEPOSITO / TRANSFERENCIA RECEBIDA\nData: 07/12/2026\nValor: R$ 1.850,00",
        },
    )

    assert response.status_code == 200
    data = response.json()
    assert data["extracted_date"].startswith("2026-12-07")
    assert data["extracted_amount"] == 1850.00
    assert data["type"] == "ENTRADA"


def test_generate_sermon_pdf_with_header_sections_and_author_stamp():
    payload = {
        "event_header": "Culto de Ensino - Quinta-feira",
        "title": "A Firmeza da Rocha",
        "author_internal_code": "CCB-001",
        "sections": [
            {
                "order": 1,
                "heading": "Fundamento Inabalável",
                "scripture_ref": "Mateus 7:24",
                "body": "Quem ouve e pratica a Palavra edifica sobre a rocha.",
            },
            {
                "order": 2,
                "heading": "Perseverança na Tempestade",
                "scripture_ref": "Salmos 46:1",
                "body": "Deus é o nosso refúgio e fortaleza.",
            },
        ],
    }

    response = client.post("/internal/sermons/pdf", json=payload)

    assert response.status_code == 200
    assert response.headers["content-type"] == "application/pdf"

    # Lê o PDF gerado em memória para verificar texto e carimbo do autor
    reader = PdfReader(io.BytesIO(response.content))
    full_text = "\n".join(page.extract_text() or "" for page in reader.pages)

    assert "CULTO DE ENSINO - QUINTA-FEIRA" in full_text
    assert "A Firmeza da Rocha" in full_text
    assert "1. Fundamento Inabalável" in full_text
    assert "2. Perseverança na Tempestade" in full_text
    assert "CCB-001" in full_text