import { useEffect, useState } from "react";
import "./Analytics.css";

function Analytics() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("http://127.0.0.1:5000/analytics")
      .then((response) => {
        if (!response.ok) {
          throw new Error("Failed to load analytics");
        }

        return response.json();
      })
      .then((data) => {
        if (data.status === "success") {
          setAnalytics(data);
        } else {
          setError(data.message || "Unable to load analytics.");
        }

        setLoading(false);
      })
      .catch((err) => {
        console.error("Analytics error:", err);
        setError("Unable to connect to the backend.");
        setLoading(false);
      });
  }, []);

  if (loading) {
    return (
      <div className="analytics-page">
        <div className="analytics-header">
          <div className="analytics-badge">📊 SYSTEM ANALYTICS</div>

          <h1>Dashboard & Analytics</h1>

          <p>Loading Knowledge Hub analytics...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="analytics-page">
        <div className="analytics-header">
          <div className="analytics-badge">📊 SYSTEM ANALYTICS</div>

          <h1>Dashboard & Analytics</h1>

          <div className="analytics-error">
            <strong>{error}</strong>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="analytics-page">

      {/* Header */}
      <div className="analytics-header">
        <div className="analytics-badge">📊 SYSTEM ANALYTICS</div>

        <h1>Dashboard & Analytics</h1>

        <p>
          Overview of documents, users and activity
          in the Enterprise AI Knowledge Hub.
        </p>
      </div>

      {/* Statistics */}
      <div className="analytics-stats">

        <div className="analytics-card">
          <div className="analytics-icon">📄</div>

          <div>
            <h2>{analytics.total_documents}</h2>
            <p>Total Documents</p>
          </div>
        </div>

        <div className="analytics-card">
          <div className="analytics-icon">👥</div>

          <div>
            <h2>{analytics.total_users}</h2>
            <p>Total Users</p>
          </div>
        </div>

        <div className="analytics-card">
          <div className="analytics-icon">📑</div>

          <div>
            <h2>{analytics.pdf_documents}</h2>
            <p>PDF Documents</p>
          </div>
        </div>

      </div>

      {/* Recent Documents */}
      <div className="recent-documents">

        <div className="section-heading">
          <div>
            <h2>Recent Documents</h2>

            <p>
              Recently uploaded files in the Knowledge Hub
            </p>
          </div>

          <span className="document-count">
            {analytics.recent_documents.length} Recent
          </span>
        </div>

        {analytics.recent_documents.length === 0 ? (

          <div className="analytics-empty">
            <div className="empty-icon">📂</div>

            <h3>No documents uploaded yet</h3>

            <p>
              Uploaded documents will appear here.
            </p>
          </div>

        ) : (

          <div className="document-list">

            {analytics.recent_documents.map((document) => (

              <div
                key={document.id}
                className="analytics-document"
              >

                <div className="document-top">

                  <div className="document-icon">
                    📄
                  </div>

                  <div className="document-title">
                    <h3>{document.title}</h3>

                    <span>
                      {document.file_type}
                    </span>
                  </div>

                </div>

                <div className="document-details">

                  <p>
                    <strong>File</strong>
                    <span>{document.file_name}</span>
                  </p>

                  <p>
                    <strong>Uploaded</strong>
                    <span>{document.upload_date}</span>
                  </p>

                </div>

              </div>

            ))}

          </div>

        )}

      </div>

    </div>
  );
}

export default Analytics;