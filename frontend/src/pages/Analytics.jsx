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
          throw new Error(
            "Failed to load analytics"
          );
        }

        return response.json();

      })

      .then((data) => {

        if (data.status === "success") {

          setAnalytics(data);

        } else {

          setError(
            data.message ||
            "Unable to load analytics."
          );

        }

        setLoading(false);

      })

      .catch((err) => {

        console.error(
          "Analytics error:",
          err
        );

        setError(
          "Unable to connect to the backend."
        );

        setLoading(false);

      });

  }, []);


  // Loading

  if (loading) {

    return (

      <div className="analytics-page">

        <div className="analytics-header">

          <h1>
            Dashboard & Analytics
          </h1>

          <p>
            Loading analytics...
          </p>

        </div>

      </div>

    );
  }


  // Error

  if (error) {

    return (

      <div className="analytics-page">

        <div className="analytics-header">

          <h1>
            Dashboard & Analytics
          </h1>

          <div className="analytics-error">

            <strong>
              {error}
            </strong>

          </div>

        </div>

      </div>

    );
  }


  return (

    <div className="analytics-page">

      {/* Header */}

      <div className="analytics-header">

        <h1>
          Dashboard & Analytics
        </h1>

        <p>
          Overview of the Enterprise AI
          Knowledge Hub.
        </p>

      </div>


      {/* Statistics */}

      <div className="analytics-stats">


        {/* Total Documents */}

        <div className="analytics-card">

          <h2>
            {analytics.total_documents}
          </h2>

          <p>
            Total Documents
          </p>

        </div>


        {/* Total Users */}

        <div className="analytics-card">

          <h2>
            {analytics.total_users}
          </h2>

          <p>
            Total Users
          </p>

        </div>


        {/* PDF Documents */}

        <div className="analytics-card">

          <h2>
            {analytics.pdf_documents}
          </h2>

          <p>
            PDF Documents
          </p>

        </div>


      </div>


      {/* Recent Documents */}

      <div className="recent-documents">

        <h2>
          Recent Documents
        </h2>


        {analytics.recent_documents.length === 0 ? (

          <p>
            No documents uploaded yet.
          </p>

        ) : (

          <div className="document-list">

            {analytics.recent_documents.map(
              (document) => (

                <div
                  key={document.id}
                  className="analytics-document"
                >

                  <h3>
                    {document.title}
                  </h3>

                  <p>
                    <strong>
                      File:
                    </strong>{" "}
                    {document.file_name}
                  </p>

                  <p>
                    <strong>
                      Type:
                    </strong>{" "}
                    {document.file_type}
                  </p>

                  <p>
                    <strong>
                      Uploaded:
                    </strong>{" "}
                    {document.upload_date}
                  </p>

                </div>

              )
            )}

          </div>

        )}

      </div>

    </div>

  );
}

export default Analytics;