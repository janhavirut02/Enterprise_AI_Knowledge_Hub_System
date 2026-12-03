import { useEffect, useState } from "react";
import "./DocumentSummary.css";

function DocumentSummary() {
  const [documents, setDocuments] = useState([]);
  const [selectedDocument, setSelectedDocument] = useState("");
  const [summary, setSummary] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("http://127.0.0.1:5000/documents")
      .then((res) => res.json())
      .then((data) => {
        if (data.status === "success") {
          setDocuments(data.documents);
        } else {
          setError(data.message || "Unable to load documents.");
        }
      })
      .catch((err) => {
        console.error("Document error:", err);
        setError("Backend connection failed.");
      });
  }, []);

  const generateSummary = async () => {
    if (!selectedDocument) {
      setError("Please select a document.");
      return;
    }

    setError("");
    setSummary("");
    setLoading(true);

    try {
      const response = await fetch(
        `http://127.0.0.1:5000/summary/${selectedDocument}`
      );

      const data = await response.json();

      if (data.status === "success") {
        setSummary(data.summary);
      } else {
        setError(data.message || "Unable to generate summary.");
      }
    } catch (err) {
      console.error("Summary error:", err);
      setError("Unable to connect to the backend.");
    } finally {
      setLoading(false);
    }
  };

  const clearSummary = () => {
    setSelectedDocument("");
    setSummary("");
    setError("");
  };

  return (
    <div className="summary-page">

      <div className="summary-header">
        <div>
          <h1>AI Document Summary</h1>
          <p>
            Select a company document to generate an AI-powered summary.
          </p>
        </div>

        <div className="summary-badge">
          ✨ AI Powered
        </div>
      </div>

      <div className="summary-container">

        <div className="summary-selection">

          <label>Select Document</label>

          <select
            value={selectedDocument}
            onChange={(e) => setSelectedDocument(e.target.value)}
          >
            <option value="">Select a document</option>

            {documents.map((document) => (
              <option key={document.id} value={document.id}>
                {document.title}
              </option>
            ))}
          </select>

          <div className="summary-buttons">

            <button
              className="generate-button"
              onClick={generateSummary}
              disabled={loading}
            >
              {loading ? "Generating..." : "Generate Summary"}
            </button>

            <button
              className="clear-summary-button"
              onClick={clearSummary}
              disabled={loading}
            >
              Clear
            </button>

          </div>

        </div>

        {loading && (
          <div className="summary-loading">
            <div className="loading-symbol">⏳</div>

            <div>
              <strong>AI is analyzing the selected document...</strong>
              <p>Please wait while the summary is generated.</p>
            </div>
          </div>
        )}

        {error && (
          <div className="summary-error">
            <strong>⚠ {error}</strong>
          </div>
        )}

        {summary && !loading && (
          <div className="summary-result">

            <div className="summary-result-header">
              <div className="summary-icon">📄</div>

              <div>
                <h2>AI Generated Summary</h2>
                <span>Document analysis result</span>
              </div>
            </div>

            <p className="summary-text">
              {summary}
            </p>

          </div>
        )}

      </div>

    </div>
  );
}

export default DocumentSummary;