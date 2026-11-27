"""Generate the Russian-language Excel templates for sale.

Run:  python3 build.py   (writes .xlsx files next to this script)
"""
import datetime as dt
from pathlib import Path

from openpyxl import Workbook
from openpyxl.chart import BarChart, LineChart, Reference
from openpyxl.formatting.rule import CellIsRule, FormulaRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter as L
from openpyxl.worksheet.datavalidation import DataValidation

OUT = Path(__file__).parent
FONT = "Arial"
ACCENT = "2F5597"
F_TITLE = Font(name=FONT, size=16, bold=True, color=ACCENT)
F_H = Font(name=FONT, size=10, bold=True, color="FFFFFF")
F_B = Font(name=FONT, size=10)
F_BOLD = Font(name=FONT, size=10, bold=True)
F_NOTE = Font(name=FONT, size=9, italic=True, color="666666")
FILL_H = PatternFill("solid", fgColor=ACCENT)
FILL_IN = PatternFill("solid", fgColor="FFF2CC")   # cells to fill in
FILL_TOT = PatternFill("solid", fgColor="DDEBF7")
FILL_GOOD = PatternFill("solid", fgColor="C6EFCE")
FILL_BAD = PatternFill("solid", fgColor="FFC7CE")
THIN = Side(style="thin", color="BFBFBF")
BOX = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)
MONEY = '#,##0;-#,##0;"-"'
PCT = '0%;-0%;"-"'
DATE = "DD.MM.YYYY"
MONTHS = ["Январь", "Февраль", "Март", "Апрель", "Май", "Июнь", "Июль",
          "Август", "Сентябрь", "Октябрь", "Ноябрь", "Декабрь"]
N = 1000  # rows prepared in journals


def new_wb():
    wb = Workbook()
    wb.remove(wb.active)
    return wb


def header(ws, row, titles, widths=None):
    for i, t in enumerate(titles, 1):
        c = ws.cell(row=row, column=i, value=t)
        c.font, c.fill, c.border = F_H, FILL_H, BOX
        c.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
    ws.row_dimensions[row].height = 30
    if widths:
        for i, w in enumerate(widths, 1):
            ws.column_dimensions[L(i)].width = w
    ws.freeze_panes = ws.cell(row=row + 1, column=1)


def style(ws, rng, fill=None, fmt=None, font=F_B):
    if ":" not in rng:
        rng = f"{rng}:{rng}"
    for row in ws[rng]:
        for c in row:
            c.font, c.border = font, BOX
            if fill:
                c.fill = fill
            if fmt:
                c.number_format = fmt


def dv_list(ws, src, rng, msg="Выберите значение из списка"):
    dv = DataValidation(type="list", formula1=src, allow_blank=True,
                        showErrorMessage=True, errorTitle="Неверное значение", error=msg)
    ws.add_data_validation(dv)
    dv.add(rng)


def instructions(wb, title, lines):
    ws = wb.create_sheet("Инструкция", 0)
    ws.column_dimensions["A"].width = 3
    ws.column_dimensions["B"].width = 100
    ws["B2"] = title
    ws["B2"].font = F_TITLE
    r = 4
    for ln in lines:
        c = ws.cell(row=r, column=2, value=ln)
        c.alignment = Alignment(wrap_text=True, vertical="top")
        c.font = F_BOLD if ln.endswith(":") else F_B
        r += 1
    r += 1
    ws.cell(row=r, column=2, value="Обозначения:").font = F_BOLD
    c = ws.cell(row=r + 1, column=2, value="Жёлтые ячейки — заполняете вы. Остальные считаются автоматически, их лучше не трогать.")
    c.fill, c.font = FILL_IN, F_B
    c = ws.cell(row=r + 2, column=2, value="Голубые строки — итоги.")
    c.fill, c.font = FILL_TOT, F_B
    ws.cell(row=r + 4, column=2, value="Строки с пометкой «пример» можно удалить или перезаписать своими данными.").font = F_NOTE
    ws.sheet_view.showGridLines = False
    return ws


def fix_chart(ch, axes=True):
    ch.roundedCorners = False
    if ch.legend is not None:
        ch.legend.overlay = False
        ch.legend.position = "b"
    if ch.title is not None:
        ch.title.overlay = False
    if axes:
        ch.x_axis.delete = False
        ch.y_axis.delete = False


# ---------------------------------------------------------------- 1. Budget
def budget():
    wb = new_wb()
    instructions(wb, "Личный и семейный бюджет на год", [
        "Как пользоваться:",
        "1. Лист «Настройки»: укажите год и валюту, при желании отредактируйте список категорий и их тип (Доход / Расход).",
        "2. Лист «Операции»: каждая трата или поступление — одна строка. Дата, категория (выбор из списка), сумма, комментарий.",
        "3. Лист «Сводка» сам распределит суммы по месяцам и категориям, посчитает баланс и долю сбережений, построит график.",
        "Совет: вносите траты раз в день или раз в неделю — это занимает 2–3 минуты.",
    ])
    st = wb.create_sheet("Настройки")
    st.column_dimensions["A"].width = 28
    st.column_dimensions["B"].width = 14
    st["A1"] = "Настройки"; st["A1"].font = F_TITLE
    st["A2"], st["B2"] = "Год", 2027
    st["A3"], st["B3"] = "Валюта", "сом"
    style(st, "A2:A3", font=F_BOLD); style(st, "B2:B3", FILL_IN)
    header(st, 5, ["Категория", "Тип"])
    st.freeze_panes = None
    cats = [("Зарплата", "Доход"), ("Подработка", "Доход"), ("Прочие доходы", "Доход"),
            ("Продукты", "Расход"), ("Кафе и доставка", "Расход"), ("Жильё и коммуналка", "Расход"),
            ("Транспорт", "Расход"), ("Связь и интернет", "Расход"), ("Здоровье", "Расход"),
            ("Одежда", "Расход"), ("Дети", "Расход"), ("Развлечения", "Расход"),
            ("Подарки", "Расход"), ("Кредиты и долги", "Расход"), ("Накопления", "Расход"),
            ("Прочие расходы", "Расход")]
    for i, (c, t) in enumerate(cats, 6):
        st.cell(row=i, column=1, value=c); st.cell(row=i, column=2, value=t)
    style(st, "A6:B45", FILL_IN)
    dv_list(st, '"Доход,Расход"', "B6:B45")

    op = wb.create_sheet("Операции")
    header(op, 1, ["Дата", "Категория", "Сумма", "Комментарий", "Тип"], [13, 24, 14, 40, 10])
    ex = [(dt.date(2027, 1, 5), "Зарплата", 45000, "пример"),
          (dt.date(2027, 1, 6), "Продукты", 3200, "пример"),
          (dt.date(2027, 1, 8), "Транспорт", 600, "пример")]
    for i, (d, c, s, k) in enumerate(ex, 2):
        op.cell(row=i, column=1, value=d); op.cell(row=i, column=2, value=c)
        op.cell(row=i, column=3, value=s); op.cell(row=i, column=4, value=k)
    for r in range(2, N + 2):
        op.cell(row=r, column=5, value=f'=IF(B{r}="","",IFERROR(INDEX(Настройки!$B$6:$B$45,MATCH(B{r},Настройки!$A$6:$A$45,0)),"?"))')
    style(op, f"A2:D{N+1}", FILL_IN); style(op, f"E2:E{N+1}")
    for r in range(2, N + 2):
        op.cell(row=r, column=1).number_format = DATE
        op.cell(row=r, column=3).number_format = MONEY
    dv_list(op, "=Настройки!$A$6:$A$45", f"B2:B{N+1}", "Категория должна быть из списка на листе «Настройки»")

    sv = wb.create_sheet("Сводка")
    sv["A1"] = '="Бюджет на "&Настройки!B2&" год, "&Настройки!B3'
    sv["A1"].font = F_TITLE
    header(sv, 3, ["Категория", "Тип"] + MONTHS + ["Итого за год"], [24, 9] + [11] * 12 + [14])
    D = f"Операции!$A$2:$A${N+1}"; C = f"Операции!$B$2:$B${N+1}"; S = f"Операции!$C$2:$C${N+1}"
    first, last = 4, 43
    for k, r in enumerate(range(first, last + 1)):
        src = 6 + k
        sv.cell(row=r, column=1, value=f'=IF(Настройки!A{src}="","",Настройки!A{src})')
        sv.cell(row=r, column=2, value=f'=IF(Настройки!B{src}="","",Настройки!B{src})')
        for m in range(1, 13):
            sv.cell(row=r, column=2 + m, value=(
                f'=IF($A{r}="",0,SUMIFS({S},{C},$A{r},{D},">="&DATE(Настройки!$B$2,{m},1),'
                f'{D},"<"&DATE(Настройки!$B$2,{m + 1},1)))'))
        sv.cell(row=r, column=15, value=f"=SUM(C{r}:N{r})")
    style(sv, f"A{first}:O{last}", fmt=MONEY)
    t = last + 2
    labels = ["Доходы", "Расходы", "Баланс месяца", "Доля сбережений"]
    for i, lab in enumerate(labels):
        sv.cell(row=t + i, column=1, value=lab)
    for col in range(3, 16):
        cl = L(col)
        sv.cell(row=t, column=col, value=f'=SUMIFS({cl}{first}:{cl}{last},$B${first}:$B${last},"Доход")')
        sv.cell(row=t + 1, column=col, value=f'=SUMIFS({cl}{first}:{cl}{last},$B${first}:$B${last},"Расход")')
        sv.cell(row=t + 2, column=col, value=f"={cl}{t}-{cl}{t+1}")
        sv.cell(row=t + 3, column=col, value=f"=IF({cl}{t}=0,0,{cl}{t+2}/{cl}{t})")
    style(sv, f"A{t}:O{t+2}", FILL_TOT, MONEY, F_BOLD)
    style(sv, f"A{t+3}:O{t+3}", FILL_TOT, PCT, F_BOLD)
    sv.conditional_formatting.add(f"C{t+2}:O{t+2}", CellIsRule(operator="lessThan", formula=["0"], fill=FILL_BAD))
    sv.cell(row=t + 4, column=1, value="Доля сбережений = баланс месяца / доходы. Красным — месяцы, где расходы больше доходов.").font = F_NOTE
    sv.freeze_panes = "C4"

    ch = BarChart(); ch.type = "col"; ch.title = "Доходы и расходы по месяцам"
    ch.add_data(Reference(sv, min_col=2, max_col=14, min_row=t, max_row=t + 1), from_rows=True, titles_from_data=True)
    ch.set_categories(Reference(sv, min_col=3, max_col=14, min_row=3))
    ch.height, ch.width = 8, 22
    fix_chart(ch)
    sv.add_chart(ch, f"A{t+6}")
    # the series titles come from column B (empty) -> name them from column A instead
    from openpyxl.chart.series import SeriesLabel
    from openpyxl.chart.data_source import StrRef
    ch.series[0].tx = SeriesLabel(strRef=StrRef(f"'Сводка'!$A${t}"))
    ch.series[1].tx = SeriesLabel(strRef=StrRef(f"'Сводка'!$A${t+1}"))
    wb.active = 1
    return wb, "01_Бюджет_на_год.xlsx"


# ---------------------------------------------------------------- 2. Master / salon
def master():
    wb = new_wb()
    instructions(wb, "CRM для мастера: клиенты, записи и выручка", [
        "Подходит для мастеров маникюра, бровей, ресниц, парикмахеров, массажистов, репетиторов.",
        "Как пользоваться:",
        "1. «Прайс»: внесите свои услуги, цены и длительность.",
        "2. «Клиенты»: имя, телефон, соцсети, заметки (аллергии, предпочтения). Число визитов, сумма и последний визит считаются сами.",
        "3. «Записи»: дата, время, клиент и услуга из списка. Цена подставится из прайса, можно указать скидку. После визита поменяйте статус на «Пришёл».",
        "4. «Отчёт»: выручка, число визитов, средний чек и отмены по месяцам. Укажите год в ячейке B2.",
    ])
    pr = wb.create_sheet("Прайс")
    header(pr, 1, ["Услуга", "Цена", "Длительность, мин"], [32, 12, 18])
    for i, (u, p, m) in enumerate([("Маникюр с покрытием", 1200, 90), ("Наращивание", 2000, 150),
                                    ("Снятие покрытия", 300, 20)], 2):
        pr.cell(row=i, column=1, value=u); pr.cell(row=i, column=2, value=p); pr.cell(row=i, column=3, value=m)
    style(pr, "A2:C101", FILL_IN)
    for r in range(2, 102):
        pr.cell(row=r, column=2).number_format = MONEY
    pr["E1"] = "Строки 2–4 — пример, замените своими услугами."; pr["E1"].font = F_NOTE

    zp = wb.create_sheet("Записи")
    header(zp, 1, ["Дата", "Время", "Клиент", "Услуга", "Цена", "Скидка", "К оплате", "Статус", "Комментарий"],
           [12, 8, 24, 28, 11, 9, 12, 12, 30])
    ex = [(dt.date(2027, 1, 10), "11:00", "Айгерим (пример)", "Маникюр с покрытием", 0, "Пришёл"),
          (dt.date(2027, 1, 12), "15:30", "Айгерим (пример)", "Снятие покрытия", 0.1, "Записан")]
    for i, (d, tm, cl, u, s, stt) in enumerate(ex, 2):
        for col, v in zip((1, 2, 3, 4, 6, 8), (d, tm, cl, u, s, stt)):
            zp.cell(row=i, column=col, value=v)
    for r in range(2, N + 2):
        zp.cell(row=r, column=5, value=f'=IF(D{r}="","",IFERROR(INDEX(Прайс!$B$2:$B$101,MATCH(D{r},Прайс!$A$2:$A$101,0)),0))')
        zp.cell(row=r, column=7, value=f'=IF(E{r}="","",E{r}*(1-N(F{r})))')
    style(zp, f"A2:D{N+1}", FILL_IN); style(zp, f"F2:F{N+1}", FILL_IN, PCT); style(zp, f"H2:I{N+1}", FILL_IN)
    style(zp, f"E2:E{N+1}", fmt=MONEY); style(zp, f"G2:G{N+1}", fmt=MONEY)
    for r in range(2, N + 2):
        zp.cell(row=r, column=1).number_format = DATE
    dv_list(zp, "=Клиенты!$A$2:$A$1001", f"C2:C{N+1}", "Сначала добавьте клиента на лист «Клиенты»")
    dv_list(zp, "=Прайс!$A$2:$A$101", f"D2:D{N+1}", "Услуга должна быть из прайса")
    dv_list(zp, '"Записан,Пришёл,Отмена,Не пришёл"', f"H2:H{N+1}")
    zp.conditional_formatting.add(f"H2:H{N+1}", CellIsRule(operator="equal", formula=['"Пришёл"'], fill=FILL_GOOD))
    zp.conditional_formatting.add(f"H2:H{N+1}", CellIsRule(operator="equal", formula=['"Не пришёл"'], fill=FILL_BAD))

    kl = wb.create_sheet("Клиенты")
    header(kl, 1, ["Имя", "Телефон", "Instagram / Telegram", "Заметки", "Визитов", "Потратил всего", "Последний визит"],
           [24, 16, 22, 36, 10, 15, 15])
    kl["A2"], kl["B2"], kl["C2"], kl["D2"] = "Айгерим (пример)", "+996 700 000 000", "@aigerim", "Любит нюд, без острых форм"
    J = f"Записи!$C$2:$C${N+1}"; ST = f"Записи!$H$2:$H${N+1}"
    for r in range(2, 1002):
        kl.cell(row=r, column=5, value=f'=IF(A{r}="","",COUNTIFS({J},A{r},{ST},"Пришёл"))')
        kl.cell(row=r, column=6, value=f'=IF(A{r}="","",SUMIFS(Записи!$G$2:$G${N+1},{J},A{r},{ST},"Пришёл"))')
        kl.cell(row=r, column=7, value=f'=IF(A{r}="","",IF(E{r}=0,"",_xlfn.MAXIFS(Записи!$A$2:$A${N+1},{J},A{r},{ST},"Пришёл")))')
    style(kl, "A2:D1001", FILL_IN); style(kl, "E2:E1001"); style(kl, "F2:F1001", fmt=MONEY); style(kl, "G2:G1001", fmt=DATE)

    ot = wb.create_sheet("Отчёт")
    ot["A1"] = "Отчёт по месяцам"; ot["A1"].font = F_TITLE
    ot["A2"], ot["B2"] = "Год", 2027
    style(ot, "A2", font=F_BOLD); style(ot, "B2", FILL_IN)
    header(ot, 4, ["Месяц", "Визитов", "Выручка", "Средний чек", "Отмен и неявок", "Доля неявок"], [14, 11, 14, 14, 16, 13])
    D = f"Записи!$A$2:$A${N+1}"
    for m in range(1, 13):
        r = 4 + m
        rng = f'{D},">="&DATE($B$2,{m},1),{D},"<"&DATE($B$2,{m+1},1)'
        ot.cell(row=r, column=1, value=MONTHS[m - 1])
        ot.cell(row=r, column=2, value=f'=COUNTIFS({ST},"Пришёл",{rng})')
        ot.cell(row=r, column=3, value=f'=SUMIFS(Записи!$G$2:$G${N+1},{ST},"Пришёл",{rng})')
        ot.cell(row=r, column=4, value=f"=IF(B{r}=0,0,C{r}/B{r})")
        ot.cell(row=r, column=5, value=f'=COUNTIFS({ST},"Отмена",{rng})+COUNTIFS({ST},"Не пришёл",{rng})')
        ot.cell(row=r, column=6, value=f"=IF(B{r}+E{r}=0,0,E{r}/(B{r}+E{r}))")
    style(ot, "A5:F16"); style(ot, "C5:D16", fmt=MONEY); style(ot, "F5:F16", fmt=PCT)
    ot["A17"] = "Итого"
    ot["B17"], ot["C17"] = "=SUM(B5:B16)", "=SUM(C5:C16)"
    ot["D17"] = "=IF(B17=0,0,C17/B17)"
    ot["E17"] = "=SUM(E5:E16)"
    ot["F17"] = "=IF(B17+E17=0,0,E17/(B17+E17))"
    style(ot, "A17:F17", FILL_TOT, font=F_BOLD); style(ot, "C17:D17", FILL_TOT, MONEY, F_BOLD); style(ot, "F17", FILL_TOT, PCT, F_BOLD)
    ch = BarChart(); ch.type = "col"; ch.title = "Выручка по месяцам"; ch.legend = None
    ch.add_data(Reference(ot, min_col=3, min_row=4, max_row=16), titles_from_data=True)
    ch.set_categories(Reference(ot, min_col=1, min_row=5, max_row=16))
    ch.height, ch.width = 8, 18
    fix_chart(ch)
    ot.add_chart(ch, "H4")
    wb.active = 2
    return wb, "02_CRM_для_мастера.xlsx"


# ---------------------------------------------------------------- 3. Shop
def shop():
    wb = new_wb()
    instructions(wb, "Учёт товаров, остатков и прибыли магазина", [
        "Для небольшого магазина, продаж через Instagram/Telegram или маркетплейсы.",
        "Как пользоваться:",
        "1. «Товары»: артикул (любой уникальный код), название, закупочная и продажная цена, минимальный остаток.",
        "2. «Приход»: каждая поставка — строка с датой, артикулом и количеством.",
        "3. «Продажи»: каждая продажа — строка с датой, артикулом, количеством и каналом. Цена берётся из «Товаров», но её можно перебить вручную в столбце «Цена (вручную)».",
        "4. На «Товарах» сами считаются остатки и появляется пометка «ЗАКАЗАТЬ», когда товара мало. «Отчёт» показывает выручку и прибыль по месяцам.",
    ])
    tv = wb.create_sheet("Товары")
    header(tv, 1, ["Артикул", "Название", "Категория", "Закупка", "Цена продажи", "Мин. остаток",
                   "Пришло", "Продано", "Остаток", "Статус", "Остаток в закупке", "Наценка"],
           [12, 30, 16, 11, 13, 12, 10, 10, 10, 12, 15, 10])
    for i, row in enumerate([("A001", "Футболка базовая (пример)", "Одежда", 350, 790, 5),
                             ("A002", "Худи оверсайз (пример)", "Одежда", 900, 1990, 3)], 2):
        for col, v in enumerate(row, 1):
            tv.cell(row=i, column=col, value=v)
    PA = f"Приход!$B$2:$B${N+1}"; SA = f"Продажи!$B$2:$B${N+1}"
    for r in range(2, 502):
        tv.cell(row=r, column=7, value=f'=IF(A{r}="","",SUMIFS(Приход!$D$2:$D${N+1},{PA},A{r}))')
        tv.cell(row=r, column=8, value=f'=IF(A{r}="","",SUMIFS(Продажи!$D$2:$D${N+1},{SA},A{r}))')
        tv.cell(row=r, column=9, value=f'=IF(A{r}="","",G{r}-H{r})')
        tv.cell(row=r, column=10, value=f'=IF(A{r}="","",IF(I{r}<=N(F{r}),"ЗАКАЗАТЬ","ок"))')
        tv.cell(row=r, column=11, value=f'=IF(A{r}="","",I{r}*N(D{r}))')
        tv.cell(row=r, column=12, value=f'=IF(OR(A{r}="",N(D{r})=0),"",E{r}/D{r}-1)')
    style(tv, "A2:F501", FILL_IN); style(tv, "G2:J501"); style(tv, "K2:K501", fmt=MONEY); style(tv, "L2:L501", fmt=PCT)
    for r in range(2, 502):
        tv.cell(row=r, column=4).number_format = MONEY; tv.cell(row=r, column=5).number_format = MONEY
    tv.conditional_formatting.add("J2:J501", CellIsRule(operator="equal", formula=['"ЗАКАЗАТЬ"'], fill=FILL_BAD))
    tv.conditional_formatting.add("J2:J501", CellIsRule(operator="equal", formula=['"ок"'], fill=FILL_GOOD))

    def lookup(col, r, colref):
        return f'IFERROR(INDEX(Товары!${colref}$2:${colref}$501,MATCH(B{r},Товары!$A$2:$A$501,0)),"")'

    ph = wb.create_sheet("Приход")
    header(ph, 1, ["Дата", "Артикул", "Название", "Количество", "Сумма закупки"], [12, 12, 30, 12, 15])
    ph["A2"], ph["B2"], ph["D2"] = dt.date(2027, 1, 3), "A001", 20
    ph["A3"], ph["B3"], ph["D3"] = dt.date(2027, 1, 3), "A002", 10
    for r in range(2, N + 2):
        ph.cell(row=r, column=3, value=f'=IF(B{r}="","",{lookup(3, r, "B")})')
        ph.cell(row=r, column=5, value=f'=IF(B{r}="","",N(D{r})*N({lookup(5, r, "D")}))')
    style(ph, f"A2:B{N+1}", FILL_IN); style(ph, f"D2:D{N+1}", FILL_IN); style(ph, f"C2:C{N+1}"); style(ph, f"E2:E{N+1}", fmt=MONEY)
    for r in range(2, N + 2):
        ph.cell(row=r, column=1).number_format = DATE
    dv_list(ph, "=Товары!$A$2:$A$501", f"B2:B{N+1}", "Артикул должен быть на листе «Товары»")

    pd_ = wb.create_sheet("Продажи")
    header(pd_, 1, ["Дата", "Артикул", "Название", "Количество", "Канал", "Цена (вручную)", "Цена",
                    "Выручка", "Себестоимость", "Прибыль"], [12, 12, 30, 12, 14, 14, 11, 12, 14, 12])
    pd_["A2"], pd_["B2"], pd_["D2"], pd_["E2"] = dt.date(2027, 1, 7), "A001", 2, "Instagram"
    pd_["A3"], pd_["B3"], pd_["D3"], pd_["E3"], pd_["F3"] = dt.date(2027, 1, 9), "A002", 1, "Маркетплейс", 1790
    for r in range(2, N + 2):
        pd_.cell(row=r, column=3, value=f'=IF(B{r}="","",{lookup(3, r, "B")})')
        pd_.cell(row=r, column=7, value=f'=IF(B{r}="","",IF(F{r}<>"",F{r},N({lookup(7, r, "E")})))')
        pd_.cell(row=r, column=8, value=f'=IF(B{r}="","",N(D{r})*G{r})')
        pd_.cell(row=r, column=9, value=f'=IF(B{r}="","",N(D{r})*N({lookup(9, r, "D")}))')
        pd_.cell(row=r, column=10, value=f'=IF(B{r}="","",H{r}-I{r})')
    style(pd_, f"A2:B{N+1}", FILL_IN); style(pd_, f"D2:F{N+1}", FILL_IN); style(pd_, f"C2:C{N+1}")
    style(pd_, f"G2:J{N+1}", fmt=MONEY)
    for r in range(2, N + 2):
        pd_.cell(row=r, column=1).number_format = DATE; pd_.cell(row=r, column=6).number_format = MONEY
    dv_list(pd_, "=Товары!$A$2:$A$501", f"B2:B{N+1}", "Артикул должен быть на листе «Товары»")
    dv_list(pd_, '"Магазин,Instagram,Telegram,Маркетплейс,Другое"', f"E2:E{N+1}")

    ot = wb.create_sheet("Отчёт")
    ot["A1"] = "Отчёт по месяцам"; ot["A1"].font = F_TITLE
    ot["A2"], ot["B2"] = "Год", 2027
    style(ot, "A2", font=F_BOLD); style(ot, "B2", FILL_IN)
    header(ot, 4, ["Месяц", "Продано, шт", "Выручка", "Себестоимость", "Прибыль", "Маржа"], [14, 12, 14, 15, 14, 10])
    D = f"Продажи!$A$2:$A${N+1}"
    for m in range(1, 13):
        r = 4 + m
        rng = f'{D},">="&DATE($B$2,{m},1),{D},"<"&DATE($B$2,{m+1},1)'
        ot.cell(row=r, column=1, value=MONTHS[m - 1])
        for col, src in ((2, "D"), (3, "H"), (4, "I"), (5, "J")):
            ot.cell(row=r, column=col, value=f"=SUMIFS(Продажи!${src}$2:${src}${N+1},{rng})")
        ot.cell(row=r, column=6, value=f"=IF(C{r}=0,0,E{r}/C{r})")
    style(ot, "A5:F16"); style(ot, "C5:E16", fmt=MONEY); style(ot, "F5:F16", fmt=PCT)
    ot["A17"] = "Итого"
    for col in "BCDE":
        ot[f"{col}17"] = f"=SUM({col}5:{col}16)"
    ot["F17"] = "=IF(C17=0,0,E17/C17)"
    style(ot, "A17:F17", FILL_TOT, font=F_BOLD); style(ot, "C17:E17", FILL_TOT, MONEY, F_BOLD); style(ot, "F17", FILL_TOT, PCT, F_BOLD)
    ot["A19"] = "Деньги в товаре на складе (по закупке):"; ot["A19"].font = F_BOLD
    ot["E19"] = "=SUM(Товары!K2:K501)"; style(ot, "E19", FILL_TOT, MONEY, F_BOLD)
    ch = BarChart(); ch.type = "col"; ch.title = "Выручка и прибыль"
    ch.add_data(Reference(ot, min_col=3, min_row=4, max_row=16), titles_from_data=True)
    ch.add_data(Reference(ot, min_col=5, min_row=4, max_row=16), titles_from_data=True)
    ch.set_categories(Reference(ot, min_col=1, min_row=5, max_row=16))
    ch.height, ch.width = 8, 18
    fix_chart(ch)
    ot.add_chart(ch, "H4")
    wb.active = 1
    return wb, "03_Учёт_товаров_и_прибыли.xlsx"


# ---------------------------------------------------------------- 4. Habits
def habits():
    wb = new_wb()
    instructions(wb, "Трекер привычек на год", [
        "Как пользоваться:",
        "1. «Настройки»: укажите год и до 15 привычек (например: вода 2 л, зарядка, чтение 20 минут, без сахара).",
        "2. На листе месяца ставьте 1 в день, когда привычка выполнена. Ячейка станет зелёной.",
        "3. Справа считается процент выполнения за месяц, внизу — сколько привычек выполнено в каждый день.",
        "4. «Итоги года» показывают процент по каждой привычке за все месяцы.",
    ])
    st = wb.create_sheet("Настройки")
    st.column_dimensions["A"].width = 6; st.column_dimensions["B"].width = 36
    st["A1"] = "Настройки"; st["A1"].font = F_TITLE
    st["A2"], st["B2"] = "Год", 2027
    style(st, "A2", font=F_BOLD); style(st, "B2", FILL_IN)
    header(st, 4, ["№", "Привычка"]); st.freeze_panes = None
    hab = ["Выпить 2 л воды", "Зарядка 15 минут", "Чтение 20 минут", "Без сладкого", "Сон до 23:00"]
    for i in range(15):
        st.cell(row=5 + i, column=1, value=i + 1)
        if i < len(hab):
            st.cell(row=5 + i, column=2, value=hab[i])
    style(st, "A5:A19"); style(st, "B5:B19", FILL_IN)
    st["D5"] = "Первые 5 привычек — пример, замените своими."; st["D5"].font = F_NOTE

    for m in range(1, 13):
        ws = wb.create_sheet(MONTHS[m - 1])
        ws["A1"] = f'="{MONTHS[m-1]} "&Настройки!$B$2'; ws["A1"].font = F_TITLE
        ws["AH1"] = f"=DATE(Настройки!$B$2,{m},1)"; ws["AH1"].number_format = DATE
        ws["AH1"].font = F_NOTE
        ws.column_dimensions["A"].width = 26
        ws.cell(row=3, column=1, value="Привычка")
        for d in range(1, 32):
            col = 1 + d
            ws.column_dimensions[L(col)].width = 4
            ws.cell(row=3, column=col, value=f'=IF(DAY($AH$1+{d-1})={d},{d},"")')
        ws.cell(row=3, column=33, value="Выполнено")
        ws.column_dimensions["AG"].width = 11
        for c in range(1, 34):
            x = ws.cell(row=3, column=c); x.font, x.fill, x.border = F_H, FILL_H, BOX
            x.alignment = Alignment(horizontal="center")
        days = "DAY(EOMONTH($AH$1,0))"
        for i in range(15):
            r = 4 + i
            ws.cell(row=r, column=1, value=f'=IF(Настройки!$B${5+i}="","",Настройки!$B${5+i})')
            ws.cell(row=r, column=33, value=f'=IF(A{r}="","",COUNTIF(B{r}:AF{r},1)/{days})')
        style(ws, "A4:A18"); style(ws, "B4:AF18", FILL_IN); style(ws, "AG4:AG18", fmt=PCT, font=F_BOLD)
        for row in ws["B4:AF18"]:
            for c in row:
                c.alignment = Alignment(horizontal="center")
        ws.cell(row=19, column=1, value="Выполнено за день")
        for d in range(1, 32):
            cl = L(1 + d)
            ws.cell(row=19, column=1 + d, value=f'=IF({cl}$3="","",COUNTIF({cl}4:{cl}18,1))')
        style(ws, "A19:AG19", FILL_TOT, font=F_BOLD)
        ws.conditional_formatting.add("B4:AF18", CellIsRule(operator="equal", formula=["1"], fill=FILL_GOOD))
        ws.conditional_formatting.add("B4:AF18", FormulaRule(formula=["B$3=\"\""], fill=PatternFill("solid", fgColor="D9D9D9")))
        dv = DataValidation(type="whole", operator="between", formula1="0", formula2="1", allow_blank=True,
                            showErrorMessage=True, error="Ставьте 1, если привычка выполнена")
        ws.add_data_validation(dv); dv.add("B4:AF18")
        ws.freeze_panes = "B4"

    it = wb.create_sheet("Итоги года")
    it["A1"] = '="Итоги "&Настройки!$B$2&" года"'; it["A1"].font = F_TITLE
    header(it, 3, ["Привычка"] + [m[:3] for m in MONTHS] + ["Год"], [26] + [7] * 12 + [8])
    for i in range(15):
        r = 4 + i
        it.cell(row=r, column=1, value=f'=IF(Настройки!$B${5+i}="","",Настройки!$B${5+i})')
        for m in range(1, 13):
            it.cell(row=r, column=1 + m, value=f"=IF($A{r}=\"\",\"\",'{MONTHS[m-1]}'!AG{4+i})")
        it.cell(row=r, column=14, value=f'=IF($A{r}="","",AVERAGE(B{r}:M{r}))')
    style(it, "A4:N18", fmt=PCT)
    it.conditional_formatting.add("B4:N18", CellIsRule(operator="greaterThanOrEqual", formula=["0.8"], fill=FILL_GOOD))
    wb.active = 1
    return wb, "04_Трекер_привычек.xlsx"


# ---------------------------------------------------------------- 5. Savings goal
def savings():
    wb = new_wb()
    instructions(wb, "Калькулятор накоплений на цель", [
        "Для любой цели: машина, квартира, свадьба, отпуск, подушка безопасности.",
        "Как пользоваться:",
        "1. Лист «Цель»: сумма цели, сколько уже накоплено, ежемесячный взнос, ставка по вкладу и дата старта.",
        "2. Сразу видно, через сколько месяцев цель будет достигнута и какой взнос нужен, чтобы успеть к желаемой дате.",
        "3. Лист «График»: план по месяцам. В столбце «Факт взноса» отмечайте, сколько реально отложили, — расчёт пересчитается.",
        "Расчёт ориентировочный: проценты начисляются ежемесячно по годовой ставке / 12, без налогов.",
    ])
    g = wb.create_sheet("Цель")
    g.column_dimensions["A"].width = 44; g.column_dimensions["B"].width = 18
    g["A1"] = "Накопления на цель"; g["A1"].font = F_TITLE
    inputs = [("Название цели", "Автомобиль"), ("Сумма цели", 800000), ("Уже накоплено", 50000),
              ("Ежемесячный взнос", 30000), ("Годовая ставка по вкладу", 0.1),
              ("Дата старта", dt.date(2027, 1, 1)), ("Желаемая дата достижения", dt.date(2028, 12, 1))]
    for i, (k, v) in enumerate(inputs, 3):
        g.cell(row=i, column=1, value=k); g.cell(row=i, column=2, value=v)
    style(g, "A3:A9", font=F_BOLD); style(g, "B3:B9", FILL_IN)
    for a in ("B4", "B5", "B6"):
        g[a].number_format = MONEY
    g["B7"].number_format = "0.0%"; g["B8"].number_format = DATE; g["B9"].number_format = DATE
    g["C3"] = "Пример — замените своими данными"; g["C3"].font = F_NOTE
    g["C7"] = "Если денег держите дома — поставьте 0%"; g["C7"].font = F_NOTE
    res = [
        ("Месяцев до цели (при текущем взносе)",
         '=IF(B5>=B4,0,IF(AND(B6<=0,B7<=0),"взнос = 0",IF(B7=0,ROUNDUP((B4-B5)/B6,0),'
         'IFERROR(ROUNDUP(NPER(B7/12,-B6,-B5,B4),0),"не достижимо"))))', "0"),
        ("Дата достижения цели", '=IF(ISNUMBER(B12),EDATE(B8,B12),"—")', DATE),
        ("Месяцев до желаемой даты", "=MAX(1,(YEAR(B9)-YEAR(B8))*12+MONTH(B9)-MONTH(B8))", "0"),
        ("Нужный взнос, чтобы успеть к желаемой дате",
         "=MAX(0,IF(B7=0,(B4-B5)/B14,PMT(B7/12,B14,-B5,B4)*-1))", MONEY),
        ("Сколько из итога дадут проценты (при текущем взносе)",
         '=IF(ISNUMBER(B12),MAX(0,B4-B5-B6*B12),"—")', MONEY),
    ]
    g["A11"] = "Результат"; g["A11"].font = F_TITLE
    for i, (k, f, fmt) in enumerate(res, 12):
        g.cell(row=i, column=1, value=k); g.cell(row=i, column=2, value=f).number_format = fmt
    style(g, "A12:A16", font=F_BOLD); style(g, "B12:B16", FILL_TOT, font=F_BOLD)
    for i, (_, _, fmt) in enumerate(res, 12):
        g.cell(row=i, column=2).number_format = fmt
    g["A17"] = "«Проценты» — оценка: цель минус стартовая сумма минус все взносы."; g["A17"].font = F_NOTE

    gr = wb.create_sheet("График")
    header(gr, 1, ["№", "Месяц", "План взноса", "Факт взноса", "Проценты", "Накоплено", "% цели", "Цель"],
           [6, 12, 13, 13, 12, 14, 9, 13])
    M = 120
    for k in range(1, M + 1):
        r = k + 1
        prev = "Цель!$B$5" if k == 1 else f"F{r-1}"
        gr.cell(row=r, column=1, value=k)
        gr.cell(row=r, column=2, value=f"=EDATE(Цель!$B$8,{k-1})").number_format = "MM.YYYY"
        gr.cell(row=r, column=3, value="=Цель!$B$6")
        gr.cell(row=r, column=5, value=f"={prev}*Цель!$B$7/12")
        gr.cell(row=r, column=6, value=f'={prev}+E{r}+IF(D{r}="",C{r},D{r})')
        gr.cell(row=r, column=7, value=f"=IF(Цель!$B$4=0,0,MIN(1,F{r}/Цель!$B$4))")
        gr.cell(row=r, column=8, value="=Цель!$B$4")
    style(gr, f"A2:C{M+1}"); style(gr, f"D2:D{M+1}", FILL_IN, MONEY); style(gr, f"E2:F{M+1}", fmt=MONEY)
    style(gr, f"G2:G{M+1}", fmt=PCT); style(gr, f"H2:H{M+1}", fmt=MONEY)
    for r in range(2, M + 2):
        gr.cell(row=r, column=2).number_format = "MM.YYYY"; gr.cell(row=r, column=3).number_format = MONEY
    gr.conditional_formatting.add(f"A2:H{M+1}", FormulaRule(formula=["$G2>=1"], fill=FILL_GOOD))
    ch = LineChart(); ch.title = "Накопления и цель (первые 5 лет)"
    ch.add_data(Reference(gr, min_col=6, min_row=1, max_row=61), titles_from_data=True)
    ch.add_data(Reference(gr, min_col=8, min_row=1, max_row=61), titles_from_data=True)
    ch.set_categories(Reference(gr, min_col=2, min_row=2, max_row=61))
    ch.height, ch.width = 9, 20
    fix_chart(ch)
    g.add_chart(ch, "D11")
    wb.active = 1
    return wb, "05_Накопления_на_цель.xlsx"


if __name__ == "__main__":
    for fn in (budget, master, shop, habits, savings):
        wb, name = fn()
        for ws in wb.worksheets:
            ws.sheet_properties.tabColor = ACCENT if ws.title != "Инструкция" else "70AD47"
        wb.save(OUT / name)
        print("saved", name)
