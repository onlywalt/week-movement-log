import { useEffect, useMemo, useState } from "react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";

const COLORS = ["#2563eb", "#10b981", "#f59e0b", "#ef4444", "#8b5cf6", "#14b8a6"];
const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const ACTIVITY_OPTIONS = ["bike", "commute bike", "walk", "yoga", "mobility", "stairs", "strength"];

const makeEmptyWeek = () =>
  DAYS.map((day) => ({
    day,
    activity1: "",
    duration1: "",
    activity2: "",
    duration2: "",
  }));

function parseMinutes(value) {
  const v = String(value || "").trim().toLowerCase();
  if (!v) return 0;

  if (v.includes(":")) {
    const [h, m] = v.split(":");
    return (parseInt(h, 10) || 0) * 60 + (parseInt(m, 10) || 0);
  }

  if (v.includes("h")) {
    const h = parseFloat(v);
    return Number.isNaN(h) ? 0 : Math.round(h * 60);
  }

  const m = parseFloat(v);
  return Number.isNaN(m) ? 0 : Math.round(m);
}

function formatMinutes(total) {
  const minutes = Math.max(0, Math.round(total || 0));
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} h`;
  return `${h} h ${m} min`;
}

function getMonthLabel(weekOf) {
  const raw = String(weekOf || "").trim();
  if (!raw) return "Undated";
  const lower = raw.toLowerCase();
  const months = [
    "january","february","march","april","may","june",
    "july","august","september","october","november","december"
  ];
  const found = months.find((m) => lower.includes(m));
  if (!found) return raw;
  return found.charAt(0).toUpperCase() + found.slice(1);
}

export default function App() {
  const [goal, setGoal] = useState("900 km tour preparation");
  const [weekOf, setWeekOf] = useState("");
  const [longevityFocus, setLongevityFocus] = useState("");
  const [plan, setPlan] = useState(makeEmptyWeek());
  const [notes, setNotes] = useState("");
  const [recoverySummary, setRecoverySummary] = useState("");
  const [weeklyHistory, setWeeklyHistory] = useState([]);

  useEffect(() => {
    const savedCurrent = localStorage.getItem("movement-dashboard-current");
    const savedHistory = localStorage.getItem("movement-dashboard-history");

    if (savedCurrent) {
      try {
        const parsed = JSON.parse(savedCurrent);
        setGoal(parsed.goal || "900 km tour preparation");
        setWeekOf(parsed.weekOf || "");
        setLongevityFocus(parsed.longevityFocus || "");
        setPlan(parsed.plan || makeEmptyWeek());
        setNotes(parsed.notes || "");
        setRecoverySummary(parsed.recoverySummary || "");
      } catch {}
    }

    if (savedHistory) {
      try {
        setWeeklyHistory(JSON.parse(savedHistory));
      } catch {}
    }
  }, []);

  useEffect(() => {
    localStorage.setItem(
      "movement-dashboard-current",
      JSON.stringify({ goal, weekOf, longevityFocus, plan, notes, recoverySummary })
    );
  }, [goal, weekOf, longevityFocus, plan, notes, recoverySummary]);

  useEffect(() => {
    localStorage.setItem("movement-dashboard-history", JSON.stringify(weeklyHistory));
  }, [weeklyHistory]);

  const filledEntries = useMemo(() => {
    return plan.filter(
      (item) =>
        item.activity1.trim() || item.duration1.trim() || item.activity2.trim() || item.duration2.trim()
    ).length;
  }, [plan]);

  const totalMinutes = useMemo(() => {
    return plan.reduce(
      (sum, item) => sum + parseMinutes(item.duration1) + parseMinutes(item.duration2),
      0
    );
  }, [plan]);

  const activitySummary = useMemo(() => {
    const totals = {};
    plan.forEach((row) => {
      [
        { name: row.activity1.trim().toLowerCase(), minutes: parseMinutes(row.duration1) },
        { name: row.activity2.trim().toLowerCase(), minutes: parseMinutes(row.duration2) },
      ].forEach((entry) => {
        if (!entry.name) return;
        totals[entry.name] = (totals[entry.name] || 0) + entry.minutes;
      });
    });
    return totals;
  }, [plan]);

  const pieData = useMemo(
    () => Object.entries(activitySummary).map(([name, value]) => ({ name, value })),
    [activitySummary]
  );

  const monthlyHistoryData = useMemo(() => {
    const grouped = weeklyHistory.reduce((acc, entry) => {
      const month = getMonthLabel(entry.weekOf);
      if (!acc[month]) acc[month] = { month, totalMinutes: 0, weeks: 0 };
      acc[month].totalMinutes += entry.totalMinutes || 0;
      acc[month].weeks += 1;
      return acc;
    }, {});
    return Object.values(grouped);
  }, [weeklyHistory]);

  const input = {
    width: "100%",
    height: "44px",
    borderRadius: "14px",
    border: "1px solid #cbd5e1",
    padding: "0 14px",
    fontSize: "16px",
    boxSizing: "border-box",
    background: "#fff",
    color: "#0f172a",
  };

  const textarea = {
    width: "100%",
    minHeight: "140px",
    borderRadius: "16px",
    border: "1px solid #cbd5e1",
    padding: "12px 14px",
    fontSize: "15px",
    boxSizing: "border-box",
    resize: "vertical",
    background: "#fff",
    color: "#0f172a",
  };

  const card = {
    background: "#ffffff",
    border: "1px solid #e2e8f0",
    borderRadius: "24px",
    boxShadow: "0 1px 2px rgba(15, 23, 42, 0.04)",
  };

  function updatePlanItem(index, key, value) {
    setPlan((prev) => prev.map((item, i) => (i === index ? { ...item, [key]: value } : item)));
  }

  function clearCurrentWeek() {
    setWeekOf("");
    setLongevityFocus("");
    setPlan(makeEmptyWeek());
    setNotes("");
    setRecoverySummary("");
  }

  function saveCurrentWeekToHistory() {
    const entry = {
      id: weekOf || `week-${Date.now()}`,
      weekOf: weekOf || "Undated week",
      goal,
      longevityFocus,
      totalMinutes,
      totalDurationLabel: formatMinutes(totalMinutes),
      filledEntries,
      activitySummary,
      notes,
      recoverySummary,
      savedAt: new Date().toLocaleString(),
    };

    setWeeklyHistory((prev) => {
      const withoutDuplicate = prev.filter((item) => item.id !== entry.id);
      return [entry, ...withoutDuplicate];
    });
  }

  function deleteHistoryEntry(id) {
    setWeeklyHistory((prev) => prev.filter((item) => item.id !== id));
  }

  return (
    <div style={{ minHeight: "100vh", background: "#f8fafc", padding: "24px", color: "#0f172a" }}>
      <datalist id="activity-options">
        {ACTIVITY_OPTIONS.map((option) => (
          <option key={option} value={option} />
        ))}
      </datalist>

      <div style={{ maxWidth: "1200px", margin: "0 auto", display: "grid", gap: "24px" }}>
        <div style={{ ...card, padding: "24px" }}>
          <div style={{ display: "grid", gap: "20px", gridTemplateColumns: "1.4fr 0.8fr" }}>
            <div>
              <div style={{ fontSize: "13px", letterSpacing: "0.24em", textTransform: "uppercase", color: "#64748b", marginBottom: "10px" }}>
                Movement dashboard
              </div>
              <h1 style={{ margin: 0, fontSize: "56px", lineHeight: 1.02 }}>Flexible Weekly Log</h1>
              <p style={{ marginTop: "16px", color: "#475569", fontSize: "18px", lineHeight: 1.6 }}>
                A simple web-based training log for commute biking, walking, yoga, mobility, and weekly consistency.
              </p>
            </div>
            <div style={{ background: "#f8fafc", borderRadius: "24px", padding: "20px", border: "1px solid #e2e8f0", alignSelf: "end" }}>
              <div style={{ fontSize: "14px", color: "#64748b" }}>This week at a glance</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginTop: "16px" }}>
                <div>
                  <div style={{ fontSize: "12px", textTransform: "uppercase", color: "#94a3b8" }}>Total time</div>
                  <div style={{ fontSize: "30px", fontWeight: 700, marginTop: "4px" }}>{formatMinutes(totalMinutes)}</div>
                </div>
                <div>
                  <div style={{ fontSize: "12px", textTransform: "uppercase", color: "#94a3b8" }}>Entries</div>
                  <div style={{ fontSize: "30px", fontWeight: 700, marginTop: "4px" }}>{filledEntries}</div>
                </div>
              </div>
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "16px", marginTop: "20px" }}>
            <div>
              <label style={{ display: "block", marginBottom: 8, fontSize: 14 }}>Main goal</label>
              <input style={input} value={goal} onChange={(e) => setGoal(e.target.value)} />
            </div>
            <div>
              <label style={{ display: "block", marginBottom: 8, fontSize: 14 }}>Week of</label>
              <input style={input} value={weekOf} onChange={(e) => setWeekOf(e.target.value)} />
            </div>
            <div>
              <label style={{ display: "block", marginBottom: 8, fontSize: 14 }}>Longevity focus</label>
              <input style={input} value={longevityFocus} onChange={(e) => setLongevityFocus(e.target.value)} />
            </div>
          </div>
        </div>

        <div style={{ display: "grid", gap: "24px", gridTemplateColumns: "1.45fr 0.9fr" }}>
          <div style={{ ...card, padding: "24px" }}>
            <h2 style={{ margin: "0 0 18px", fontSize: "24px" }}>Weekly schedule</h2>
            <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: "18px", padding: "16px", color: "#475569", marginBottom: "18px" }}>
              Keep this simple. Each day can hold up to two activities, like bike + yoga or commute biking + walking.
            </div>

            <div style={{ overflow: "hidden", border: "1px solid #e2e8f0", borderRadius: "22px" }}>
              <div style={{ display: "grid", gridTemplateColumns: "120px 1fr 120px 1fr 120px", gap: "12px", padding: "14px 16px", background: "#f1f5f9", fontWeight: 600 }}>
                <div>Day</div>
                <div>Activity 1</div>
                <div>Duration 1</div>
                <div>Activity 2</div>
                <div>Duration 2</div>
              </div>

              {plan.map((row, i) => (
                <div key={row.day} style={{ display: "grid", gridTemplateColumns: "120px 1fr 120px 1fr 120px", gap: "12px", padding: "14px 16px", borderTop: "1px solid #e2e8f0", alignItems: "center", background: "#fff" }}>
                  <div style={{ fontWeight: 600 }}>{row.day}</div>
                  <input
                    style={input}
                    list="activity-options"
                    value={row.activity1}
                    onChange={(e) => updatePlanItem(i, "activity1", e.target.value)}
                    placeholder="bike"
                  />
                  <input
                    style={input}
                    value={row.duration1}
                    onChange={(e) => updatePlanItem(i, "duration1", e.target.value)}
                    placeholder="min"
                  />
                  <input
                    style={input}
                    list="activity-options"
                    value={row.activity2}
                    onChange={(e) => updatePlanItem(i, "activity2", e.target.value)}
                    placeholder="yoga"
                  />
                  <input
                    style={input}
                    value={row.duration2}
                    onChange={(e) => updatePlanItem(i, "duration2", e.target.value)}
                    placeholder="min"
                  />
                </div>
              ))}
            </div>
          </div>

          <div style={{ display: "grid", gap: "24px" }}>
            <div style={{ ...card, padding: "24px" }}>
              <h3 style={{ margin: "0 0 16px", fontSize: "22px" }}>Actions</h3>
              <div style={{ display: "grid", gap: "12px" }}>
                <button type="button" onClick={clearCurrentWeek} style={{ height: 48, borderRadius: 16, border: "1px solid #cbd5e1", background: "#fff", cursor: "pointer", fontWeight: 600 }}>
                  Clear current week
                </button>
                <button type="button" onClick={saveCurrentWeekToHistory} style={{ height: 48, borderRadius: 16, border: "none", background: "#0f172a", color: "#fff", cursor: "pointer", fontWeight: 600 }}>
                  Save week to history
                </button>
              </div>
            </div>

            <div style={{ ...card, padding: "24px" }}>
              <h3 style={{ margin: "0 0 16px", fontSize: "22px" }}>Weekly stats</h3>
              <div style={{ display: "grid", gap: "12px", gridTemplateColumns: "1fr 1fr" }}>
                <div style={{ ...card, padding: "16px", background: "#f8fafc" }}>
                  <div style={{ fontSize: 14, color: "#64748b" }}>Total duration</div>
                  <div style={{ fontSize: 28, fontWeight: 700, marginTop: 6 }}>{formatMinutes(totalMinutes)}</div>
                </div>
                <div style={{ ...card, padding: "16px", background: "#f8fafc" }}>
                  <div style={{ fontSize: 14, color: "#64748b" }}>Filled entries</div>
                  <div style={{ fontSize: 28, fontWeight: 700, marginTop: 6 }}>{filledEntries}</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: "grid", gap: "24px", gridTemplateColumns: "1fr 1fr" }}>
          <div style={{ ...card, padding: "24px" }}>
            <h2 style={{ margin: "0 0 18px", fontSize: "24px" }}>Activity preview</h2>
            {pieData.length === 0 ? (
              <div style={{ border: "1px dashed #cbd5e1", borderRadius: "18px", padding: "16px", color: "#64748b" }}>
                Add a few activities in the weekly schedule and the pie chart will appear here.
              </div>
            ) : (
              <>
                <div style={{ width: "100%", height: 320 }}>
                  <ResponsiveContainer>
                    <PieChart>
                      <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={110} innerRadius={58} paddingAngle={3}>
                        {pieData.map((entry, i) => (
                          <Cell key={entry.name} fill={COLORS[i % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value) => formatMinutes(value)} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div style={{ display: "grid", gap: "10px" }}>
                  {pieData.map((item, i) => (
                    <div key={item.name} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 14px", background: "#f8fafc", borderRadius: "16px" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                        <span style={{ width: 12, height: 12, borderRadius: 999, background: COLORS[i % COLORS.length], display: "inline-block" }} />
                        <span>{item.name.charAt(0).toUpperCase() + item.name.slice(1)}</span>
                      </div>
                      <span style={{ color: "#64748b" }}>{formatMinutes(item.value)}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          <div style={{ ...card, padding: "24px" }}>
            <h2 style={{ margin: "0 0 18px", fontSize: "24px" }}>Notes</h2>
            <textarea style={{ ...textarea, minHeight: 220 }} value={notes} onChange={(e) => setNotes(e.target.value)} />
            <div style={{ marginTop: 16 }}>
              <label style={{ display: "block", marginBottom: 8, fontSize: 14, color: "#475569" }}>Recovery summary</label>
              <textarea style={{ ...textarea, minHeight: 120 }} value={recoverySummary} onChange={(e) => setRecoverySummary(e.target.value)} />
            </div>
          </div>
        </div>

        <div style={{ ...card, padding: "24px" }}>
          <h2 style={{ margin: "0 0 18px", fontSize: "24px" }}>Weekly history</h2>
          {weeklyHistory.length === 0 ? (
            <div style={{ border: "1px dashed #cbd5e1", borderRadius: "18px", padding: "16px", color: "#64748b" }}>
              No saved weeks yet. Save a week and it will appear here.
            </div>
          ) : (
            <div style={{ display: "grid", gap: "14px" }}>
              {weeklyHistory.map((entry) => (
                <div key={entry.id} style={{ background: "#f8fafc", borderRadius: "18px", padding: "18px", border: "1px solid #e2e8f0" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "16px" }}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 20 }}>{entry.weekOf}</div>
                      <div style={{ color: "#64748b", fontSize: 14, marginTop: 4 }}>Saved {entry.savedAt}</div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      <div style={{ color: "#334155" }}>{entry.totalDurationLabel}</div>
                      <button type="button" onClick={() => deleteHistoryEntry(entry.id)} style={{ border: "1px solid #cbd5e1", background: "#fff", borderRadius: "12px", padding: "8px 10px", cursor: "pointer" }}>
                        Delete
                      </button>
                    </div>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "12px", marginTop: "14px", color: "#475569" }}>
                    <div>Goal: {entry.goal || "—"}</div>
                    <div>Focus: {entry.longevityFocus || "—"}</div>
                    <div>Filled entries: {entry.filledEntries}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div style={{ ...card, padding: "24px" }}>
          <h2 style={{ margin: "0 0 18px", fontSize: "24px" }}>Monthly history</h2>
          {monthlyHistoryData.length === 0 ? (
            <div style={{ border: "1px dashed #cbd5e1", borderRadius: "18px", padding: "16px", color: "#64748b" }}>
              Save a few weeks and the monthly chart will appear here.
            </div>
          ) : (
            <>
              <div style={{ width: "100%", height: 300 }}>
                <ResponsiveContainer>
                  <BarChart data={monthlyHistoryData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="month" />
                    <YAxis />
                    <Tooltip formatter={(value) => formatMinutes(value)} />
                    <Bar dataKey="totalMinutes" fill="#2563eb" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}