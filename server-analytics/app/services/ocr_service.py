import re
from datetime import datetime
from pathlib import Path
from typing import Optional
from pypdf import PdfReader


def extract_text_from_pdf(receipt_path: str) -> str:
    path = Path(receipt_path)
    if not path.exists() or path.suffix.lower() != ".pdf":
        return ""

    reader = PdfReader(str(path))
    return "\n".join(page.extract_text() or "" for page in reader.pages)


def parse_brazilian_amount(text: str) -> float:
    matches = re.findall(r"(?:R\$\s*)?(\d{1,3}(?:\.\d{3})*,\d{2})", text)
    if not matches:
        raise ValueError("Não foi possível identificar o valor monetário no comprovante.")

    normalized = matches[-1].replace(".", "").replace(",", ".")
    return float(normalized)


def parse_date_iso(text: str) -> str:
    match = re.search(r"(\d{2})/(\d{2})/(\d{4})", text)
    if not match:
        return datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%SZ")

    day, month, year = match.groups()
    dt = datetime(int(year), int(month), int(day), 12, 0, 0)
    return dt.strftime("%Y-%m-%dT%H:%M:%SZ")


def classify_transaction_type(text: str) -> str:
    upper_text = text.upper()
    entrada_keywords = [
        "DEPOSITO",
        "DEPÓSITO",
        "RECEBIDA",
        "RECEBIDO",
        "CREDITO",
        "CRÉDITO",
        "DIZIMO",
        "DÍZIMO",
        "OFERTA",
    ]

    if any(keyword in upper_text for keyword in entrada_keywords):
        return "ENTRADA"

    return "SAIDA"


def process_receipt_ocr(receipt_path: str, raw_text: Optional[str] = None) -> dict:
    content = raw_text if raw_text and raw_text.strip() else extract_text_from_pdf(receipt_path)

    if not content.strip():
        raise ValueError("Comprovante vazio ou ilegível para extração OCR.")

    extracted_amount = parse_brazilian_amount(content)
    extracted_date = parse_date_iso(content)
    tx_type = classify_transaction_type(content)

    return {
        "extracted_date": extracted_date,
        "extracted_amount": extracted_amount,
        "type": tx_type,
        "confidence": 0.95,
    }
