"""Import a product list: suppliers, ingredients, supplier prices and outlets.

The file is read first (`product_list_parse`), then everything is written in
one transaction. Nothing is ever deleted: a product the file leaves out keeps
its ingredient and its supplier price.

Matching, in order: an existing supplier price with the row's SKU (so a
renamed product keeps its ingredient), then an ingredient with the same name
(case ignored), else a new ingredient. Suppliers, outlets and categories match
by name, case ignored, and are created when missing.
"""

from __future__ import annotations

import re
from collections.abc import Callable, Iterable
from typing import TypeVar

from sqlalchemy import func
from sqlmodel import Session, SQLModel, col, select

from app.domain.product_list_parse import ParsedList, ProductRow
from app.models.category import Category
from app.models.ingredient import Ingredient, IngredientSource
from app.models.outlet import Outlet, OutletType
from app.models.outlet_supplier_ingredient import OutletSupplierIngredient
from app.models.supplier import Supplier
from app.models.supplier_ingredient import SupplierIngredient

SOURCE = IngredientSource.IMPORT.value
OUTLET_CODE_MAX = 6

Named = TypeVar("Named", Outlet, Category, Supplier)


class ProductListImportResult(SQLModel):
    products_read: int = 0
    ingredients_created: int = 0
    ingredients_updated: int = 0
    suppliers_created: int = 0
    categories_created: int = 0
    outlets_created: int = 0
    supplier_prices_created: int = 0
    supplier_prices_updated: int = 0
    outlet_links_created: int = 0
    skipped: list[str] = []
    warnings: list[str] = []


def _outlet_code(name: str) -> str:
    words = re.findall(r"[A-Za-z0-9]+", name)
    return "".join(w[0] for w in words).upper()[:OUTLET_CODE_MAX] or "OUT"


def _by_lower_name(session: Session, model: type[Named], names: Iterable[str]) -> dict[str, Named]:
    lowered = list({n.lower() for n in names})
    if not lowered:
        return {}
    found = session.exec(select(model).where(func.lower(model.name).in_(lowered))).all()
    return {r.name.lower(): r for r in found}


def _ensure(session: Session, model: type[Named], names: Iterable[str], make: Callable[[str], Named]) -> tuple[dict[str, Named], int]:
    wanted = {n.lower(): n for n in names}
    existing = _by_lower_name(session, model, wanted.values())
    new = [make(name) for lower, name in wanted.items() if lower not in existing]
    if new:
        session.add_all(new)
        session.flush()
        existing.update({r.name.lower(): r for r in new})
    return existing, len(new)


def import_product_list(session: Session, parsed: ParsedList) -> ProductListImportResult:
    rows = parsed.rows
    result = ProductListImportResult(products_read=len(rows), skipped=list(parsed.skipped))

    outlets, result.outlets_created = _ensure(
        session, Outlet, {o for r in rows for o in r.outlets},
        lambda n: Outlet(name=n, code=_outlet_code(n), outlet_type=OutletType.BRAND, is_active=True, source=SOURCE),
    )
    categories, result.categories_created = _ensure(
        session, Category, {r.category for r in rows if r.category},
        lambda n: Category(name=n, source=SOURCE),
    )
    suppliers, result.suppliers_created = _ensure(
        session, Supplier, {r.supplier for r in rows},
        lambda n: Supplier(name=n, is_active=True, source=SOURCE),
    )

    ingredient_for = _resolve_ingredients(session, rows, categories, result)
    prices = _upsert_prices(session, rows, suppliers, ingredient_for, result)
    _link_outlets(session, rows, prices, outlets, result)

    session.commit()
    return result


def _resolve_ingredients(
    session: Session, rows: list[ProductRow], categories: dict[str, Category], result: ProductListImportResult,
) -> dict[int, Ingredient]:
    """Map each row (by row number) to its ingredient, creating or updating it."""
    skus = [r.sku for r in rows if r.sku]
    ingredient_by_sku: dict[str, Ingredient] = {}
    if skus:
        pairs = session.exec(
            select(SupplierIngredient.sku, Ingredient)
            .join(Ingredient, col(Ingredient.id) == col(SupplierIngredient.ingredient_id))
            .where(col(SupplierIngredient.sku).in_(skus))
        ).all()
        ingredient_by_sku = {sku: ing for sku, ing in pairs if sku}
    by_name = _by_lower_name(session, Ingredient, (r.name for r in rows))  # type: ignore[type-var]

    ingredient_for: dict[int, Ingredient] = {}
    created: dict[str, Ingredient] = {}
    priced_by: dict[int, list[str]] = {}
    updated: set[int] = set()
    for row in rows:
        category = categories.get(row.category.lower()) if row.category else None
        ing = (ingredient_by_sku.get(row.sku) if row.sku else None) or by_name.get(row.name.lower())
        ing = ing or created.get(row.name.lower())
        if ing is None:
            ing = Ingredient(name=row.name, base_unit=row.unit, cost_per_base_unit=row.cost_per_unit,
                             is_halal=bool(row.halal), category_id=category.id if category else None,
                             source=SOURCE, is_active=True)
            session.add(ing)
            created[row.name.lower()] = ing
        else:
            if ing.id is not None:
                updated.add(ing.id)
            ing.name, ing.base_unit, ing.cost_per_base_unit = row.name, row.unit, row.cost_per_unit
            if row.halal is not None:
                ing.is_halal = row.halal
            if category is not None:
                ing.category_id = category.id
            session.add(ing)
        priced_by.setdefault(id(ing), []).append(row.supplier)
        ingredient_for[row.row_number] = ing
    session.flush()
    result.ingredients_created = len(created)
    result.ingredients_updated = len(updated)
    for ing in {id(i): i for i in ingredient_for.values()}.values():
        names = priced_by[id(ing)]
        if len(names) > 1:
            result.warnings.append(
                f"{ing.name}: {len(names)} rows price it; its cost uses the last one ({names[-1]})."
            )
    return ingredient_for


def _upsert_prices(
    session: Session, rows: list[ProductRow], suppliers: dict[str, Supplier],
    ingredient_for: dict[int, Ingredient], result: ProductListImportResult,
) -> dict[int, SupplierIngredient]:
    ingredient_ids = [i.id for i in ingredient_for.values()]
    existing = session.exec(
        select(SupplierIngredient).where(col(SupplierIngredient.ingredient_id).in_(ingredient_ids))
    ).all() if ingredient_ids else []
    skus = [r.sku for r in rows if r.sku]
    if skus:
        existing = [*existing, *session.exec(
            select(SupplierIngredient).where(col(SupplierIngredient.sku).in_(skus))
        ).all()]
    by_sku = {si.sku: si for si in existing if si.sku}
    by_pair: dict[tuple[int | None, int | None], SupplierIngredient] = {
        (si.supplier_id, si.ingredient_id): si for si in existing}

    prices: dict[int, SupplierIngredient] = {}
    for row in rows:
        supplier, ing = suppliers[row.supplier.lower()], ingredient_for[row.row_number]
        si = (by_sku.get(row.sku) if row.sku else None) or by_pair.get((supplier.id, ing.id))
        if si is None:
            si = SupplierIngredient(supplier_id=supplier.id, ingredient_id=ing.id, sku=row.sku,  # type: ignore[arg-type]
                                    pack_size=row.pack_size, pack_unit=row.unit, price_per_pack=row.price,
                                    currency=row.currency, source=SOURCE)
            by_pair[(supplier.id, ing.id)] = si
            if row.sku:
                by_sku[row.sku] = si
            result.supplier_prices_created += 1
        else:
            si.supplier_id, si.ingredient_id = supplier.id, ing.id  # type: ignore[assignment]
            si.pack_size, si.pack_unit, si.price_per_pack, si.currency = (
                row.pack_size, row.unit, row.price, row.currency)
            result.supplier_prices_updated += 1
        session.add(si)
        prices[row.row_number] = si
    session.flush()
    return prices


def _link_outlets(
    session: Session, rows: list[ProductRow], prices: dict[int, SupplierIngredient],
    outlets: dict[str, Outlet], result: ProductListImportResult,
) -> None:
    si_ids = [si.id for si in prices.values()]
    have = {
        (link.supplier_ingredient_id, link.outlet_id)
        for link in session.exec(
            select(OutletSupplierIngredient).where(col(OutletSupplierIngredient.supplier_ingredient_id).in_(si_ids))
        ).all()
    } if si_ids else set()
    new = []
    for row in rows:
        si = prices[row.row_number]
        for name in row.outlets:
            key = (si.id, outlets[name.lower()].id)
            if key not in have:
                have.add(key)  # type: ignore[arg-type]
                new.append(OutletSupplierIngredient(supplier_ingredient_id=key[0], outlet_id=key[1]))  # type: ignore[arg-type]
    session.add_all(new)
    result.outlet_links_created = len(new)
