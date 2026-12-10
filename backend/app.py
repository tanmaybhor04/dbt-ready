"""
Local FastAPI server for DBT Ready backend development.

Mounts the AWS Lambda handlers on local HTTP routes:
    - GET  /api/health
    - POST /api/extract
    - POST /api/verdict
    - GET  /api/stats
    - POST /api/batch-check

Run with:
    uvicorn app:app --reload
"""

import os

# Force LOCAL_MODE=true for local development before importing handlers
os.environ.setdefault("LOCAL_MODE", "true")

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware

import extract.handler as extract_handler
import verdict.handler as verdict_handler
from matching.scholarships import search_scholarships

LOCAL_MODE = True
extract_handler.LOCAL_MODE = LOCAL_MODE
verdict_handler.LOCAL_MODE = LOCAL_MODE

app = FastAPI(
    title="DBT Ready Backend API",
    description="Pre-check scholarship DBT readiness from Aadhaar and bank passbook details.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
async def health_check():
    """Return service health and current mode."""
    return {
        "status": "ok",
        "service": "dbt-ready-backend",
        "local_mode": LOCAL_MODE,
    }


@app.post("/api/extract")
async def extract_documents(request: Request):
    """Extract Aadhaar and passbook fields using the /extract Lambda handler."""
    try:
        payload = await request.json()
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid JSON request body")

    return extract_handler.lambda_handler(payload, None)


@app.post("/api/verdict")
async def evaluate_verdict(request: Request):
    """Run all DBT readiness checks and return verdict using the /verdict Lambda handler."""
    try:
        payload = await request.json()
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid JSON request body")

    return verdict_handler.lambda_handler(payload, None)


@app.get("/api/stats")
async def get_stats():
    """Return real anonymous aggregate check counters (no PII)."""
    return verdict_handler.get_anonymous_stats()


@app.get("/api/ifsc/{code}")
async def lookup_ifsc(code: str):
    """Validate IFSC format and query live RBI/Razorpay branch directory with fallback."""
    return verdict_handler.lookup_ifsc_endpoint(code)


@app.post("/api/batch-check")
async def batch_check(request: Request):
    """Run DBT matching and bank field checks across a batch of student rows or CSV text."""
    try:
        payload = await request.json()
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid JSON request body")

    return verdict_handler.process_batch_check(payload)


@app.get("/api/scholarships")
async def get_scholarships(request: Request):
    """Filter curated scholarship schemes via query parameters."""
    return search_scholarships(dict(request.query_params))


@app.post("/api/scholarships")
async def post_scholarships(request: Request):
    """Filter curated scholarship schemes and annotate document readiness."""
    try:
        payload = await request.json()
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid JSON request body")

    return search_scholarships(payload or {})
