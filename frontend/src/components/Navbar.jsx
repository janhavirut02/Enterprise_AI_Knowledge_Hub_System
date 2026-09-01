import { Link, useNavigate } from "react-router-dom";
import "./Navbar.css";

function Navbar() {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem("isLoggedIn");
    localStorage.removeItem("user");
    localStorage.removeItem("userRole");
    navigate("/login");
  };

  const storedUser = localStorage.getItem("user");
  let user = null;

  try {
    user = storedUser ? JSON.parse(storedUser) : null;
  } catch (error) {
    console.error("User data error:", error);
  }

  const userRole = user?.role?.toLowerCase();

  return (
    <nav className="navbar">
      <div className="navbar-brand">
        Enterprise AI Knowledge Hub
      </div>

      <div className="navbar-links">
        <Link to="/dashboard">Dashboard</Link>
        <Link to="/documents">Documents</Link>
        <Link to="/chat">AI Chat</Link>
        <Link to="/summary">AI Summary</Link>
        <Link to="/semantic-search">Semantic Search</Link>
        <Link to="/voice">Voice Search</Link>
        <Link to="/analytics">Analytics</Link>

        {userRole === "admin" && (
          <Link to="/manage-employees">
            Manage Employees
          </Link>
        )}

        <button onClick={handleLogout} className="logout-button">
          Logout
        </button>
      </div>
    </nav>
  );
}

export default Navbar;