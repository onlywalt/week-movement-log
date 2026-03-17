import { useEffect, useMemo, useRef, useState } from "react";

const STORAGE_KEY = "weekMovementLog";
const ACTIVITIES = ["Ride", "Café", "Walk", "Mobility", "Custom"];
const DURATIONS = [15, 30, 45, 60];

export default function App() {
  const [selectedActivity, setSelectedActivity] = useState("");
  const [entries, setEntries] = useState([]);
  const [note, setNote] = useState("");
  const [cafeName, setCafeName] = useState("");
  const [rating, setRating] = useState(4);
  const [photo, setPhoto] = useState(null);
  const [photoName, setPhotoName] = useState("");
  const [customMinutes, setCustomMinutes] = useState("");
  const fileInputRef = useRef(null);

  useEffect(() => {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    setEntries(saved);
  }, []);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  }, [entries]);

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

  const handlePhotoChange = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setPhotoName(file.name);

    const reader = new FileReader();
    reader.onloadend = () => {
      setPhoto(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const clearPhoto = () => {
    setPhoto(null);
    setPhotoName("");
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const resetForm = () => {
    setSelectedActivity("");
    setNote("");
    setCafeName("");
    setRating(4);
    setCustomMinutes("");
    clearPhoto();
  };

  const handleSave = (minutes) => {
    if (!selectedActivity) {
      alert("Select an activity first.");
      return;
    }

    if (selectedActivity === "Café" && !cafeName.trim()) {
      alert("Add a café name first.");
      return;
    }

    const newEntry = {
      id: Date.now(),
      activity: selectedActivity,
      duration: Number(minutes),
      note: note.trim(),
      cafeName: selectedActivity === "Café" ? cafeName.trim() : "",
      rating: selectedActivity === "Café" ? rating : null,
      photo,
      photoName,
      createdAt: new Date().toISOString(),
    };

    setEntries((prev) => [newEntry, ...prev]);
    resetForm();
  };

  const handleCustomSave = () => {
    const mins = Number(customMinutes);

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

  return (
    <div style={styles.page}>
      <div style={styles.container}>
        <header style={styles.header}>
          <div style={styles.date}>{todayLabel}</div>
          <div style={styles.week}>This Week: {formatMinutes(thisWeekMinutes)}</div>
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

          {selectedActivity === "Café" && (
            <div style={styles.section}>
              <label style={styles.fieldLabel}>Café name</label>
              <input
                value={cafeName}
                onChange={(e) => setCafeName(e.target.value)}
                placeholder="Add café name"
                style={styles.input}
              />

              <label style={styles.fieldLabel}>Rating</label>
              <div style={styles.ratingRow}>
                {[1, 2, 3, 4, 5].map((value) => {
                  const isActive = rating === value;

                  return (
                    <button
                      key={value}
                      type="button"
                      onClick={() => setRating(value)}
                      style={{
                        ...styles.ratingBtn,
                        ...(isActive ? styles.ratingBtnActive : {}),
                      }}
                    >
                      {value}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {selectedActivity && (
            <>
              <div style={styles.section}>
                <label style={styles.fieldLabel}>Note</label>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Add a quick note (optional)"
                  rows={3}
                  style={styles.textarea}
                />
              </div>

              <div style={styles.section}>
                <label style={styles.fieldLabel}>Photo (optional)</label>

                <div style={styles.photoActions}>
                  <label style={styles.photoButton}>
                    Attach photo
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoChange}
                      style={styles.hiddenInput}
                    />
                  </label>

                  {photo && (
                    <button
                      type="button"
                      onClick={clearPhoto}
                      style={styles.clearPhotoBtn}
                    >
                      Remove
                    </button>
                  )}
                </div>

                {photoName ? <div style={styles.fileName}>{photoName}</div> : null}

                {photo ? (
                  <div style={styles.previewWrap}>
                    <img src={photo} alt="Preview" style={styles.previewImage} />
                  </div>
                ) : null}
              </div>
            </>
          )}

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
                Your rides, café stops, notes, and photos will show up here.
              </div>
            </div>
          ) : (
            <div style={styles.timelineList}>
              {entries.map((entry) => (
                <article key={entry.id} style={styles.entryCard}>
                  {entry.photo ? (
                    <div style={styles.entryPhotoWrap}>
                      <img
                        src={entry.photo}
                        alt={entry.activity}
                        style={styles.entryPhoto}
                      />
                    </div>
                  ) : null}

                  <div style={styles.entryMeta}>
                    {formatEntryDate(entry.createdAt)}
                  </div>

                  <div style={styles.entryTopRow}>
                    <div style={styles.entryActivity}>{entry.activity}</div>
                    <div style={styles.entryDuration}>{entry.duration}m</div>
                  </div>

                  {entry.cafeName ? (
                    <div style={styles.entryCafe}>{entry.cafeName}</div>
                  ) : null}

                  {entry.rating ? (
                    <div style={styles.entryRating}>Rating: {entry.rating}/5</div>
                  ) : null}

                  {entry.note ? (
                    <div style={styles.entryNote}>“{entry.note}”</div>
                  ) : null}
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
    fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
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
  input: {
    height: "44px",
    borderRadius: "12px",
    border: "1px solid #cccccc",
    background: "#fff",
    color: "#111",
    padding: "0 12px",
    fontSize: "15px",
    outline: "none",
    boxSizing: "border-box",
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
    minHeight: "84px",
    boxSizing: "border-box",
    fontFamily: "inherit",
  },
  ratingRow: {
    display: "grid",
    gridTemplateColumns: "repeat(5, 1fr)",
    gap: "8px",
  },
  ratingBtn: {
    height: "40px",
    borderRadius: "10px",
    border: "1px solid #cccccc",
    background: "#fff",
    color: "#111",
    fontSize: "14px",
    fontWeight: 600,
    cursor: "pointer",
  },
  ratingBtnActive: {
    background: "#222",
    color: "#fff",
    border: "1px solid #222",
  },
  photoActions: {
    display: "flex",
    gap: "10px",
    alignItems: "center",
  },
  photoButton: {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    height: "44px",
    padding: "0 16px",
    borderRadius: "12px",
    border: "1px solid #cccccc",
    background: "#fff",
    color: "#111",
    fontSize: "15px",
    fontWeight: 600,
    cursor: "pointer",
  },
  clearPhotoBtn: {
    height: "44px",
    padding: "0 16px",
    borderRadius: "12px",
    border: "1px solid #cccccc",
    background: "#fff",
    color: "#777",
    fontSize: "14px",
    cursor: "pointer",
  },
  hiddenInput: {
    display: "none",
  },
  fileName: {
    fontSize: "13px",
    color: "#666",
  },
  previewWrap: {
    borderRadius: "16px",
    overflow: "hidden",
    border: "1px solid #e3e3e3",
    background: "#fafafa",
  },
  previewImage: {
    display: "block",
    width: "100%",
    height: "220px",
    objectFit: "cover",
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
  entryPhotoWrap: {
    marginBottom: "14px",
    borderRadius: "14px",
    overflow: "hidden",
    background: "#f5f5f5",
  },
  entryPhoto: {
    display: "block",
    width: "100%",
    height: "220px",
    objectFit: "cover",
  },
  entryMeta: {
    fontSize: "12px",
    color: "#999",
    marginBottom: "12px",
  },
  entryTopRow: {
    display: "flex",
    justifyContent: "space-between",
    alignItems: "baseline",
    gap: "12px",
    marginBottom: "8px",
  },
  entryActivity: {
    fontSize: "22px",
    fontWeight: 700,
    color: "#111",
    letterSpacing: "0.2px",
  },
  entryDuration: {
    fontSize: "15px",
    fontWeight: 700,
    color: "#444",
    whiteSpace: "nowrap",
  },
  entryCafe: {
    fontSize: "15px",
    color: "#222",
    marginBottom: "6px",
  },
  entryRating: {
    fontSize: "14px",
    color: "#555",
    marginBottom: "6px",
  },
  entryNote: {
    fontSize: "15px",
    color: "#444",
    lineHeight: 1.5,
  },
};