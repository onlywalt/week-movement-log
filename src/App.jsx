import { useEffect, useMemo, useRef, useState } from "react";

const STORAGE_KEY = "weekMovementLogClean";
const ACTIVITIES = ["Ride", "Café", "Walk", "Mobility", "Custom"];
const DURATIONS = [15, 30, 45, 60];

export default function App() {
  const [selectedActivity, setSelectedActivity] = useState("");
  const [entries, setEntries] = useState([]);
  const [note, setNote] = useState("");
  const [customMinutes, setCustomMinutes] = useState("");
  const [isListening, setIsListening] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [dictationStatus, setDictationStatus] = useState("Mic off");

  const recognitionRef = useRef(null);

  useEffect(() => {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    setEntries(saved);
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  }, [entries]);

  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setSpeechSupported(false);
      setDictationStatus("Voice not supported");
      return;
    }

    setSpeechSupported(true);

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.lang = "en-CA";

    recognition.onstart = () => {
      setIsListening(true);
      setDictationStatus("Listening...");
    };

    recognition.onend = () => {
      setIsListening(false);
      setDictationStatus("Mic off");
    };

    recognition.onerror = (event) => {
      setIsListening(false);

      if (event.error === "not-allowed") {
        setDictationStatus("Mic blocked");
      } else if (event.error === "no-speech") {
        setDictationStatus("No speech");
      } else {
        setDictationStatus("Speech error");
      }
    };

    recognition.onresult = (event) => {
      let finalTranscript = "";

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript + " ";
        }
      }

      if (finalTranscript.trim()) {
        setNote((prev) => {
          const spacer = prev.trim() ? " " : "";
          return prev + spacer + finalTranscript.trim();
        });
      }
    };

    recognitionRef.current = recognition;

    return () => {
      try {
        recognition.stop();
      } catch {
        // ignore cleanup errors
      }
    };
  }, []);

  const todayLabel = useMemo(() => {
    return new Date().toLocaleDateString("en-CA", {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  }, []);

  const thisWeekMinutes = useMemo(() => {
    const start = getStartOfWeek(new Date());

    return entries.reduce((total, entry) => {
      const entryDate = new Date(entry.createdAt);
      return entryDate >= start ? total + Number(entry.duration || 0) : total;
    }, 0);
  }, [entries]);

  const handleStartDictation = () => {
    if (!recognitionRef.current) return;

    try {
      recognitionRef.current.start();
    } catch {
      setDictationStatus("Mic already active");
    }
  };

  const handleStopDictation = () => {
    if (!recognitionRef.current) return;

    try {
      recognitionRef.current.stop();
    } catch {
      setDictationStatus("Unable to stop");
    }
  };

  const resetForm = () => {
    setSelectedActivity("");
    setNote("");
    setCustomMinutes("");
    setDictationStatus("Mic off");

    if (recognitionRef.current && isListening) {
      try {
        recognitionRef.current.stop();
      } catch {
        // ignore stop errors
      }
    }
  };

  const handleSave = (minutes) => {
    if (!selectedActivity) {
      alert("Select an activity first.");
      return;
    }

    const newEntry = {
      id: Date.now(),
      activity: selectedActivity,
      duration: Number(minutes),
      note: note.trim(),
      createdAt: new Date().toISOString(),
    };

    setEntries((prev) => [newEntry, ...prev]);
    resetForm();
  };

  const handleCustomSave = () => {
    const mins = Number(customMinutes);

    if (!selectedActivity) {
      alert("Select an activity first.");
      return;
    }

    if (!mins || mins <= 0) {
      alert("Enter valid minutes.");
      return;
    }

    handleSave(mins);
  };

  const clearAllEntries = () => {
    const confirmed = window.confirm("Clear all entries?");
    if (!confirmed) return;

    localStorage.removeItem(STORAGE_KEY);
    setEntries([]);
  };

  const deleteEntry = (id) => {
    const confirmed = window.confirm("Delete this entry?");
    if (!confirmed) return;

    setEntries((prev) => prev.filter((entry) => entry.id !== id));
  };

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <header style={styles.header}>
          <div style={styles.date}>{todayLabel}</div>
          <div style={styles.week}>This Week: {formatMinutes(thisWeekMinutes)}</div>
          <div style={styles.version}>Clean v1</div>
        </header>

        <section style={styles.quickEntrySection}>
          <h1 style={styles.title}>What did you do today?</h1>

          <div style={styles.activityList}>
            {ACTIVITIES.map((label) => {
              const isActive = selectedActivity === label;

              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => setSelectedActivity(label)}
                  style={{
                    ...styles.activityBtn,
                    ...(isActive ? styles.activityBtnActive : {}),
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div style={styles.section}>
            <div style={styles.noteHeaderRow}>
              <label style={styles.fieldLabel}>Note</label>
              <div style={styles.dictationStatus}>{dictationStatus}</div>
            </div>

            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add a quick note"
              rows={4}
              style={styles.textarea}
            />

            <div style={styles.dictationRow}>
              <button
                type="button"
                onClick={handleStartDictation}
                disabled={!speechSupported || isListening}
                style={{
                  ...styles.dictationBtn,
                  ...((!speechSupported || isListening)
                    ? styles.dictationBtnDisabled
                    : {}),
                }}
              >
                Start Dictation
              </button>

              <button
                type="button"
                onClick={handleStopDictation}
                disabled={!speechSupported || !isListening}
                style={{
                  ...styles.stopBtn,
                  ...((!speechSupported || !isListening)
                    ? styles.dictationBtnDisabled
                    : {}),
                }}
              >
                Stop
              </button>
            </div>
          </div>

          <div style={styles.section}>
            <div style={styles.sectionTitle}>Time</div>

            <div style={styles.durationRow}>
              {DURATIONS.map((minutes) => (
                <button
                  key={minutes}
                  type="button"
                  onClick={() => handleSave(minutes)}
                  style={styles.durationBtn}
                >
                  {minutes}m
                </button>
              ))}
            </div>

            <div style={styles.customTimeRow}>
              <input
                type="number"
                placeholder="Custom minutes"
                value={customMinutes}
                onChange={(e) => setCustomMinutes(e.target.value)}
                style={styles.customInput}
              />

              <button
                type="button"
                onClick={handleCustomSave}
                style={styles.customSaveBtn}
              >
                Add
              </button>
            </div>
          </div>
        </section>

        <section style={styles.timelineSection}>
          <div style={styles.timelineHeader}>
            <h2 style={styles.timelineTitle}>Timeline</h2>

            {entries.length > 0 && (
              <button type="button" onClick={clearAllEntries} style={styles.clearBtn}>
                Clear all
              </button>
            )}
          </div>

          {entries.length === 0 ? (
            <div style={styles.emptyCard}>
              <div style={styles.emptyTitle}>No entries yet</div>
              <div style={styles.emptyText}>
                Your movement notes will show up here.
              </div>
            </div>
          ) : (
            <div style={styles.timelineList}>
              {entries.map((entry) => (
                <article key={entry.id} style={styles.entryCard}>
                  <div style={styles.entryMeta}>
                    {formatEntryDate(entry.createdAt)}
                  </div>

                  <div style={styles.entryTopRow}>
                    <div style={styles.entryActivity}>{entry.activity}</div>

                    <div style={styles.entryRight}>
                      <div style={styles.entryDuration}>{entry.duration}m</div>
                      <button
                        type="button"
                        onClick={() => deleteEntry(entry.id)}
                        style={styles.deleteEntryBtn}
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  {entry.note ? (
                    <div style={styles.entryNote}>“{entry.note}”</div>
                  ) : (
                    <div style={styles.entryNoteEmpty}>No note</div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function getStartOfWeek(date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() + diff);
  return d;
}

function formatMinutes(minutes) {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

function formatEntryDate(dateString) {
  const date = new Date(dateString);

  return date.toLocaleString("en-CA", {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

const styles = {
  page: {
    minHeight: "100vh",
    background: "#f3f3f3",
    display: "flex",
    justifyContent: "center",
    fontFamily:
      'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    color: "#111",
  },
  container: {
    width: "100%",
    maxWidth: "430px",
    background: "#ffffff",
    padding: "20px 16px 40px",
    boxSizing: "border-box",
  },
  header: {
    marginBottom: "20px",
  },
  date: {
    fontSize: "14px",
    color: "#666",
    marginBottom: "6px",
  },
  week: {
    fontSize: "18px",
    fontWeight: 700,
    color: "#111",
    marginBottom: "6px",
  },
  version: {
    fontSize: "12px",
    color: "#999",
  },
  quickEntrySection: {
    marginBottom: "32px",
  },
  title: {
    fontSize: "26px",
    lineHeight: 1.15,
    margin: "0 0 18px",
    color: "#111",
  },
  activityList: {
    display: "flex",
    flexDirection: "column",
    gap: "12px",
  },
  activityBtn: {
    height: "60px",
    borderRadius: "16px",
    border: "1px solid #d8d8d8",
    background: "#fff",
    color: "#222",
    fontSize: "18px",
    fontWeight: 500,
    cursor: "pointer",
  },
  activityBtnActive: {
    background: "#222",
    color: "#fff",
    border: "1px solid #222",
  },
  section: {
    marginTop: "18px",
    display: "flex",
    flexDirection: "column",
    gap: "10px",
  },
  sectionTitle: {
    fontSize: "12px",
    color: "#666",
    fontWeight: 700,
    letterSpacing: "0.03em",
    textTransform: "uppercase",
  },
  fieldLabel: {
    fontSize: "13px",
    color: "#555",
    fontWeight: 600,
  },
  textarea: {
    borderRadius: "12px",
    border: "1px solid #cccccc",
    background: "#fff",
    color: "#111",
    padding: "12px",
    fontSize: "15px",
    outline: "none",
    resize: "vertical",
    minHeight: "96px",
    boxSizing: "border-box",
    fontFamily: "inherit",
  },
  noteHeaderRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    gap: "12px",
  },
  dictationStatus: {
    fontSize: "12px",
    color: "#777",
    fontWeight: 600,
  },
  dictationRow: {
    display: "flex",
    gap: "10px",
    flexWrap: "wrap",
  },
  dictationBtn: {
    height: "42px",
    padding: "0 14px",
    borderRadius: "12px",
    border: "1px solid #222",
    background: "#222",
    color: "#fff",
    fontSize: "14px",
    fontWeight: 600,
    cursor: "pointer",
  },
  stopBtn: {
    height: "42px",
    padding: "0 14px",
    borderRadius: "12px",
    border: "1px solid #cccccc",
    background: "#fff",
    color: "#111",
    fontSize: "14px",
    fontWeight: 600,
    cursor: "pointer",
  },
  dictationBtnDisabled: {
    opacity: 0.45,
    cursor: "not-allowed",
  },
  durationRow: {
    display: "grid",
    gridTemplateColumns: "repeat(4, 1fr)",
    gap: "10px",
  },
  durationBtn: {
    height: "52px",
    borderRadius: "12px",
    border: "1px solid #cccccc",
    background: "#fff",
    color: "#111",
    fontSize: "15px",
    fontWeight: 700,
    cursor: "pointer",
  },
  customTimeRow: {
    display: "flex",
    gap: "10px",
    marginTop: "10px",
  },
  customInput: {
    flex: 1,
    height: "44px",
    borderRadius: "12px",
    border: "1px solid #cccccc",
    padding: "0 12px",
    fontSize: "15px",
    background: "#fff",
    color: "#111",
    boxSizing: "border-box",
  },
  customSaveBtn: {
    height: "44px",
    padding: "0 16px",
    borderRadius: "12px",
    border: "1px solid #222",
    background: "#222",
    color: "#fff",
    fontWeight: 600,
    cursor: "pointer",
  },
  timelineSection: {
    marginTop: "8px",
  },
  timelineHeader: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: "14px",
  },
  timelineTitle: {
    margin: 0,
    fontSize: "20px",
    fontWeight: 700,
    color: "#111",
  },
  clearBtn: {
    border: "none",
    background: "none",
    color: "#777",
    fontSize: "13px",
    cursor: "pointer",
    padding: 0,
  },
  emptyCard: {
    borderRadius: "16px",
    border: "1px solid #e6e6e6",
    background: "#fafafa",
    padding: "18px",
  },
  emptyTitle: {
    fontSize: "16px",
    fontWeight: 700,
    color: "#111",
    marginBottom: "6px",
  },
  emptyText: {
    fontSize: "14px",
    color: "#666",
    lineHeight: 1.5,
  },
  timelineList: {
    display: "flex",
    flexDirection: "column",
    gap: "16px",
  },
  entryCard: {
    borderRadius: "18px",
    border: "1px solid #e3e3e3",
    background: "#ffffff",
    padding: "18px",
  },
  entryMeta: {
    fontSize: "12px",
    color: "#999",
    marginBottom: "12px",
  },
  entryTopRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: "12px",
    marginBottom: "8px",
  },
  entryActivity: {
    fontSize: "22px",
    fontWeight: 700,
    color: "#111",
    letterSpacing: "0.2px",
  },
  entryRight: {
    display: "flex",
    alignItems: "center",
    gap: "10px",
  },
  entryDuration: {
    fontSize: "15px",
    fontWeight: 700,
    color: "#444",
    whiteSpace: "nowrap",
  },
  deleteEntryBtn: {
    border: "none",
    background: "none",
    color: "#888",
    fontSize: "13px",
    cursor: "pointer",
    padding: 0,
  },
  entryNote: {
    fontSize: "15px",
    color: "#444",
    lineHeight: 1.5,
  },
  entryNoteEmpty: {
    fontSize: "14px",
    color: "#999",
    fontStyle: "italic",
  },
};