"""Build the investment memo PDF and browser content from the same reviewed Markdown."""
from html import escape
import json
from pathlib import Path
import re
import shutil

from reportlab.lib import colors
from reportlab.lib.enums import TA_LEFT
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.pdfgen import canvas
from reportlab.platypus import Paragraph

ROOT = Path(__file__).resolve().parents[1]
MEMO = ROOT / "submission" / "INVESTMENT_MEMO.md"
PDF = MEMO.with_suffix(".pdf")
NAVY = colors.HexColor("#102C2D")
GREEN = colors.HexColor("#1E664F")
TEXT = colors.HexColor("#243B3B")
MUTED = colors.HexColor("#536A66")
LINE = colors.HexColor("#DAE6DE")

def parse_memo():
    title, metadata, *blocks = MEMO.read_text(encoding="utf-8-sig").strip().split("\n\n")
    sections = []
    for block in blocks:
        if block.startswith("## "):
            sections.append({"title": block[3:].strip(), "body": []})
        else:
            sections[-1]["body"].append(block.replace("\n", " ").strip()
                                        if sections[-1]["title"] != "Sources" else block)
    return title.removeprefix("# "), metadata, sections

def place(pdf, text, x, y, width, size, leading, color, font="Helvetica"):
    style = ParagraphStyle("memo", fontName=font, textColor=color, fontSize=size,
                           leading=leading, alignment=TA_LEFT, spaceBefore=0, spaceAfter=0)
    paragraph = Paragraph(text, style)
    _, height = paragraph.wrap(width, A4[1])
    paragraph.drawOn(pdf, x, y-height)
    return y-height

def build():
    title, metadata, sections = parse_memo()
    pdf = canvas.Canvas(str(PDF), pagesize=A4, pageCompression=1)
    pdf.setTitle("GIFT Fund Finder - Investment Committee Memo")
    pdf.setAuthor("Durlabh Biswas")
    width,height=A4
    margin=42
    content=width-margin*2
    pdf.setFillColor(NAVY)
    pdf.rect(0,height-114,width,114,fill=1,stroke=0)
    place(pdf,"GIFT FUND FINDER",margin,height-27,content,9,11,colors.HexColor("#ACE1C1"),"Helvetica-Bold")
    place(pdf,escape(title),margin,height-44,content,22,26,colors.white,"Helvetica-Bold")
    place(pdf,escape(metadata),margin,height-80,content,9,12,colors.HexColor("#DDEFE8"))
    y=height-130
    for section in sections[:-1]:
        y=place(pdf,escape(section["title"]),margin,y,content,11,14,GREEN,"Helvetica-Bold")-5
        for body in section["body"]:
            y=place(pdf,escape(body),margin,y,content,10.3,14,TEXT)-11
    pdf.setStrokeColor(LINE)
    pdf.line(margin,y+4,width-margin,y+4)
    y=place(pdf,"Source documents",margin,y-4,content,9,11,GREEN,"Helvetica-Bold")-6
    links=re.findall(r"^- \[([^\]]+)\]\((https://[^)]+)\)$","\n".join(sections[-1]["body"]),re.M)
    if len(links)!=5:
        raise ValueError("Memo must include all five disclosure links")
    for label,url in links:
        y=place(pdf,f'<link href="{escape(url,quote=True)}" color="#1E664F">{escape(label)}</link>',
                margin,y,content,8.6,12,MUTED)-3
    if y<42:
        raise ValueError("Memo content overlaps the page footer")
    pdf.setFillColor(MUTED)
    pdf.setFont("Helvetica",8)
    pdf.drawString(margin,28,"Research snapshot  |  For diligence and discussion")
    pdf.drawRightString(width-margin,28,"1")
    pdf.showPage()
    pdf.save()
    shutil.copyfile(PDF, ROOT / "app" / "investment-memo.pdf")
    (ROOT / "app" / "data" / "investment-memo.js").write_text(
        "globalThis.GIFT_MEMO = "+json.dumps(sections[:-1],ensure_ascii=False)+";\n",encoding="utf-8")

if __name__=="__main__":
    build()
