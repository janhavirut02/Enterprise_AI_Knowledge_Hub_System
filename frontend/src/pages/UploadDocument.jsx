import { useState } from "react";

function UploadDocument() {
  const [file, setFile] = useState(null);
  const [message, setMessage] = useState("");
  const [uploading, setUploading] = useState(false);

  // Get logged-in user
  const savedUser = localStorage.getItem("user");

  const user = savedUser
    ? JSON.parse(savedUser)
    : null;

  const userRole = user?.role;

  // --------------------------------
  // CHECK ADMIN ACCESS
  // --------------------------------

  if (userRole !== "Admin") {
    return (
      <div
        style={{
          minHeight: "80vh",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          padding: "30px",
        }}
      >
        <div
          style={{
            width: "500px",
            padding: "40px",
            textAlign: "center",
            background: "#ffffff",
            border: "1px solid #ddd",
            borderRadius: "12px",
            boxShadow: "0 4px 15px rgba(0,0,0,0.08)",
          }}
        >
          <div
            style={{
              fontSize: "45px",
              marginBottom: "15px",
            }}
          >
            🔒
          </div>

          <h2 style={{ marginBottom: "10px" }}>
            Access Restricted
          </h2>

          <p style={{ color: "#666" }}>
            Only Admin users can upload documents
            to the Knowledge Hub.
          </p>
        </div>
      </div>
    );
  }

  // --------------------------------
  // HANDLE FILE SELECTION
  // --------------------------------

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];

    setMessage("");

    if (!selectedFile) {
      setFile(null);
      return;
    }

    setFile(selectedFile);
  };

  // --------------------------------
  // HANDLE UPLOAD
  // --------------------------------

  const handleUpload = async (e) => {
    e.preventDefault();

    setMessage("");

    if (!file) {
      setMessage("Please select a document before uploading.");
      return;
    }

    setUploading(true);

    const formData = new FormData();

    formData.append("file", file);
    formData.append("role", userRole);

    try {
      const response = await fetch(
        "http://127.0.0.1:5000/upload",
        {
          method: "POST",
          body: formData,
        }
      );

      const data = await response.json();

      if (response.ok) {
        setMessage(
          data.message ||
            "Document uploaded successfully."
        );

        setFile(null);

        // Clear file input
        document.getElementById("documentFile").value = "";
      } else {
        setMessage(
          data.message ||
            "Document upload failed."
        );
      }
    } catch (error) {
      console.error("Upload error:", error);

      setMessage(
        "Unable to connect to the backend server."
      );
    } finally {
      setUploading(false);
    }
  };

  // --------------------------------
  // PAGE
  // --------------------------------

  return (
    <div
      style={{
        minHeight: "80vh",
        padding: "40px",
        background: "#f7f8fa",
      }}
    >
      {/* PAGE HEADER */}

      <div
        style={{
          maxWidth: "900px",
          margin: "0 auto 30px",
        }}
      >
        <h1
          style={{
            marginBottom: "8px",
            color: "#222",
          }}
        >
          Upload Document
        </h1>

        <p
          style={{
            color: "#666",
            margin: 0,
          }}
        >
          Add company documents to the Enterprise
          AI Knowledge Hub.
        </p>
      </div>

      {/* UPLOAD CARD */}

      <div
        style={{
          maxWidth: "900px",
          margin: "0 auto",
          background: "#ffffff",
          border: "1px solid #ddd",
          borderRadius: "12px",
          padding: "35px",
          boxShadow:
            "0 4px 15px rgba(0,0,0,0.06)",
        }}
      >
        <h2
          style={{
            marginTop: 0,
            marginBottom: "8px",
          }}
        >
          Document Upload
        </h2>

        <p
          style={{
            color: "#666",
            marginBottom: "25px",
          }}
        >
          Select a document from your computer
          to add it to the company repository.
        </p>

        {/* FILE INPUT */}

        <label
          htmlFor="documentFile"
          style={{
            display: "block",
            marginBottom: "8px",
            fontWeight: "600",
          }}
        >
          Select Document
        </label>

        <input
          id="documentFile"
          type="file"
          accept=".pdf,.doc,.docx,.ppt,.pptx,.txt"
          onChange={handleFileChange}
          style={{
            width: "100%",
            padding: "12px",
            border: "1px solid #ccc",
            borderRadius: "6px",
            boxSizing: "border-box",
            background: "#fafafa",
          }}
        />

        {/* SELECTED FILE */}

        {file && (
          <div
            style={{
              marginTop: "20px",
              padding: "15px",
              background: "#f5f7fa",
              border: "1px solid #ddd",
              borderRadius: "8px",
            }}
          >
            <strong>
              Selected Document
            </strong>

            <p
              style={{
                margin: "8px 0 0",
                color: "#555",
              }}
            >
              {file.name}
            </p>

            <small
              style={{
                color: "#777",
              }}
            >
              File size:{" "}
              {(file.size / 1024).toFixed(1)} KB
            </small>
          </div>
        )}

        {/* UPLOAD BUTTON */}

        <button
          type="button"
          onClick={handleUpload}
          disabled={uploading}
          style={{
            marginTop: "25px",
            padding: "12px 24px",
            border: "none",
            borderRadius: "6px",
            background: uploading
              ? "#999"
              : "#222",
            color: "#fff",
            fontSize: "15px",
            fontWeight: "600",
            cursor: uploading
              ? "not-allowed"
              : "pointer",
          }}
        >
          {uploading
            ? "Uploading..."
            : "Upload Document"}
        </button>

        {/* MESSAGE */}

        {message && (
          <div
            style={{
              marginTop: "20px",
              padding: "12px 15px",
              borderRadius: "6px",
              background: "#f5f5f5",
              border: "1px solid #ddd",
            }}
          >
            {message}
          </div>
        )}

        {/* SUPPORTED FILES */}

        <div
          style={{
            marginTop: "30px",
            paddingTop: "20px",
            borderTop: "1px solid #eee",
          }}
        >
          <strong>
            Supported file formats
          </strong>

          <p
            style={{
              color: "#666",
              marginBottom: 0,
            }}
          >
            PDF, DOC, DOCX, PPT, PPTX and TXT
          </p>
        </div>
      </div>
    </div>
  );
}

export default UploadDocument;