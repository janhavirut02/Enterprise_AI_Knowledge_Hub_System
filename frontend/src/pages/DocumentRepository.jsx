import { useEffect, useState } from "react";
import "./DocumentRepository.css";

function DocumentRepository() {
  const [documents, setDocuments] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Get logged-in user's role
  const userRole = localStorage.getItem("userRole");

  // =========================================
  // GET DOCUMENTS
  // =========================================
  const fetchDocuments = () => {
    fetch("http://127.0.0.1:5000/documents")
      .then((res) => res.json())
      .then((data) => {
        if (data.status === "success") {
          setDocuments(data.documents);
          setError("");
        } else {
          setError(data.message || "Unable to load documents");
        }

        setLoading(false);
      })
      .catch(() => {
        setError("Backend connection failed");
        setLoading(false);
      });
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  // =========================================
  // DELETE DOCUMENT - ADMIN ONLY
  // =========================================
  const handleDelete = async (documentId, documentTitle) => {
    // Extra frontend protection
    if (userRole !== "Admin") {
      alert("Only Admin can delete documents.");
      return;
    }

    const confirmDelete = window.confirm(
      `Are you sure you want to delete "${documentTitle}"?`
    );

    if (!confirmDelete) {
      return;
    }

    try {
      const response = await fetch(
        `http://127.0.0.1:5000/delete-document/${documentId}`,
        {
          method: "DELETE",
          headers: {
            "X-User-Role": userRole,
          },
        }
      );

      const data = await response.json();

      if (data.status === "success") {
        alert("Document deleted successfully.");

        fetchDocuments();
      } else {
        alert(data.message || "Unable to delete document.");
      }
    } catch (error) {
      alert("Backend connection failed.");
    }
  };

  // =========================================
  // SEARCH DOCUMENTS
  // =========================================
  const filtered = documents.filter((doc) =>
    `${doc.title} ${doc.file_name} ${doc.file_type}`
      .toLowerCase()
      .includes(searchTerm.toLowerCase())
  );

  // =========================================
  // LOADING
  // =========================================
  if (loading) {
    return <p>Loading documents...</p>;
  }

  // =========================================
  // ERROR
  // =========================================
  if (error) {
    return <p>{error}</p>;
  }

  // =========================================
  // PAGE
  // =========================================
  return (
    <div className="repository-page">

      {/* Header */}
      <div className="repository-header">

        <div>
          <h1>Document Repository</h1>

          <p>
            Browse, search and download documents stored in the
            Enterprise AI Knowledge Hub.
          </p>
        </div>

        <div className="document-count">
          {documents.length} Documents
        </div>

      </div>

      {/* Search */}
      <div className="repository-search">

        🔍

        <input
          type="text"
          placeholder="Search documents..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />

      </div>

      {/* No Documents */}
      {documents.length === 0 ? (

        <div className="empty-message">

          <h3>No documents found</h3>

          <p>
            Upload documents to see them in the repository.
          </p>

        </div>

      ) : filtered.length === 0 ? (

        <div className="empty-message">

          <h3>No matching documents found</h3>

          <p>
            Try searching with a different keyword.
          </p>

        </div>

      ) : (

        <div className="document-grid">

          {filtered.map((doc) => (

            <div
              className="document-card"
              key={doc.id}
            >

              {/* Document Icon */}
              <div className="document-icon">
                📄
              </div>

              {/* Document Information */}
              <div className="document-info">

                <h2>{doc.title}</h2>

                <p>
                  <strong>File:</strong>{" "}
                  {doc.file_name}
                </p>

                <p>
                  <strong>Type:</strong>{" "}
                  {doc.file_type.toUpperCase()}
                </p>

                <p>
                  <strong>Uploaded:</strong>{" "}
                  {doc.upload_date}
                </p>

              </div>

              {/* Buttons */}
              <div className="document-actions">

                {/* Download */}
                <a
                  href={`http://127.0.0.1:5000/download/${encodeURIComponent(
                    doc.file_name
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <button className="download-button">
                    Download
                  </button>
                </a>

                {/* Delete - Admin Only */}
                {userRole === "Admin" && (
                  <button
                    className="delete-button"
                    onClick={() =>
                      handleDelete(
                        doc.id,
                        doc.title
                      )
                    }
                  >
                    Delete
                  </button>
                )}

              </div>

            </div>

          ))}

        </div>

      )}

    </div>
  );
}

export default DocumentRepository;