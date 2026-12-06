"""My medications: the typed table medication (OF medication_type), SCHEMA.md change 6.

The key is natural, (user_id, drug_name), so there's no generated ID. A duplicate drug is caught before the INSERT,
and if the primary key still fires, the IntegrityError handler rolls back and returns a friendly 400.
"""

from flask import abort, jsonify
from sqlalchemy import text

from api import api, conn, current_user_id, rows
from api.auth import json_body
from schema_rules import parse_date, parse_int, require_str


def _medications(db, uid):
    return rows(db.execute(text("""
        SELECT m.drug_name, m.dosage, m.start_date, m.provider_id,
               p.provider_name,
               (SELECT string_agg(s.speciality_name, ', ' ORDER BY s.speciality_name)
                FROM specializesin si JOIN speciality s ON s.speciality_id = si.speciality_id
                WHERE si.provider_id = m.provider_id) AS specialities
        FROM medication m
        JOIN users u ON u.user_id = m.user_id
        LEFT JOIN provider p ON p.provider_id = m.provider_id
        WHERE m.user_id = :uid
        ORDER BY m.start_date, m.drug_name
    """), {"uid": uid}))


@api.get("/patient/medications")
def list_medications():
    uid = current_user_id()
    return jsonify(_medications(conn(), uid))


@api.post("/patient/medications")
def add_medication():
    uid = current_user_id()
    data = json_body()
    drug_name = require_str(data, "drug_name")
    dosage = require_str(data, "dosage")
    start_date = parse_date(data, "start_date", allow_future=False)
    provider_id = parse_int(data, "provider_id")

    db = conn()
    # SCHEMA.md §6.3: check the FK and the primary key before the database does, for a readable message.
    if db.execute(text("SELECT 1 FROM provider WHERE provider_id = :pid"), {"pid": provider_id}).first() is None:
        abort(400, description="That doctor doesn't exist.")
    existing = db.execute(text("""
        SELECT drug_name FROM medication WHERE user_id = :uid AND lower(drug_name) = lower(:drug_name)
    """), {"uid": uid, "drug_name": drug_name}).first()
    if existing is not None:
        abort(400, description=f"{existing[0]} is already on your list.")

    db.execute(text("""
        INSERT INTO medication (user_id, drug_name, dosage, start_date, provider_id)
        VALUES (:uid, :drug_name, :dosage, :start_date, :provider_id)
    """), {"uid": uid, "drug_name": drug_name, "dosage": dosage, "start_date": start_date, "provider_id": provider_id})
    db.commit()
    return jsonify(_medications(db, uid)), 201
