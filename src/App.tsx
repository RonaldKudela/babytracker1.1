import { useState, useEffect } from "react";

// ── palette & helpers ──────────────────────────────────────────────────────────
const theme = {
  bg: "#fdf0f3",
  card: "#ffffff",
  cardAlt: "#fce8ed",
  accent: "#d4708a",
  accentSoft: "#f5c2cf",
  teal: "#e8829a",
  rose: "#c45c78",
  amber: "#e8a87c",
  lavender: "#c49abd",
  text: "#3d2430",
  muted: "#b08a95",
  border: "#f0d0d8",
};

const pad = (n) => String(n).padStart(2, "0");
const fmt = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
const fmtDate = (d) =>
  `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
const fmtDur = (ms) => {
  const m = Math.round(ms / 60000);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h ${m % 60}m`;
};

// ── tiny storage (localStorage – replace with Firebase for real sharing) ──────
const STORE_KEY = "babytrackerv1";
function load() {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY)) || defaultState();
  } catch {
    return defaultState();
  }
}
function save(s) {
  localStorage.setItem(STORE_KEY, JSON.stringify(s));
}
function defaultState() {
  return {
    child: { name: "Bábätko Linda", born: "" },
    logs: [],          // { id, type, ts, data }
    doctors: [],       // { id, name, spec, phone, note }
    events: [],        // { id, title, date, note }
  };
}

// ── icons (inline SVG strings rendered via dangerouslySetInnerHTML) ───────────
const Icon = ({ d, size = 20, color = "currentColor", strokeWidth = 1.8 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);
const icons = {
  moon: "M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z",
  milk: "M8 2h8l1 6H7L8 2zm-1 6v12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V8",
  diaper: "M3 8h18v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8zm0 0l3-4h12l3 4",
  doctor: "M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2M9 5a2 2 0 0 0 2 2h2a2 2 0 0 0 2-2M9 5a2 2 0 0 0 2-2h2a2 2 0 0 0 2 2m-6 9h6m-3-3v6",
  calendar: "M3 4h18v18H3V4zm0 7h18M8 2v4m8-4v4",
  stats: "M18 20V10M12 20V4M6 20v-6",
  plus: "M12 5v14M5 12h14",
  trash: "M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6",
  chevron: "M9 18l6-6-6-6",
  check: "M20 6 9 17l-5-5",
  baby: "M12 2a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm-7 14s1-4 7-4 7 4 7 4",
  phone: "M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07A19.5 19.5 0 0 1 4.15 13a19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 3.06 2h3a2 2 0 0 1 2 1.72c.127.96.361 1.903.7 2.81a2 2 0 0 1-.45 2.11L7.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0 1 21 16.92z",
  clock: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zm0-14v4l3 3",
  close: "M18 6 6 18M6 6l12 12",
  edit: "M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z",
  weight: "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z",
  drop: "M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z",
};

// ── reusable UI ───────────────────────────────────────────────────────────────
const Card = ({ children, style = {} }) => (
  <div style={{
    background: theme.card, borderRadius: 20, padding: "16px",
    border: `1px solid ${theme.border}`, ...style
  }}>{children}</div>
);

const Badge = ({ color, children }) => (
  <span style={{
    background: color + "22", color, borderRadius: 20, padding: "2px 10px",
    fontSize: 11, fontWeight: 700, letterSpacing: ".5px"
  }}>{children}</span>
);

const Btn = ({ onClick, color = theme.accent, children, full, small, outline }) => (
  <button onClick={onClick} style={{
    background: outline ? "transparent" : color,
    border: outline ? `1.5px solid ${color}` : "none",
    color: outline ? color : "#fff",
    borderRadius: 14, padding: small ? "8px 16px" : "13px 22px",
    fontWeight: 700, fontSize: small ? 13 : 15, cursor: "pointer",
    width: full ? "100%" : undefined, letterSpacing: ".3px",
    transition: "opacity .15s",
  }}
    onMouseDown={e => e.currentTarget.style.opacity = ".7"}
    onMouseUp={e => e.currentTarget.style.opacity = "1"}
    onTouchStart={e => e.currentTarget.style.opacity = ".7"}
    onTouchEnd={e => e.currentTarget.style.opacity = "1"}
  >{children}</button>
);

const Input = ({ label, value, onChange, type = "text", placeholder }) => (
  <div style={{ marginBottom: 12 }}>
    {label && <div style={{ color: theme.muted, fontSize: 12, marginBottom: 5, fontWeight: 600 }}>{label}</div>}
    <input value={value} onChange={onChange} type={type} placeholder={placeholder}
      style={{
        width: "100%", boxSizing: "border-box", background: theme.cardAlt,
        border: `1px solid ${theme.border}`, borderRadius: 12, padding: "11px 14px",
        color: theme.text, fontSize: 15, outline: "none",
      }} />
  </div>
);

const Select = ({ label, value, onChange, options }) => (
  <div style={{ marginBottom: 12 }}>
    {label && <div style={{ color: theme.muted, fontSize: 12, marginBottom: 5, fontWeight: 600 }}>{label}</div>}
    <select value={value} onChange={onChange}
      style={{
        width: "100%", background: theme.cardAlt, border: `1px solid ${theme.border}`,
        borderRadius: 12, padding: "11px 14px", color: theme.text, fontSize: 15, outline: "none",
      }}>
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  </div>
);

// ── MODAL ─────────────────────────────────────────────────────────────────────
const Modal = ({ title, onClose, children }) => (
  <div style={{
    position: "fixed", inset: 0, background: "#000a", zIndex: 1000,
    display: "flex", alignItems: "flex-end", justifyContent: "center"
  }} onClick={e => e.target === e.currentTarget && onClose()}>
    <div style={{
      background: theme.card, borderRadius: "24px 24px 0 0",
      width: "100%", maxWidth: 480, padding: "24px 20px 36px",
      border: `1px solid ${theme.border}`, maxHeight: "90vh", overflowY: "auto"
    }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
        <h3 style={{ margin: 0, color: theme.text, fontSize: 18 }}>{title}</h3>
        <button onClick={onClose} style={{ background: "none", border: "none", cursor: "pointer", color: theme.muted }}>
          <Icon d={icons.close} size={22} />
        </button>
      </div>
      {children}
    </div>
  </div>
);

// ══════════════════════════════════════════════════════════════════════════════
//  TABS
// ══════════════════════════════════════════════════════════════════════════════
const TABS = [
  { id: "home", label: "Domov", iconD: icons.baby },
  { id: "sleep", label: "Spánok", iconD: icons.moon },
  { id: "feed", label: "Kŕmenie", iconD: icons.milk },
  { id: "diaper", label: "Plienky", iconD: icons.diaper },
  { id: "doctors", label: "Lekári", iconD: icons.doctor },
  { id: "calendar", label: "Kalendár", iconD: icons.calendar },
  { id: "stats", label: "Štatistiky", iconD: icons.stats },
];

// ══════════════════════════════════════════════════════════════════════════════
//  HOME TAB
// ══════════════════════════════════════════════════════════════════════════════
function HomeTab({ state, dispatch }) {
  const { child, logs } = state;
  const now = new Date();
  const today = logs.filter(l => {
    const d = new Date(l.ts);
    return d.toDateString() === now.toDateString();
  });

  const sleepToday = today.filter(l => l.type === "sleep" && l.data.end);
  const totalSleep = sleepToday.reduce((acc, l) => acc + (new Date(l.data.end) - new Date(l.data.start)), 0);
  const feedToday = today.filter(l => l.type === "feed").length;
  const diaperToday = today.filter(l => l.type === "diaper").length;

  const lastSleep = logs.filter(l => l.type === "sleep" && l.data.end).at(-1);
  const lastFeed = logs.filter(l => l.type === "feed").at(-1);
  const activeSleep = logs.find(l => l.type === "sleep" && !l.data.end);

  const [editChild, setEditChild] = useState(false);
  const [name, setName] = useState(child.name);
  const [born, setBorn] = useState(child.born);

  function ageStr() {
    if (!child.born) return null;
    const b = new Date(child.born);
    const diff = now - b;
    const days = Math.floor(diff / 86400000);
    if (days < 30) return `${days} dní`;
    const months = Math.floor(days / 30);
    if (months < 24) return `${months} mesiacov`;
    return `${Math.floor(months / 12)} rokov`;
  }

  return (
    <div>
      {/* Hero */}
      <div style={{
        background: `linear-gradient(135deg, #f5c2cf 0%, #f9dde3 100%)`,
        borderRadius: 24, padding: "28px 22px", marginBottom: 18, position: "relative", overflow: "hidden"
      }}>
        <div style={{ fontSize: 48, position: "absolute", right: 20, top: 10, opacity: .15 }}>🍼</div>
        <div style={{ color: "#b08a95", fontSize: 12, fontWeight: 700, letterSpacing: 1, marginBottom: 4 }}>SLEDOVANIE</div>
        <h1 style={{ margin: "0 0 2px", color: theme.text, fontSize: 26, fontWeight: 800 }}>{child.name}</h1>
        {ageStr() && <div style={{ color: theme.rose, fontSize: 14, fontWeight: 600 }}>Vek: {ageStr()}</div>}
        <button onClick={() => setEditChild(true)} style={{
          position: "absolute", top: 16, right: 16, background: "#f0d0d8",
          border: "none", borderRadius: 10, padding: "6px 10px", color: theme.muted, cursor: "pointer"
        }}>
          <Icon d={icons.edit} size={15} />
        </button>
      </div>

      {/* Today summary */}
      <div style={{ color: theme.muted, fontSize: 12, fontWeight: 700, letterSpacing: 1, marginBottom: 10 }}>DNES</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 18 }}>
        {[
          { label: "Spánok", value: totalSleep ? fmtDur(totalSleep) : "—", icon: "😴", color: theme.lavender },
          { label: "Kŕmenie", value: feedToday ? `${feedToday}×` : "—", icon: "🍼", color: theme.teal },
          { label: "Plienky", value: diaperToday ? `${diaperToday}×` : "—", icon: "👶", color: theme.rose },
        ].map(s => (
          <Card key={s.label} style={{ textAlign: "center", padding: "14px 8px" }}>
            <div style={{ fontSize: 22 }}>{s.icon}</div>
            <div style={{ color: s.color, fontWeight: 800, fontSize: 16, margin: "4px 0 2px" }}>{s.value}</div>
            <div style={{ color: theme.muted, fontSize: 11 }}>{s.label}</div>
          </Card>
        ))}
      </div>

      {/* Active sleep */}
      {activeSleep && (
        <Card style={{ marginBottom: 14, borderColor: theme.lavender + "66", background: theme.lavender + "11" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span style={{ fontSize: 24 }}>😴</span>
            <div style={{ flex: 1 }}>
              <div style={{ color: theme.lavender, fontWeight: 700 }}>Bábätko spí</div>
              <div style={{ color: theme.muted, fontSize: 13 }}>Od {fmt(new Date(activeSleep.data.start))}</div>
            </div>
            <Btn small color={theme.lavender} onClick={() => {
              dispatch({ type: "END_SLEEP", id: activeSleep.id });
            }}>Zobudiť</Btn>
          </div>
        </Card>
      )}

      {/* Last events */}
      <div style={{ color: theme.muted, fontSize: 12, fontWeight: 700, letterSpacing: 1, marginBottom: 10 }}>POSLEDNÉ ZÁZNAMY</div>
      {[lastSleep, lastFeed].filter(Boolean).length === 0 && (
        <Card><div style={{ color: theme.muted, textAlign: "center", padding: 10 }}>Zatiaľ žiadne záznamy</div></Card>
      )}
      {lastFeed && (
        <Card style={{ marginBottom: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 20 }}>🍼</span>
              <div>
                <div style={{ color: theme.text, fontWeight: 600, fontSize: 14 }}>{lastFeed.data.type}</div>
                <div style={{ color: theme.muted, fontSize: 12 }}>{fmt(new Date(lastFeed.ts))} · {fmtDate(new Date(lastFeed.ts))}</div>
              </div>
            </div>
            <Badge color={theme.teal}>{lastFeed.data.amount ? lastFeed.data.amount + " ml" : "—"}</Badge>
          </div>
        </Card>
      )}
      {lastSleep && lastSleep.data.end && (
        <Card style={{ marginBottom: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 20 }}>😴</span>
              <div>
                <div style={{ color: theme.text, fontWeight: 600, fontSize: 14 }}>Spánok</div>
                <div style={{ color: theme.muted, fontSize: 12 }}>{fmt(new Date(lastSleep.data.start))} – {fmt(new Date(lastSleep.data.end))}</div>
              </div>
            </div>
            <Badge color={theme.lavender}>{fmtDur(new Date(lastSleep.data.end) - new Date(lastSleep.data.start))}</Badge>
          </div>
        </Card>
      )}

      {editChild && (
        <Modal title="Upraviť bábätko" onClose={() => setEditChild(false)}>
          <Input label="Meno" value={name} onChange={e => setName(e.target.value)} />
          <Input label="Dátum narodenia" value={born} onChange={e => setBorn(e.target.value)} type="date" />
          <Btn full onClick={() => { dispatch({ type: "SET_CHILD", name, born }); setEditChild(false); }}>Uložiť</Btn>
        </Modal>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
//  SLEEP TAB
// ══════════════════════════════════════════════════════════════════════════════
function SleepTab({ state, dispatch }) {
  const [modal, setModal] = useState(false);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [quality, setQuality] = useState("dobre");
  const [note, setNote] = useState("");

  const activeSleep = state.logs.find(l => l.type === "sleep" && !l.data.end);
  const sleeps = state.logs.filter(l => l.type === "sleep" && l.data.end)
    .sort((a, b) => new Date(b.ts) - new Date(a.ts)).slice(0, 20);

  function startNow() {
    dispatch({ type: "ADD_LOG", log: { type: "sleep", ts: new Date().toISOString(), data: { start: new Date().toISOString(), end: null } } });
  }

  function addManual() {
    if (!start) return;
    dispatch({
      type: "ADD_LOG", log: {
        type: "sleep", ts: new Date(start).toISOString(),
        data: { start: new Date(start).toISOString(), end: end ? new Date(end).toISOString() : null, quality, note }
      }
    });
    setModal(false); setStart(""); setEnd(""); setNote("");
  }

  const qualityColor = { dobre: theme.teal, stredne: theme.amber, zle: theme.rose };

  return (
    <div>
      <div style={{ display: "flex", gap: 10, marginBottom: 18 }}>
        {!activeSleep
          ? <Btn full color={theme.lavender} onClick={startNow}>😴 Začať spánok teraz</Btn>
          : <Btn full color={theme.rose} onClick={() => dispatch({ type: "END_SLEEP", id: activeSleep.id })}>
            ☀️ Ukončiť spánok
          </Btn>
        }
        <Btn outline color={theme.lavender} onClick={() => setModal(true)}>+ Manuálne</Btn>
      </div>

      {activeSleep && (
        <Card style={{ marginBottom: 16, borderColor: theme.lavender + "55" }}>
          <div style={{ color: theme.lavender, fontWeight: 700 }}>Bábätko spí od {fmt(new Date(activeSleep.data.start))}</div>
        </Card>
      )}

      <div style={{ color: theme.muted, fontSize: 12, fontWeight: 700, letterSpacing: 1, marginBottom: 10 }}>HISTÓRIA SPÁNKU</div>
      {sleeps.length === 0 && <Card><div style={{ color: theme.muted, textAlign: "center", padding: 10 }}>Žiadne záznamy</div></Card>}
      {sleeps.map(s => (
        <Card key={s.id} style={{ marginBottom: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <div style={{ color: theme.text, fontWeight: 600 }}>
                {fmt(new Date(s.data.start))} – {fmt(new Date(s.data.end))}
              </div>
              <div style={{ color: theme.muted, fontSize: 12 }}>{fmtDate(new Date(s.data.start))}{s.data.note ? " · " + s.data.note : ""}</div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              {s.data.quality && <Badge color={qualityColor[s.data.quality] || theme.muted}>{s.data.quality}</Badge>}
              <Badge color={theme.lavender}>{fmtDur(new Date(s.data.end) - new Date(s.data.start))}</Badge>
              <button onClick={() => dispatch({ type: "DEL_LOG", id: s.id })}
                style={{ background: "none", border: "none", cursor: "pointer", color: theme.muted }}>
                <Icon d={icons.trash} size={16} />
              </button>
            </div>
          </div>
        </Card>
      ))}

      {modal && (
        <Modal title="Pridať spánok" onClose={() => setModal(false)}>
          <Input label="Začiatok" value={start} onChange={e => setStart(e.target.value)} type="datetime-local" />
          <Input label="Koniec" value={end} onChange={e => setEnd(e.target.value)} type="datetime-local" />
          <Select label="Kvalita" value={quality} onChange={e => setQuality(e.target.value)}
            options={[{ value: "dobre", label: "Dobre 😴" }, { value: "stredne", label: "Stredne 😐" }, { value: "zle", label: "Zle 😤" }]} />
          <Input label="Poznámka" value={note} onChange={e => setNote(e.target.value)} placeholder="Voliteľné..." />
          <Btn full color={theme.lavender} onClick={addManual}>Pridať</Btn>
        </Modal>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
//  FEED TAB
// ══════════════════════════════════════════════════════════════════════════════
function FeedTab({ state, dispatch }) {
  const [modal, setModal] = useState(false);
  const [type, setType] = useState("materské mlieko");
  const [amount, setAmount] = useState("");
  const [side, setSide] = useState("ľavá");
  const [duration, setDuration] = useState("");
  const [note, setNote] = useState("");
  const [ts, setTs] = useState(() => new Date().toISOString().slice(0, 16));

  const feeds = state.logs.filter(l => l.type === "feed")
    .sort((a, b) => new Date(b.ts) - new Date(a.ts)).slice(0, 30);

  function add() {
    dispatch({
      type: "ADD_LOG", log: {
        type: "feed", ts: new Date(ts).toISOString(),
        data: { type, amount: amount ? +amount : null, side: type === "dojčenie" ? side : null, duration: duration ? +duration : null, note }
      }
    });
    setModal(false); setAmount(""); setDuration(""); setNote("");
  }

  const typeColors = {
    "materské mlieko": theme.teal,
    "dojčenie": theme.rose,
    "umelé mlieko": theme.amber,
    "príkrm": theme.accent,
  };

  const quickTypes = ["dojčenie", "materské mlieko", "umelé mlieko", "príkrm"];

  return (
    <div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 18 }}>
        {quickTypes.map(t => (
          <Btn key={t} small color={typeColors[t] || theme.accent} onClick={() => {
            dispatch({ type: "ADD_LOG", log: { type: "feed", ts: new Date().toISOString(), data: { type: t, amount: null, note: "" } } });
          }}>
            🍼 {t}
          </Btn>
        ))}
        <Btn small outline color={theme.accent} onClick={() => setModal(true)}>+ Detaily</Btn>
      </div>

      <div style={{ color: theme.muted, fontSize: 12, fontWeight: 700, letterSpacing: 1, marginBottom: 10 }}>HISTÓRIA KŔMENIA</div>
      {feeds.length === 0 && <Card><div style={{ color: theme.muted, textAlign: "center", padding: 10 }}>Žiadne záznamy</div></Card>}
      {feeds.map(f => (
        <Card key={f.id} style={{ marginBottom: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <Badge color={typeColors[f.data.type] || theme.accent}>{f.data.type}</Badge>
              <div style={{ color: theme.muted, fontSize: 12, marginTop: 4 }}>
                {fmt(new Date(f.ts))} · {fmtDate(new Date(f.ts))}
                {f.data.side ? " · " + f.data.side : ""}
                {f.data.note ? " · " + f.data.note : ""}
              </div>
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              {f.data.amount && <Badge color={theme.teal}>{f.data.amount} ml</Badge>}
              {f.data.duration && <Badge color={theme.muted}>{f.data.duration} min</Badge>}
              <button onClick={() => dispatch({ type: "DEL_LOG", id: f.id })}
                style={{ background: "none", border: "none", cursor: "pointer", color: theme.muted }}>
                <Icon d={icons.trash} size={16} />
              </button>
            </div>
          </div>
        </Card>
      ))}

      {modal && (
        <Modal title="Pridať kŕmenie" onClose={() => setModal(false)}>
          <Input label="Čas" value={ts} onChange={e => setTs(e.target.value)} type="datetime-local" />
          <Select label="Typ" value={type} onChange={e => setType(e.target.value)} options={[
            { value: "dojčenie", label: "🤱 Dojčenie" },
            { value: "materské mlieko", label: "🍼 Materské mlieko (fľaša)" },
            { value: "umelé mlieko", label: "🥛 Umelé mlieko" },
            { value: "príkrm", label: "🥣 Príkrm" },
          ]} />
          {type === "dojčenie" && (
            <Select label="Strana" value={side} onChange={e => setSide(e.target.value)} options={[
              { value: "ľavá", label: "Ľavá" }, { value: "pravá", label: "Pravá" }, { value: "obe", label: "Obe" }
            ]} />
          )}
          {type !== "dojčenie" && <Input label="Množstvo (ml)" value={amount} onChange={e => setAmount(e.target.value)} type="number" placeholder="napr. 120" />}
          <Input label="Trvanie (min)" value={duration} onChange={e => setDuration(e.target.value)} type="number" />
          <Input label="Poznámka" value={note} onChange={e => setNote(e.target.value)} />
          <Btn full color={theme.teal} onClick={add}>Pridať</Btn>
        </Modal>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
//  DIAPER TAB
// ══════════════════════════════════════════════════════════════════════════════
function DiaperTab({ state, dispatch }) {
  const diapers = state.logs.filter(l => l.type === "diaper")
    .sort((a, b) => new Date(b.ts) - new Date(a.ts)).slice(0, 30);

  function add(type) {
    dispatch({ type: "ADD_LOG", log: { type: "diaper", ts: new Date().toISOString(), data: { type } } });
  }

  const colors = { moč: theme.amber, stolica: theme.rose, oboje: theme.accent, suchá: theme.teal };
  const emojis = { moč: "💛", stolica: "💩", oboje: "🔄", suchá: "✅" };

  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 20 }}>
        {["moč", "stolica", "oboje", "suchá"].map(t => (
          <button key={t} onClick={() => add(t)} style={{
            background: colors[t] + "22", border: `1.5px solid ${colors[t]}44`,
            borderRadius: 18, padding: "18px 10px", cursor: "pointer",
            display: "flex", flexDirection: "column", alignItems: "center", gap: 6
          }}>
            <span style={{ fontSize: 28 }}>{emojis[t]}</span>
            <span style={{ color: colors[t], fontWeight: 700, fontSize: 14, textTransform: "capitalize" }}>{t}</span>
          </button>
        ))}
      </div>

      <div style={{ color: theme.muted, fontSize: 12, fontWeight: 700, letterSpacing: 1, marginBottom: 10 }}>HISTÓRIA PLIENOK</div>
      {diapers.length === 0 && <Card><div style={{ color: theme.muted, textAlign: "center", padding: 10 }}>Žiadne záznamy</div></Card>}
      {diapers.map(d => (
        <Card key={d.id} style={{ marginBottom: 8 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 20 }}>{emojis[d.data.type]}</span>
              <div>
                <Badge color={colors[d.data.type]}>{d.data.type}</Badge>
                <div style={{ color: theme.muted, fontSize: 12, marginTop: 4 }}>{fmt(new Date(d.ts))} · {fmtDate(new Date(d.ts))}</div>
              </div>
            </div>
            <button onClick={() => dispatch({ type: "DEL_LOG", id: d.id })}
              style={{ background: "none", border: "none", cursor: "pointer", color: theme.muted }}>
              <Icon d={icons.trash} size={16} />
            </button>
          </div>
        </Card>
      ))}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
//  DOCTORS TAB
// ══════════════════════════════════════════════════════════════════════════════
function DoctorsTab({ state, dispatch }) {
  const [modal, setModal] = useState(false);
  const [name, setName] = useState("");
  const [spec, setSpec] = useState("Pediater");
  const [phone, setPhone] = useState("");
  const [note, setNote] = useState("");

  function add() {
    if (!name) return;
    dispatch({ type: "ADD_DOCTOR", doctor: { name, spec, phone, note } });
    setModal(false); setName(""); setPhone(""); setNote("");
  }

  const specColors = {
    "Pediater": theme.teal, "Neurológ": theme.lavender, "Kardiológ": theme.rose,
    "Ortopéd": theme.amber, "Dermatológ": theme.accent, "Iné": theme.muted,
  };

  return (
    <div>
      <Btn full color={theme.accent} onClick={() => setModal(true)}>+ Pridať lekára</Btn>
      <div style={{ height: 16 }} />
      {state.doctors.length === 0 && <Card><div style={{ color: theme.muted, textAlign: "center", padding: 10 }}>Žiadni lekári</div></Card>}
      {state.doctors.map(d => (
        <Card key={d.id} style={{ marginBottom: 12 }}>
          <div style={{ display: "flex", justifyContent: "space-between" }}>
            <div>
              <div style={{ color: theme.text, fontWeight: 700, fontSize: 16 }}>{d.name}</div>
              <Badge color={specColors[d.spec] || theme.muted}>{d.spec}</Badge>
              {d.phone && (
                <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 8 }}>
                  <Icon d={icons.phone} size={14} color={theme.muted} />
                  <a href={`tel:${d.phone}`} style={{ color: theme.accent, fontSize: 14, textDecoration: "none" }}>{d.phone}</a>
                </div>
              )}
              {d.note && <div style={{ color: theme.muted, fontSize: 13, marginTop: 6 }}>{d.note}</div>}
            </div>
            <button onClick={() => dispatch({ type: "DEL_DOCTOR", id: d.id })}
              style={{ background: "none", border: "none", cursor: "pointer", color: theme.muted, alignSelf: "flex-start" }}>
              <Icon d={icons.trash} size={16} />
            </button>
          </div>
        </Card>
      ))}

      {modal && (
        <Modal title="Pridať lekára" onClose={() => setModal(false)}>
          <Input label="Meno / Ambulancia" value={name} onChange={e => setName(e.target.value)} placeholder="MUDr. Novák" />
          <Select label="Špecializácia" value={spec} onChange={e => setSpec(e.target.value)} options={
            ["Pediater", "Neurológ", "Kardiológ", "Ortopéd", "Dermatológ", "Iné"].map(s => ({ value: s, label: s }))
          } />
          <Input label="Telefón" value={phone} onChange={e => setPhone(e.target.value)} type="tel" placeholder="+421..." />
          <Input label="Poznámka (adresa, ordinácia...)" value={note} onChange={e => setNote(e.target.value)} />
          <Btn full color={theme.accent} onClick={add}>Pridať</Btn>
        </Modal>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
//  CALENDAR TAB
// ══════════════════════════════════════════════════════════════════════════════
function CalendarTab({ state, dispatch }) {
  const [modal, setModal] = useState(false);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [note, setNote] = useState("");

  function add() {
    if (!title || !date) return;
    dispatch({ type: "ADD_EVENT", event: { title, date, note } });
    setModal(false); setTitle(""); setDate(""); setNote("");
  }

  const upcoming = [...state.events]
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .filter(e => new Date(e.date) >= new Date(new Date().toDateString()));

  const past = [...state.events]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .filter(e => new Date(e.date) < new Date(new Date().toDateString()));

  const EventCard = ({ e }) => {
    const d = new Date(e.date);
    const isToday = d.toDateString() === new Date().toDateString();
    return (
      <Card style={{ marginBottom: 10, borderColor: isToday ? theme.accent + "66" : theme.border }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
          <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
            <div style={{
              background: isToday ? theme.accent : theme.accentSoft,
              borderRadius: 12, padding: "8px 12px", textAlign: "center", minWidth: 44
            }}>
              <div style={{ color: "#fff", fontWeight: 800, fontSize: 16, lineHeight: 1 }}>{pad(d.getDate())}</div>
              <div style={{ color: isToday ? "#fff" : theme.muted, fontSize: 10 }}>{d.toLocaleString("sk", { month: "short" })}</div>
            </div>
            <div>
              <div style={{ color: theme.text, fontWeight: 600 }}>{e.title}</div>
              {e.note && <div style={{ color: theme.muted, fontSize: 12 }}>{e.note}</div>}
            </div>
          </div>
          <button onClick={() => dispatch({ type: "DEL_EVENT", id: e.id })}
            style={{ background: "none", border: "none", cursor: "pointer", color: theme.muted }}>
            <Icon d={icons.trash} size={16} />
          </button>
        </div>
      </Card>
    );
  };

  return (
    <div>
      <Btn full color={theme.accent} onClick={() => setModal(true)}>+ Pridať udalosť</Btn>
      <div style={{ height: 16 }} />
      {upcoming.length > 0 && <>
        <div style={{ color: theme.muted, fontSize: 12, fontWeight: 700, letterSpacing: 1, marginBottom: 10 }}>NADCHÁDZAJÚCE</div>
        {upcoming.map(e => <EventCard key={e.id} e={e} />)}
      </>}
      {past.length > 0 && <>
        <div style={{ color: theme.muted, fontSize: 12, fontWeight: 700, letterSpacing: 1, margin: "14px 0 10px" }}>MINULÉ</div>
        {past.slice(0, 5).map(e => <EventCard key={e.id} e={e} />)}
      </>}
      {state.events.length === 0 && <Card><div style={{ color: theme.muted, textAlign: "center", padding: 10 }}>Žiadne udalosti</div></Card>}

      {modal && (
        <Modal title="Pridať udalosť" onClose={() => setModal(false)}>
          <Input label="Názov" value={title} onChange={e => setTitle(e.target.value)} placeholder="Návšteva pediatra..." />
          <Input label="Dátum" value={date} onChange={e => setDate(e.target.value)} type="date" />
          <Input label="Poznámka" value={note} onChange={e => setNote(e.target.value)} />
          <Btn full color={theme.accent} onClick={add}>Pridať</Btn>
        </Modal>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
//  STATS TAB
// ══════════════════════════════════════════════════════════════════════════════
function StatsTab({ state }) {
  const { logs } = state;
  const days = 7;
  const now = new Date();

  const dailyData = Array.from({ length: days }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - (days - 1 - i));
    const dateStr = d.toDateString();
    const dayLogs = logs.filter(l => new Date(l.ts).toDateString() === dateStr);

    const sleepMs = dayLogs.filter(l => l.type === "sleep" && l.data.end)
      .reduce((acc, l) => acc + (new Date(l.data.end) - new Date(l.data.start)), 0);

    return {
      label: d.toLocaleString("sk", { weekday: "short" }),
      sleep: Math.round(sleepMs / 3600000 * 10) / 10,
      feed: dayLogs.filter(l => l.type === "feed").length,
      diaper: dayLogs.filter(l => l.type === "diaper").length,
    };
  });

  const maxSleep = Math.max(...dailyData.map(d => d.sleep), 1);
  const maxFeed = Math.max(...dailyData.map(d => d.feed), 1);

  const totalFeeds = logs.filter(l => l.type === "feed").length;
  const feedTypes = logs.filter(l => l.type === "feed").reduce((acc, l) => {
    acc[l.data.type] = (acc[l.data.type] || 0) + 1; return acc;
  }, {});
  const diaperTypes = logs.filter(l => l.type === "diaper").reduce((acc, l) => {
    acc[l.data.type] = (acc[l.data.type] || 0) + 1; return acc;
  }, {});
  const allSleeps = logs.filter(l => l.type === "sleep" && l.data.end);
  const avgSleep = allSleeps.length
    ? fmtDur(allSleeps.reduce((a, l) => a + (new Date(l.data.end) - new Date(l.data.start)), 0) / allSleeps.length)
    : "—";

  const BarChart = ({ data, maxVal, color, label }) => (
    <div style={{ display: "flex", gap: 6, alignItems: "flex-end", height: 80 }}>
      {data.map((d, i) => (
        <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 3 }}>
          <div style={{ fontSize: 9, color: theme.muted }}>{d.value > 0 ? d.value : ""}</div>
          <div style={{
            width: "100%", background: color + "33", borderRadius: 6, position: "relative",
            height: 60, display: "flex", alignItems: "flex-end"
          }}>
            <div style={{
              width: "100%", background: color, borderRadius: 6,
              height: `${(d.value / maxVal) * 100}%`, minHeight: d.value > 0 ? 4 : 0,
              transition: "height .3s"
            }} />
          </div>
          <div style={{ fontSize: 10, color: theme.muted }}>{d.label}</div>
        </div>
      ))}
    </div>
  );

  return (
    <div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 18 }}>
        {[
          { label: "Priemer spánku", value: avgSleep, icon: "😴", color: theme.lavender },
          { label: "Celkom kŕmení", value: totalFeeds, icon: "🍼", color: theme.teal },
          { label: "Záznamy spánku", value: allSleeps.length, icon: "🌙", color: theme.accent },
          { label: "Záznamy plienok", value: logs.filter(l => l.type === "diaper").length, icon: "👶", color: theme.rose },
        ].map(s => (
          <Card key={s.label} style={{ textAlign: "center" }}>
            <div style={{ fontSize: 24 }}>{s.icon}</div>
            <div style={{ color: s.color, fontWeight: 800, fontSize: 20, margin: "4px 0 2px" }}>{s.value}</div>
            <div style={{ color: theme.muted, fontSize: 11 }}>{s.label}</div>
          </Card>
        ))}
      </div>

      <Card style={{ marginBottom: 14 }}>
        <div style={{ color: theme.lavender, fontWeight: 700, marginBottom: 12 }}>😴 Spánok (hodiny) – posledných 7 dní</div>
        <BarChart color={theme.lavender} maxVal={maxSleep}
          data={dailyData.map(d => ({ label: d.label, value: d.sleep }))} />
      </Card>

      <Card style={{ marginBottom: 14 }}>
        <div style={{ color: theme.teal, fontWeight: 700, marginBottom: 12 }}>🍼 Kŕmenie (počet) – posledných 7 dní</div>
        <BarChart color={theme.teal} maxVal={maxFeed}
          data={dailyData.map(d => ({ label: d.label, value: d.feed }))} />
      </Card>

      {Object.keys(feedTypes).length > 0 && (
        <Card style={{ marginBottom: 14 }}>
          <div style={{ color: theme.text, fontWeight: 700, marginBottom: 10 }}>Typy kŕmenia</div>
          {Object.entries(feedTypes).map(([k, v]) => (
            <div key={k} style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <div style={{ color: theme.muted, fontSize: 14 }}>{k}</div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div style={{
                  width: `${(v / totalFeeds) * 120}px`, height: 6, background: theme.teal + "55",
                  borderRadius: 3, overflow: "hidden"
                }}>
                  <div style={{ width: `${(v / totalFeeds) * 100}%`, height: "100%", background: theme.teal, borderRadius: 3 }} />
                </div>
                <span style={{ color: theme.teal, fontWeight: 700, fontSize: 13, minWidth: 20 }}>{v}</span>
              </div>
            </div>
          ))}
        </Card>
      )}

      {Object.keys(diaperTypes).length > 0 && (
        <Card>
          <div style={{ color: theme.text, fontWeight: 700, marginBottom: 10 }}>Typy plienok</div>
          {Object.entries(diaperTypes).map(([k, v]) => (
            <div key={k} style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
              <div style={{ color: theme.muted, fontSize: 14 }}>{k}</div>
              <Badge color={theme.rose}>{v}×</Badge>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════════════════════
//  REDUCER
// ══════════════════════════════════════════════════════════════════════════════
let idCtr = Date.now();
const uid = () => String(++idCtr);

function reducer(state, action) {
  switch (action.type) {
    case "SET_CHILD": return { ...state, child: { name: action.name, born: action.born } };
    case "ADD_LOG": return { ...state, logs: [...state.logs, { ...action.log, id: uid() }] };
    case "DEL_LOG": return { ...state, logs: state.logs.filter(l => l.id !== action.id) };
    case "END_SLEEP": return {
      ...state, logs: state.logs.map(l =>
        l.id === action.id ? { ...l, data: { ...l.data, end: new Date().toISOString() } } : l
      )
    };
    case "ADD_DOCTOR": return { ...state, doctors: [...state.doctors, { ...action.doctor, id: uid() }] };
    case "DEL_DOCTOR": return { ...state, doctors: state.doctors.filter(d => d.id !== action.id) };
    case "ADD_EVENT": return { ...state, events: [...state.events, { ...action.event, id: uid() }] };
    case "DEL_EVENT": return { ...state, events: state.events.filter(e => e.id !== action.id) };
    default: return state;
  }
}

// ══════════════════════════════════════════════════════════════════════════════
//  ROOT
// ══════════════════════════════════════════════════════════════════════════════
export default function App() {
  const [state, dispatch_] = useState(load);
  const [tab, setTab] = useState("home");

  function dispatch(action) {
    dispatch_(prev => {
      const next = reducer(prev, action);
      save(next);
      return next;
    });
  }

  const tabContent = {
    home: <HomeTab state={state} dispatch={dispatch} />,
    sleep: <SleepTab state={state} dispatch={dispatch} />,
    feed: <FeedTab state={state} dispatch={dispatch} />,
    diaper: <DiaperTab state={state} dispatch={dispatch} />,
    doctors: <DoctorsTab state={state} dispatch={dispatch} />,
    calendar: <CalendarTab state={state} dispatch={dispatch} />,
    stats: <StatsTab state={state} />,
  };

  const tabLabels = { home: "Domov", sleep: "Spánok", feed: "Kŕmenie", diaper: "Plienky", doctors: "Lekári", calendar: "Kalendár", stats: "Štatistiky" };
  const tabEmojis = { home: "🏠", sleep: "😴", feed: "🍼", diaper: "👶", doctors: "🩺", calendar: "📅", stats: "📊" };

  return (
    <div style={{
      background: theme.bg, minHeight: "100vh", color: theme.text,
      fontFamily: "'DM Sans', 'Nunito', sans-serif", maxWidth: 480, margin: "0 auto",
      paddingBottom: 80
    }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;600;700;800&display=swap');
        * { box-sizing: border-box; }
        input, select { font-family: inherit; }
        ::-webkit-scrollbar { display: none; }
        button { font-family: inherit; }
      `}</style>

      {/* Header */}
      <div style={{
        position: "sticky", top: 0, zIndex: 100, background: theme.bg + "f5",
        backdropFilter: "blur(12px)", borderBottom: `1px solid ${theme.border}`,
        padding: "14px 20px 10px", display: "flex", justifyContent: "space-between", alignItems: "center"
      }}>
        <div>
          <div style={{ fontSize: 11, color: theme.muted, fontWeight: 700, letterSpacing: 1 }}>BABY TRACKER</div>
          <div style={{ fontWeight: 800, fontSize: 17, color: theme.text }}>{tabLabels[tab]}</div>
        </div>
        <div style={{ fontSize: 24 }}>{tabEmojis[tab]}</div>
      </div>

      {/* Content */}
      <div style={{ padding: "18px 16px" }}>{tabContent[tab]}</div>

      {/* Bottom nav */}
      <div style={{
        position: "fixed", bottom: 0, left: "50%", transform: "translateX(-50%)",
        width: "100%", maxWidth: 480, background: theme.card + "f5",
        backdropFilter: "blur(16px)", borderTop: `1px solid ${theme.border}`,
        display: "flex", justifyContent: "space-around", padding: "8px 4px 12px",
        zIndex: 200
      }}>
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} style={{
            background: "none", border: "none", cursor: "pointer",
            display: "flex", flexDirection: "column", alignItems: "center", gap: 3,
            padding: "4px 6px", flex: 1,
            opacity: tab === t.id ? 1 : 0.45,
          }}>
            <div style={{
              width: 36, height: 36, borderRadius: 12,
              background: tab === t.id ? theme.accent + "22" : "transparent",
              display: "flex", alignItems: "center", justifyContent: "center",
              transition: "background .2s"
            }}>
              <Icon d={t.iconD} size={20} color={tab === t.id ? theme.accent : theme.muted} />
            </div>
            <span style={{ fontSize: 9, color: tab === t.id ? theme.accent : theme.muted, fontWeight: 700, letterSpacing: ".3px" }}>
              {t.label.toUpperCase()}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}