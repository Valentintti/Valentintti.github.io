from pathlib import Path
from textwrap import wrap

from reportlab.lib.colors import HexColor
from reportlab.lib.pagesizes import A4
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.pdfgen import canvas

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "output" / "pdf"
PUBLIC = ROOT / "public" / "resume"
PHOTO = ROOT / "public" / "images" / "jingxiang-profile.jpg"
OUT.mkdir(parents=True, exist_ok=True)
PUBLIC.mkdir(parents=True, exist_ok=True)

TEAL = HexColor("#0E7C70")
INK = HexColor("#12241F")
MUTED = HexColor("#5E6E68")
LINE = HexColor("#C9D3CF")
PAPER = HexColor("#FAFBF7")

font_candidates = [
    ("C:/Windows/Fonts/msyh.ttc", "C:/Windows/Fonts/msyhbd.ttc"),
    ("C:/Windows/Fonts/simsun.ttc", "C:/Windows/Fonts/simhei.ttf"),
]
for regular, bold in font_candidates:
    if Path(regular).exists() and Path(bold).exists():
        pdfmetrics.registerFont(TTFont("CN", regular))
        pdfmetrics.registerFont(TTFont("CN-Bold", bold))
        break
else:
    raise RuntimeError("A Chinese font is required")


def line(c, y, x1=34, x2=A4[0]-34):
    c.setStrokeColor(LINE)
    c.setLineWidth(0.6)
    c.line(x1, y, x2, y)


def section(c, title, y, font="CN-Bold"):
    c.setFont(font, 10.5)
    c.setFillColor(INK)
    c.drawString(34, y, title)
    line(c, y-4)
    return y-15


def draw_wrapped(c, text, x, y, width_chars, font, size, leading, color=INK, bullet=False):
    c.setFont(font, size)
    c.setFillColor(color)
    prefix = "• " if bullet else ""
    lines = wrap(text, width=width_chars, break_long_words=False, break_on_hyphens=False) or [""]
    for i, part in enumerate(lines):
        c.drawString(x, y, (prefix if i == 0 else "  ") + part)
        y -= leading
    return y


def header(c, lang):
    w, h = A4
    c.setFillColor(PAPER)
    c.rect(0, 0, w, h, fill=1, stroke=0)
    if PHOTO.exists():
        c.drawImage(str(PHOTO), w-100, h-105, 64, 78, preserveAspectRatio=True, anchor='c', mask='auto')
    c.setFillColor(INK)
    c.setFont("CN-Bold" if lang == "zh" else "Helvetica-Bold", 21)
    c.drawString(34, h-47, "高靖翔" if lang == "zh" else "Jingxiang Gao")
    c.setFillColor(TEAL)
    c.setFont("CN-Bold" if lang == "zh" else "Helvetica-Bold", 9.2)
    c.drawString(34, h-64, "AI 产品经理｜AI 应用产品｜智能决策支持" if lang == "zh" else "AI Product Manager | AI Applications | Decision Intelligence")
    c.setFillColor(MUTED)
    c.setFont("CN" if lang == "zh" else "Helvetica", 7.6)
    c.drawString(34, h-79, "15384339691@163.com  |  linkedin.com/in/靖翔-高-9b3b243b8  |  github.com/Valentintti")
    line(c, h-91)
    return h-106


def create_zh(path):
    c = canvas.Canvas(str(path), pagesize=A4)
    y = header(c, "zh")
    y = draw_wrapped(c, "Monash University 数据科学硕士（2026）。能够从问题定义、用户研究、产品设计与原型搭建推进到测试迭代，把 AI 能力转化为可解释、可验证、可交付的产品系统。", 34, y, 73, "CN", 8.1, 10.3, MUTED)
    y -= 3
    y = section(c, "核心优势", y)
    strengths = [
        ("AI 产品 0-1", "围绕真实场景完成任务拆解、竞品研究、价值判断、功能优先级、PRD / 原型、MVP 验证和 Bad Case 迭代。"),
        ("AI 能力产品化", "设计结果解释、效果指标、异常降级和安全边界，将模型输出转化为可理解、可执行的产品决策。"),
        ("Vibe Coding", "使用 AI 编程工具辅助前后端原型、接口联调、测试脚本和部署迭代，快速形成可交互 Web MVP。"),
    ]
    for name, body in strengths:
        c.setFillColor(TEAL); c.setFont("CN-Bold", 8); c.drawString(34, y, f"[{name}]")
        y = draw_wrapped(c, body, 104, y, 60, "CN", 7.4, 9.2)
        y -= 1
    y = section(c, "教育背景", y)
    c.setFont("CN-Bold", 8); c.setFillColor(INK); c.drawString(34, y, "蒙纳士大学｜数据科学｜硕士")
    c.setFont("CN", 7.2); c.setFillColor(MUTED); c.drawRightString(A4[0]-34, y, "2024/07-2026/10")
    y -= 10
    c.drawString(34, y, "统计建模、数据可视化、大数据处理、数据库系统、项目管理、用户界面设计")
    y -= 12
    c.setFont("CN-Bold", 8); c.setFillColor(INK); c.drawString(34, y, "北京师范大学-香港浸会大学联合国际学院｜大数据科学｜工学学士")
    c.setFont("CN", 7.2); c.setFillColor(MUTED); c.drawRightString(A4[0]-34, y, "2020/09-2024/06")
    y -= 15
    y = section(c, "核心项目经历", y)
    projects = [
        ("KnackCBD Ride 2.0｜AI 骑行安全决策助手（个人 0-1 产品化重构）", "2026/01-2026/05", [
            "围绕墨尔本 CBD 通勤者、新手与夜间 / 雨天骑行者识别安全信息分散、路线风险难比较和推荐依据不透明等痛点。",
            "整合路线、骑行设施、事故风险、停车、天气与新闻 6 类数据，设计候选路线比较、风险路段和可追溯决策卡片。",
            "以结构化风险评分与检索为底座设计 AI 解释层；明确不保证绝对安全，并设计来源、缺失提示、异常降级与人工判断提醒。",
            "基于 Vue 3、FastAPI、SQL Server 与 Leaflet 完成交互 Web MVP；建立覆盖 API 失败、无路线、解释不一致与过度信任的测试矩阵。",
        ]),
        ("玩家流失预警与干预策略平台｜AI 用户运营产品", "2024/07-2024/11", [
            "将运营问题拆为风险识别、原因解释、人群分层和干预建议；设计高风险用户池、行为路径、归因因素和干预优先级。",
            "围绕误报 / 漏报、冷启动与策略不可执行设计 Bad Case，通过分群、路径和特征归因交叉验证并预留 A/B 实验指标。",
        ]),
        ("餐饮配送数据质量诊断助手｜AI 数据治理产品", "2025/02-2025/06", [
            "将缺失、重复、异常费用与路网节点不一致组织为“发现-定位-解释-修复建议-复核”闭环。",
            "统一输出异常类型、影响范围、证据链与建议；通过规则和模型交叉复核，并把误判样本沉淀为优化输入。",
        ]),
    ]
    for title, period, bullets in projects:
        c.setFont("CN-Bold", 8.2); c.setFillColor(INK); c.drawString(34, y, title)
        c.setFont("CN", 7); c.setFillColor(MUTED); c.drawRightString(A4[0]-34, y, period)
        y -= 10
        for bullet in bullets:
            y = draw_wrapped(c, bullet, 34, y, 79, "CN", 7.15, 8.7, MUTED, True)
        y -= 3
    y = section(c, "专业技能", y)
    skills = [
        "产品方法：用户研究、JTBD / 用户旅程、竞品分析、需求拆解、PRD / 原型、MVP / PoC、指标设计、测试验收、Bad Case",
        "AI 产品：场景选型、能力边界、Prompt / 上下文、检索与工具调用、结果解释、效果评估、异常降级、数据治理",
        "构建协作：AI 编程工具、Vue 3、FastAPI、Leaflet、SQL Server、Python / SQL、Tableau / ECharts、Git / Docker",
    ]
    for item in skills:
        y = draw_wrapped(c, item, 34, y, 82, "CN", 7.1, 8.8, MUTED, True)
    c.save()


def create_en(path):
    c = canvas.Canvas(str(path), pagesize=A4)
    y = header(c, "en")
    y = draw_wrapped(c, "Master of Data Science candidate at Monash University (2026). I turn ambiguous AI capabilities into explainable, testable, and shippable product systems—from problem framing and product design to interactive prototypes and iteration.", 34, y, 100, "Helvetica", 8.2, 10.2, MUTED)
    y -= 3
    y = section(c, "CORE STRENGTHS", y, "Helvetica-Bold")
    for name, body in [
        ("0-TO-1 AI PRODUCTS", "User tasks, competitive research, value judgement, prioritisation, PRDs, prototypes, MVP validation, and bad-case iteration."),
        ("AI PRODUCTISATION", "Explainability, evaluation metrics, fallbacks, and safety boundaries that turn model output into an actionable decision."),
        ("AI-NATIVE BUILDING", "AI-assisted frontend/backend prototyping, API integration, test scripts, and deployment for interactive web MVPs."),
    ]:
        c.setFillColor(TEAL); c.setFont("Helvetica-Bold", 7.5); c.drawString(34, y, name)
        y = draw_wrapped(c, body, 130, y, 78, "Helvetica", 7.4, 9)
        y -= 1
    y = section(c, "EDUCATION", y, "Helvetica-Bold")
    c.setFont("Helvetica-Bold", 8); c.setFillColor(INK); c.drawString(34, y, "Monash University | Master of Data Science")
    c.setFont("Helvetica", 7.2); c.setFillColor(MUTED); c.drawRightString(A4[0]-34, y, "Jul 2024-Oct 2026")
    y -= 10; c.drawString(34, y, "Statistical modelling, data visualisation, big data, databases, project management, and UI design")
    y -= 12
    c.setFont("Helvetica-Bold", 8); c.setFillColor(INK); c.drawString(34, y, "Beijing Normal–Hong Kong Baptist University United International College | BEng, Data Science")
    c.setFont("Helvetica", 7.2); c.setFillColor(MUTED); c.drawRightString(A4[0]-34, y, "Sep 2020-Jun 2024")
    y -= 15
    y = section(c, "SELECTED PROJECTS", y, "Helvetica-Bold")
    projects = [
        ("KnackCBD Ride 2.0 | AI Cycling Safety Decision Assistant", "Jan-May 2026", [
            "Identified fragmented safety information, hard-to-compare route risk, and opaque recommendations for Melbourne CBD commuters and wet-weather/night riders.",
            "Combined six data categories—routes, cycling infrastructure, crash risk, parking, weather, and news—into route comparisons, risk segments, and traceable decision cards.",
            "Designed an AI explanation layer over structured risk scoring and retrieval; defined missing-data states, safety boundaries, fallbacks, and human-judgement reminders.",
            "Built an interactive Vue 3, FastAPI, SQL Server, and Leaflet MVP; tested API failure, no-route states, score-explanation mismatch, and over-trust.",
        ]),
        ("Player Churn Early-Warning & Intervention Platform", "Jul-Nov 2024", [
            "Reframed retention into risk identification, explanation, segmentation, and intervention; designed a risk pool, behaviour paths, attribution, and priority views.",
            "Tested false positives/negatives, cold start, and impractical strategies through cohort, path, and attribution cross-checks; prepared A/B metrics.",
        ]),
        ("Food Delivery Data Quality Diagnostic Assistant", "Feb-Jun 2025", [
            "Turned missing, duplicate, abnormal-fee, and route-node issues into a detect–locate–explain–recommend–verify workflow.",
            "Standardised anomaly type, impact, evidence, and action; cross-checked rules and model output and fed false positives back into improvement.",
        ]),
    ]
    for title, period, bullets in projects:
        c.setFont("Helvetica-Bold", 8.2); c.setFillColor(INK); c.drawString(34, y, title)
        c.setFont("Helvetica", 7); c.setFillColor(MUTED); c.drawRightString(A4[0]-34, y, period)
        y -= 10
        for bullet in bullets:
            y = draw_wrapped(c, bullet, 34, y, 108, "Helvetica", 7.1, 8.7, MUTED, True)
        y -= 3
    y = section(c, "SKILLS", y, "Helvetica-Bold")
    for item in [
        "Product: user research, JTBD, journeys, competitive analysis, prioritisation, PRDs, prototypes, MVP/PoC, metrics, acceptance testing, bad cases",
        "AI product: use-case selection, capability boundaries, prompts/context, retrieval/tools, explainability, evaluation, fallbacks, data governance",
        "Build & collaboration: AI coding tools, Vue 3, FastAPI, Leaflet, SQL Server, Python/SQL, Tableau/ECharts, Git/Docker",
    ]:
        y = draw_wrapped(c, item, 34, y, 112, "Helvetica", 7.1, 8.8, MUTED, True)
    c.save()


zh = OUT / "gao-jingxiang-ai-product-manager-zh.pdf"
en = OUT / "gao-jingxiang-ai-product-manager-en.pdf"
create_zh(zh)
create_en(en)
(PUBLIC / zh.name).write_bytes(zh.read_bytes())
(PUBLIC / en.name).write_bytes(en.read_bytes())
print(zh)
print(en)
