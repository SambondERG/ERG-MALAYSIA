import React, { useEffect, useMemo, useState, useContext, createContext } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Plus,
  Edit3,
  Trash2,
  Users2,
  Settings2,
  Save,
  SunMedium,
  Moon,
  LogIn,
  LogOut,
  FileDown,
  ClipboardList,
  Bug
} from "lucide-react";

// =======================
// Helpers & Utilities
// =======================
const uid = () => Math.random().toString(36).slice(2, 10);
const load = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};
const save = (key, value) => localStorage.setItem(key, JSON.stringify(value));
const fmt = (d) => new Date(d).toLocaleString();

// Round milliseconds to nearest 15 minutes
const roundTo15Min = (ms) => {
  const fifteen = 15 * 60 * 1000;
  return Math.round(ms / fifteen) * fifteen;
};

// compute rounded duration (ms); if outAt missing, 0
function durationMs(inAt, outAt) {
  if (!inAt || !outAt) return 0;
  const raw = new Date(outAt) - new Date(inAt);
  return roundTo15Min(raw);
}

// =======================
// Global Store
// =======================
const Store = createContext(null);
const EMP_KEY = "__times.employees";
const ENT_KEY = "__times.entries";

function StoreProvider({ children }) {
  const [employees, setEmployees] = useState(() => load(EMP_KEY, [
    { id: uid(), name: "Alice" },
    { id: uid(), name: "Bob" },
  ]));
  const [entries, setEntries] = useState(() => load(ENT_KEY, []));

  useEffect(() => save(EMP_KEY, employees), [employees]);
  useEffect(() => save(ENT_KEY, entries), [entries]);

  const value = { employees, setEmployees, entries, setEntries };
  return <Store.Provider value={value}>{children}</Store.Provider>;
}

function useStore() {
  const ctx = useContext(Store);
  if (!ctx) throw new Error("Store missing. Wrap with <StoreProvider>.");
  return ctx;
}

// =======================
// CSV utility (kept small & testable)
// =======================
function buildCSV(entries, employees) {
  const nameOf = (id) => employees.find((e) => e.id === id)?.name || "?";
  const headers = ["employee", "job", "in", "out", "hours", "note"];
  const rows = entries.map((e) => {
    const hrs = durationMs(e.inAt, e.outAt) / 1000 / 60 / 60; // already rounded
    const note = (e.note || "").replaceAll("\n", " ");
    return [nameOf(e.employeeId), e.job || "", e.inAt, e.outAt || "", hrs.toFixed(2), note];
  });
  const escapeField = (f) => `"${String(f).replaceAll('"', '""')}"`;
  const lines = [headers.join(","), ...rows.map((r) => r.map(escapeField).join(","))];
  return lines.join("\n");
}

// =======================
// App Shell
// =======================
export default function App() {
  const [tab, setTab] = useState("timeclock");
  const [dark, setDark] = useState(() => load("__times.dark", true));

  useEffect(() => save("__times.dark", dark), [dark]);

  return (
    <StoreProvider>
      <div className={"min-h-screen " + (dark ? "dark bg-neutral-950" : "bg-neutral-50")}> 
        <div className="max-w-5xl mx-auto p-4 sm:p-8">
          <Header dark={dark} setDark={setDark} />
          <Nav tab={tab} setTab={setTab} />
          <main className="mt-6">
            <AnimatePresence mode="wait">
              {tab === "timeclock" && (
                <motion.div key="timeclock" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                  <TimeclockView />
                </motion.div>
              )}
              {tab === "reports" && (
                <motion.div key="reports" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                  <ReportsView />
                </motion.div>
              )}
              {tab === "people" && (
                <motion.div key="people" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                  <PeopleView />
                </motion.div>
              )}
              {tab === "settings" && (
                <motion.div key="settings" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }}>
                  <SettingsView />
                </motion.div>
              )}
            </AnimatePresence>
          </main>
        </div>
      </div>
    </StoreProvider>
  );
}

// =======================
// Header & Navigation
// =======================
function Header({ dark, setDark }) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-2xl bg-gradient-to-br from-blue-500 to-teal-400 shadow-lg" />
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-50">Team Timeclock</h1>
          <p className="text-neutral-500 dark:text-neutral-400 text-sm">Employee sign in/out · local-only prototype</p>
        </div>
      </div>
      <button
        onClick={() => setDark((d) => !d)}
        className="inline-flex items-center gap-2 rounded-2xl px-3 py-2 shadow-sm border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-200 hover:scale-[1.02] transition"
        aria-label="Toggle theme"
      >
        {dark ? <SunMedium size={18} /> : <Moon size={18} />}
        <span className="text-sm">{dark ? "Light" : "Dark"}</span>
      </button>
    </div>
  );
}

function Nav({ tab, setTab }) {
  const items = [
    { id: "timeclock", label: "Timeclock", icon: ClipboardList },
    { id: "reports", label: "Reports", icon: FileDown },
    { id: "people", label: "People", icon: Users2 },
    { id: "settings", label: "Settings", icon: Settings2 },
  ];
  return (
    <div className="mt-6 grid grid-cols-4 gap-3">
      {items.map((it) => (
        <button
          key={it.id}
          onClick={() => setTab(it.id)}
          className={`group rounded-2xl border text-sm py-3 px-3 flex items-center justify-center gap-2 transition shadow-sm ${
            tab === it.id
              ? "bg-neutral-900 text-white border-neutral-900 dark:bg-neutral-100 dark:text-neutral-900 dark:border-neutral-100"
              : "bg-white dark:bg-neutral-900 text-neutral-700 dark:text-neutral-200 border-neutral-200 dark:border-neutral-800 hover:border-neutral-400 dark:hover:border-neutral-600"
          }`}
        >
          <it.icon size={16} />
          {it.label}
        </button>
      ))}
    </div>
  );
}

// =======================
// Timeclock (Sign In/Out)
// =======================
function TimeclockView() {
  const { employees, entries, setEntries } = useStore();

  const [selectedId, setSelectedId] = useState(employees[0]?.id || "");
  const [job, setJob] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => {
    if (!employees.find((e) => e.id === selectedId) && employees[0]) {
      setSelectedId(employees[0].id);
    }
  }, [employees]);

  const isClockedIn = (empId) => entries.some((e) => e.employeeId === empId && !e.outAt);
  const activeEntry = (empId) => entries.find((e) => e.employeeId === empId && !e.outAt);

  const clockIn = () => {
    if (!selectedId) return;
    if (isClockedIn(selectedId)) return alert("Already clocked in.");
    setEntries((prev) => [
      { id: uid(), employeeId: selectedId, inAt: new Date().toISOString(), outAt: null, job: job.trim(), note: note.trim() },
      ...prev,
    ]);
    setJob("");
    setNote("");
  };

  const clockOut = () => {
    if (!selectedId) return;
    const cur = activeEntry(selectedId);
    if (!cur) return alert("Not clocked in.");
    setEntries((prev) => prev.map((e) => (e.id === cur.id ? { ...e, outAt: new Date().toISOString() } : e)));
  };

  // Today view
  const today = new Date();
  const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate()).toISOString();
  const todays = entries.filter((e) => e.inAt >= startOfDay);

  return (
    <div className="grid md:grid-cols-2 gap-4">
      <Card title="Sign In / Out" subtitle="Select an employee, optional job, then clock in or out">
        <div className="grid gap-3">
          <select
            value={selectedId}
            onChange={(e) => setSelectedId(e.target.value)}
            className="rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2"
          >
            {employees.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>

          <input
            value={job}
            onChange={(e) => setJob(e.target.value)}
            placeholder="Job code / site (optional)"
            className="rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2"
          />
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Note (optional)"
            className="rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2"
          />

          <div className="flex gap-2">
            <button onClick={clockIn} className="inline-flex items-center gap-2 rounded-xl px-3 py-2 bg-emerald-600 text-white shadow">
              <LogIn size={16} /> Clock In
            </button>
            <button onClick={clockOut} className="inline-flex items-center gap-2 rounded-xl px-3 py-2 bg-rose-600 text-white shadow">
              <LogOut size={16} /> Clock Out
            </button>
          </div>

          <p className="text-xs text-neutral-500 dark:text-neutral-400">Times are saved locally on this device. Hook to your backend later.</p>
        </div>
      </Card>

      <Card title="Who's on the clock" subtitle="Live status">
        <ul className="space-y-2">
          {employees.map((e) => {
            const cur = activeEntry(e.id);
            return (
              <li key={e.id} className="flex items-center justify-between rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-3 py-2">
                <div>
                  <p className="font-medium">{e.name}</p>
                  <p className="text-sm text-neutral-500">{cur ? `In since ${fmt(cur.inAt)}` : "Off the clock"}</p>
                </div>
                <span
                  className={`text-xs px-2 py-1 rounded-full border ${
                    cur
                      ? "bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-900/30 dark:border-emerald-800 dark:text-emerald-300"
                      : "bg-neutral-50 border-neutral-200 text-neutral-600 dark:bg-neutral-800 dark:border-neutral-700 dark:text-neutral-300"
                  }`}
                >
                  {cur ? "IN" : "OUT"}
                </span>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card title="Today" subtitle="Entries from today (hours rounded to nearest 15 min)">
        <EntriesTable entries={todays} />
      </Card>
    </div>
  );
}

// =======================
// Tables & Export
// =======================
function EntriesTable({ entries }) {
  const { employees } = useStore();
  const nameOf = (id) => employees.find((e) => e.id === id)?.name || "?";

  const totalMs = entries.reduce((acc, e) => acc + durationMs(e.inAt, e.outAt), 0);
  const totalHrs = (totalMs / 1000 / 60 / 60).toFixed(2);

  return (
    <div>
      <div className="overflow-auto rounded-xl border border-neutral-200 dark:border-neutral-800">
        <table className="w-full text-sm">
          <thead className="bg-neutral-50 dark:bg-neutral-800">
            <tr>
              <Th>Employee</Th>
              <Th>Job</Th>
              <Th>In</Th>
              <Th>Out</Th>
              <Th>Hours</Th>
              <Th>Note</Th>
            </tr>
          </thead>
          <tbody>
            {entries.length === 0 && (
              <tr>
                <td className="p-3 text-neutral-500" colSpan={6}>
                  No entries yet.
                </td>
              </tr>
            )}
            {entries.map((e) => {
              const hrs = (durationMs(e.inAt, e.outAt) / 1000 / 60 / 60) || 0;
              return (
                <tr key={e.id} className="border-t border-neutral-100 dark:border-neutral-800">
                  <Td>{nameOf(e.employeeId)}</Td>
                  <Td>{e.job || "—"}</Td>
                  <Td>{fmt(e.inAt)}</Td>
                  <Td>{e.outAt ? fmt(e.outAt) : "—"}</Td>
                  <Td>{e.outAt ? hrs.toFixed(2) : ""}</Td>
                  <Td>{e.note || ""}</Td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="flex items-center justify-between mt-3">
        <p className="text-sm text-neutral-600 dark:text-neutral-300">
          Total hours (completed): <span className="font-semibold">{totalHrs}</span>
        </p>
        <ExportCSVButton />
      </div>
    </div>
  );
}

function Th({ children }) {
  return <th className="text-left p-3 font-medium text-neutral-600 dark:text-neutral-300">{children}</th>;
}
function Td({ children }) {
  return <td className="p-3">{children}</td>;
}

function ExportCSVButton() {
  const { entries, employees } = useStore();

  const download = () => {
    const csv = buildCSV(entries, employees);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `time-entries-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <button
      onClick={download}
      className="inline-flex items-center gap-2 rounded-xl px-3 py-2 border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 text-neutral-800 dark:text-neutral-100 shadow-sm"
    >
      <FileDown size={16} /> Export CSV
    </button>
  );
}

// =======================
// People (Admin)
// =======================
function PeopleView() {
  const { employees, setEmployees } = useStore();
  const [name, setName] = useState("");

  const add = () => {
    if (!name.trim()) return;
    setEmployees((arr) => [{ id: uid(), name: name.trim() }, ...arr]);
    setName("");
  };
  const remove = (id) => setEmployees((arr) => arr.filter((e) => e.id !== id));
  const rename = (id, next) => setEmployees((arr) => arr.map((e) => (e.id === id ? { ...e, name: next } : e)));

  return (
    <Card title="People" subtitle="Manage employees (local list)">
      <div className="grid sm:grid-cols-3 gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Full name"
          className="rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2"
        />
        <button
          onClick={add}
          className="rounded-xl px-3 py-2 bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 shadow inline-flex items-center gap-2"
        >
          <Plus size={16} /> Add
        </button>
      </div>

      <ul className="mt-4 space-y-2">
        {employees.map((e) => (
          <EditableRow key={e.id} value={e.name} onChange={(v) => rename(e.id, v)} onDelete={() => remove(e.id)} />
        ))}
      </ul>
    </Card>
  );
}

function EditableRow({ value, onChange, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [val, setVal] = useState(value);
  useEffect(() => setVal(value), [value]);
  const commit = () => {
    const t = val.trim();
    onChange(t || value);
    setEditing(false);
  };
  return (
    <div className="flex items-center gap-2 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-3 py-2">
      {editing ? (
        <input
          value={val}
          onChange={(e) => setVal(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && commit()}
          onBlur={commit}
          autoFocus
          className="flex-1 bg-transparent outline-none"
        />
      ) : (
        <span className="flex-1" onDoubleClick={() => setEditing(true)}>
          {value}
        </span>
      )}
      <button onClick={() => setEditing(true)} className="px-2 py-1 rounded-lg border border-neutral-200 dark:border-neutral-800">
        <Edit3 size={16} />
      </button>
      <button onClick={onDelete} className="px-2 py-1 rounded-lg border border-neutral-200 dark:border-neutral-800">
        <Trash2 size={16} />
      </button>
    </div>
  );
}

// =======================
// Reports
// =======================
function ReportsView() {
  const { entries, employees } = useStore();
  const [empId, setEmpId] = useState("all");

  const filtered = useMemo(
    () => (empId === "all" ? entries : entries.filter((e) => e.employeeId === empId)),
    [entries, empId]
  );

  // Group by date
  const byDate = filtered.reduce((acc, e) => {
    const key = (e.inAt || "").slice(0, 10);
    (acc[key] = acc[key] || []).push(e);
    return acc;
  }, {});

  const days = Object.keys(byDate).sort().reverse();

  return (
    <Card title="Reports" subtitle="Filter & export entries">
      <div className="flex flex-wrap gap-2 mb-3">
        <select
          value={empId}
          onChange={(e) => setEmpId(e.target.value)}
          className="rounded-xl border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-900 px-3 py-2"
        >
          <option value="all">All employees</option>
          {employees.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name}
            </option>
          ))}
        </select>
        <ExportCSVButton />
      </div>

      {days.length === 0 && <p className="text-neutral-500">No entries yet.</p>}
      {days.map((d) => (
        <div key={d} className="mb-4">
          <h3 className="font-semibold mb-2">{d}</h3>
          <EntriesTable entries={byDate[d]} />
        </div>
      ))}
    </Card>
  );
}

// =======================
// Settings + Diagnostics (runtime tests)
// =======================
function SettingsView() {
  const [result, setResult] = useState(null);
  const [err, setErr] = useState(null);

  const run = () => {
    try {
      const r = runDiagnostics();
      setResult(r);
      setErr(null);
    } catch (e) {
      console.error(e);
      setErr(String(e?.message || e));
    }
  };

  return (
    <Card title="Settings" subtitle="Wire these to your backend when ready">
      <ul className="list-disc pl-5 text-sm text-neutral-600 dark:text-neutral-300 space-y-1 mb-4">
        <li>Add authentication (PIN, email, or kiosk mode)</li>
        <li>Sync to database (Supabase/Firebase/Postgres)</li>
        <li>Geo/timezone stamping if needed</li>
      </ul>

      <div className="rounded-2xl border border-neutral-200 dark:border-neutral-800 p-4">
        <div className="flex items-center gap-2 mb-2">
          <Bug size={16} />
          <h3 className="font-semibold">Diagnostics</h3>
        </div>
        <p className="text-sm text-neutral-600 dark:text-neutral-300 mb-3">
          Self-tests for CSV export, escaping, and rounding to nearest 15 minutes.
        </p>
        <button onClick={run} className="rounded-xl px-3 py-2 bg-neutral-900 text-white dark:bg-neutral-100 dark:text-neutral-900 shadow inline-flex items-center gap-2">
          Run diagnostics
        </button>
        {result && (
          <div className="mt-3 text-sm">
            <p className="text-emerald-600 dark:text-emerald-400 font-medium">All tests passed ({result.passed} checks).</p>
          </div>
        )}
        {err && (
          <div className="mt-3 text-sm text-rose-600 dark:text-rose-400">
            {err}
          </div>
        )}
      </div>
    </Card>
  );
}

// Simple runtime tests (no external libs)
function runDiagnostics() {
  const sampleEmployees = [
    { id: "e1", name: "Tester One" },
    { id: "e2", name: "Tester Two" },
  ];
  const sampleEntries = [
    { id: "x1", employeeId: "e1", inAt: "2025-01-01T09:00:00.000Z", outAt: "2025-01-01T17:30:00.000Z", job: "DC-01", note: "hello\nworld with \"quotes\"" },
    { id: "x2", employeeId: "e2", inAt: "2025-01-01T09:00:00.000Z", outAt: "2025-01-01T09:08:00.000Z", job: "SITE-A", note: "short shift" }, // 8 min -> rounds to 15 -> 0.25 hr
    { id: "x3", employeeId: "e2", inAt: "2025-01-01T09:00:00.000Z", outAt: "2025-01-01T10:07:00.000Z", job: "SITE-B", note: "67 min -> 60 min (1.00 hr)" }, // nearest 15 down
    { id: "x4", employeeId: "e2", inAt: "2025-01-01T09:00:00.000Z", outAt: "2025-01-01T10:08:00.000Z", job: "SITE-C", note: "68 min -> 75 min (1.25 hr)" }, // nearest 15 up
  ];

  // CSV correctness
  const csv = buildCSV(sampleEntries, sampleEmployees);
  const asserts = [];
  const assert = (cond, msg) => { if (!cond) throw new Error(msg); asserts.push(true); };

  // 1) Has header + at least one data row
  assert(csv.split("\n").length >= 2, "CSV should have at least 2 lines");
  // 2) Newlines in note replaced by spaces
  assert(csv.includes("hello world"), "Note should have newline replaced with space");
  // 3) Quotes are doubled inside fields
  assert(csv.includes('"hello world with ""quotes"""'), "Quotes should be escaped by doubling");
  // 4) Total quotes are balanced (even count)
  const q = (csv.match(/\"/g) || []).length; // count of double quotes
  assert(q % 2 === 0, "Total number of quotes should be even");

  // 5) Rounding tests (nearest 15 minutes)
  const h = (ia, oa) => (durationMs(ia, oa) / 1000 / 60 / 60).toFixed(2);
  assert(h("2025-01-01T09:00:00.000Z", "2025-01-01T09:08:00.000Z") === "0.25", "8 minutes should round up to 0.25 hr");
  assert(h("2025-01-01T09:00:00.000Z", "2025-01-01T10:07:00.000Z") === "1.00", "67 minutes should round down to 1.00 hr");
  assert(h("2025-01-01T09:00:00.000Z", "2025-01-01T10:08:00.000Z") === "1.25", "68 minutes should round up to 1.25 hr");

  return { passed: asserts.length };
}

// =======================
// Generic Card
// =======================
function Card({ title, subtitle, children }) {
  return (
    <div className="rounded-3xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 p-5 shadow-sm">
      <div className="mb-3">
        <h2 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">{title}</h2>
        {subtitle && <p className="text-sm text-neutral-500 dark:text-neutral-400">{subtitle}</p>}
      </div>
      <div className="text-neutral-800 dark:text-neutral-100">{children}</div>
    </div>
  );
}
