from fastapi import FastAPI, UploadFile, File, Query
from fastapi.middleware.cors import CORSMiddleware
from uuid import uuid4
from pathlib import Path
from db import get_db
import csv
import io
from datetime import datetime

conn = get_db()

UPLOAD_DIR = Path("uploads")
UPLOAD_DIR.mkdir(exist_ok=True)

app = FastAPI()

# Enable CORS to allow requests from the frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000", "https://curtain-count.vercel.app", "https://theatrestats.vercel.app"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

FIELDNAMES = ['Show', 'Date', 'People', 'Length', 'Show Type', 'Theatre', 'Seat Section', 'Seat Number', 'Price Paid', 'Ticket Type', 'Purchase Method', 'Revival', 'Classification', 'City']

VALID_CLASSIFICATIONS = ['Broadway', 'Off-Broadway', 'Off-Off-Broadway', 'West End', 'Off-West End', 'Regional', 'Tour', 'Concert', 'University', 'International']

VALID_SHOW_TYPES = ['Musical', 'Play', 'Comedy', 'In concert', 'Concert', 'Dance']

VALID_SEAT_SECTIONS = ['Box', 'Orchestra', 'Loge', 'Mezzanine', 'Balcony', 'Standing', 'General Admission', 'Other']

VALID_TICKET_TYPES = ['Regular', 'Discount', 'Lottery', 'Rush', 'Free']

VALID_PURCHASE_METHODS = ['Website', 'Theatr', 'Todaytix', 'Telecharge', 'Lucky Seat', 'Broadway Direct', 'Box Office', 'TKTS']

@app.get("/health")
def health():
    return {"status": "ok"}

@app.post("/clear_uploads")
def clear_uploads():
    """Clear all files in the uploads directory"""
    try:
        import shutil
        # Remove all files in the uploads directory
        for file_path in UPLOAD_DIR.glob("*"):
            if file_path.is_file():
                file_path.unlink()
        print(f"[CLEAR_UPLOADS] Cleared all files from uploads directory")
        return {"success": True, "message": "Uploads directory cleared"}
    except Exception as e:
        print(f"[CLEAR_UPLOADS] Error: {e}")
        import traceback
        traceback.print_exc()
        return {"success": False, "message": str(e)}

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
        
        # Strip BOM (Byte Order Mark) and whitespace from fieldnames
        # BOM can appear when CSV is saved with UTF-8 BOM encoding
        if fieldnames:
            fieldnames = [name.strip().lstrip('\ufeff') if name else name for name in fieldnames]

        if fieldnames != FIELDNAMES:
            # Identify which columns are incorrect
            expected_set = set(FIELDNAMES)
            actual_set = set(fieldnames) if fieldnames else set()
            
            missing_columns = expected_set - actual_set
            extra_columns = actual_set - expected_set
            
            error_parts = []
            if missing_columns:
                error_parts.append(f"Missing columns: {', '.join(sorted(missing_columns))}")
            if extra_columns:
                error_parts.append(f"Unexpected columns: {', '.join(sorted(extra_columns))}")
            
            # Check for wrong order
            if not missing_columns and not extra_columns and fieldnames != FIELDNAMES:
                error_parts.append("Columns are in the wrong order")
            
            error_message = "File columns are not correct. " + ". ".join(error_parts) + ". Please refer to the template for the correct columns."
            
            return {
                "error": True,
                "message": error_message,
                "upload_id": None
            }

        if fieldnames and "Date" in fieldnames:
            writer = csv.DictWriter(output_io, fieldnames=fieldnames)
            writer.writeheader()
            for row_num, row in enumerate(reader, start=2):  # start=2 because row 1 is header
                # Normalize row keys to remove BOM and whitespace
                # This handles cases where the CSV has BOM in the header
                normalized_row = {}
                for key, value in row.items():
                    # Strip BOM and whitespace from keys
                    normalized_key = key.strip().lstrip('\ufeff') if key else key
                    normalized_row[normalized_key] = value
                row = normalized_row

                # ENFORCE REQUIRED FIELDS: Show, Date, Show Type, Theatre, Price Paid
                show = row.get("Show", "").strip()
                if not show:
                    return {
                        "error": True,
                        "message": f"Row {row_num}: 'Show' is required but is missing or empty.",
                        "upload_id": None
                    }
                
                date = row.get("Date", "").strip()
                if not date:
                    return {
                        "error": True,
                        "message": f"Row {row_num}: 'Date' is required but is missing or empty.",
                        "upload_id": None
                    }
                
                show_type = row.get("Show Type", "").strip()
                if not show_type:
                    return {
                        "error": True,
                        "message": f"Row {row_num}: 'Show Type' is required but is missing or empty.",
                        "upload_id": None
                    }
                
                theatre = row.get("Theatre", "").strip()
                if not theatre:
                    return {
                        "error": True,
                        "message": f"Row {row_num}: 'Theatre' is required but is missing or empty.",
                        "upload_id": None
                    }
                
                price_paid_raw = row.get("Price Paid", "").strip()
                if not price_paid_raw:
                    return {
                        "error": True,
                        "message": f"Row {row_num}: 'Price Paid' is required but is missing or empty.",
                        "upload_id": None
                    }
                
                # Validate Classification
                classification = row.get("Classification", "").strip()
                if classification and classification not in VALID_CLASSIFICATIONS:
                    return {
                        "error": True,
                        "message": f"Invalid Classification value '{classification}' on row {row_num}. Valid values are: {', '.join(VALID_CLASSIFICATIONS)}.",
                        "upload_id": None
                    }
                
                # Validate Show Type
                show_type = row.get("Show Type", "").strip()
                if show_type and show_type not in VALID_SHOW_TYPES:
                    return {
                        "error": True,
                        "message": f"Invalid Show Type value '{show_type}' on row {row_num}. Valid values are: {', '.join(VALID_SHOW_TYPES)}.",
                        "upload_id": None
                    }
                
                # Validate and normalize Seat Section
                seat_section = row.get("Seat Section", "").strip()
                if seat_section:
                    seat_section_lower = seat_section.lower()
                    # Find which valid keyword is in the string (check in order, excluding "Other")
                    normalized_section = None
                    for keyword in VALID_SEAT_SECTIONS:
                        if keyword.lower() in seat_section_lower:
                            normalized_section = keyword
                            break
                    # If no valid keyword found, categorize as "Other"
                    row["Seat Section"] = normalized_section if normalized_section else "Other"
                
                # Validate and normalize Revival column
                revival = row.get("Revival", "").strip().lower()
                if revival:
                    # Accept Yes/No, True/False, or boolean values
                    # Map to yes/no, default to no if not recognized
                    if revival in ['yes', 'true', '1']:
                        row["Revival"] = "Yes"
                    elif revival in ['no', 'false', '0']:
                        row["Revival"] = "No"
                    else:
                        # Default to "No" for any unrecognized value
                        row["Revival"] = "No"
                else:
                    # Empty value defaults to "No"
                    row["Revival"] = "No"
                
                # Validate Ticket Type
                ticket_type = row.get("Ticket Type", "").strip()
                if ticket_type and ticket_type not in VALID_TICKET_TYPES:
                    return {
                        "error": True,
                        "message": f"Invalid Ticket Type value '{ticket_type}' on row {row_num}. Valid values are: {', '.join(VALID_TICKET_TYPES)}.",
                        "upload_id": None
                    }
                
                # Validate Purchase Method
                purchase_method = row.get("Purchase Method", "").strip()
                if purchase_method and purchase_method not in VALID_PURCHASE_METHODS:
                    return {
                        "error": True,
                        "message": f"Invalid Purchase Method value '{purchase_method}' on row {row_num}. Valid values are: {', '.join(VALID_PURCHASE_METHODS)}.",
                        "upload_id": None
                    }
                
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
                
                # Strip dollar signs and other currency symbols from Price Paid
                price_paid = row.get("Price Paid", "")
                if price_paid:
                    # Remove $, commas, and whitespace, then convert to float
                    price_cleaned = str(price_paid).replace('$', '').replace(',', '').strip()
                    try:
                        # Try to convert to float to validate it's a number
                        float(price_cleaned)
                        row["Price Paid"] = price_cleaned
                    except ValueError:
                        # If it's not a valid number, leave it as is (will cause error in DuckDB)
                        pass
                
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
            "Ticket Type" as ticket_type,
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

# Debug endpoint to get all data from a table
@app.get("/everything/{upload_id}")
def everything(upload_id: str):
    try:
        everything = conn.execute(f"""
            SELECT
                *
            FROM {upload_id}
        """).fetchall()

        return everything
    except Exception as e:
        print(f"[EVERYTHING] Error: {e}")
        return []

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

        # Count unique people (split comma-separated names)
        unique_people_result = conn.execute(f"""
            WITH split_people AS (
                SELECT 
                    unnest(string_split(people, ',')) as name
                FROM {upload_id}
                WHERE people IS NOT NULL AND people != ''
            ),
            trimmed_names AS (
                SELECT DISTINCT trim(name) as name
                FROM split_people
                WHERE trim(name) != '' AND name IS NOT NULL
            )
            SELECT COUNT(*) as unique_people_count
            FROM trimmed_names
        """).fetchone()
        
        unique_people = unique_people_result[0] if unique_people_result and unique_people_result[0] else 0

        print(f"[STATS] Basic stats: {basic_stats}")

        # Get theatres visited most frequently (including ties)
        theatre_counts = conn.execute(f"""
            WITH theatre_counts AS (
                SELECT 
                    theatre,
                    COUNT(*) as count
                FROM {upload_id}
                WHERE theatre IS NOT NULL AND theatre != ''
                GROUP BY theatre
            ),
            max_count AS (
                SELECT MAX(count) as max_count
                FROM theatre_counts
            )
            SELECT theatre, count
            FROM theatre_counts
            WHERE count = (SELECT max_count FROM max_count)
            ORDER BY theatre ASC
        """).fetchall()
        
        most_visited_theatres = [{"name": row[0], "count": row[1]} for row in theatre_counts] if theatre_counts else []
        
        # Get shows seen at each most visited theatre
        for theatre_info in most_visited_theatres:
            theatre_name = theatre_info["name"]
            # Escape single quotes in theatre name for SQL
            escaped_theatre_name = theatre_name.replace("'", "''")
            shows_at_theatre = conn.execute(f"""
                SELECT DISTINCT show_name
                FROM {upload_id}
                WHERE theatre = '{escaped_theatre_name}' AND show_name IS NOT NULL AND show_name != ''
                ORDER BY show_name ASC
            """).fetchall()
            theatre_info["shows"] = [row[0] for row in shows_at_theatre] if shows_at_theatre else []

        # Get shows seen most frequently (including ties)
        show_counts = conn.execute(f"""
            WITH show_counts AS (
                SELECT 
                    show_name,
                    COUNT(*) as count
                FROM {upload_id}
                WHERE show_name IS NOT NULL AND show_name != ''
                GROUP BY show_name
            ),
            max_count AS (
                SELECT MAX(count) as max_count
                FROM show_counts
            )
            SELECT show_name, count
            FROM show_counts
            WHERE count = (SELECT max_count FROM max_count)
            ORDER BY show_name ASC
        """).fetchall()
        
        most_seen_shows = [{"name": row[0], "count": row[1]} for row in show_counts] if show_counts else []

        # Get theatres with most unique shows (including ties)
        unique_show_theatres = conn.execute(f"""
            WITH theatre_unique_shows AS (
                SELECT 
                    theatre,
                    COUNT(DISTINCT show_name) as unique_show_count
                FROM {upload_id}
                WHERE theatre IS NOT NULL AND theatre != '' AND show_name IS NOT NULL AND show_name != ''
                GROUP BY theatre
            ),
            max_unique_count AS (
                SELECT MAX(unique_show_count) as max_count
                FROM theatre_unique_shows
            )
            SELECT theatre, unique_show_count
            FROM theatre_unique_shows
            WHERE unique_show_count = (SELECT max_count FROM max_unique_count)
            ORDER BY theatre ASC
        """).fetchall()
        
        most_unique_shows_theatres = [{"name": row[0], "count": row[1]} for row in unique_show_theatres] if unique_show_theatres else []
        
        # Get shows seen at each theatre with most unique shows
        for theatre_info in most_unique_shows_theatres:
            theatre_name = theatre_info["name"]
            # Escape single quotes in theatre name for SQL
            escaped_theatre_name = theatre_name.replace("'", "''")
            shows_at_theatre = conn.execute(f"""
                SELECT DISTINCT show_name
                FROM {upload_id}
                WHERE theatre = '{escaped_theatre_name}' AND show_name IS NOT NULL AND show_name != ''
                ORDER BY show_name ASC
            """).fetchall()
            theatre_info["shows"] = [row[0] for row in shows_at_theatre] if shows_at_theatre else []

        print(f"[STATS] Show counts: {show_counts}")
        # print(f"[STATS] Max count: {max_count}")
        print(f"[STATS] Most seen shows: {most_seen_shows}")

        return {
            "total_shows": basic_stats[0] if basic_stats[0] else 0,
            "total_spent": float(basic_stats[1]) if basic_stats[1] else 0.0,
            "avg_price": float(basic_stats[2]) if basic_stats[2] else 0.0,
            "unique_shows": basic_stats[3] if basic_stats[3] else 0,
            "unique_theatres": basic_stats[4] if basic_stats[4] else 0,
            "total_minutes": int(basic_stats[5]) if basic_stats[5] else 0,
            "unique_people": int(unique_people),
            "most_visited_theatres": most_visited_theatres,
            "most_seen_shows": most_seen_shows,
            "most_unique_shows_theatres": most_unique_shows_theatres,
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
            "unique_people": 0,
            "most_visited_theatres": [],
            "most_seen_shows": [],
            "most_unique_shows_theatres": [],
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

@app.get("/classification_stats/{upload_id}")
def classification_stats(upload_id: str, unique: bool = False, show_type_filter: str = Query("All")):
    try:
        print(f"[CLASSIFICATION_STATS] Fetching classification stats for: {upload_id}, unique={unique}, show_type_filter={show_type_filter}")
        
        # Build show_type filter clause
        show_type_clause = ""
        if show_type_filter and show_type_filter != "All":
            # Escape single quotes to prevent SQL injection
            escaped_filter = show_type_filter.replace("'", "''")
            show_type_clause = f"AND show_type = '{escaped_filter}'"
        
        if unique:
            # Count unique shows by classification
            result = conn.execute(f"""
                SELECT 
                    classification,
                    COUNT(DISTINCT show_name) as count
                FROM {upload_id}
                WHERE classification IS NOT NULL AND classification != '' {show_type_clause}
                GROUP BY classification
                ORDER BY count DESC, classification ASC
            """).fetchall()
        else:
            # Count all shows (including repetitions) by classification
            result = conn.execute(f"""
                SELECT 
                    classification,
                    COUNT(*) as count
                FROM {upload_id}
                WHERE classification IS NOT NULL AND classification != '' {show_type_clause}
                GROUP BY classification
                ORDER BY count DESC, classification ASC
            """).fetchall()

        # Convert to list of dictionaries
        classification_stats_list = [{"classification": str(row[0]), "count": int(row[1])} for row in result]
        
        print(f"[CLASSIFICATION_STATS] Found {len(classification_stats_list)} unique classifications")

        return classification_stats_list
    except Exception as e:
        print(f"[CLASSIFICATION_STATS] Error: {e}")
        import traceback
        traceback.print_exc()
        return []

@app.get("/show_type_stats/{upload_id}")
def show_type_stats(upload_id: str, unique: bool = False):
    try:
        print(f"[SHOW_TYPE_STATS] Fetching show type stats for: {upload_id}, unique={unique}")
        
        if unique:
            # Count unique shows by show type
            result = conn.execute(f"""
                SELECT 
                    show_type,
                    COUNT(DISTINCT show_name) as count
                FROM {upload_id}
                WHERE show_type IS NOT NULL AND show_type != ''
                GROUP BY show_type
                ORDER BY count DESC, show_type ASC
            """).fetchall()
        else:
            # Count all shows (including repetitions) by show type
            result = conn.execute(f"""
                SELECT 
                    show_type,
                    COUNT(*) as count
                FROM {upload_id}
                WHERE show_type IS NOT NULL AND show_type != ''
                GROUP BY show_type
                ORDER BY count DESC, show_type ASC
            """).fetchall()

        # Convert to list of dictionaries
        show_type_stats_list = [{"show_type": str(row[0]), "count": int(row[1])} for row in result]
        
        print(f"[SHOW_TYPE_STATS] Found {len(show_type_stats_list)} unique show types")

        return show_type_stats_list
    except Exception as e:
        print(f"[SHOW_TYPE_STATS] Error: {e}")
        import traceback
        traceback.print_exc()
        return []

@app.get("/day_of_week_stats/{upload_id}")
def day_of_week_stats(upload_id: str):
    try:
        print(f"[DAY_OF_WEEK_STATS] Fetching day of week stats for: {upload_id}")
        # Get day of week distribution using DuckDB's DAYNAME function
        # Order by day of week (Sunday=0, Monday=1, ..., Saturday=6)
        result = conn.execute(f"""
            WITH day_stats AS (
                SELECT 
                    DAYNAME(show_date) as day_name,
                    EXTRACT(DOW FROM show_date) as day_of_week,
                    COUNT(*) as count
                FROM {upload_id}
                WHERE show_date IS NOT NULL
                GROUP BY day_name, day_of_week
            )
            SELECT 
                day_name,
                count
            FROM day_stats
            ORDER BY day_of_week
        """).fetchall()

        # Convert to list of dictionaries
        day_stats_list = [{"day": str(row[0]), "count": int(row[1])} for row in result]
        
        # Ensure all days are present (fill with 0 if missing)
        all_days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
        day_map = {item["day"]: item["count"] for item in day_stats_list}
        complete_stats = [{"day": day, "count": day_map.get(day, 0)} for day in all_days]
        
        print(f"[DAY_OF_WEEK_STATS] Found distribution: {complete_stats}")

        return complete_stats
    except Exception as e:
        print(f"[DAY_OF_WEEK_STATS] Error: {e}")
        import traceback
        traceback.print_exc()
        return []

@app.get("/seat_section_stats/{upload_id}")
def seat_section_stats(upload_id: str):
    try:
        print(f"[SEAT_SECTION_STATS] Fetching seat section stats for: {upload_id}")
        result = conn.execute(f"""
            SELECT 
                seat_section,
                COUNT(*) as count
            FROM {upload_id}
            WHERE seat_section IS NOT NULL AND seat_section != ''
            GROUP BY seat_section
            ORDER BY count DESC, seat_section ASC
        """).fetchall()

        seat_section_stats_list = [{"seat_section": str(row[0]), "count": int(row[1])} for row in result]
        
        print(f"[SEAT_SECTION_STATS] Found {len(seat_section_stats_list)} seat sections")

        return seat_section_stats_list
    except Exception as e:
        print(f"[SEAT_SECTION_STATS] Error: {e}")
        import traceback
        traceback.print_exc()
        return []

@app.get("/revival_stats/{upload_id}")
def revival_stats(upload_id: str, show_type_filter: str = Query("All")):
    try:
        print(f"[REVIVAL_STATS] Fetching revival stats for: {upload_id}, show_type_filter={show_type_filter}")
        
        # Build show_type filter clause
        show_type_clause = ""
        if show_type_filter and show_type_filter != "All":
            # Escape single quotes to prevent SQL injection
            escaped_filter = show_type_filter.replace("'", "''")
            show_type_clause = f"AND show_type = '{escaped_filter}'"

        result = conn.execute(f"""
            SELECT
                CASE 
                    WHEN is_revival = true THEN 'Yes'
                    WHEN is_revival = false THEN 'No'
                    ELSE 'Unknown'
                END as revival_status,
                COUNT(*) as count
            FROM {upload_id}
            WHERE is_revival IS NOT NULL {show_type_clause}
            GROUP BY revival_status
            ORDER BY revival_status ASC
        """).fetchall()

        revival_stats_list = [{"revival": str(row[0]), "count": int(row[1])} for row in result]
        
        print(f"[REVIVAL_STATS] Found {len(revival_stats_list)} revival statuses")

        return revival_stats_list
    except Exception as e:
        print(f"[REVIVAL_STATS] Error: {e}")
        import traceback
        traceback.print_exc()
        return []

@app.get("/city_stats/{upload_id}")
def city_stats(upload_id: str):
    try:
        print(f"[CITY_STATS] Fetching city stats for: {upload_id}")
        result = conn.execute(f"""
            SELECT 
                city,
                COUNT(*) as count
            FROM {upload_id}
            WHERE city IS NOT NULL AND city != ''
            GROUP BY city
            ORDER BY count DESC, city ASC
        """).fetchall()

        city_stats_list = [{"city": str(row[0]), "count": int(row[1])} for row in result]
        
        print(f"[CITY_STATS] Found {len(city_stats_list)} cities")

        return city_stats_list
    except Exception as e:
        print(f"[CITY_STATS] Error: {e}")
        import traceback
        traceback.print_exc()
        return []

@app.get("/ranked_ticket_pairs/{upload_id}")
def ranked_ticket_pairs(upload_id: str):
    try:
        print(f"[RANKED_TICKET_PAIRS] Fetching ranked ticket pairs for: {upload_id}")
        result = conn.execute(f"""
            SELECT 
                ticket_type,
                purchase_method,
                COUNT(*) as count
            FROM {upload_id}
            WHERE ticket_type IS NOT NULL AND ticket_type != ''
                AND purchase_method IS NOT NULL AND purchase_method != ''
            GROUP BY ticket_type, purchase_method
            ORDER BY count DESC, ticket_type ASC, purchase_method ASC
        """).fetchall()

        # Convert to list of dictionaries
        ranked_pairs = [
            {
                "ticket_type": str(row[0]), 
                "purchase_method": str(row[1]), 
                "count": int(row[2])
            } 
            for row in result
        ]
        
        print(f"[RANKED_TICKET_PAIRS] Found {len(ranked_pairs)} ticket pairs")

        return ranked_pairs
    except Exception as e:
        print(f"[RANKED_TICKET_PAIRS] Error: {e}")
        import traceback
        traceback.print_exc()
        return []

@app.get("/row_stats/{upload_id}")
def row_stats(upload_id: str):
    try:
        print(f"[ROW_STATS] Fetching row stats for: {upload_id}")
        # Extract row letters from Seat Number column
        # Format is X# where X is 1-2 letters and # is the seat number
        result = conn.execute(f"""
            SELECT 
                seat_number
            FROM {upload_id}
            WHERE seat_number IS NOT NULL AND seat_number != ''
        """).fetchall()
        
        # Parse seat numbers to extract row letters
        import re
        row_counts: dict[str, int] = {}
        
        for row in result:
            seat_number = str(row[0]).strip()
            if seat_number:
                # Match pattern: 1-2 letters followed by numbers
                # Examples: A1, B12, AA5, Z99
                match = re.match(r'^([A-Za-z]{1,2})\d+', seat_number)
                if match:
                    row_letter = match.group(1).upper()  # Normalize to uppercase
                    row_counts[row_letter] = row_counts.get(row_letter, 0) + 1
        
        # Convert to list of dictionaries, sorted by count descending
        row_stats_list = [
            {"row": row_letter, "count": count}
            for row_letter, count in sorted(row_counts.items(), key=lambda x: (-x[1], x[0]))
        ]
        
        print(f"[ROW_STATS] Found {len(row_stats_list)} unique rows")
        
        return row_stats_list
    except Exception as e:
        print(f"[ROW_STATS] Error: {e}")
        import traceback
        traceback.print_exc()
        return []

@app.get("/monthly_stats/{upload_id}")
def monthly_stats(upload_id: str):
    try:
        print(f"[MONTHLY_STATS] Fetching monthly stats for: {upload_id}")
        # Get month-by-month distribution
        # Format: YYYY-MM for proper chronological ordering
        result = conn.execute(f"""
            SELECT 
                EXTRACT(YEAR FROM show_date) as year,
                EXTRACT(MONTH FROM show_date) as month,
                COUNT(*) as count
            FROM {upload_id}
            WHERE show_date IS NOT NULL
            GROUP BY year, month
            ORDER BY year ASC, month ASC
        """).fetchall()

        # Convert to list of dictionaries
        monthly_stats_list = [
            {
                "year_month": f'{str(row[0])}-{str(row[1])}',
                "year": int(row[0]),
                "month": int(row[1]),
                "count": int(row[2])
            }
            for row in result
        ]
        
        print(f"[MONTHLY_STATS] Found {len(monthly_stats_list)} months")

        return monthly_stats_list
    except Exception as e:
        print(f"[MONTHLY_STATS] Error: {e}")
        import traceback
        traceback.print_exc()
        return []