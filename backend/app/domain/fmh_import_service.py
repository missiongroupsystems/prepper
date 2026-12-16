"""FMH (Food Market Hub) supplier import.

The ingredient side of FMH was retired for the product list import
(`product_list_import`); only the Suppliers tab still reads FMH files.

Implements a two-phase approach: all file parsing and in-memory mapping
completes before any DB writes occur. If mapping fails, nothing is written.
"""

from __future__ import annotations

from openpyxl.workbook import Workbook
from sqlmodel import Session, SQLModel, col, select

from app.models.supplier import Supplier

PRODUCT_CODE_COL = "Product code (Do not edit this field, this is for your reference)"


class FMHImportResult(SQLModel):
    suppliers_created: int = 0
    suppliers_updated: int = 0
    outlets_created: int = 0
    categories_created: int = 0
    ingredients_created: int = 0
    ingredients_updated: int = 0
    supplier_ingredients_created: int = 0
    supplier_ingredients_updated: int = 0
    outlet_supplier_ingredients_created: int = 0
    warnings: list[str] = []


def _read_sheet(wb: Workbook, sheet_name: str | None = None) -> list[dict]:
    """Load a worksheet into a list of dicts keyed by header row."""
    ws = wb[sheet_name] if sheet_name else wb.active
    if ws is None:
        return []
    rows = list(ws.iter_rows(values_only=True))
    if not rows:
        return []
    headers = [str(h).strip() if h is not None else "" for h in rows[0]]
    result = []
    for row in rows[1:]:
        if all(v is None for v in row):
            continue
        result.append({headers[i]: row[i] for i in range(len(headers))})
    return result


# ---------------------------------------------------------------------------
# Public import functions
# ---------------------------------------------------------------------------


def import_suppliers(
    session: Session,
    suppliers_wb: Workbook,
    pricings_wb: Workbook,
) -> FMHImportResult:
    """Import suppliers and enrich with product codes from pricings workbook.

    Phase 1 (map): reads both workbooks into memory — no DB writes.
    Phase 2 (upsert): writes to DB only after mapping is complete.
    """
    result = FMHImportResult()

    # ------------------------------------------------------------------
    # Phase 1 — Map
    # ------------------------------------------------------------------

    # Step 1: Read suppliers sheet
    supplier_rows = _read_sheet(suppliers_wb, "Suppliers")
    mapped: dict[str, dict] = {}
    for row in supplier_rows:
        name = str(row.get("Supplier name") or "").strip()
        if not name:
            continue
        mapped[name] = {
            "name": name,
            "phone_number": str(row.get("Phone number") or "").strip() or None,
            "email": str(row.get("Email Address") or "").strip() or None,
            "shipping_company_name": str(row.get("Shipping company name") or "").strip() or None,
            "address": str(row.get("Shipping address") or "").strip() or None,
            "code": None,
        }

    # Step 2: Merge codes from pricings sheet
    pricing_rows = _read_sheet(pricings_wb, "Sponsoredsupplierproducts")
    for row in pricing_rows:
        product_code = str(row.get(PRODUCT_CODE_COL) or "").strip()
        supplier_name = str(row.get("Supplier") or "").strip()
        if not product_code or not supplier_name:
            continue
        prefix = product_code.split("-")[0]
        if supplier_name in mapped:
            if mapped[supplier_name]["code"] is None:
                mapped[supplier_name]["code"] = prefix
        else:
            result.warnings.append(
                f"Supplier '{supplier_name}' in pricings not found in suppliers sheet — skipped"
            )

    # ------------------------------------------------------------------
    # Phase 2 — Upsert (1 bulk SELECT + add_all for new suppliers)
    # ------------------------------------------------------------------

    existing_suppliers = session.exec(
        select(Supplier).where(col(Supplier.name).in_(list(mapped.keys())))
    ).all()
    existing_by_name: dict[str, Supplier] = {s.name: s for s in existing_suppliers}

    new_suppliers: list[Supplier] = []
    for shape in mapped.values():
        existing = existing_by_name.get(shape["name"])
        if existing is None:
            new_suppliers.append(Supplier(
                name=shape["name"],
                phone_number=shape["phone_number"],
                email=shape["email"],
                shipping_company_name=shape["shipping_company_name"],
                address=shape["address"],
                code=shape["code"],
                is_active=True,
                source="fmh",
            ))
        else:
            if shape["code"] is not None and existing.code != shape["code"]:
                existing.code = shape["code"]
                session.add(existing)
                result.suppliers_updated += 1

    if new_suppliers:
        session.add_all(new_suppliers)
        result.suppliers_created = len(new_suppliers)

    session.commit()
    return result
