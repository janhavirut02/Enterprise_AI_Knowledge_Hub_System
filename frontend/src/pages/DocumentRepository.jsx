import { useEffect, useState } from "react";

function DocumentRepository() {
  const [documents, setDocuments] = useState([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("http://127.0.0.1:5000/documents")
      .then((res) => res.json())
      .then((data) => {
        if (data.status === "success") {
          setDocuments(data.documents);
        } else {
          setError(data.message || "Unable to load documents");
        }
        setLoading(false);
      })
      .catch(() => {
        setError("Backend connection failed");
        setLoading(false);
      });
  }, []);

  const filtered = documents.filter((doc) =>
    `${doc.title} ${doc.file_name} ${doc.file_type}`
      .toLowerCase()
      .includes(searchTerm.toLowerCase())
  );

  if (loading) return <p>Loading documents...</p>;
  if (error) return <p>{error}</p>;

  return (
    <div style={{ padding: "30px" }}>
      <h1>Document Repository</h1>

      <input
        type="text"
        placeholder="Search documents..."
        value={searchTerm}
        onChange={(e) => setSearchTerm(e.target.value)}
        style={{ padding: "10px", width: "300px" }}
      />

      {documents.length === 0 ? (
        <p>No documents found.</p>
      ) : filtered.length === 0 ? (
        <p>No matching documents found.</p>
      ) : (
        filtered.map((doc) => (
          <div
            key={doc.id}
            style={{
              border: "1px solid #ccc",
              padding: "15px",
              marginTop: "15px",
              width: "500px",
            }}
          >
            <h2>{doc.title}</h2>
            <p><b>File:</b> {doc.file_name}</p>
            <p><b>Type:</b> {doc.file_type}</p>
            <p><b>Uploaded:</b> {doc.upload_date}</p>

            <a
              href={`http://127.0.0.1:5000/download/${encodeURIComponent(doc.file_name)}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <button>Download</button>
            </a>
          </div>
        ))
      )}
    </div>
  );
}

export default DocumentRepository;