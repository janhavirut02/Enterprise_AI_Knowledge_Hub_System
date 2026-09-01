import { Link, Navigate } from "react-router-dom";
import { useEffect, useState } from "react";
import "./Dashboard.css";

function Dashboard() {
  const [stats, setStats] = useState({
    total_documents: 0,
    total_users: 0,
    pdf_documents: 0,
    recent_documents: []
  });

  const isLoggedIn = localStorage.getItem("isLoggedIn");
  if (isLoggedIn !== "true") return <Navigate to="/login" replace />;

  const user = JSON.parse(localStorage.getItem("user") || "null");
  const userName = user?.name || "User";
  const isAdmin = user?.role?.toLowerCase() === "admin";

  useEffect(() => {
    fetch("http://127.0.0.1:5000/analytics")
      .then(res => res.json())
      .then(data => {
        if (data.status === "success") setStats(data);
      })
      .catch(err => console.error("Dashboard error:", err));
  }, []);

  const cards = [
    ...(isAdmin
      ? [{
          title: "Upload Documents",
          text: "Upload company documents to the Knowledge Hub.",
          link: "/upload"
        }]
      : []),
    {
      title: "Document Repository",
      text: "View and search documents stored in the system.",
      link: "/documents"
    },
    {
      title: "AI Chatbot",
      text: "Ask questions and get answers from company documents.",
      link: "/chat"
    },
    {
      title: "AI Document Summary",
      text: "Generate automatic summaries of documents.",
      link: "/summary"
    },
    {
      title: "Semantic Search",
      text: "Find relevant documents using intelligent search.",
      link: "/semantic-search"
    },
    {
      title: "Voice Search",
      text: "Search the Knowledge Hub using voice commands.",
      link: "/voice"
    },
    {
      title: "Analytics",
      text: "View document and system usage information.",
      link: "/analytics"
    }
  ];

  return (
    <div className="dashboard-page">
      <div className="dashboard-header">
        <h1>Enterprise AI Knowledge Hub</h1>
        <h2>Welcome, {userName}!</h2>
        <p>
          Centralized platform for managing, searching and
          understanding organizational documents using AI.
        </p>
      </div>

      <div className="stats-container">
        <div className="stat-card">
          <h2>{stats.total_documents}</h2>
          <p>Total Documents</p>
        </div>

        <div className="stat-card">
          <h2>{stats.total_users}</h2>
          <p>Total Users</p>
        </div>

        <div className="stat-card">
          <h2>{stats.pdf_documents}</h2>
          <p>PDF Documents</p>
        </div>
      </div>

      <h2>Dashboard</h2>

      <div className="dashboard-cards">
        {cards.map((card) => (
          <Link
            key={card.link}
            to={card.link}
            className="dashboard-card"
          >
            <h3>{card.title}</h3>
            <p>{card.text}</p>
          </Link>
        ))}
      </div>

      <div className="recent-documents">
        <h2>Recent Documents</h2>

        {stats.recent_documents.length === 0 ? (
          <p>No documents uploaded yet.</p>
        ) : (
          stats.recent_documents.map((doc) => (
            <div className="recent-document" key={doc.id}>
              <strong>{doc.title}</strong>
              <span>{doc.file_type.toUpperCase()}</span>
              <small>{doc.upload_date}</small>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export default Dashboard;