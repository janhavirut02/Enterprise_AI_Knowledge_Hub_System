import { useState } from "react";

function VoiceSearch() {
  const [searchText, setSearchText] = useState("");
  const [results, setResults] = useState([]);
  const [isListening, setIsListening] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  // ------------------------------------------------
  // Search using backend semantic search
  // ------------------------------------------------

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

  // ------------------------------------------------
  // Start voice recognition
  // ------------------------------------------------

  const startVoiceSearch = () => {
    const SpeechRecognition =
      window.SpeechRecognition ||
      window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setError(
        "Voice search is not supported in this browser."
      );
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

      // Send recognized speech to semantic search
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

  // ------------------------------------------------
  // Manual text search
  // ------------------------------------------------

  const handleSearch = () => {
    if (!searchText.trim()) {
      setError("Please enter something to search.");
      return;
    }

    searchDocuments(searchText);
  };

  // ------------------------------------------------
  // Enter key search
  // ------------------------------------------------

  const handleKeyDown = (event) => {
    if (event.key === "Enter") {
      handleSearch();
    }
  };

  return (
    <div style={{ padding: "30px" }}>

      <h1>Voice Search</h1>

      <p>
        Speak a document name, keyword, or question to
        search the company knowledge repository.
      </p>

      {/* Voice Button */}

      <button
        onClick={startVoiceSearch}
        disabled={isListening || loading}
        style={{
          padding: "10px 20px",
          cursor:
            isListening || loading
              ? "not-allowed"
              : "pointer"
        }}
      >
        🎤{" "}
        {isListening
          ? "Listening..."
          : "Start Voice Search"}
      </button>

      <br />
      <br />

      {/* Search Input */}

      <input
        type="text"
        value={searchText}
        onChange={(e) => setSearchText(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Speak or type a search query"
        style={{
          padding: "10px",
          width: "350px",
          marginRight: "10px"
        }}
      />

      <button
        onClick={handleSearch}
        disabled={loading}
        style={{
          padding: "10px 20px",
          cursor: loading
            ? "not-allowed"
            : "pointer"
        }}
      >
        {loading ? "Searching..." : "Search"}
      </button>

      {/* Messages */}

      {message && (
        <p>
          <strong>{message}</strong>
        </p>
      )}

      {error && (
        <p>
          <strong>{error}</strong>
        </p>
      )}

      {/* Search Results */}

      {results.length > 0 && (
        <div>

          <h2>Search Results</h2>

          {results.map((document) => (
            <div
              key={document.id}
              style={{
                border: "1px solid #ccc",
                padding: "15px",
                marginTop: "10px",
                width: "600px"
              }}
            >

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
                <strong>Relevance Score:</strong>{" "}
                {document.score}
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
                <button
                  style={{
                    padding: "8px 15px",
                    cursor: "pointer"
                  }}
                >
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

export default VoiceSearch;