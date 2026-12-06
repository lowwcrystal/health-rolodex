"""Full-text search over records.doctor_notes (Project 2, SCHEMA.md change 4). Read-only: no writes, no commit.

Uses websearch_to_tsquery instead of to_tsquery so any text a patient types is valid
("allergy rash", "\"blood pressure\"", "rash -penicillin"); to_tsquery raises on input like "rash &".
"""

from flask import abort, jsonify, request
from sqlalchemy import text

from api import api, conn, current_user_id, rows

MAX_QUERY_LEN = 100
MAX_RESULTS = 50
# ts_headline wraps matches in <b>...</b>; the frontend splits on these tags and renders plain text (never as HTML).
HEADLINE_OPTIONS = "MaxFragments=2, MaxWords=25, MinWords=10, FragmentDelimiter=' … '"


@api.get("/patient/documents/search")
def search_doctor_notes():
    uid = current_user_id()
    q = (request.args.get("q") or "").strip()
    if not q:
        abort(400, description="Type something to search for.")
    if len(q) > MAX_QUERY_LEN:
        abort(400, description=f"Search is too long (max {MAX_QUERY_LEN} characters).")

    results = rows(conn().execute(text("""
        WITH search AS (SELECT websearch_to_tsquery('english', :q) AS query)
        SELECT r.record_no, r.record_type, r.upload_date, r.notes, r.doctor_notes,
               CAST(ts_rank_cd(to_tsvector('english', r.doctor_notes), search.query) AS float) AS rank,
               ts_headline('english', r.doctor_notes, search.query, :headline_options) AS snippet,
               (SELECT string_agg(p.provider_name, ', ' ORDER BY p.provider_name)
                FROM sharedwith s JOIN provider p ON p.provider_id = s.provider_id
                WHERE s.record_no = r.record_no AND s.user_id = r.user_id) AS shared_with
        FROM records r, search
        WHERE r.user_id = :uid
          AND to_tsvector('english', r.doctor_notes) @@ search.query
        ORDER BY rank DESC, r.upload_date DESC, r.record_no
        LIMIT :limit
    """), {"q": q, "uid": uid, "headline_options": HEADLINE_OPTIONS, "limit": MAX_RESULTS}))

    return jsonify(query=q, results=results)
