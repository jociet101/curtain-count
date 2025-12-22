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

    print(f"[UPLOAD] Received file: {file.filename}")
    print(f"[UPLOAD] Saved uploaded CSV to: {csv_path}")
    print(f"[UPLOAD] Will ingest to DuckDB table: {table_name}")
    
    # Ingest CSV into DuckDB
    conn.execute(f"""
        CREATE TABLE {table_name} AS
        SELECT *
        FROM read_csv_auto('{csv_path}')
    """)

    # ⬇️ YOUR SCHEMA + CLEANING LOGIC GOES HERE ⬇️
    # 
    # DuckDB's read_csv_auto will automatically detect types, but you may want to:
    # 1. Create a cleaned view with proper types and column names
    # 2. Handle data cleaning/transformation
    # 3. Add indexes for better query performance
    #
    # Example: Create a cleaned view with proper types and snake_case column names
    conn.execute(f"""
        CREATE OR REPLACE VIEW {table_name}_clean AS
        SELECT 
            "Show" as show_name,
            CAST("Date" AS DATE) as show_date,
            "People" as people,
            CAST("Length" AS INTEGER) as length_minutes,
            "Show Type" as show_type,
            "Theatre" as theatre,
            "Seat Section" as seat_section,
            "Seat Number" as seat_number,
            CAST("Price Paid" AS DOUBLE) as price_paid,
            "Purchase Method" as purchase_method,
            CAST("Revival" AS BOOLEAN) as is_revival,
            "Type" as type,
            "City" as city
        FROM {table_name}
    """)
    #
    # Example: Add indexes for common queries
    # conn.execute(f"CREATE INDEX IF NOT EXISTS idx_{table_name}_date ON {table_name} (\"Date\")")
    # conn.execute(f"CREATE INDEX IF NOT EXISTS idx_{table_name}_theatre ON {table_name} (\"Theatre\")")

    row_count = conn.execute(f"SELECT COUNT(*) FROM {table_name}_clean").fetchone()[0]

    print(f"[UPLOAD] Cleaned view created: {table_name}_clean")
    print(f"[UPLOAD] Row count: {row_count}")

    result = {
        "message": "CSV uploaded successfully",
        "upload_id": upload_id,
        "table": table_name,
        "rows": row_count
    }
    
    return result

@app.get("/stats/{upload_id}")
def stats(upload_id: str):
    table = f"data_{upload_id}_clean"
    # If you created a cleaned view, use: table = f"data_{upload_id}_clean"

    print(f"[STATS] Table name: {table}")

    try:
        # Note: Column names with spaces need to be quoted in DuckDB
        result = conn.execute(f"""
            SELECT
                COUNT(*) AS total_shows,
                SUM("Price Paid") AS total_spent,
                AVG("Price Paid") AS avg_price
            FROM {table}
            WHERE "Price Paid" IS NOT NULL
        """).fetchone()

        return {
            "total_shows": result[0] if result[0] else 0,
            "total_spent": float(result[1]) if result[1] else 0.0,
            "avg_price": float(result[2]) if result[2] else 0.0,
        }
    except Exception as e:
        return {
            "total_shows": 0,
            "total_spent": 0.0,
            "avg_price": 0.0,
            "error": str(e)
        }