import os
import duckdb
from dotenv import load_dotenv

load_dotenv()

DB_PATH = os.getenv("DUCKDB_PATH")

print("[DB.PY] DuckDB path:", DB_PATH)

conn = duckdb.connect(DB_PATH)

# conn.execute("CREATE TABLE IF NOT EXISTS curtain_counts (id INTEGER PRIMARY KEY, count INTEGER)")

# def insert_curtain_count(count: int):
#     conn.execute("INSERT INTO curtain_counts (count) VALUES (?)", (count,))
#     conn.commit()

# def get_curtain_counts():
#     return conn.execute("SELECT * FROM curtain_counts").fetchall()