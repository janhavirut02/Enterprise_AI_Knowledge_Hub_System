import { useEffect, useState } from "react";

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
    <div style={{ padding: "30px", maxWidth: "850px" }}>
      <h1>AI Document Summary</h1>

      <p>
        Select a company document to generate an AI-powered summary.
      </p>

      <select
        value={selectedDocument}
        onChange={(e) => setSelectedDocument(e.target.value)}
        style={{
          padding: "10px",
          width: "400px",
          maxWidth: "100%",
          marginBottom: "15px"
        }}
      >
        <option value="">Select a document</option>

        {documents.map((document) => (
          <option key={document.id} value={document.id}>
            {document.title}
          </option>
        ))}
      </select>

      <div>
        <button
          onClick={generateSummary}
          disabled={loading}
          style={{ padding: "10px 20px", marginRight: "10px" }}
        >
          {loading ? "Generating..." : "Generate Summary"}
        </button>

        <button
          onClick={clearSummary}
          disabled={loading}
          style={{ padding: "10px 20px" }}
        >
          Clear
        </button>
      </div>

      {loading && (
        <p style={{ marginTop: "20px" }}>
          AI is analyzing the selected document...
        </p>
      )}

      {error && (
        <p style={{ marginTop: "20px" }}>
          <strong>{error}</strong>
        </p>
      )}

      {summary && !loading && (
        <div
          style={{
            border: "1px solid #ccc",
            borderRadius: "8px",
            padding: "20px",
            marginTop: "25px",
            background: "#f8f8f8"
          }}
        >
          <h2>AI Generated Summary</h2>

          <p style={{ whiteSpace: "pre-wrap", lineHeight: "1.6" }}>
            {summary}
          </p>
        </div>
      )}
    </div>
  );
}

export default DocumentSummary;