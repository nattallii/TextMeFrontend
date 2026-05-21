import { useState, useEffect } from "react";
import Login from "../components/Login";
import Register from "../components/Register";

// ── Theme context helper ──────────────────────────────────────────────────────
function useTheme() {
  const [dark, setDark] = useState(() => {
    const saved = localStorage.getItem("tm_theme");
    return saved ? saved === "dark" : true;
  });
  useEffect(() => {
    localStorage.setItem("tm_theme", dark ? "dark" : "light");
  }, [dark]);
  return [dark, () => setDark((d) => !d)];
}

// ── Icons ─────────────────────────────────────────────────────────────────────
function SunIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="5"/>
      <line x1="12" y1="1" x2="12" y2="3"/>
      <line x1="12" y1="21" x2="12" y2="23"/>
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
      <line x1="1" y1="12" x2="3" y2="12"/>
      <line x1="21" y1="12" x2="23" y2="12"/>
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
    </svg>
  );
}

function LogoMark({ dark }) {
  const accent = dark ? "#5F9598" : "#1D546D";
  const bg     = dark ? "#1D546D" : "#5F9598";
  return (
    <svg width="48" height="48" viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="48" height="48" rx="14" fill={bg} />
      {/* speech bubble */}
      <path
        d="M10 14C10 12.343 11.343 11 13 11H35C36.657 11 38 12.343 38 14V28C38 29.657 36.657 31 35 31H27L20 37V31H13C11.343 31 10 29.657 10 28V14Z"
        fill="white"
        fillOpacity="0.92"
      />
      {/* dots */}
      <circle cx="18" cy="21" r="2.2" fill={accent} />
      <circle cx="24" cy="21" r="2.2" fill={accent} />
      <circle cx="30" cy="21" r="2.2" fill={accent} />
    </svg>
  );
}

// ── Auth page ─────────────────────────────────────────────────────────────────
export default function AuthPage({ onAuthenticated, onVerify }) {
  const [dark, toggleTheme] = useTheme();
  const [mode, setMode] = useState("login");

  const t = {
    bg:          dark ? "#061E29" : "#F3F4F4",
    card:        dark ? "#0b2a38" : "#ffffff",
    border:      dark ? "rgba(95,149,152,0.18)" : "rgba(29,84,109,0.14)",
    text:        dark ? "#F3F4F4" : "#061E29",
    textMuted:   dark ? "rgba(243,244,244,0.45)" : "rgba(6,30,41,0.45)",
    accent:      dark ? "#5F9598" : "#1D546D",
    accentHover: dark ? "#7ab5b8" : "#245f7a",
    tabActive:   dark ? "#1D546D" : "#5F9598",
    tabText:     dark ? "#F3F4F4" : "#F3F4F4",
    inputBorder: dark ? "rgba(95,149,152,0.3)" : "rgba(29,84,109,0.25)",
    inputFocus:  dark ? "#5F9598" : "#1D546D",
    labelBg:     dark ? "#0b2a38" : "#ffffff",
    shadow:      dark ? "0 32px 80px rgba(6,30,41,0.6)" : "0 32px 80px rgba(29,84,109,0.12)",
    toggleBg:    dark ? "rgba(95,149,152,0.12)" : "rgba(29,84,109,0.08)",
    toggleBorder:dark ? "rgba(95,149,152,0.25)" : "rgba(29,84,109,0.2)",
  };

  return (
    <div style={{
      minHeight: "100vh",
      background: t.bg,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      padding: "24px",
      fontFamily: "'DM Sans', 'Helvetica Neue', sans-serif",
      transition: "background 0.35s ease",
      position: "relative",
      overflow: "hidden",
    }}>
      {/* Ambient blobs */}
      <div style={{
        position: "fixed", top: "-20%", right: "-10%",
        width: "500px", height: "500px", borderRadius: "50%",
        background: dark
          ? "radial-gradient(circle, rgba(95,149,152,0.07) 0%, transparent 70%)"
          : "radial-gradient(circle, rgba(29,84,109,0.06) 0%, transparent 70%)",
        pointerEvents: "none",
      }} />
      <div style={{
        position: "fixed", bottom: "-15%", left: "-8%",
        width: "400px", height: "400px", borderRadius: "50%",
        background: dark
          ? "radial-gradient(circle, rgba(29,84,109,0.1) 0%, transparent 70%)"
          : "radial-gradient(circle, rgba(95,149,152,0.08) 0%, transparent 70%)",
        pointerEvents: "none",
      }} />

      {/* Theme toggle — top right */}
      <button
        onClick={toggleTheme}
        title={dark ? "Switch to light" : "Switch to dark"}
        style={{
          position: "fixed", top: "20px", right: "20px",
          width: "40px", height: "40px", borderRadius: "50%",
          background: t.toggleBg,
          border: `1px solid ${t.toggleBorder}`,
          color: t.accent,
          cursor: "pointer",
          display: "flex", alignItems: "center", justifyContent: "center",
          transition: "all 0.25s ease",
          zIndex: 100,
        }}
        onMouseEnter={e => e.currentTarget.style.transform = "scale(1.1)"}
        onMouseLeave={e => e.currentTarget.style.transform = "scale(1)"}
      >
        {dark ? <SunIcon /> : <MoonIcon />}
      </button>

      {/* Card */}
      <div style={{
        width: "100%", maxWidth: "380px",
        background: t.card,
        border: `1px solid ${t.border}`,
        borderRadius: "24px",
        padding: "40px 36px",
        boxShadow: t.shadow,
        display: "flex", flexDirection: "column", alignItems: "center", gap: "28px",
        position: "relative",
        transition: "background 0.35s ease, box-shadow 0.35s ease",
      }}>

        {/* Logo + brand */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "12px" }}>
          <LogoMark dark={dark} />
          <div style={{ textAlign: "center" }}>
            <h1 style={{
              color: t.text, fontSize: "22px", fontWeight: 700,
              letterSpacing: "-0.5px", margin: 0,
              transition: "color 0.35s ease",
            }}>TextMe</h1>
            <p style={{
              color: t.textMuted, fontSize: "13px", marginTop: "4px",
              lineHeight: 1.5, transition: "color 0.35s ease",
            }}>
              {mode === "login" ? "Welcome back." : "Create your account."}
            </p>
          </div>
        </div>

        {/* Tab switcher */}
        <div style={{
          display: "flex", width: "100%",
          background: dark ? "rgba(255,255,255,0.04)" : "rgba(6,30,41,0.05)",
          borderRadius: "12px", padding: "4px", gap: "4px",
        }}>
          {[
            { key: "login", label: "Sign In" },
            { key: "register", label: "Register" },
          ].map(({ key, label }) => (
            <button
              key={key}
              onClick={() => setMode(key)}
              style={{
                flex: 1, padding: "9px 0",
                borderRadius: "9px", border: "none",
                fontSize: "13px", fontWeight: 600,
                cursor: "pointer",
                transition: "all 0.2s ease",
                background: mode === key ? t.tabActive : "transparent",
                color: mode === key ? t.tabText : t.textMuted,
                letterSpacing: "0.01em",
              }}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Form */}
        <div style={{ width: "100%" }}>
          {mode === "login" ? (
            <Login
              onSuccess={onAuthenticated}
              onSwitchToRegister={() => setMode("register")}
              theme={t}
            />
          ) : (
            <Register
              onSuccess={onVerify}
              onSwitchToLogin={() => setMode("login")}
              theme={t}
            />
          )}
        </div>

      </div>


    </div>
  );
}
