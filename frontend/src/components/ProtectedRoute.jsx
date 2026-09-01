import { Navigate } from "react-router-dom";

function ProtectedRoute({ children, allowedRoles }) {
  const loggedIn = localStorage.getItem("isLoggedIn");
  const role = localStorage.getItem("userRole")?.toLowerCase();

  if (loggedIn !== "true")
    return <Navigate to="/login" replace />;

  if (
    allowedRoles &&
    !allowedRoles.some(r => r.toLowerCase() === role)
  ) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
}

export default ProtectedRoute;