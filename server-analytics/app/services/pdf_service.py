from typing import List, Optional
from fpdf import FPDF
from pydantic import BaseModel


class SermonSectionDTO(BaseModel):
    order: int
    heading: str
    scripture_ref: Optional[str] = None
    body: str


class SermonPdfRequest(BaseModel):
    event_header: str
    title: str
    author_internal_code: str
    sections: List[SermonSectionDTO]


class SermonDocumentPDF(FPDF):
    def __init__(self, event_header: str, author_internal_code: str):
        super().__init__(orientation="P", unit="mm", format="A4")
        self.event_header = event_header
        self.author_internal_code = author_internal_code

    def header(self):
        self.set_x(self.l_margin)
        self.set_font("Helvetica", "B", 10)
        self.set_text_color(90, 90, 90)
        usable_width = self.w - 2 * self.l_margin
        self.cell(usable_width, 8, self.event_header.upper(), align="C", new_x="LMARGIN", new_y="NEXT")
        self.ln(2)

    def footer(self):
        self.set_y(-15)
        self.set_x(self.l_margin)
        self.set_font("Helvetica", "I", 9)
        self.set_text_color(110, 110, 110)
        usable_width = self.w - 2 * self.l_margin
        self.cell(usable_width, 10, f"Autor: {self.author_internal_code}", align="R")


def render_sermon_pdf_bytes(payload: SermonPdfRequest) -> bytes:
    pdf = SermonDocumentPDF(
        event_header=payload.event_header,
        author_internal_code=payload.author_internal_code,
    )
    pdf.set_auto_page_break(auto=True, margin=20)
    pdf.add_page()

    usable_width = pdf.w - 2 * pdf.l_margin

    # Título principal do sermão
    pdf.set_x(pdf.l_margin)
    pdf.set_font("Helvetica", "B", 16)
    pdf.set_text_color(20, 20, 20)
    pdf.multi_cell(usable_width, 10, payload.title, align="C")
    pdf.ln(6)

    # Tópicos numerados
    for section in sorted(payload.sections, key=lambda s: s.order):
        pdf.set_x(pdf.l_margin)
        pdf.set_font("Helvetica", "B", 12)
        pdf.set_text_color(30, 30, 30)
        title_line = f"{section.order}. {section.heading}"
        if section.scripture_ref:
            title_line += f" ({section.scripture_ref})"

        pdf.multi_cell(usable_width, 7, title_line)

        pdf.set_x(pdf.l_margin)
        pdf.set_font("Helvetica", "", 11)
        pdf.set_text_color(50, 50, 50)
        pdf.multi_cell(usable_width, 6, section.body)
        pdf.ln(4)

    return bytes(pdf.output())
