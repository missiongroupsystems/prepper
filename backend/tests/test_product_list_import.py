"""Product list import: pack maths, matching, outlets and refusals."""

import io

import openpyxl
import pytest
from sqlmodel import Session, select

from app.models import Ingredient, Outlet, Supplier, SupplierIngredient
from app.models.outlet_supplier_ingredient import OutletSupplierIngredient

URL = "/api/v1/ingredients/product-list-import"
HEADERS = ["Supplier Name", "Supplier SKU", "Product Name", "Tags", "Base UOM", "Net Weight",
           "Net Weight Unit", "Bulk UOM", "Bulk units", "Price", "Currency", "Outlets", "Halal"]


def _xlsx(rows: list[list], headers: list[str] = HEADERS) -> bytes:
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.append(headers)
    for r in rows:
        ws.append(r)
    buf = io.BytesIO()
    wb.save(buf)
    return buf.getvalue()


def _post(client, content: bytes, name: str = "list.xlsx"):
    files = {"products_file": (name, content, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")}
    return client.post(URL, files=files)


def _ingredient(session: Session, name: str) -> Ingredient:
    return session.exec(select(Ingredient).where(Ingredient.name == name)).one()


def test_carton_of_packs_is_priced_per_ml(client, session: Session):
    res = _post(client, _xlsx([["Dairy Co", "D-1", "Whipping Cream", "Dairy", "PKT", 1, "L", "CTN", 12, 73,
                                "SGD", "Chin Mee Chin Tamp", "Yes"]]))
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["ingredients_created"] == 1 and body["outlets_created"] == 1 and body["suppliers_created"] == 1

    cream = _ingredient(session, "Whipping Cream")
    assert cream.base_unit == "l"
    assert cream.cost_per_base_unit == pytest.approx(73 / 12)
    assert cream.is_halal is True
    si = session.exec(select(SupplierIngredient).where(SupplierIngredient.sku == "D-1")).one()
    assert (si.pack_size, si.pack_unit, si.price_per_pack) == (12, "l", 73)


def test_measure_base_uom_needs_no_net_weight(client, session: Session):
    res = _post(client, _xlsx([
        ["Farm", "F-1", "Eggs", "", "PCS", None, None, None, None, 0.22, "SGD", "", ""],
        ["Dry", "G-1", "Flour", "", "BAG", 25, "KG", None, None, 26, "SGD", "", ""],
        ["Dry", "G-2", "Syrup", "", "BTL", 24, "OZ", None, None, 6.8, "SGD", "", ""],
    ]))
    assert res.status_code == 200, res.text
    assert _ingredient(session, "Eggs").cost_per_base_unit == pytest.approx(0.22)
    assert _ingredient(session, "Eggs").base_unit == "pcs"
    assert _ingredient(session, "Flour").cost_per_base_unit == pytest.approx(26 / 25)
    syrup = _ingredient(session, "Syrup")
    assert syrup.base_unit == "g"
    assert syrup.cost_per_base_unit == pytest.approx(6.8 / (24 * 28.3495))


def test_rows_without_a_pack_size_are_skipped_not_guessed(client, session: Session):
    res = _post(client, _xlsx([
        ["Dry", "G-1", "Flour", "", "BAG", 25, "KG", None, None, 26, "SGD", "", ""],
        ["Dry", "G-3", "Curry Leaf", "", "PKT", None, None, None, None, 2, "SGD", "", ""],
        ["Dry", "G-4", "Free Sample", "", "KG", None, None, None, None, 0, "SGD", "", ""],
    ]))
    assert res.status_code == 200, res.text
    skipped = res.json()["skipped"]
    assert len(skipped) == 2
    assert skipped[0].startswith("Row 3:") and "Net Weight" in skipped[0]
    assert "Price" in skipped[1]
    assert session.exec(select(Ingredient).where(Ingredient.name == "Curry Leaf")).first() is None


def test_reimport_updates_by_sku_and_keeps_one_price(client, session: Session):
    row = ["Dry", "G-1", "Flour", "", "BAG", 25, "KG", None, None, 26, "SGD", "Outlet A", ""]
    assert _post(client, _xlsx([row])).status_code == 200
    renamed = ["Dry", "G-1", "Plain Flour", "", "BAG", 25, "KG", None, None, 30, "SGD", "Outlet A", ""]
    res = _post(client, _xlsx([renamed]))
    body = res.json()
    assert body["ingredients_created"] == 0 and body["ingredients_updated"] == 1
    assert body["supplier_prices_updated"] == 1 and body["outlet_links_created"] == 0
    assert len(session.exec(select(SupplierIngredient)).all()) == 1
    assert _ingredient(session, "Plain Flour").cost_per_base_unit == pytest.approx(30 / 25)


def test_sourcing_base_and_carton_rows_become_one_price(client, session: Session):
    rows = [
        ["Dairy Co", "D-1-C", "Milk", "", "PKT", 1, "L", "CTN", 12, 30, "SGD", "", ""],
        ["Dairy Co", "D-1-B", "Milk", "", "PKT", 1, "L", None, None, 2.6, "SGD", "", ""],
    ]
    assert _post(client, _xlsx(rows)).status_code == 200
    sis = session.exec(select(SupplierIngredient)).all()
    assert len(sis) == 1 and sis[0].price_per_pack == 2.6


def test_same_name_from_two_suppliers_shares_an_ingredient_and_warns(client, session: Session):
    rows = [
        ["Sup A", "A-1", "Salt", "", "KG", None, None, None, None, 1.0, "SGD", "", ""],
        ["Sup B", "B-1", "Salt", "", "KG", None, None, None, None, 1.2, "SGD", "", ""],
    ]
    body = _post(client, _xlsx(rows)).json()
    assert body["ingredients_created"] == 1 and body["supplier_prices_created"] == 2
    assert any(w.startswith("Salt: 2 rows") for w in body["warnings"])


def test_outlets_split_on_semicolons_and_match_case_insensitively(client, session: Session):
    session.add(Outlet(name="Outlet A", code="OA"))
    session.commit()
    body = _post(client, _xlsx([["Dry", "G-1", "Flour", "", "KG", None, None, None, None, 1, "SGD",
                                 "outlet a; Outlet B", ""]])).json()
    assert body["outlets_created"] == 1 and body["outlet_links_created"] == 2
    assert len(session.exec(select(OutletSupplierIngredient)).all()) == 2


def test_old_header_spellings_and_star_markers_are_read(client, session: Session):
    headers = ["Supplier Name *", "Sku", "Product Name *", "Category Name", "UOM *", "Price *"]
    res = _post(client, _xlsx([["Dry", "G-9", "Sugar", "Dry Goods", "KG", 1.7]], headers))
    assert res.status_code == 200, res.text
    assert session.exec(select(Supplier).where(Supplier.name == "Dry")).one()


def test_missing_required_column_is_refused(client):
    res = _post(client, _xlsx([["Dry", "Sugar"]], ["Supplier Name", "Product Name"]))
    assert res.status_code == 400
    assert "Base UOM" in res.json()["detail"]


def test_non_xlsx_is_refused(client):
    assert _post(client, b"a,b", name="list.csv").status_code == 422


def test_normal_user_is_refused(normal_user_client):
    assert _post(normal_user_client, _xlsx([])).status_code == 403


def test_template_round_trips(client, session: Session):
    template = client.get("/api/v1/ingredients/product-list-template")
    assert template.status_code == 200
    body = _post(client, template.content).json()
    assert body["ingredients_created"] == 3 and body["skipped"] == []
    assert _ingredient(session, "Fresh Milk").cost_per_base_unit == pytest.approx(30 / 12)
