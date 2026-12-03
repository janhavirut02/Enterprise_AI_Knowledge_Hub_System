import { useState } from "react";
import "./VoiceSearch.css";

function VoiceSearch() {
  const [searchText, setSearchText] = useState("");
  const [results, setResults] = useState([]);
  const [isListening, setIsListening] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const searchDocuments = async (text) => {
    if (!text.trim()) {
      return;
    }

    setLoading(true);
    setError("");
    setResults([]);

    try {
      const response = await fetch(
        `http://127.0.0.1:5000/search?q=${encodeURIComponent(text)}`
      );

      if (!response.ok) {
        throw new Error("Search failed");
      }

      const data = await response.json();

      if (data.status === "success") {
        setResults(data.results || []);

        if ((data.results || []).length === 0) {
          setMessage("No matching documents found.");
        } else {
          setMessage("Relevant documents found.");
        }
      } else {
        setError(data.message || "Unable to search documents.");
      }
    } catch (err) {
      console.error("Voice search error:", err);
      setError("Unable to connect to the backend.");
    } finally {
      setLoading(false);
    }
  };

  const startVoiceSearch = () => {
    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setError("Voice search is not supported in this browser.");
      return;
    }

    const recognition = new SpeechRecognition();

    recognition.lang = "en-US";
    recognition.continuous = false;
    recognition.interimResults = false;

    recognition.onstart = () => {
      setIsListening(true);
      setMessage("Listening... Please speak.");
      setError("");
      setResults([]);
    };

    recognition.onresult = (event) => {
      const text = event.results[0][0].transcript;

      setSearchText(text);
      setMessage("Voice search completed.");

      searchDocuments(text);
    };

    recognition.onerror = (event) => {
      console.error("Speech recognition error:", event.error);

      setMessage("");
      setError(
        "Could not understand your voice. Please try again."
      );

      setIsListening(false);
    };

    recognition.onend = () => {
      setIsListening(false);
    };

    recognition.start();
  };

  const handleSearch = () => {
    if (!searchText.trim()) {
      setError("Please enter something to search.");
      return;
    }

    searchDocuments(searchText);
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter") {
      handleSearch();
    }
  };

  return (
    <div className="voice-page">

      <div className="voice-header">
        <div>
          <h1>Voice Search</h1>
          <p>
            Speak a document name, keyword, or question to
            search the company knowledge repository.
          </p>
        </div>

        <div className="voice-badge">
          🎤 Voice Enabled
        </div>
      </div>

      <div className="voice-container">

        <div className="voice-search-panel">

          <div className="voice-icon">
            🎤
          </div>

          <h2>Search Using Your Voice</h2>

          <p>
            Click the button and speak your search query.
            You can also type your query manually.
          </p>

          <button
            className={`voice-button ${
              isListening ? "listening" : ""
            }`}
            onClick={startVoiceSearch}
            disabled={isListening || loading}
          >
            🎤{" "}
            {isListening
              ? "Listening..."
              : "Start Voice Search"}
          </button>

          <div className="voice-divider">
            <span>OR</span>
          </div>

          <div className="manual-search">

            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Speak or type a search query"
            />

            <button
              className="manual-search-button"
              onClick={handleSearch}
              disabled={loading}
            >
              {loading ? "Searching..." : "Search"}
            </button>

          </div>

        </div>

        {message && (
          <div className="voice-message">
            <strong>✓ {message}</strong>
          </div>
        )}

        {error && (
          <div className="voice-error">
            <strong>⚠ {error}</strong>
          </div>
        )}

        {results.length > 0 && (
          <div className="voice-results">

            <div className="voice-results-heading">
              <h2>Search Results</h2>
              <p>
                {results.length} relevant document
                {results.length !== 1 ? "s" : ""} found
              </p>
            </div>

            <div className="voice-results-grid">

              {results.map((document) => (
                <div
                  className="voice-document-card"
                  key={document.id}
                >

                  <div className="voice-card-top">

                    <div className="voice-document-icon">
                      📄
                    </div>

                    <div className="voice-score">
                      {document.score}
                      <span>Relevance</span>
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
                    <button className="voice-download-button">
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

export default VoiceSearch;