
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./style/adminLogin.css";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const navigate = useNavigate();

  const handleSubmit = (e) => {
    e.preventDefault();

    if (!email || !password) {
      alert("Please enter email and password");
      return;
    }

    // Admin authentication will be connected to backend next.
    alert("Admin login UI is ready");
  };

  return (
    <div className="admin-login-page">
      <div className="admin-login-card">

        <div className="admin-login-logo">
          <h2>WEEKEND WHEELS</h2>
          <span>ADMIN PANEL</span>
        </div>

        <div className="admin-login-heading">
          <div className="admin-login-icon">⚙</div>
          <h1>Welcome Back</h1>
          <p>Sign in to manage your rental platform.</p>
        </div>

        <form onSubmit={handleSubmit}>

          <div className="admin-form-group">
            <label>Admin Email</label>
            <input
              type="email"
              placeholder="Enter admin email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div className="admin-form-group">
            <label>Password</label>

            <div className="admin-password-field">
              <input
                type={showPassword ? "text" : "password"}
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />

              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? "HIDE" : "SHOW"}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="admin-login-submit"
          >
            SIGN IN TO DASHBOARD
          </button>

        </form>

        <div className="admin-login-footer">
          <span>🔒</span>
          Secure Administrator Access
        </div>

        <button
          className="admin-back-home"
          onClick={() => navigate("/home")}
        >
          ← Back to Website
        </button>

      </div>
    </div>
  );
}
