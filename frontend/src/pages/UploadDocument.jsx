import { useState } from "react";
import "./UploadDocument.css";

function UploadDocument() {
  const [file, setFile] = useState(null);
  const [message, setMessage] = useState("");
  const [uploading, setUploading] = useState(false);

  const savedUser = localStorage.getItem("user");

  const user = savedUser
    ? JSON.parse(savedUser)
    : null;

  const userRole = user?.role;

  // CHECK ADMIN ACCESS
  if (userRole !== "Admin") {
    return (
      <div className="upload-page">
        <div className="access-card">
          <div className="access-icon">🔒</div>

          <h2>Access Restricted</h2>

          <p>
            Only Admin users can upload documents
            to the Knowledge Hub.
          </p>
        </div>
      </div>
    );
  }

  // HANDLE FILE SELECTION
  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];

    setMessage("");

    if (!selectedFile) {
      setFile(null);
      return;
    }

    setFile(selectedFile);
  };

  // HANDLE UPLOAD
  const handleUpload = async (e) => {
    e.preventDefault();

    setMessage("");

    if (!file) {
      setMessage(
        "Please select a document before uploading."
      );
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

        document.getElementById(
          "documentFile"
        ).value = "";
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

  return (
    <div className="upload-page">

      {/* HEADER */}

      <div className="upload-header">

        <div className="upload-badge">
          📤 ADMIN FEATURE
        </div>

        <h1>Upload Document</h1>

        <p>
          Add company documents to the Enterprise
          AI Knowledge Hub.
        </p>

      </div>


      {/* MAIN CARD */}

      <div className="upload-card">

        <div className="upload-card-header">

          <div className="upload-main-icon">
            📄
          </div>

          <div>
            <h2>Document Upload</h2>

            <p>
              Select a document from your computer
              to add it to the company repository.
            </p>
          </div>

        </div>


        {/* FILE SELECT */}

        <div className="file-section">

          <label htmlFor="documentFile">
            Select Document
          </label>

          <div className="file-input-wrapper">

            <input
              id="documentFile"
              type="file"
              accept=".pdf,.doc,.docx,.ppt,.pptx,.txt"
              onChange={handleFileChange}
            />

          </div>

          <small>
            Choose PDF, Word, PowerPoint or text
            document.
          </small>

        </div>


        {/* SELECTED FILE */}

        {file && (
          <div className="selected-file">

            <div className="selected-file-icon">
              📄
            </div>

            <div className="selected-file-info">

              <strong>
                Selected Document
              </strong>

              <p>{file.name}</p>

              <span>
                File size:{" "}
                {(file.size / 1024).toFixed(1)} KB
              </span>

            </div>

          </div>
        )}


        {/* UPLOAD BUTTON */}

        <button
          type="button"
          onClick={handleUpload}
          disabled={uploading}
          className={
            uploading
              ? "upload-button disabled"
              : "upload-button"
          }
        >
          {uploading
            ? "Uploading..."
            : "Upload Document"}
        </button>


        {/* MESSAGE */}

        {message && (
          <div className="upload-message">
            {message}
          </div>
        )}


        {/* SUPPORTED FILES */}

        <div className="supported-files">

          <h3>Supported File Formats</h3>

          <div className="file-tags">

            <span>PDF</span>
            <span>DOC</span>
            <span>DOCX</span>
            <span>PPT</span>
            <span>PPTX</span>
            <span>TXT</span>

          </div>

        </div>

      </div>

    </div>
  );
}

export default UploadDocument;