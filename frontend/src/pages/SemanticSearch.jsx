import { useState } from "react";

function SemanticSearch() {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const searchDocuments = async () => {
    if (!query.trim()) {
      setError("Please enter something to search.");
      setResults([]);
      return;
    }

    setLoading(true);
    setError("");
    setResults([]);

    try {
      const response = await fetch(
        `http://127.0.0.1:5000/search?q=${encodeURIComponent(query)}`
      );

      const data = await response.json();

      if (data.status === "success") {
        setResults(data.results);
      } else {
        setError(data.message || "Unable to search documents.");
      }
    } catch (err) {
      console.error("Search error:", err);
      setError("Unable to connect to the backend.");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") searchDocuments();
  };

  const clearSearch = () => {
    setQuery("");
    setResults([]);
    setError("");
  };

  return (
    <div style={{ padding: "30px", maxWidth: "850px" }}>
      <h1>Semantic Search</h1>

      <p>
        Search the company knowledge repository using keywords or
        natural language.
      </p>

      <div style={{ marginBottom: "20px" }}>
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Example: employee leave policy"
          style={{
            padding: "10px",
            width: "400px",
            maxWidth: "70%",
            marginRight: "10px"
          }}
        />

        <button
          onClick={searchDocuments}
          disabled={loading}
          style={{ padding: "10px 18px", marginRight: "8px" }}
        >
          {loading ? "Searching..." : "Search"}
        </button>

        <button
          onClick={clearSearch}
          disabled={loading}
          style={{ padding: "10px 18px" }}
        >
          Clear
        </button>
      </div>

      {loading && <p>Searching the knowledge repository...</p>}

      {error && (
        <p>
          <strong>{error}</strong>
        </p>
      )}

      {!loading && query.trim() && !error && results.length === 0 && (
        <p>No relevant documents found.</p>
      )}

      {results.length > 0 && (
        <div>
          <h2>Relevant Documents</h2>

          {results.map((document) => (
            <div
              key={document.id}
              style={{
                border: "1px solid #ccc",
                borderRadius: "8px",
                padding: "18px",
                marginBottom: "15px",
                maxWidth: "700px"
              }}
            >
              <h3>{document.title}</h3>

              <p>
                <strong>File:</strong> {document.file_name}
              </p>

              <p>
                <strong>Type:</strong> {document.file_type}
              </p>

              <p>
                <strong>Relevance Score:</strong> {document.score}%
              </p>

              <p>
                <strong>Uploaded:</strong> {document.upload_date}
              </p>

              <a
                href={`http://127.0.0.1:5000/download/${encodeURIComponent(
                  document.file_name
                )}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <button style={{ padding: "8px 15px" }}>
                  Download
                </button>
              </a>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default SemanticSearch;