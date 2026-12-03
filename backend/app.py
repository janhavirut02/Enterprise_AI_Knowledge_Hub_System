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
# DELETE DOCUMENT - ADMIN ONLY
# =================================================
@app.route("/delete-document/<int:document_id>", methods=["DELETE"])
def delete_document(document_id):

    connection = None
    cursor = None

    try:

        # -----------------------------------------
        # Check user role
        # -----------------------------------------
        role = request.headers.get("X-User-Role")

        if role != "Admin":
            return jsonify({
                "status": "error",
                "message": "Only Admin can delete documents."
            }), 403

        connection = get_db_connection()

        cursor = connection.cursor(
            pymysql.cursors.DictCursor
        )

        # -----------------------------------------
        # Get document information
        # -----------------------------------------
        cursor.execute(
            """
            SELECT id, title, file_name, file_path
            FROM documents
            WHERE id = %s
            """,
            (document_id,)
        )

        document = cursor.fetchone()

        # -----------------------------------------
        # Check document exists
        # -----------------------------------------
        if not document:
            return jsonify({
                "status": "error",
                "message": "Document not found."
            }), 404

        file_path = document["file_path"]

        # -----------------------------------------
        # Delete database record
        # -----------------------------------------
        cursor.execute(
            """
            DELETE FROM documents
            WHERE id = %s
            """,
            (document_id,)
        )

        connection.commit()

        # -----------------------------------------
        # Delete physical file
        # -----------------------------------------
        if file_path and os.path.exists(file_path):
            os.remove(file_path)

        return jsonify({
            "status": "success",
            "message": "Document deleted successfully."
        })

    except Exception as e:

        if connection:
            connection.rollback()

        print("Delete document error:", str(e))

        return jsonify({
            "status": "error",
            "message": "Unable to delete document.",
            "details": str(e)
        }), 500

    finally:

        if cursor:
            cursor.close()

        if connection:
            connection.close()

    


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

        document_texts = []

        for document in documents:

            if not document["file_type"]:
                continue

            if document["file_type"].lower() != "pdf":
                continue

            file_path = document["file_path"]

            if not os.path.exists(file_path):
                continue

            text = extract_pdf_text(file_path)

            if not text:
                continue

            text_clean = " ".join(text.split())

            # Keep document text manageable
            text_clean = text_clean[:12000]

            company_context += (
                "\n\n"
                "DOCUMENT: "
                + document["title"]
                + "\n"
                "CONTENT:\n"
                + text_clean
            )

            document_texts.append({
                "title": document["title"],
                "text": text_clean
            })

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
2. If the question is related to company documents,
   use the relevant document information.
3. Give a clear, natural and easy-to-understand answer.
4. Do not simply copy sentences from the documents.
5. If the question is general and the documents do not
   contain useful information, answer normally.
6. If you use information from a company document,
   mention the relevant document name at the end.
7. Never invent company policies or facts.
"""

        else:

            prompt = f"""
You are the AI assistant of an Enterprise AI Knowledge Hub.

Answer the following question clearly and naturally:

{question}

There are currently no company documents available.
"""

        # -----------------------------------------
        # Try Gemini AI
        # -----------------------------------------

        try:

            print("Trying Gemini model...")

            response = gemini_client.models.generate_content(
                model="gemini-3.6-flash",
                contents=prompt
            )

            answer = response.text

            if answer and answer.strip():

                return jsonify({
                    "status": "success",
                    "answer": answer,
                    "source": "AI"
                })

        except Exception as ai_error:

            print(
                "Gemini unavailable. "
                "Using local fallback."
            )

            print("Gemini error:", str(ai_error))

        # =================================================
        # LOCAL FALLBACK
        # =================================================

        print("Running local document-based chatbot fallback...")

        # -----------------------------------------
        # Prepare question keywords
        # -----------------------------------------

        stop_words = {
            "what",
            "what's",
            "is",
            "are",
            "the",
            "a",
            "an",
            "of",
            "for",
            "to",
            "in",
            "on",
            "and",
            "or",
            "how",
            "when",
            "where",
            "why",
            "who",
            "can",
            "do",
            "does",
            "tell",
            "me",
            "about",
            "please",
            "company",
            "document",
            "policy"
        }

        question_words = [
            word.lower().strip("?,.!:")
            for word in question.split()
            if word.lower().strip("?,.!:") not in stop_words
        ]

        # -----------------------------------------
        # Find relevant sentences
        # -----------------------------------------

        matches = []

        for document in document_texts:

            sentences = document["text"].replace(
                "\n",
                " "
            ).split(". ")

            for sentence in sentences:

                sentence = sentence.strip()

                if not sentence:
                    continue

                sentence_lower = sentence.lower()

                score = 0

                for word in question_words:

                    if word and word in sentence_lower:
                        score += 1

                if score > 0:

                    matches.append({
                        "score": score,
                        "sentence": sentence,
                        "document": document["title"]
                    })

        # -----------------------------------------
        # Sort relevant sentences
        # -----------------------------------------

        matches.sort(
            key=lambda item: item["score"],
            reverse=True
        )

        # -----------------------------------------
        # Create fallback answer
        # -----------------------------------------

        if matches:

            selected_matches = []
            used_sentences = set()

            for match in matches:

                sentence = match["sentence"]

                if sentence in used_sentences:
                    continue

                used_sentences.add(sentence)

                selected_matches.append(match)

                if len(selected_matches) >= 5:
                    break

            answer_lines = []

            for match in selected_matches:

                answer_lines.append(
                    "• " + match["sentence"]
                )

            source_documents = list(
                dict.fromkeys(
                    match["document"]
                    for match in selected_matches
                )
            )

            answer = (
                "Based on the information available "
                "in the Knowledge Hub:\n\n"
                + "\n".join(answer_lines)
                + "\n\nSource document: "
                + ", ".join(source_documents)
            )

        else:

            answer = (
                "I could not find relevant information "
                "about your question in the uploaded "
                "company documents."
            )

        # -----------------------------------------
        # Return fallback answer
        # -----------------------------------------

        return jsonify({
            "status": "success",
            "answer": answer,
            "source": "Local Fallback"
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
        # Check document file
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
        # Create AI Summary Prompt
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
        # Try Gemini AI Summary
        # -----------------------------------------

        try:

            response = gemini_client.models.generate_content(
                model="gemini-3.6-flash",
                contents=prompt
            )

            summary = response.text

            if summary and summary.strip():

                return jsonify({
                    "status": "success",
                    "document": document["title"],
                    "summary": summary,
                    "source": "AI"
                })

        except Exception as ai_error:

            print(
                "Gemini Summary unavailable:",
                str(ai_error)
            )

        # -----------------------------------------
        # Local Fallback Summary
        # -----------------------------------------

        print("Using local fallback summary.")

        # Split document into sentences
        sentences = text.replace(
            "\n",
            " "
        ).split(". ")

        important_sentences = []

        # Important keywords related to company documents
        keywords = [
            "policy",
            "employee",
            "rules",
            "security",
            "leave",
            "attendance",
            "work",
            "responsibility",
            "procedure",
            "guideline",
            "requirement",
            "company",
            "employee",
            "management",
            "data",
            "access",
            "office"
        ]

        # Find important sentences
        for sentence in sentences:

            sentence = sentence.strip()

            if not sentence:
                continue

            sentence_lower = sentence.lower()

            if any(
                keyword in sentence_lower
                for keyword in keywords
            ):
                important_sentences.append(
                    sentence
                )

            if len(important_sentences) >= 8:
                break

        # -----------------------------------------
        # If not enough important sentences found
        # use first few sentences
        # -----------------------------------------

        if len(important_sentences) < 3:

            important_sentences = [
                sentence.strip()
                for sentence in sentences[:8]
                if sentence.strip()
            ]

        # -----------------------------------------
        # Create fallback summary
        # -----------------------------------------

        if important_sentences:

            fallback_summary = (
                "Document Summary\n\n"
                "Document: "
                + document["title"]
                + "\n\n"
                + "\n".join(
                    "• " + sentence
                    for sentence in important_sentences
                )
            )

        else:

            fallback_summary = (
                "A summary could not be generated "
                "because the document did not contain "
                "enough readable text."
            )

        # -----------------------------------------
        # Return fallback summary
        # -----------------------------------------

        return jsonify({
            "status": "success",
            "document": document["title"],
            "summary": fallback_summary,
            "source": "Local Fallback"
        })

    # ---------------------------------------------
    # General Error
    # ---------------------------------------------

    except Exception as e:

        print(
            "Summary error:",
            str(e)
        )

        return jsonify({
            "status": "error",
            "message": "Unable to generate document summary.",
            "details": str(e)
        }), 500

    # ---------------------------------------------
    # Close Database
    # ---------------------------------------------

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

        # -----------------------------------------
        # Get documents from database
        # -----------------------------------------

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

            if not document["file_type"]:
                continue

            if document["file_type"].lower() != "pdf":
                continue

            file_path = document["file_path"]

            if not os.path.exists(file_path):
                continue

            text = extract_pdf_text(file_path)

            if not text:
                continue

            text_clean = " ".join(text.split())

            # Limit document text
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

        for index, document in enumerate(
            document_context,
            start=1
        ):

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

should be considered relevant even if the exact phrase
"employee leave rules" does not appear.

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
        # Try Gemini Semantic Search
        # -----------------------------------------

        semantic_results = None

        try:

            response = gemini_client.models.generate_content(
                model="gemini-3.6-flash",
                contents=prompt
            )

            ai_result = response.text.strip()

            # -------------------------------------
            # Clean Gemini markdown formatting
            # -------------------------------------

            if ai_result.startswith("```"):

                ai_result = ai_result.replace(
                    "```json",
                    ""
                )

                ai_result = ai_result.replace(
                    "```",
                    ""
                )

                ai_result = ai_result.strip()

            # -------------------------------------
            # Convert JSON to Python
            # -------------------------------------

            import json

            semantic_results = json.loads(
                ai_result
            )

            print(
                "Gemini semantic search successful."
            )

        except Exception as gemini_error:

            print(
                "Gemini semantic search unavailable:"
            )

            print(
                str(gemini_error)
            )

            print(
                "Using local keyword search fallback..."
            )

            # -------------------------------------
            # LOCAL KEYWORD SEARCH FALLBACK
            # -------------------------------------

            query_words = [
                word.lower()
                for word in query.split()
                if len(word) > 2
            ]

            semantic_results = []

            for document in document_context:

                title = document[
                    "title"
                ].lower()

                file_name = document[
                    "file_name"
                ].lower()

                content = document[
                    "content"
                ].lower()

                score = 0

                # ---------------------------------
                # Check each query word
                # ---------------------------------

                for word in query_words:

                    # Word found in title
                    if word in title:
                        score += 30

                    # Word found in file name
                    if word in file_name:
                        score += 20

                    # Word found in document content
                    if word in content:
                        score += 10

                # ---------------------------------
                # Maximum score = 100
                # ---------------------------------

                score = min(
                    score,
                    100
                )

                # ---------------------------------
                # Only relevant documents
                # ---------------------------------

                if score >= 30:

                    semantic_results.append({
                        "id": document["id"],
                        "score": score
                    })

            print(
                "Local search results:",
                semantic_results
            )

        # -----------------------------------------
        # Match results with database documents
        # -----------------------------------------

        results = []

        for match in semantic_results:

            document_id = match.get(
                "id"
            )

            score = match.get(
                "score",
                0
            )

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

        # -----------------------------------------
        # Highest relevance first
        # -----------------------------------------

        results.sort(
            key=lambda item: item["score"],
            reverse=True
        )

        # -----------------------------------------
        # Return results
        # -----------------------------------------

        return jsonify({
            "status": "success",
            "query": query,
            "results": results
        })

    except Exception as e:

        print(
            "Semantic search error:",
            str(e)
        )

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

        # Find user by email
        cursor.execute(
            """
            SELECT id, name, email, password, role
            FROM users
            WHERE email = %s
            """,
            (email,)
        )

        user = cursor.fetchone()

        if not user:
            return jsonify({
                "status": "error",
                "message": "Invalid email or password."
            }), 401

        stored_password = user["password"]

        password_valid = False

        # Check hashed password
        if stored_password.startswith(
            ("scrypt:", "pbkdf2:", "argon2:")
        ):
            password_valid = check_password_hash(
                stored_password,
                password
            )

        # Check old plain-text password
        else:
            password_valid = (
                stored_password == password
            )

        if not password_valid:
            return jsonify({
                "status": "error",
                "message": "Invalid email or password."
            }), 401

        # Do not send password to frontend
        user.pop("password", None)

        return jsonify({
            "status": "success",
            "message": "Login successful.",
            "user": user
        }), 200

    except Exception as e:

        print("Login error:", str(e))

        return jsonify({
            "status": "error",
            "message": "Unable to process login.",
            "details": str(e)
        }), 500

    finally:

        if cursor:
            cursor.close()

        if connection:
            connection.close()


#//////////////add_employee

@app.route("/add-employee", methods=["POST"])
def add_employee():

    connection = None
    cursor = None

    try:
        data = request.get_json()

        if not data:
            return jsonify({
                "status": "error",
                "message": "No data received."
            }), 400

        name = data.get("name", "").strip()
        email = data.get("email", "").strip()
        password = data.get("password", "").strip()

        # -----------------------------------------
        # Check required fields
        # -----------------------------------------

        if not name or not email or not password:
            return jsonify({
                "status": "error",
                "message": "Name, email and password are required."
            }), 400

        connection = get_db_connection()

        cursor = connection.cursor()

        # -----------------------------------------
        # Check whether email already exists
        # -----------------------------------------

        cursor.execute(
            """
            SELECT id
            FROM users
            WHERE email = %s
            """,
            (email,)
        )

        existing_user = cursor.fetchone()

        if existing_user:
            return jsonify({
                "status": "error",
                "message": "An employee with this email already exists."
            }), 409

        # -----------------------------------------
        # Hash the new employee password
        # -----------------------------------------

        hashed_password = generate_password_hash(password)

        # -----------------------------------------
        # Insert employee
        # -----------------------------------------

        cursor.execute(
            """
            INSERT INTO users
            (name, email, password, role)
            VALUES (%s, %s, %s, %s)
            """,
            (
                name,
                email,
                hashed_password,
                "employee"
            )
        )

        connection.commit()

        # -----------------------------------------
        # Success response
        # -----------------------------------------

        return jsonify({
            "status": "success",
            "message": "Employee added successfully.",
            "employee": {
                "name": name,
                "email": email,
                "role": "employee"
            }
        }), 201

    except Exception as e:

        if connection:
            connection.rollback()

        print("Add employee error:", str(e))

        return jsonify({
            "status": "error",
            "message": "Unable to add employee.",
            "details": str(e)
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