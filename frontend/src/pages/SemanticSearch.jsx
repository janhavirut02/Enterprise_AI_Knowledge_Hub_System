import { useState } from "react";
import "./SemanticSearch.css";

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
    <div className="semantic-page">

      <div className="semantic-header">
        <div>
          <h1>Semantic Search</h1>
          <p>
            Search the company knowledge repository using keywords or
            natural language.
          </p>
        </div>

        <div className="semantic-badge">
          🔎 Intelligent Search
        </div>
      </div>

      <div className="semantic-container">

        <div className="search-panel">

          <label>Search Knowledge Repository</label>

          <div className="search-row">

            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Example: employee leave policy"
            />

            <button
              className="semantic-search-button"
              onClick={searchDocuments}
              disabled={loading}
            >
              {loading ? "Searching..." : "Search"}
            </button>

            <button
              className="semantic-clear-button"
              onClick={clearSearch}
              disabled={loading}
            >
              Clear
            </button>

          </div>

          <p className="search-hint">
            Press Enter to search
          </p>

        </div>

        {loading && (
          <div className="semantic-loading">
            <span>🔎</span>
            <div>
              <strong>Searching the knowledge repository...</strong>
              <p>Finding relevant documents for your query.</p>
            </div>
          </div>
        )}

        {error && (
          <div className="semantic-error">
            <strong>⚠ {error}</strong>
          </div>
        )}

        {!loading && query.trim() && !error && results.length === 0 && (
          <div className="no-results">
            <div>🔍</div>
            <h3>No relevant documents found</h3>
            <p>Try using different keywords or a broader question.</p>
          </div>
        )}

        {results.length > 0 && (
          <div className="results-section">

            <div className="results-heading">
              <div>
                <h2>Relevant Documents</h2>
                <p>
                  {results.length} document
                  {results.length !== 1 ? "s" : ""} found
                </p>
              </div>
            </div>

            <div className="results-grid">

              {results.map((document) => (
                <div
                  className="semantic-document-card"
                  key={document.id}
                >

                  <div className="document-top">

                    <div className="semantic-document-icon">
                      📄
                    </div>

                    <div className="relevance-score">
                      {document.score}%
                      <span>Relevant</span>
                    </div>

                  </div>

                  <h3>{document.title}</h3>

                  <p>
                    <strong>File:</strong>{" "}
                    {document.file_name}
                  </p>

                  <p>
                    <strong>Type:</strong>{" "}
                    {document.file_type}
                  </p>

                  <p>
                    <strong>Uploaded:</strong>{" "}
                    {document.upload_date}
                  </p>

                  <a
                    href={`http://127.0.0.1:5000/download/${encodeURIComponent(
                      document.file_name
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <button className="semantic-download-button">
                      Download
                    </button>
                  </a>

                </div>
              ))}

            </div>

          </div>
        )}

      </div>
    </div>
  );
}

export default SemanticSearch;