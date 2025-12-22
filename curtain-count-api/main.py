from fastapi import FastAPI, UploadFile, File
from db import conn

app = FastAPI()

@app.post("/upload")
async def upload_csv(file: UploadFile = File(...)):
    conn.execute("""
        CREATE OR REPLACE TABLE shows AS
        SELECT *
        FROM read_csv_auto(?)
    """, [file.filename])

    return {"status": "uploaded"}
