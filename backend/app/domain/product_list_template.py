"""The downloadable product list template: headers, three example rows and a how-to sheet."""

from __future__ import annotations

import io

import openpyxl
from openpyxl.styles import Font
from openpyxl.utils import get_column_letter

from app.domain.product_list_parse import COLUMNS, REQUIRED

TEMPLATE_KEYS = (
    "supplier", "supplier_sku", "name", "tags", "base_uom", "net_weight", "net_weight_unit",
    "bulk_uom", "bulk_units", "price", "currency", "outlets", "halal",
)
EXAMPLES = (
    ("Example Dairy Supplier", "EX-0001", "Fresh Milk", "Dairy", "PKT", 1, "L", "CTN", 12, 30.00, "SGD", "Outlet A", "Yes"),
    ("Example Dry Goods", "EX-0002", "Plain Flour", "Dry Goods", "BAG", 25, "KG", "", "", 26.00, "SGD", "Outlet A; Outlet B", "Yes"),
    ("Example Farm", "EX-0003", "Eggs", "Eggs", "PCS", "", "", "", "", 0.22, "SGD", "Outlet B", "No"),
)
NOTES = (
    "One row per product, per supplier. Columns marked * are required.",
    "Price is for one Bulk UOM when the row has one, otherwise for one Base UOM.",
    "Net Weight and Net Weight Unit say how much one Base UOM holds (1 PKT = 1 L). "
    "Leave them blank when the Base UOM is itself KG, G, L, ML or PCS.",
    "Bulk units is how many Base UOM one Bulk UOM holds (1 CTN = 12 PKT).",
    "Outlets: separate several with ';'. Missing suppliers, outlets and tags are created.",
    "The headers match Mission Sourcing's product file, so a Sourcing export imports as it is.",
    "Importing never deletes: products left out of the file keep their prices.",
)
COLUMN_WIDTH = 18


def product_list_template() -> bytes:
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = "Product list"
    ws.append([COLUMNS[k][0] + (" *" if k in REQUIRED else "") for k in TEMPLATE_KEYS])
    for cell in ws[1]:
        cell.font = Font(bold=True)
    for row in EXAMPLES:
        ws.append(list(row))
    for i in range(1, len(TEMPLATE_KEYS) + 1):
        ws.column_dimensions[get_column_letter(i)].width = COLUMN_WIDTH
    ws.freeze_panes = "A2"

    how = wb.create_sheet("How to fill it in")
    for line in NOTES:
        how.append([line])
    how.column_dimensions["A"].width = 120

    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()
