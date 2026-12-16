"""Read a product list file into rows Recipes can price.

The product list is one row per supplier product. Its headers are Mission
Sourcing's product file headers (`Supplier Name`, `Product Name`, `Base UOM`,
`Net Weight`, `Bulk UOM`, `Bulk units`, `Price`, `Outlets`, ...), so a Sourcing
export imports as it is, and a list from any other procurement tool imports
once its columns are renamed to match. Older spellings are read as aliases.

How a price becomes a cost per unit:

- `Price` is for one pack of the row: one `Bulk UOM` when the row has one,
  otherwise one `Base UOM`.
- One `Base UOM` holds `Net Weight` `Net Weight Unit` (e.g. 1 PKT = 500 G).
  When the Base UOM is itself a measure (KG, G, L, ML, PCS) the net weight may
  be left blank.
- One `Bulk UOM` holds `Bulk units` of the Base UOM (e.g. 1 CTN = 12 PKT).
"""

from __future__ import annotations

import re
from collections.abc import Callable, Iterable
from dataclasses import dataclass, field

from openpyxl.workbook import Workbook

LIST_SPLIT = re.compile(r"\s*[;,]\s*")

#: key -> (header, aliases). Headers are compared case-insensitively, with a
#: trailing "*" (a required-column marker) ignored.
COLUMNS: dict[str, tuple[str, tuple[str, ...]]] = {
    "supplier": ("Supplier Name", ("Supplier",)),
    "supplier_sku": ("Supplier SKU", ("Supplier Product Code", "Sku", "SKU")),
    "product_sku": ("Product SKU", ("Full Product SKU", "Internal SKU")),
    "name": ("Product Name", ("Product", "Item Name")),
    "variant": ("Variant Name", ()),
    "main_cat": ("Main Cat", ("Main Cat Description", "Main Cat Code", "Category", "Category Name")),
    "sub_cat": ("Sub Cat 1 Description", ("Sub Cat", "Subcategory")),
    "tags": ("Tags", ("Tag",)),
    "base_uom": ("Base UOM", ("UOM", "Unit of Measure")),
    "net_weight": ("Net Weight", ("Net Content", "Content")),
    "net_weight_unit": ("Net Weight Unit", ("Net Content Unit", "Content Unit")),
    "bulk_uom": ("Bulk UOM", ("Packaging Unit",)),
    "bulk_units": ("Bulk units", ("Pack Size", "Units per Packaging", "Base Units per Packaging")),
    "price": ("Price", ("Unit Price", "Price per Pack")),
    "currency": ("Currency", ()),
    "outlets": ("Outlets", ("Outlet", "Branch (Outlets)", "Branch Name")),
    "halal": ("Halal", ()),
}
REQUIRED = ("supplier", "name", "base_uom", "price")

#: Units a cost can be kept in, with what they count as: (recipe unit, factor).
MEASURE_UNITS: dict[str, tuple[str, float]] = {
    "kg": ("kg", 1), "kgs": ("kg", 1), "kilo": ("kg", 1),
    "g": ("g", 1), "gm": ("g", 1), "gms": ("g", 1), "gr": ("g", 1), "gram": ("g", 1), "grams": ("g", 1),
    "l": ("l", 1), "lt": ("l", 1), "ltr": ("l", 1), "litre": ("l", 1), "liter": ("l", 1),
    "ml": ("ml", 1),
    "pc": ("pcs", 1), "pcs": ("pcs", 1), "pce": ("pcs", 1), "piece": ("pcs", 1), "pieces": ("pcs", 1),
    "ea": ("pcs", 1), "each": ("pcs", 1), "unit": ("pcs", 1), "units": ("pcs", 1),
    "lb": ("g", 453.592), "lbs": ("g", 453.592), "oz": ("g", 28.3495),
}
_TRUE = {"yes", "y", "true", "1", "halal"}
_FALSE = {"no", "n", "false", "0", "non-halal"}


class ProductListError(ValueError):
    """The file cannot be read as a product list at all."""


@dataclass
class ProductRow:
    row_number: int
    supplier: str
    sku: str | None
    name: str
    category: str | None
    unit: str  # g, kg, ml, l or pcs
    pack_size: float  # how many `unit` one priced pack holds
    pack_label: str  # e.g. "CTN of 12 x 1 l"
    price: float
    currency: str
    outlets: list[str] = field(default_factory=list)
    halal: bool | None = None
    is_bulk: bool = False

    @property
    def cost_per_unit(self) -> float:
        return self.price / self.pack_size


@dataclass
class ParsedList:
    rows: list[ProductRow]
    skipped: list[str]


def _norm(header: object) -> str:
    return re.sub(r"\s+", " ", str(header or "")).strip().rstrip("*").strip().lower()


def _column_index(headers: list[str]) -> dict[str, int]:
    by_name = {_norm(h): i for i, h in enumerate(headers) if _norm(h)}
    found: dict[str, int] = {}
    for key, (header, aliases) in COLUMNS.items():
        for name in (header, *aliases):
            if _norm(name) in by_name:
                found[key] = by_name[_norm(name)]
                break
    missing = [COLUMNS[k][0] for k in REQUIRED if k not in found]
    if missing:
        raise ProductListError(f"Missing column{'s' if len(missing) > 1 else ''}: {', '.join(missing)}")
    return found


def _text(value: object) -> str:
    return re.sub(r"\s+", " ", str(value)).strip() if value is not None else ""


def _number(value: object) -> float | None:
    text = _text(value).replace(",", "")
    if not text:
        return None
    try:
        return float(text)
    except ValueError:
        return None


def _halal(value: object) -> bool | None:
    text = _text(value).lower()
    return True if text in _TRUE else False if text in _FALSE else None


def _measure(unit: str) -> tuple[str, float] | None:
    return MEASURE_UNITS.get(unit.strip().lower().rstrip("."))


def _parse_row(n: int, get: Callable[[str], object]) -> ProductRow:
    supplier, name = _text(get("supplier")), _text(get("name"))
    if not supplier or not name:
        raise ValueError("needs a Supplier Name and a Product Name")
    variant = _text(get("variant"))
    if variant and variant.lower() not in name.lower():
        name = f"{name} {variant}"
    price = _number(get("price"))
    if price is None or price <= 0:
        raise ValueError("needs a Price above 0")

    base_uom = _text(get("base_uom")).upper()
    net, net_unit = _number(get("net_weight")), _text(get("net_weight_unit"))
    if net and net_unit:
        measure = _measure(net_unit)
        if measure is None:
            raise ValueError(f"Net Weight Unit '{net_unit}' is not a weight, volume or count")
        unit, per_base = measure[0], net * measure[1]
    elif base_uom and _measure(base_uom):
        unit, factor = _measure(base_uom)  # type: ignore[misc]
        per_base = factor
    else:
        raise ValueError(f"needs Net Weight and Net Weight Unit: how much is in one {base_uom or 'Base UOM'}?")

    bulk_uom, bulk_units = _text(get("bulk_uom")).upper(), _number(get("bulk_units"))
    is_bulk = bool(bulk_uom and bulk_units and bulk_units > 0)
    pack_size = per_base * (bulk_units if is_bulk else 1)  # type: ignore[operator]
    content = f"{net:g} {unit}" if net else unit
    label = f"{bulk_uom} of {bulk_units:g} x {base_uom} ({content})" if is_bulk else f"{base_uom} ({content})"

    tags = [t for t in LIST_SPLIT.split(_text(get("tags"))) if t]
    category = tags[0] if tags else (_text(get("sub_cat")) or _text(get("main_cat")) or None)
    sku = _text(get("product_sku")) or _text(get("supplier_sku")) or None
    return ProductRow(
        row_number=n, supplier=supplier, sku=sku, name=name, category=category, unit=unit,
        pack_size=pack_size, pack_label=label, price=price,
        currency=(_text(get("currency")) or "SGD").upper(),
        outlets=[o for o in LIST_SPLIT.split(_text(get("outlets"))) if o],
        halal=_halal(get("halal")), is_bulk=is_bulk,
    )


def parse_product_list(wb: Workbook) -> ParsedList:
    """Read the first sheet whose headers include the required columns."""
    for ws in wb.worksheets:
        rows = ws.iter_rows(values_only=True)
        headers = next(rows, None)
        if headers is None:
            continue
        try:
            index = _column_index([_text(h) for h in headers])
        except ProductListError:
            continue
        return _parse_rows(rows, index)
    raise ProductListError(
        "No sheet has the product list columns. Download the template to see them: "
        + ", ".join(COLUMNS[k][0] for k in REQUIRED) + " are required."
    )


def _parse_rows(rows: Iterable[tuple[object, ...]], index: dict[str, int]) -> ParsedList:
    parsed: dict[tuple[str, str], ProductRow] = {}
    skipped: list[str] = []
    for n, values in enumerate(rows, start=2):
        if values is None or all(v is None or _text(v) == "" for v in values):
            continue

        def get(key: str, values: tuple[object, ...] = values) -> object:
            i = index.get(key)
            return values[i] if i is not None and i < len(values) else None

        try:
            row = _parse_row(n, get)
        except ValueError as e:
            skipped.append(f"Row {n}: {e}")
            continue
        # A Sourcing file lists a product's base pack and its carton as two rows;
        # keep one per supplier product, the base pack first.
        key = (row.supplier.lower(), row.name.lower())
        kept = parsed.get(key)
        if kept is None or (kept.is_bulk and not row.is_bulk):
            parsed[key] = row
    return ParsedList(rows=list(parsed.values()), skipped=skipped)
