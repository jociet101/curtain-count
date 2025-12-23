from fastapi import FastAPI, UploadFile, File
from fastapi.middleware.cors import CORSMiddleware
from uuid import uuid4
from pathlib import Path
from db import conn
import csv
import io
from datetime import datetime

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

FIELDNAMES = ['Show', 'Date', 'People', 'Length', 'Show Type', 'Theatre', 'Seat Section', 'Seat Number', 'Price Paid', 'Purchase Method', 'Revival', 'Classification', 'City']

# class ShowEntry(BaseModel):
#     show_name: str
#     show_date: date
#     people: [str]
#     length_minutes: int
#     show_type: str
#     theatre: str
#     seat_section: str
#     seat_number: str
#     price_paid: float
#     purchase_method: str
#     is_revival: bool
#     classification: str
#     city: str

@app.post("/upload")
async def upload_csv(file: UploadFile = File(...)):
    upload_id = f"J{uuid4().hex}"
    csv_path = UPLOAD_DIR / f"{upload_id}.csv"

    # Save CSV to disk
    with csv_path.open("wb") as f:
        # Read the file content and replace any date values to YYYY-MM-DD format in a temporary file before saving.
        file_content = await file.read()
        # Attempt to decode. If fails, fallback to latin-1
        try:
            decoded = file_content.decode("utf-8")
        except UnicodeDecodeError:
            decoded = file_content.decode("latin-1")
        input_io = io.StringIO(decoded)
        output_io = io.StringIO()

        reader = csv.DictReader(input_io)
        fieldnames = reader.fieldnames

        if fieldnames != FIELDNAMES:
            return {
                "error": True,
                "message": "File columns are not correct. Please refer to the template for the correct columns.",
                "upload_id": None
            }

        if fieldnames and "Date" in fieldnames:
            writer = csv.DictWriter(output_io, fieldnames=fieldnames)
            writer.writeheader()
            for row in reader:
                # date parsing logic
                date_str = row.get("Date", "")
                try:
                    if date_str:
                        # Handle format: "December 10, 2025"
                        from datetime import datetime
                        dt = datetime.strptime(date_str.strip(), "%B %d, %Y")
                        row["Date"] = dt.strftime("%Y-%m-%d")
                except Exception:
                    row["Date"] = None
                # print(f"[UPLOAD] Date: {row["Date"]}")
                writer.writerow(row)
            processed_bytes = output_io.getvalue().encode('utf-8')
        else:
            # No Date column, just write raw content
            processed_bytes = file_content

        f.write(processed_bytes)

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

    if False:
        everything = conn.execute(f"""
                SELECT
                    *
                FROM {table_name}
            """).fetchall()

        print(f"[UPLOAD] Everything: {everything}")

    # DuckDB's read_csv_auto will automatically detect types, but you may want to:
    # 1. Create a cleaned view with proper types and column names
    # 2. Handle data cleaning/transformation
    # 3. Add indexes for better query performance
    #
    # Example: Create a cleaned view with proper types and snake_case column names
    conn.execute(f"""
        CREATE OR REPLACE VIEW {upload_id} AS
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
            "Classification" as classification,
            "City" as city
        FROM {table_name}
    """)
    #
    # Example: Add indexes for common queries
    # conn.execute(f"CREATE INDEX IF NOT EXISTS idx_{table_name}_date ON {table_name} (\"Date\")")
    # conn.execute(f"CREATE INDEX IF NOT EXISTS idx_{table_name}_theatre ON {table_name} (\"Theatre\")")

    print(f"[UPLOAD] Cleaned view created: {upload_id}")

    if False:
        everything = conn.execute(f"""
                SELECT
                    *
                FROM {upload_id}
            """).fetchall()

        print(f"[UPLOAD] Everything: {everything}")

    # row_count = conn.execute(f"SELECT COUNT(*) FROM {upload_id}").fetchone()[0]
    # print(f"[UPLOAD] Row count: {row_count}")

    result = {
        "message": "CSV uploaded successfully",
        "upload_id": upload_id
        # "rows": row_count
    }
    
    return result

@app.get("/stats/{upload_id}")
def stats(upload_id: str):
    print(f"[STATS] Fetching stats for: {upload_id}")

    if False:
        everything = conn.execute(f"""
                SELECT
                    *
                FROM {upload_id}
            """).fetchall()

        print(f"[UPLOAD] Everything: {everything}")
    
    try:
        # Note: Column names with spaces need to be quoted in DuckDB
        basic_stats = conn.execute(f"""
            SELECT
                COUNT(*) as total_shows,
                SUM(price_paid) as total_spent,
                AVG(price_paid) as avg_price,
                COUNT(DISTINCT show_name) as unique_shows,
                COUNT(DISTINCT theatre) as unique_theatres,
                SUM(length_minutes) as total_minutes
            FROM {upload_id}
        """).fetchall()[0]

        print(f"[STATS] Basic stats: {basic_stats}")

        return {
            "total_shows": basic_stats[0] if basic_stats[0] else 0,
            "total_spent": float(basic_stats[1]) if basic_stats[1] else 0.0,
            "avg_price": float(basic_stats[2]) if basic_stats[2] else 0.0,
            "unique_shows": basic_stats[3] if basic_stats[3] else 0,
            "unique_theatres": basic_stats[4] if basic_stats[4] else 0,
            "total_minutes": int(basic_stats[5]) if basic_stats[5] else 0,
        }
    except Exception as e:
        print(f"[STATS] Error: {e}")

        return {
            "total_shows": 0,
            "total_spent": 0.0,
            "avg_price": 0.0,
            "unique_shows": 0,
            "unique_theatres": 0,
            "total_minutes": 0,
            "error": str(e)
        }

@app.get("/total_shows/{upload_id}")
def total_shows(upload_id: str):
    try:
        # Note: Column names with spaces need to be quoted in DuckDB
        statistic = conn.execute(f"""
                SELECT
                    COUNT(*)
                FROM {upload_id}
            """).fetchone()[0]

        print(f"[TOTAL_SHOWS] {statistic}")

        return statistic
    except Exception as e:
        print(f"[TOTAL_SHOWS] Error: {e}")

        return 0

@app.get("/total_spent/{upload_id}")
def total_spent(upload_id: str):
    try:
        statistic = conn.execute(f"""
                SELECT
                    SUM(price_paid)
                FROM {upload_id}
            """).fetchone()[0]

        print(f"[TOTAL_SPENT] {statistic}")

        return statistic
    except Exception as e:
        print(f"[TOTAL_SPENT] Error: {e}")

        return 0

@app.get("/avg_price/{upload_id}")
def avg_price(upload_id: str):
    try:
        statistic = conn.execute(f"""
                SELECT
                    AVG(price_paid)
                FROM {upload_id}
            """).fetchone()[0]

        print(f"[AVG_PRICE] {statistic}")

        return statistic
    except Exception as e:
        print(f"[AVG_PRICE] Error: {e}")

        return 0

@app.get("/people_stats/{upload_id}")
def people_stats(upload_id: str):
    print(f"[PEOPLE_STATS] Fetching people stats for: {upload_id}")
    try:
        # Split comma-separated people names, unnest them, and count occurrences
        # DuckDB's string_split returns a list, which we can unnest
        print(f"[PEOPLE_STATS] Querying DuckDB")
        result = conn.execute(f"""
            WITH split_people AS (
                SELECT 
                    unnest(string_split(people, ',')) as name
                FROM {upload_id}
                WHERE people IS NOT NULL AND people != ''
            ),
            trimmed_names AS (
                SELECT trim(name) as name
                FROM split_people
                WHERE trim(name) != '' AND name IS NOT NULL
            )
            SELECT 
                name,
                COUNT(*) as count
            FROM trimmed_names
            GROUP BY name
            ORDER BY count DESC, name ASC
        """).fetchall()

        # Convert to list of dictionaries
        people_stats_list = [{"name": str(row[0]), "count": int(row[1])} for row in result]
        
        print(f"[PEOPLE_STATS] Found {len(people_stats_list)} unique people")

        return people_stats_list
    except Exception as e:
        print(f"[PEOPLE_STATS] Error: {e}")
        import traceback
        traceback.print_exc()
        return []