def get_db():
  import os
  import duckdb
  from dotenv import load_dotenv

  load_dotenv()

  db_path = os.getenv("DUCKDB_PATH")
  if not db_path:
      raise RuntimeError("DUCKDB_PATH environment variable not set.")
  return duckdb.connect(db_path)