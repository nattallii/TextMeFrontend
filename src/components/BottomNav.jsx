import { useLocation, useNavigate } from "react-router-dom";

// Nav tabs — Profile is NOT a route, it opens a slide-in panel
const tabs = [
  {
    path: "/chats",
    label: "Chats",
    color: "#5F9598",
    icon: (active, color) => (
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke={active ? color : "currentColor"}
        strokeWidth={active ? 2.2 : 1.6} strokeLinecap="round" strokeLinejoin="round">
        <path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"
          fill={active ? color : "none"} fillOpacity={active ? 0.15 : 0}/>
      </svg>
    ),
  },
  {
    path: "/contacts",
    label: "Contacts",
    color: "#7eb8bb",
    icon: (active, color) => (
      <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke={active ? color : "currentColor"}
        strokeWidth={active ? 2.2 : 1.6} strokeLinecap="round" strokeLinejoin="round">
        <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/>
        <circle cx="9" cy="7" r="4" fill={active ? color : "none"} fillOpacity={active ? 0.15 : 0}/>
        <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/>
      </svg>
    ),
  },
];

// Profile button (not a route)
const profileBtn = {
  label: "Profile",
  color: "#4a9ea1",
  icon: (active, color) => (
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke={active ? color : "currentColor"}
      strokeWidth={active ? 2.2 : 1.6} strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="8" r="4" fill={active ? color : "none"} fillOpacity={active ? 0.15 : 0}/>
      <path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/>
    </svg>
  ),
};

function SunIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="5"/>
      <line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
      <line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
    </svg>
  );
}
function MoonIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
    </svg>
  );
}

export default function BottomNav({ onProfileClick, dark, onToggleTheme } = {}) {
  const location = useLocation();
  const navigate = useNavigate();

  const bg     = dark ? "rgba(6,30,41,0.97)"  : "rgba(243,244,244,0.97)";
  const border = dark ? "rgba(95,149,152,0.14)" : "rgba(29,84,109,0.12)";
  const muted  = dark ? "rgba(243,244,244,0.28)" : "rgba(6,30,41,0.28)";

  return (
    <nav style={{
      width: "100%",
      borderTop: `1px solid ${border}`,
      background: bg,
      backdropFilter: "blur(12px)",
      display: "flex", alignItems: "stretch",
      fontFamily: "'DM Sans','Helvetica Neue',sans-serif",
      flexShrink: 0,
      minHeight: "52px",
    }}>
      {/* Tab buttons */}
      <div style={{ display: "flex", flex: 1 }}>
        {tabs.map(({ path, label, color, icon }) => {
          const active = location.pathname === path;
          return (
            <button
              key={path}
              onClick={() => navigate(path)}
              style={{
                flex: 1, display: "flex", flexDirection: "column",
                alignItems: "center", justifyContent: "center", gap: "3px",
                padding: "8px 0 9px",
                background: "none", border: "none", cursor: "pointer",
                color: active ? color : muted,
                transition: "color 0.2s ease",
                position: "relative",
              }}
              onMouseEnter={e => { if (!active) e.currentTarget.style.color = dark ? "rgba(243,244,244,0.55)" : "rgba(6,30,41,0.55)"; }}
              onMouseLeave={e => { if (!active) e.currentTarget.style.color = muted; }}
            >
              {active && (
                <span style={{
                  position: "absolute", top: 0, left: "30%", right: "30%",
                  height: "1.5px", borderRadius: "0 0 2px 2px",
                  background: color,
                }} />
              )}
              {icon(active, color)}
              <span style={{ fontSize: "10px", fontWeight: active ? 600 : 400, letterSpacing: "0.04em", color: active ? color : muted, transition: "all 0.2s" }}>
                {label}
              </span>
            </button>
          );
        })}

        {/* Profile — panel trigger, not a route */}
        {(() => {
          const { label, color, icon } = profileBtn;
          const active = !!onProfileClick && false; // never "route-active"
          return (
            <button
              onClick={onProfileClick}
              style={{
                flex: 1, display: "flex", flexDirection: "column",
                alignItems: "center", justifyContent: "center", gap: "3px",
                padding: "8px 0 9px",
                background: "none", border: "none", cursor: "pointer",
                color: muted,
                transition: "color 0.2s ease",
                position: "relative",
              }}
              onMouseEnter={e => e.currentTarget.style.color = color}
              onMouseLeave={e => e.currentTarget.style.color = muted}
            >
              {icon(false, color)}
              <span style={{ fontSize: "10px", fontWeight: 400, letterSpacing: "0.04em", transition: "all 0.2s" }}>
                {label}
              </span>
            </button>
          );
        })()}
      </div>

      {/* Theme toggle */}
      {onToggleTheme && (
        <button
          onClick={onToggleTheme}
          title={dark ? "Light mode" : "Dark mode"}
          style={{
            width: "52px", flexShrink: 0,
            display: "flex", alignItems: "center", justifyContent: "center",
            background: "none",
            borderLeft: `1px solid ${border}`,
            border: "none",
            borderLeft: `1px solid ${border}`,
            color: dark ? "rgba(95,149,152,0.7)" : "rgba(29,84,109,0.6)",
            cursor: "pointer",
            transition: "all 0.2s",
          }}
          onMouseEnter={e => e.currentTarget.style.color = dark ? "#5F9598" : "#1D546D"}
          onMouseLeave={e => e.currentTarget.style.color = dark ? "rgba(95,149,152,0.7)" : "rgba(29,84,109,0.6)"}
        >
          {dark ? <SunIcon /> : <MoonIcon />}
        </button>
      )}
    </nav>
  );
}