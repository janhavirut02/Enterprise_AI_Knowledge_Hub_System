from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
from werkzeug.utils import secure_filename
from werkzeug.security import generate_password_hash, check_password_hash

import os
from dotenv import load_dotenv
from google import genai
import pymysql
from PyPDF2 import PdfReader

from config import get_db_connection

import pytesseract
from pdf2image import convert_from_path
from PIL import Image

pytesseract.pytesseract.tesseract_cmd = r"C:\Program Files\Tesseract-OCR\tesseract.exe"


# =================================================
# GEMINI AI CONFIGURATION


# =================================================

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")

if not GEMINI_API_KEY:
    raise ValueError("GEMINI_API_KEY is not set in .env")

gemini_client = genai.Client(api_key=GEMINI_API_KEY)
# =================================================
# CREATE FLASK APP
# =================================================


app = Flask(__name__)
CORS(app)


# =================================================
# UPLOAD SETTINGS
# =================================================

UPLOAD_FOLDER = os.path.join(
    os.path.dirname(__file__),
    "uploads"
)

os.makedirs(UPLOAD_FOLDER, exist_ok=True)

app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER

ALLOWED_EXTENSIONS = {
    "pdf",
    "doc",
    "docx",
    "ppt",
    "pptx",
    "txt"
}


# =================================================
# CHECK FILE TYPE
# =================================================

def allowed_file(filename):
    return (
        "." in filename
        and filename.rsplit(".", 1)[1].lower()
        in ALLOWED_EXTENSIONS
    )


# =================================================
# EXTRACT TEXT FROM PDF
# =================================================

def extract_pdf_text(file_path):

    text = ""

    try:
        # First try normal PDF text extraction
        reader = PdfReader(file_path)

        for page in reader.pages:
            page_text = page.extract_text()

            if page_text:
                text += page_text + "\n"

        # If very little text was found,
        # use OCR for scanned/image-based PDF
        if len(text.strip()) < 100:

            print("Very little PDF text found. Using OCR...")

            pages = convert_from_path(
                file_path,
                dpi=200
            )

            ocr_text = ""

            for page in pages:
                ocr_text += pytesseract.image_to_string(page) + "\n"

            text = ocr_text

    except Exception as e:
        print("PDF reading/OCR error:", e)

    return text


# =================================================
# HOME
# =================================================

@app.route("/")
def home():

    return jsonify({
        "status": "success",
        "message": "Enterprise AI Knowledge Hub Backend is Running"
    })


# =================================================
# TEST DATABASE
# =================================================

@app.route("/test-db")
def test_db():

    connection = None

    try:

        connection = get_db_connection()

        return jsonify({
            "status": "success",
            "message": "Database Connected Successfully"
        })

    except Exception as e:

        return jsonify({
            "status": "error",
            "message": str(e)
        }), 500

    finally:

        if connection:
            connection.close()


# =================================================
# UPLOAD DOCUMENT
# =================================================
@app.route("/upload", methods=["POST"])
def upload_document():

    connection = None
    cursor = None
    file_path = None

    try:

        # ---------------------------------
        # CHECK USER ROLE
        # ---------------------------------

        user_role = request.form.get("role")

        if user_role != "Admin":

            return jsonify({
                "status": "error",
                "message": "Only Admin users can upload documents."
            }), 403


        # ---------------------------------
        # CHECK FILE
        # ---------------------------------

        if "file" not in request.files:

            return jsonify({
                "status": "error",
                "message": "No file selected"
            }), 400


        file = request.files["file"]


        if file.filename == "":

            return jsonify({
                "status": "error",
                "message": "No file selected"
            }), 400


        # ---------------------------------
        # CHECK FILE TYPE
        # ---------------------------------

        if not allowed_file(file.filename):

            return jsonify({
                "status": "error",
                "message": "File type not allowed"
            }), 400


        # ---------------------------------
        # GET TITLE
        # ---------------------------------

        title = request.form.get("title")


        if not title:

            title = os.path.splitext(
                file.filename
            )[0]


        # ---------------------------------
        # SECURE FILE NAME
        # ---------------------------------

        filename = secure_filename(
            file.filename
        )


        file_path = os.path.join(
            app.config["UPLOAD_FOLDER"],
            filename
        )


        # ---------------------------------
        # SAVE FILE
        # ---------------------------------

        file.save(file_path)


        file_type = filename.rsplit(
            ".",
            1
        )[1].lower()


        # ---------------------------------
        # DATABASE CONNECTION
        # ---------------------------------

        connection = get_db_connection()


        cursor = connection.cursor(
            pymysql.cursors.DictCursor
        )


        # ---------------------------------
        # INSERT DOCUMENT
        # ---------------------------------

        cursor.execute(
            """
            INSERT INTO documents
            (
                title,
                file_name,
                file_path,
                file_type,
                uploaded_by
            )
            VALUES
            (
                %s,
                %s,
                %s,
                %s,
                %s
            )
            """,
            (
                title,
                filename,
                file_path,
                file_type,
                None
            )
        )


        connection.commit()


        # ---------------------------------
        # SUCCESS
        # ---------------------------------

        return jsonify({

            "status": "success",

            "message":
                "Document uploaded successfully",

            "file_name":
                filename

        }), 201


    except Exception as e:

        # Remove file if database operation fails

        if file_path and os.path.exists(
            file_path
        ):

            os.remove(file_path)


        if connection:

            connection.rollback()


        return jsonify({

            "status": "error",

            "message": str(e)

        }), 500


    finally:

        if cursor:

            cursor.close()


        if connection:

            connection.close()

# =================================================
# GET ALL DOCUMENTS
# =================================================

@app.route("/documents", methods=["GET"])
def get_documents():

    connection = None
    cursor = None

    try:

        connection = get_db_connection()

        cursor = connection.cursor(
            pymysql.cursors.DictCursor
        )

        cursor.execute(
            """
            SELECT
                id,
                title,
                file_name,
                file_type,
                upload_date
            FROM documents
            ORDER BY upload_date DESC
            """
        )

        rows = cursor.fetchall()

        documents = []

        for row in rows:

            documents.append({
                "id": row["id"],
                "title": row["title"],
                "file_name": row["file_name"],
                "file_type": row["file_type"],
                "upload_date": str(row["upload_date"])
            })

        return jsonify({
            "status": "success",
            "documents": documents
        })

    except Exception as e:

        return jsonify({
            "status": "error",
            "message": str(e)
        }), 500

    finally:

        if cursor:
            cursor.close()

        if connection:
            connection.close()


# =================================================
# DOWNLOAD DOCUMENT
# =================================================

@app.route("/download/<filename>", methods=["GET"])
def download_document(filename):

    try:

        return send_from_directory(
            app.config["UPLOAD_FOLDER"],
            filename,
            as_attachment=True
        )

    except Exception as e:

        return jsonify({
            "status": "error",
            "message": str(e)
        }), 404


# =================================================
# TEST PDF TEXT EXTRACTION
# =================================================

@app.route("/test-pdf")
def test_pdf():

    connection = None
    cursor = None

    try:

        connection = get_db_connection()

        cursor = connection.cursor(
            pymysql.cursors.DictCursor
        )

        cursor.execute(
            """
            SELECT
                file_name,
                file_path
            FROM documents
            WHERE file_type = 'pdf'
            ORDER BY upload_date DESC
            LIMIT 1
            """
        )

        document = cursor.fetchone()

        if not document:

            return jsonify({
                "status": "error",
                "message": "No PDF document found."
            })

        file_path = document["file_path"]

        if not os.path.exists(file_path):

            return jsonify({
                "status": "error",
                "message": "PDF file not found: " + file_path
            })

        text = extract_pdf_text(file_path)

        return jsonify({
            "status": "success",
            "file_name": document["file_name"],
            "text_length": len(text),
            "text_preview": text[:2000]
        })

    except Exception as e:

        return jsonify({
            "status": "error",
            "message": str(e)
        }), 500

    finally:

        if cursor:
            cursor.close()

        if connection:
            connection.close()


# =================================================
# AI CHATBOT
# =================================================
# AI CHATBOT
# =================================================

@app.route("/chat", methods=["POST"])
def chat():

    connection = None
    cursor = None

    try:

        # -----------------------------------------
        # Get user's question
        # -----------------------------------------

        data = request.get_json()

        if not data:
            return jsonify({
                "status": "error",
                "message": "No data received."
            }), 400

        question = data.get("question", "").strip()

        if not question:
            return jsonify({
                "status": "error",
                "message": "Please enter a question."
            }), 400

        # -----------------------------------------
        # Check Gemini API key
        # -----------------------------------------

        if not GEMINI_API_KEY:

            return jsonify({
                "status": "error",
                "message": "Gemini API key is not configured."
            }), 500

        # -----------------------------------------
        # Connect to database
        # -----------------------------------------

        connection = get_db_connection()

        cursor = connection.cursor(
            pymysql.cursors.DictCursor
        )

        cursor.execute(
            """
            SELECT
                id,
                title,
                file_name,
                file_path,
                file_type
            FROM documents
            ORDER BY upload_date DESC
            """
        )

        documents = cursor.fetchall()

        # -----------------------------------------
        # Prepare company document information
        # -----------------------------------------

        company_context = ""

        for document in documents:

            if document["file_type"].lower() != "pdf":
                continue

            file_path = document["file_path"]

            if not os.path.exists(file_path):
                continue

            text = extract_pdf_text(file_path)

            if not text:
                continue

            text_clean = " ".join(text.split())

            # Limit each document so the request
            # does not become unnecessarily large
            text_clean = text_clean[:12000]

            company_context += (
                "\n\n"
                "DOCUMENT: "
                + document["title"]
                + "\n"
                "CONTENT:\n"
                + text_clean
            )

        # -----------------------------------------
        # Create AI prompt
        # -----------------------------------------

        if company_context:

            prompt = f"""
You are the AI assistant of an Enterprise AI Knowledge Hub.

The user has asked:

{question}

The Knowledge Hub contains the following company documents:

{company_context}

Instructions:

1. Understand the user's question before answering.
2. If the question is related to the company documents,
   use the relevant document information to answer it.
3. Do not simply copy sentences from the documents.
4. Give a clear, natural and easy-to-understand answer.
5. If the question is a general question and the documents
   do not contain useful information about it, answer it
   using your general AI knowledge.
6. Do not say that you cannot answer simply because the
   information is not present in the documents.
7. If you use information from a company document, mention
   the relevant document name at the end.
8. Never invent company policies or facts that are not
   supported by the provided company documents.
9. For general questions, answer normally without forcing
   a company-document reference.
"""

        else:

            prompt = f"""
You are the AI assistant of an Enterprise AI Knowledge Hub.

Answer the following user question clearly and naturally:

{question}

There are currently no company documents available.

Therefore, answer using your general AI knowledge.
Do not claim that the answer comes from a company document.
"""

        # -----------------------------------------
        # Send request to Gemini
        # -----------------------------------------

        response = gemini_client.models.generate_content(
            model="gemini-3.6-flash",
            contents=prompt
        )

        answer = response.text

        # -----------------------------------------
        # Return AI answer
        # -----------------------------------------

        return jsonify({
            "status": "success",
            "answer": answer
        })

    except Exception as e:

        print("Chatbot error:", str(e))

        return jsonify({
            "status": "error",
            "message": "Unable to generate AI response.",
            "details": str(e)
        }), 500

    finally:

        if cursor:
            cursor.close()

        if connection:
            connection.close()



# =================================================
# AI DOCUMENT SUMMARY
# =================================================

@app.route("/summary/<int:document_id>", methods=["GET"])
def document_summary(document_id):

    connection = None
    cursor = None

    try:
        # -----------------------------------------
        # Connect to database
        # -----------------------------------------

        connection = get_db_connection()

        cursor = connection.cursor(
            pymysql.cursors.DictCursor
        )

        # -----------------------------------------
        # Get selected document
        # -----------------------------------------

        cursor.execute(
            """
            SELECT
                id,
                title,
                file_name,
                file_path,
                file_type
            FROM documents
            WHERE id = %s
            """,
            (document_id,)
        )

        document = cursor.fetchone()

        if not document:
            return jsonify({
                "status": "error",
                "message": "Document not found."
            }), 404

        # -----------------------------------------
        # Check file
        # -----------------------------------------

        file_path = document["file_path"]

        if not os.path.exists(file_path):
            return jsonify({
                "status": "error",
                "message": "Document file not found."
            }), 404

        # -----------------------------------------
        # Extract PDF text
        # -----------------------------------------

        if document["file_type"].lower() == "pdf":

            text = extract_pdf_text(file_path)

        else:

            text = ""

        if not text or not text.strip():

            return jsonify({
                "status": "error",
                "message": "Could not extract text from this document."
            }), 400

        # -----------------------------------------
        # Clean document text
        # -----------------------------------------

        text = " ".join(text.split())

        # Limit text sent to Gemini
        text = text[:30000]

        # -----------------------------------------
        # Create AI summary prompt
        # -----------------------------------------

        prompt = f"""
You are an AI document summarization assistant
for an Enterprise AI Knowledge Hub.

Summarize the following company document.

DOCUMENT TITLE:
{document["title"]}

DOCUMENT CONTENT:
{text}

Instructions:

1. Give a clear and accurate summary.
2. Include the main points and important information.
3. Do not invent information that is not present in the document.
4. Use simple and professional language.
5. Organize the summary into short paragraphs or bullet points.
6. Do not mention that you are an AI.
7. Do not include unnecessary information.
8. The summary must be based only on the provided document.
"""

        # -----------------------------------------
        # Generate AI summary using Gemini
        # -----------------------------------------

        response = gemini_client.models.generate_content(
            model="gemini-3.6-flash",
            contents=prompt
        )

        summary = response.text

        if not summary:
            return jsonify({
                "status": "error",
                "message": "Gemini did not return a summary."
            }), 500

        # -----------------------------------------
        # Return summary
        # -----------------------------------------

        return jsonify({
            "status": "success",
            "document": document["title"],
            "summary": summary
        })

    except Exception as e:

        print("Summary error:", str(e))

        return jsonify({
            "status": "error",
            "message": "Unable to generate document summary.",
            "details": str(e)
        }), 500

    finally:

        if cursor:
            cursor.close()

        if connection:
            connection.close()

# =================================================
# SEMANTIC DOCUMENT SEARCH
# =================================================

@app.route("/search", methods=["GET"])
def search_documents():

    connection = None
    cursor = None

    try:
        query = request.args.get("q", "").strip()

        if not query:
            return jsonify({
                "status": "error",
                "message": "Please enter a search query."
            }), 400

        connection = get_db_connection()

        cursor = connection.cursor(
            pymysql.cursors.DictCursor
        )

        cursor.execute(
            """
            SELECT
                id,
                title,
                file_name,
                file_path,
                file_type,
                upload_date
            FROM documents
            ORDER BY upload_date DESC
            """
        )

        documents = cursor.fetchall()

        if not documents:
            return jsonify({
                "status": "success",
                "query": query,
                "results": []
            })

        # -----------------------------------------
        # Prepare document information
        # -----------------------------------------

        document_context = []

        for document in documents:

            if document["file_type"].lower() != "pdf":
                continue

            file_path = document["file_path"]

            if not os.path.exists(file_path):
                continue

            text = extract_pdf_text(file_path)

            if not text:
                continue

            text_clean = " ".join(text.split())

            # Limit text sent to Gemini
            text_clean = text_clean[:10000]

            document_context.append({
                "id": document["id"],
                "title": document["title"],
                "file_name": document["file_name"],
                "file_type": document["file_type"],
                "upload_date": str(document["upload_date"]),
                "content": text_clean
            })

        if not document_context:
            return jsonify({
                "status": "success",
                "query": query,
                "results": []
            })

        # -----------------------------------------
        # Create semantic search prompt
        # -----------------------------------------

        prompt = f"""
You are a semantic search system for an Enterprise AI Knowledge Hub.

User search query:
{query}

Below are the uploaded company documents:

"""

        for index, document in enumerate(document_context, start=1):

            prompt += f"""

DOCUMENT {index}

ID: {document["id"]}
TITLE: {document["title"]}
FILE NAME: {document["file_name"]}

CONTENT:
{document["content"]}

"""

        prompt += """

Task:

Find the documents that are relevant to the user's query.

Semantic meaning is more important than exact keyword matching.

For example, if the user searches:
"employee leave rules"

a document discussing:
"annual leave, employee vacation policy and permitted holidays"

should be considered relevant even if the exact phrase "employee leave rules"
does not appear.

Return ONLY a JSON array.

Each result must contain:

id
score

The score must be a number from 0 to 100.

Only include documents with a relevance score of 30 or higher.

Example:

[
    {
        "id": 5,
        "score": 92
    },
    {
        "id": 2,
        "score": 67
    }
]

Do not include explanations or markdown.
"""

        # -----------------------------------------
        # Ask Gemini
        # -----------------------------------------

        response = gemini_client.models.generate_content(
            model="gemini-3.6-flash",
            contents=prompt
        )

        ai_result = response.text.strip()

        # -----------------------------------------
        # Clean possible markdown formatting
        # -----------------------------------------

        if ai_result.startswith("```"):
            ai_result = ai_result.replace("```json", "")
            ai_result = ai_result.replace("```", "")
            ai_result = ai_result.strip()

        # -----------------------------------------
        # Convert AI result to Python
        # -----------------------------------------

        import json

        semantic_results = json.loads(ai_result)

        # -----------------------------------------
        # Match AI results with database documents
        # -----------------------------------------

        results = []

        for match in semantic_results:

            document_id = match.get("id")
            score = match.get("score", 0)

            for document in document_context:

                if document["id"] == document_id:

                    results.append({
                        "id": document["id"],
                        "title": document["title"],
                        "file_name": document["file_name"],
                        "file_type": document["file_type"],
                        "upload_date": document["upload_date"],
                        "score": score
                    })

                    break

        # Highest relevance first
        results.sort(
            key=lambda item: item["score"],
            reverse=True
        )

        return jsonify({
            "status": "success",
            "query": query,
            "results": results
        })

    except Exception as e:

        print("Semantic search error:", str(e))

        return jsonify({
            "status": "error",
            "message": "Unable to perform semantic search.",
            "details": str(e)
        }), 500

    finally:

        if cursor:
            cursor.close()

        if connection:
            connection.close()


# =================================================
# DASHBOARD ANALYTICS
# =================================================
@app.route("/analytics", methods=["GET"])
def analytics():

    connection = None
    cursor = None

    try:
        connection = get_db_connection()

        cursor = connection.cursor(
            pymysql.cursors.DictCursor
        )

        # -----------------------------------------
        # Total Documents
        # -----------------------------------------

        cursor.execute(
            "SELECT COUNT(*) AS total_documents FROM documents"
        )

        total_documents = cursor.fetchone()["total_documents"]

        # -----------------------------------------
        # Total Users
        # -----------------------------------------

        cursor.execute(
            "SELECT COUNT(*) AS total_users FROM users"
        )

        total_users = cursor.fetchone()["total_users"]

        # -----------------------------------------
        # PDF Documents
        # -----------------------------------------

        cursor.execute(
            """
            SELECT COUNT(*) AS pdf_documents
            FROM documents
            WHERE LOWER(file_type) = 'pdf'
            """
        )

        pdf_documents = cursor.fetchone()["pdf_documents"]

        # -----------------------------------------
        # Recent Documents
        # -----------------------------------------

        cursor.execute(
            """
            SELECT
                id,
                title,
                file_name,
                file_type,
                upload_date
            FROM documents
            ORDER BY upload_date DESC
            LIMIT 5
            """
        )

        recent_documents = cursor.fetchall()

        # Convert date/time to string
        for document in recent_documents:

            if document["upload_date"]:
                document["upload_date"] = str(
                    document["upload_date"]
                )

        # -----------------------------------------
        # Return Analytics
        # -----------------------------------------

        return jsonify({
            "status": "success",
            "total_documents": total_documents,
            "total_users": total_users,
            "pdf_documents": pdf_documents,
            "recent_documents": recent_documents
        })

    except Exception as e:

        print("Analytics error:", str(e))

        return jsonify({
            "status": "error",
            "message": str(e)
        }), 500

    finally:

        if cursor:
            cursor.close()

        if connection:
            connection.close()



@app.route("/login", methods=["POST"])
def login():

    connection = None
    cursor = None

    try:
        data = request.get_json()

        if not data:
            return jsonify({
                "status": "error",
                "message": "No data received."
            }), 400

        email = data.get("email", "").strip()
        password = data.get("password", "").strip()

        if not email or not password:
            return jsonify({
                "status": "error",
                "message": "Email and password are required."
            }), 400

        connection = get_db_connection()

        cursor = connection.cursor(
            pymysql.cursors.DictCursor
        )

        cursor.execute(
            """
            SELECT id, name, email, role
            FROM users
            WHERE email = %s AND password = %s
            """,
            (email, password)
        )

        user = cursor.fetchone()

        if user:

            return jsonify({
                "status": "success",
                "message": "Login successful.",
                "user": user
            })

        return jsonify({
            "status": "error",
            "message": "Invalid email or password."
        }), 401

    except Exception as e:

        return jsonify({
            "status": "error",
            "message": str(e)
        }), 500

    finally:

        if cursor:
            cursor.close()

        if connection:
            connection.close()





@app.route("/add-employee", methods=["POST"])
def add_employee():

    connection = None
    cursor = None

    try:
        data = request.get_json()

        name = data.get("name", "").strip()
        email = data.get("email", "").strip()
        password = data.get("password", "").strip()

        # Check required fields
        if not name or not email or not password:
            return jsonify({
                "status": "error",
                "message": "Name, email and password are required."
            }), 400

        connection = get_db_connection()

        cursor = connection.cursor()

        # Check whether email already exists
        cursor.execute(
            "SELECT id FROM users WHERE email = %s",
            (email,)
        )

        existing_user = cursor.fetchone()

        if existing_user:
            return jsonify({
                "status": "error",
                "message": "An employee with this email already exists."
            }), 409

        # Add employee
        hashed_password = generate_password_hash(password)

        cursor.execute(
            """
            INSERT INTO users
            (name, email, password, role)
            VALUES (%s, %s, %s, %s)
            """,
            (name, email, hashed_password, "employee")
            )
        
        connection.commit()
        user = cursor.fetchone()
        if user:
            return jsonify({
                "status": "success",
                 "message": "Login successful.",
                    "user": user
                    })

        return jsonify({
            "status": "success",
            "message": "Employee added successfully."
        }), 201

    except Exception as e:

        if connection:
            connection.rollback()

        return jsonify({
            "status": "error",
            "message": str(e)
        }), 500

    finally:

        if cursor:
            cursor.close()

        if connection:
            connection.close()


# =================================================
# DELETE EMPLOYEE
# =================================================

@app.route("/delete-employee/<int:employee_id>", methods=["DELETE"])
def delete_employee(employee_id):

    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor()

        # Check whether employee exists
        cursor.execute(
            "SELECT id, name, role FROM users WHERE id = %s",
            (employee_id,)
        )

        employee = cursor.fetchone()

        if not employee:
            return jsonify({
                "status": "error",
                "message": "Employee not found."
            }), 404

        # Delete only employee accounts
        cursor.execute(
            "DELETE FROM users WHERE id = %s AND role = %s",
            (employee_id, "employee")
        )

        if cursor.rowcount == 0:
            return jsonify({
                "status": "error",
                "message": "Only employee accounts can be deleted."
            }), 403

        connection.commit()

        return jsonify({
            "status": "success",
            "message": "Employee deleted successfully."
        })

    except Exception as e:

        if connection:
            connection.rollback()

        return jsonify({
            "status": "error",
            "message": str(e)
        }), 500

    finally:

        if cursor:
            cursor.close()

        if connection:
            connection.close()



# =================================================
# GET EMPLOYEES
# =================================================

@app.route("/employees", methods=["GET"])
def get_employees():

    connection = None
    cursor = None

    try:
        connection = get_db_connection()

        cursor = connection.cursor(
            pymysql.cursors.DictCursor
        )

        cursor.execute(
            """
            SELECT id, name, email, role
            FROM users
            WHERE role = %s
            ORDER BY id ASC
            """,
            ("employee",)
        )

        employees = cursor.fetchall()

        return jsonify({
            "status": "success",
            "employees": employees
        })

    except Exception as e:

        return jsonify({
            "status": "error",
            "message": str(e)
        }), 500

    finally:

        if cursor:
            cursor.close()

        if connection:
            connection.close()

# =================================================
# RUN APPLICATION
# =================================================


if __name__ == "__main__":
    app.run(debug=True)