import { useState } from "react";
import { useAuth } from "./AuthContext";

function AuthPage() {
  const { login, register } = useAuth();

  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    try {
      setLoading(true);
      setError("");

      if (mode === "register") {
        await register({ email, password });
      }

      await login({ email, password });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="app">
      <section className="book-section">
        <div className="section-heading">
          <h1>Reading List</h1>
        </div>

        <form className="book-form" onSubmit={handleSubmit}>
          <h2>{mode === "login" ? "Welcome Back" : "Create Account"}</h2>

          <p>
            {mode === "login"
              ? "Log in to access your personal library."
              : "Register to start managing your books."}
          </p>

          <input
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />

          <input
            type={showPassword ? "text" : "password"}
            placeholder="Password (minimum 8 characters)"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            minLength={8}
            required
          />

          <button
            type="button"
            onClick={() => setShowPassword((current) => !current)}
          >
            {showPassword ? "Hide Password" : "Show Password"}
          </button>

          {error && <p className="error">{error}</p>}

          <button type="submit" disabled={loading}>
            {loading
              ? "Please wait..."
              : mode === "login"
                ? "Log In"
                : "Register"}
          </button>

          <button
            type="button"
            onClick={() => {
              setMode(mode === "login" ? "register" : "login");
              setError("");
            }}
          >
            {mode === "login"
              ? "Create an account"
              : "Already have an account? Log in"}
          </button>
        </form>
      </section>
    </main>
  );
}

export default AuthPage;
