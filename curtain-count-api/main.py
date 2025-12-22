from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from uuid import uuid4
from pathlib import Path
from db import conn

UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)

app = FastAPI()

# Enable CORS to allow requests from the frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.post("/upload")
async def upload_csv(file: UploadFile = File(...)):
    upload_id = uuid4().hex
    csv_path = UPLOAD_DIR / f"{upload_id}.csv"

    # Save CSV to disk
    with csv_path.open("wb") as f:
        f.write(await file.read())

    table_name = f"data_{upload_id}"

    # INSERT_YOUR_CODE
    print(f"[UPLOAD] Received file: {file.filename}")
    print(f"[UPLOAD] Saved uploaded CSV to: {csv_path}")
    print(f"[UPLOAD] Will ingest to DuckDB table: {table_name}")

    
    # Ingest CSV into DuckDB
    # conn.execute(f"""
    #     CREATE TABLE {table_name} AS
    #     SELECT *
    #     FROM read_csv_auto('{csv_path}')
    # """)

    # # ⬇️ YOUR SCHEMA + CLEANING LOGIC GOES HERE ⬇️
    # # e.g. conn.execute(f"ALTER TABLE {table_name} ALTER price_paid TYPE DOUBLE")

    # return {
    #     "upload_id": upload_id,
    #     "table": table_name,
    #     "rows": conn.execute(f"SELECT COUNT(*) FROM {table_name}").fetchone()[0]
    # }

    return {"message": "CSV uploaded successfully"}

@app.get("/stats/{upload_id}")
def stats(upload_id: str):
    table = f"shows_{upload_id}"

    result = conn.execute(f"""
        SELECT
            COUNT(*) AS total_shows,
            SUM(price_paid) AS total_spent,
            AVG(price_paid) AS avg_price
        FROM {table}
    """).fetchone()

    return {
        "total_shows": result[0],
        "total_spent": result[1],
        "avg_price": result[2],
    }