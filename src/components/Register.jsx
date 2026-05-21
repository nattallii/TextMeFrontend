import { useState } from "react";
import api from "../utils/axios";

export default function Register({ onSuccess, onSwitchToLogin, theme = {} }) {
  const [form, setForm] = useState({ username: "", email: "", phone: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState("");

  const t = {
    text:        theme.text        || "#F3F4F4",
    textMuted:   theme.textMuted   || "rgba(243,244,244,0.45)",
    accent:      theme.accent      || "#5F9598",
    accentHover: theme.accentHover || "#7ab5b8",
    inputBorder: theme.inputBorder || "rgba(95,149,152,0.3)",
    inputFocus:  theme.inputFocus  || "#5F9598",
    labelBg:     theme.labelBg     || "#0b2a38",
    tabActive:   theme.tabActive   || "#1D546D",
  };

  const handleChange = (e) => {
    setForm((p) => ({ ...p, [e.target.name]: e.target.value }));
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const { data } = await api.post("/api/v1/auth/register", form);
      if (data.access_token) {
        localStorage.setItem("access_token", data.access_token);
      }
      await api.post("/api/v1/auth/email/request-verification");
      onSuccess?.(data);
    } catch (err) {
      setError(
        err.response?.data?.detail ||
        err.response?.data?.message ||
        "Registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const fields = [
    { name: "username", label: "Username", type: "text",     placeholder: "john_doe" },
    { name: "email",    label: "Email",    type: "email",    placeholder: "you@example.com" },
    { name: "phone",    label: "Phone",    type: "tel",      placeholder: "+380" },
    { name: "password", label: "Password", type: "password", placeholder: "••••••••" },
  ];

  return (
    <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
      {fields.map(({ name, label, type, placeholder }) => (
        <div key={name} style={{ position: "relative" }}>
          <label style={{
            position: "absolute", top: "-9px", left: "12px",
            fontSize: "11px", fontWeight: 600, letterSpacing: "0.04em",
            color: focused === name ? t.inputFocus : t.textMuted,
            background: t.labelBg, padding: "0 4px",
            transition: "color 0.2s ease",
            zIndex: 1,
          }}>
            {label.toUpperCase()}
          </label>
          <input
            type={type}
            name={name}
            value={form[name]}
            onChange={handleChange}
            onFocus={() => setFocused(name)}
            onBlur={() => setFocused("")}
            placeholder={placeholder}
            required
            style={{
              width: "100%", boxSizing: "border-box",
              background: "transparent",
              border: `1px solid ${focused === name ? t.inputFocus : t.inputBorder}`,
              borderRadius: "12px",
              padding: "13px 16px",
              color: t.text, fontSize: "14px",
              outline: "none",
              transition: "border-color 0.2s ease",
              fontFamily: "inherit",
            }}
          />
        </div>
      ))}

      {error && (
        <p style={{
          color: "#e57373", fontSize: "12px", textAlign: "center",
          background: "rgba(229,115,115,0.08)",
          border: "1px solid rgba(229,115,115,0.2)",
          borderRadius: "10px", padding: "9px 12px", margin: 0,
        }}>
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        style={{
          width: "100%", padding: "13px",
          background: loading ? "rgba(95,149,152,0.5)" : t.tabActive,
          border: "none", borderRadius: "12px",
          color: "#F3F4F4", fontSize: "14px", fontWeight: 600,
          letterSpacing: "0.03em",
          cursor: loading ? "not-allowed" : "pointer",
          transition: "all 0.2s ease",
          marginTop: "4px",
          fontFamily: "inherit",
        }}
        onMouseEnter={e => { if (!loading) e.currentTarget.style.opacity = "0.85"; }}
        onMouseLeave={e => { e.currentTarget.style.opacity = "1"; }}
      >
        {loading ? (
          <span style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}>
            <svg style={{ animation: "spin 1s linear infinite" }} width="14" height="14" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeOpacity="0.3"/>
              <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/>
            </svg>
            Creating account…
          </span>
        ) : "Create Account"}
      </button>

      <p style={{ textAlign: "center", color: t.textMuted, fontSize: "12px", margin: 0 }}>
        Have an account?{" "}
        <button
          type="button"
          onClick={onSwitchToLogin}
          style={{
            background: "none", border: "none",
            color: t.accent, fontSize: "12px", fontWeight: 600,
            cursor: "pointer", padding: 0, fontFamily: "inherit",
            transition: "color 0.2s ease",
          }}
          onMouseEnter={e => e.currentTarget.style.color = t.accentHover}
          onMouseLeave={e => e.currentTarget.style.color = t.accent}
        >
          Sign in
        </button>
      </p>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </form>
  );
}