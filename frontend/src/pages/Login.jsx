import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Login.css";

function Login() {
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();

    setMessage("");
    setLoading(true);

    try {
      const response = await fetch(
        "http://127.0.0.1:5000/login",
        {
          method: "POST",

          headers: {
            "Content-Type": "application/json",
          },

          body: JSON.stringify({
            email: email,
            password: password,
          }),
        }
      );

      const data = await response.json();

      if (
        response.ok &&
        data.status === "success"
      ) {
        setMessage("Login successful!");

        // Save login status
        localStorage.setItem(
          "isLoggedIn",
          "true"
        );

        // Save complete user information
        localStorage.setItem(
          "user",
          JSON.stringify(data.user)
        );

        // Save user role
        if (data.user && data.user.role) {
          localStorage.setItem(
            "userRole",
            data.user.role
          );
        }

        // Go to Dashboard
        setTimeout(() => {
          navigate("/dashboard");
        }, 500);
      } else {
        setMessage(
          data.message ||
          "Invalid email or password."
        );
      }

    } catch (error) {
      console.error(
        "Login error:",
        error
      );

      setMessage(
        "Unable to connect to the server."
      );

    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">

      <div className="login-box">

        <h1>
          Enterprise AI Knowledge Hub
        </h1>

        <h2>
          Login
        </h2>

        <p className="login-subtitle">
          Sign in to access the Knowledge Hub
        </p>

        <form onSubmit={handleLogin}>

          <label>
            Email
          </label>

          <input
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) =>
              setEmail(e.target.value)
            }
            required
          />

          <label>
            Password
          </label>

          <input
            type="password"
            placeholder="Enter your password"
            value={password}
            onChange={(e) =>
              setPassword(e.target.value)
            }
            required
          />

          <button
            type="submit"
            disabled={loading}
          >
            {loading
              ? "Logging in..."
              : "Login"}
          </button>

        </form>

        {message && (
          <p className="login-message">
            {message}
          </p>
        )}

      </div>

    </div>
  );
}

export default Login;