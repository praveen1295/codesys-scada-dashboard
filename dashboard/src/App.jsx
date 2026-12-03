import { useState, useEffect, useCallback, useRef } from "react";

// const API_BASE = import.meta.env.VITE_API_URL || "https://codesys-scada-backend.onrender.com";
// const WS_URL =
//   import.meta.env.VITE_WS_URL || "wss://codesys-scada-backend.onrender.com/ws/logs";

const API_BASE = import.meta.env.VITE_API_URL || "";
const WS_URL =
  import.meta.env.VITE_WS_URL ||
  `${window.location.protocol === "https:" ? "wss:" : "ws:"}//${window.location.host}/ws/logs`;

// Live PLC Ladder Logic Visualizer Component
function LadderLogicViewer({ plcData }) {
  const isMotorOn = Boolean(plcData.xMotorOnOff);
  const isStartPressed = Boolean(plcData.xStartBtn);
  const isStopPressed = Boolean(plcData.xStopBtn);

  // Power flow colors (Green when energized, Slate when de-energized)
  const railColor = "#10b981";
  const offWire = "#334155";
  const onWire = "#10b981";
  const stopWire = isStopPressed ? "#f43f5e" : isStartPressed || isMotorOn ? onWire : offWire;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-white">
            Live PLC Ladder Logic (PLC_PRG)
          </h2>
          <p className="text-xs text-slate-400">
            Real-time IEC 61131-3 power flow visualization • Start/Stop Latching, R_TRIG &amp; TON
          </p>
        </div>
        <span className="text-[11px] font-mono px-2.5 py-1 rounded bg-slate-950 border border-slate-800 text-emerald-400">
          SCAN: 100ms • {isMotorOn ? "ENERGIZED" : "IDLE"}
        </span>
      </div>

      <div className="bg-slate-950 border border-slate-800/90 rounded-lg p-3 overflow-x-auto">
        <svg
          viewBox="0 0 820 340"
          className="w-full min-w-[680px] h-auto font-mono select-none"
        >
          {/* Left Power Rail (L1) & Right Common Rail (N) */}
          <line x1="30" y1="15" x2="30" y2="325" stroke={railColor} strokeWidth="4" />
          <line x1="790" y1="15" x2="790" y2="325" stroke="#475569" strokeWidth="4" />

          {/* ==================== RUNG 1: LATCHING CIRCUIT ==================== */}
          <text x="42" y="26" fill="#64748b" fontSize="11">
            RUNG 1: Motor Start/Stop Seal-In (Latching) Circuit
          </text>

          {/* Feed from Left Rail to Start & Latch Contacts */}
          <line x1="30" y1="60" x2="95" y2="60" stroke={onWire} strokeWidth="3" />
          <line x1="65" y1="60" x2="65" y2="125" stroke={onWire} strokeWidth="3" />
          <line x1="65" y1="125" x2="95" y2="125" stroke={onWire} strokeWidth="3" />

          {/* NO Contact: xStartBtn */}
          <text x="115" y="42" fill={isStartPressed ? "#34d399" : "#94a3b8"} fontSize="11" textAnchor="middle">
            xStartBtn
          </text>
          <line x1="95" y1="48" x2="95" y2="72" stroke={isStartPressed ? onWire : "#94a3b8"} strokeWidth="3" />
          <line x1="135" y1="48" x2="135" y2="72" stroke={isStartPressed ? onWire : "#94a3b8"} strokeWidth="3" />
          {isStartPressed && (
            <rect x="98" y="51" width="34" height="18" fill="#10b981" fillOpacity="0.35" rx="2" />
          )}

          {/* NO Contact (Parallel Latch): xMotorOnOff */}
          <text x="115" y="107" fill={isMotorOn ? "#34d399" : "#94a3b8"} fontSize="11" textAnchor="middle">
            xMotorOnOff
          </text>
          <line x1="95" y1="113" x2="95" y2="137" stroke={isMotorOn ? onWire : "#94a3b8"} strokeWidth="3" />
          <line x1="135" y1="113" x2="135" y2="137" stroke={isMotorOn ? onWire : "#94a3b8"} strokeWidth="3" />
          {isMotorOn && (
            <rect x="98" y="116" width="34" height="18" fill="#10b981" fillOpacity="0.35" rx="2" />
          )}

          {/* Join Parallel Branch */}
          <line
            x1="135"
            y1="60"
            x2="260"
            y2="60"
            stroke={isStartPressed || isMotorOn ? onWire : offWire}
            strokeWidth="3"
          />
          <line
            x1="135"
            y1="125"
            x2="185"
            y2="125"
            stroke={isMotorOn ? onWire : offWire}
            strokeWidth="3"
          />
          <line
            x1="185"
            y1="60"
            x2="185"
            y2="125"
            stroke={isMotorOn ? onWire : offWire}
            strokeWidth="3"
          />

          {/* NC Contact: xStopBtn */}
          <text x="280" y="42" fill={isStopPressed ? "#fb7185" : "#94a3b8"} fontSize="11" textAnchor="middle">
            xStopBtn
          </text>
          <line x1="260" y1="48" x2="260" y2="72" stroke={!isStopPressed ? "#94a3b8" : "#f43f5e"} strokeWidth="3" />
          <line x1="300" y1="48" x2="300" y2="72" stroke={!isStopPressed ? "#94a3b8" : "#f43f5e"} strokeWidth="3" />
          {/* Diagonal slash for NC */}
          <line x1="266" y1="70" x2="294" y2="50" stroke={!isStopPressed ? "#94a3b8" : "#f43f5e"} strokeWidth="2.5" />
          {!isStopPressed && (isStartPressed || isMotorOn) && (
            <rect x="263" y="51" width="34" height="18" fill="#10b981" fillOpacity="0.35" rx="2" />
          )}

          {/* Wire to Output Coil */}
          <line x1="300" y1="60" x2="640" y2="60" stroke={stopWire} strokeWidth="3" />

          {/* Output Coil: ( xMotorOnOff ) */}
          <text x="665" y="38" fill={isMotorOn ? "#34d399" : "#94a3b8"} fontSize="11" textAnchor="middle">
            xMotorOnOff
          </text>
          <path
            d="M 648 46 Q 636 60 648 74"
            fill="none"
            stroke={isMotorOn ? onWire : "#94a3b8"}
            strokeWidth="3"
          />
          <path
            d="M 682 46 Q 694 60 682 74"
            fill="none"
            stroke={isMotorOn ? onWire : "#94a3b8"}
            strokeWidth="3"
          />
          {isMotorOn && (
            <circle cx="665" cy="60" r="12" fill="#10b981" fillOpacity="0.4" />
          )}
          <line x1="690" y1="60" x2="790" y2="60" stroke={isMotorOn ? onWire : offWire} strokeWidth="3" />

          {/* ==================== RUNG 2: CYCLE COUNTER ==================== */}
          <text x="42" y="172" fill="#64748b" fontSize="11">
            RUNG 2: Rising Edge Start Counter (R_TRIG + ADD)
          </text>
          <line x1="30" y1="205" x2="95" y2="205" stroke={onWire} strokeWidth="3" />

          {/* NO Contact: xMotorOnOff */}
          <text x="115" y="187" fill={isMotorOn ? "#34d399" : "#94a3b8"} fontSize="11" textAnchor="middle">
            xMotorOnOff
          </text>
          <line x1="95" y1="193" x2="95" y2="217" stroke={isMotorOn ? onWire : "#94a3b8"} strokeWidth="3" />
          <line x1="135" y1="193" x2="135" y2="217" stroke={isMotorOn ? onWire : "#94a3b8"} strokeWidth="3" />
          {isMotorOn && (
            <rect x="98" y="196" width="34" height="18" fill="#10b981" fillOpacity="0.35" rx="2" />
          )}

          <line x1="135" y1="205" x2="260" y2="205" stroke={isMotorOn ? onWire : offWire} strokeWidth="3" />

          {/* R_TRIG Block */}
          <rect
            x="260"
            y="185"
            width="110"
            height="40"
            rx="4"
            fill="#0f172a"
            stroke={isMotorOn ? onWire : "#475569"}
            strokeWidth="2"
          />
          <text x="315" y="209" fill="#e2e8f0" fontSize="12" fontWeight="bold" textAnchor="middle">
            R_TRIG
          </text>

          <line x1="370" y1="205" x2="460" y2="205" stroke={isMotorOn ? onWire : offWire} strokeWidth="3" />

          {/* ADD Counter Block */}
          <rect
            x="460"
            y="182"
            width="230"
            height="46"
            rx="4"
            fill="#0f172a"
            stroke={isMotorOn ? "#38bdf8" : "#475569"}
            strokeWidth="2"
          />
          <text x="575" y="202" fill="#38bdf8" fontSize="11" fontWeight="bold" textAnchor="middle">
            ADD (iCycleCount + 1)
          </text>
          <text x="575" y="219" fill="#f8fafc" fontSize="12" textAnchor="middle">
            COUNT = {plcData.iCycleCount ?? 0}
          </text>

          <line x1="690" y1="205" x2="790" y2="205" stroke={isMotorOn ? onWire : offWire} strokeWidth="3" />

          {/* ==================== RUNG 3: RUN-TIME TIMER ==================== */}
          <text x="42" y="262" fill="#64748b" fontSize="11">
            RUNG 3: 1-Second Pulse Timer &amp; Run-Time Accumulator (TON)
          </text>
          <line x1="30" y1="295" x2="95" y2="295" stroke={onWire} strokeWidth="3" />

          {/* NO Contact: xMotorOnOff */}
          <text x="115" y="277" fill={isMotorOn ? "#34d399" : "#94a3b8"} fontSize="11" textAnchor="middle">
            xMotorOnOff
          </text>
          <line x1="95" y1="283" x2="95" y2="307" stroke={isMotorOn ? onWire : "#94a3b8"} strokeWidth="3" />
          <line x1="135" y1="283" x2="135" y2="307" stroke={isMotorOn ? onWire : "#94a3b8"} strokeWidth="3" />
          {isMotorOn && (
            <rect x="98" y="286" width="34" height="18" fill="#10b981" fillOpacity="0.35" rx="2" />
          )}

          <line x1="135" y1="295" x2="260" y2="295" stroke={isMotorOn ? onWire : offWire} strokeWidth="3" />

          {/* TON Timer Block */}
          <rect
            x="260"
            y="275"
            width="110"
            height="40"
            rx="4"
            fill="#0f172a"
            stroke={isMotorOn ? "#fbbf24" : "#475569"}
            strokeWidth="2"
          />
          <text x="315" y="294" fill="#fbbf24" fontSize="11" fontWeight="bold" textAnchor="middle">
            TON (T#1S)
          </text>
          <text x="315" y="308" fill="#94a3b8" fontSize="10" textAnchor="middle">
            {isMotorOn ? "TIMING..." : "PT: 1000ms"}
          </text>

          <line x1="370" y1="295" x2="460" y2="295" stroke={isMotorOn ? onWire : offWire} strokeWidth="3" />

          {/* ADD RunSeconds Block */}
          <rect
            x="460"
            y="272"
            width="230"
            height="46"
            rx="4"
            fill="#0f172a"
            stroke={isMotorOn ? "#fbbf24" : "#475569"}
            strokeWidth="2"
          />
          <text x="575" y="292" fill="#fbbf24" fontSize="11" fontWeight="bold" textAnchor="middle">
            ADD (diRunSeconds + 1)
          </text>
          <text x="575" y="309" fill="#f8fafc" fontSize="12" textAnchor="middle">
            ELAPSED = {plcData.diRunSeconds ?? 0}s
          </text>

          <line x1="690" y1="295" x2="790" y2="295" stroke={isMotorOn ? onWire : offWire} strokeWidth="3" />
        </svg>
      </div>
    </div>
  );
}

export default function App() {
  const [plcData, setPlcData] = useState({
    xMotorOnOff: false,
    xStartBtn: false,
    xStopBtn: false,
    iCycleCount: 0,
    diRunSeconds: 0,
    status: "waiting",
  });

  const [dbLogs, setDbLogs] = useState([]);
  const [wsConnected, setWsConnected] = useState(false);
  const [loadingAction, setLoadingAction] = useState(false);

  // बटन क्लिक के बाद 1.5 सेकंड तक पुराने पोलिंग डेटा को रोकने के लिए
  const ignorePollUntilRef = useRef(0);

  const formatRunTime = (totalSeconds) => {
    const safeSecs = Number(totalSeconds) || 0;
    const hrs = String(Math.floor(safeSecs / 3600)).padStart(2, "0");
    const mins = String(Math.floor((safeSecs % 3600) / 60)).padStart(2, "0");
    const secs = String(safeSecs % 60).padStart(2, "0");
    return `${hrs}:${mins}:${secs}`;
  };

  const handleManualSync = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/logs`);
      if (res.ok) {
        const logs = await res.json();
        setDbLogs(Array.isArray(logs) ? logs : []);
      }
    } catch (err) {
      console.error("Failed to fetch Atlas logs:", err);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;

    const pollLivePlc = async () => {
      if (Date.now() < ignorePollUntilRef.current) return;

      try {
        const res = await fetch(`${API_BASE}/api/plc`);
        if (res.ok && isMounted) {
          const data = await res.json();
          setPlcData(data);
        }
      } catch {
        if (isMounted) {
          setPlcData((prev) => ({ ...prev, status: "disconnected" }));
        }
      }
    };

    (async () => {
      await pollLivePlc();
      try {
        const res = await fetch(`${API_BASE}/api/logs`);
        if (res.ok && isMounted) {
          const logs = await res.json();
          setDbLogs(Array.isArray(logs) ? logs : []);
        }
      } catch (err) {
        console.error("Failed to fetch initial Atlas logs:", err);
      }
    })();

    const liveInterval = setInterval(pollLivePlc, 1000);
    const ws = new WebSocket(WS_URL);

    ws.onopen = () => {
      if (isMounted) setWsConnected(true);
    };
    ws.onclose = () => {
      if (isMounted) setWsConnected(false);
    };
    ws.onerror = () => {
      if (isMounted) setWsConnected(false);
    };
    ws.onmessage = (event) => {
      try {
        const newLog = JSON.parse(event.data);
        if (isMounted) {
          setDbLogs((prev) => [newLog, ...prev.slice(0, 9)]);
        }
      } catch (err) {
        console.error("WebSocket JSON parse error:", err);
      }
    };

    return () => {
      isMounted = false;
      clearInterval(liveInterval);
      ws.close();
    };
  }, []);

  const handleControl = async (action) => {
    setLoadingAction(true);
    const isStart = action === "START";

    ignorePollUntilRef.current = Date.now() + 1500;

    // UI और Ladder डायग्राम में बटन पल्स को तुरंत दिखाएं
    setPlcData((prev) => ({
      ...prev,
      xMotorOnOff: isStart,
      xStartBtn: isStart,
      xStopBtn: !isStart,
      iCycleCount: isStart && !prev.xMotorOnOff ? (prev.iCycleCount || 0) + 1 : prev.iCycleCount,
    }));

    // 450ms बाद momentary push-button रिलीज़ दिखाएं
    setTimeout(() => {
      setPlcData((prev) => ({
        ...prev,
        xStartBtn: false,
        xStopBtn: false,
      }));
    }, 450);

    try {
      await fetch(`${API_BASE}/api/plc/control`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
    } catch (err) {
      console.error("Control error:", err);
    } finally {
      setLoadingAction(false);
    }
  };

  const isRunning = Boolean(plcData.xMotorOnOff);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 font-sans">
      <div className="max-w-5xl mx-auto space-y-6">
        
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-5 rounded-xl">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              SCADA Motor Control &amp; Telemetry
            </h1>
            <p className="text-sm text-slate-400">
              CODESYS SoftPLC • OPC-UA • Node-RED • MongoDB Atlas • WebSocket
            </p>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 bg-slate-950 px-3.5 py-2 rounded-full border border-slate-800">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  wsConnected ? "bg-sky-400 animate-pulse" : "bg-slate-600"
                }`}
              />
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                WEBSOCKET: {wsConnected ? "LIVE" : "OFF"}
              </span>
            </div>

            <div className="flex items-center gap-2 bg-slate-950 px-3.5 py-2 rounded-full border border-slate-800">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  plcData.status === "connected"
                    ? "bg-emerald-500 animate-pulse"
                    : "bg-rose-500"
                }`}
              />
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                PLC: {plcData.status}
              </span>
            </div>
          </div>
        </div>

        {/* Telemetry KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl">
            <p className="text-xs uppercase tracking-wider text-slate-400">Motor Status</p>
            <div className="mt-2 flex items-center gap-3">
              <span
                className={`px-3 py-1 rounded-md text-sm font-bold ${
                  isRunning
                    ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                    : "bg-slate-800 text-slate-400 border border-slate-700"
                }`}
              >
                {isRunning ? "RUNNING" : "STOPPED"}
              </span>
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl">
            <p className="text-xs uppercase tracking-wider text-slate-400">Start Cycles</p>
            <p className="mt-2 text-3xl font-mono font-bold text-sky-400">
              {plcData.iCycleCount ?? 0}
            </p>
          </div>

          <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl">
            <p className="text-xs uppercase tracking-wider text-slate-400">Total Run-Time</p>
            <p className="mt-2 text-3xl font-mono font-bold text-amber-400">
              {formatRunTime(plcData.diRunSeconds)}
            </p>
          </div>
        </div>

        {/* Control Panel */}
        <div className="bg-slate-900 border border-slate-800 p-5 rounded-xl flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-white">Operator Controls</h2>
            <p className="text-xs text-slate-400">Send momentary pulse command to PLC_PRG</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => handleControl("START")}
              disabled={loadingAction || isRunning}
              className="px-6 py-2.5 rounded-lg font-semibold text-sm bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed transition"
            >
              START MOTOR
            </button>
            <button
              onClick={() => handleControl("STOP")}
              disabled={loadingAction || !isRunning}
              className="px-6 py-2.5 rounded-lg font-semibold text-sm bg-rose-600 hover:bg-rose-500 disabled:opacity-40 disabled:cursor-not-allowed transition"
            >
              STOP MOTOR
            </button>
          </div>
        </div>

        {/* Live Ladder Logic Diagram */}
        <LadderLogicViewer plcData={plcData} />

        {/* MongoDB Atlas Historical Event Table */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <div className="p-5 border-b border-slate-800 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-white">
                Cloud Event History (MongoDB Atlas)
              </h2>
              <p className="text-xs text-slate-400">
                Real-time stream via WebSocket + persisted records from scada_db.motor_logs
              </p>
            </div>
            <button
              onClick={handleManualSync}
              className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 px-3 py-1.5 rounded-md border border-slate-700 transition"
            >
              Sync DB
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="bg-slate-950/60 text-slate-400 text-xs uppercase border-b border-slate-800">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Event / State</th>
                  <th className="py-3 px-4">Cycle Count</th>
                  <th className="py-3 px-4">Run-Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {dbLogs.length === 0 ? (
                  <tr>
                    <td colSpan="4" className="py-6 text-center text-slate-500">
                      No logs found in MongoDB Atlas yet.
                    </td>
                  </tr>
                ) : (
                  dbLogs.map((log, idx) => (
                    <tr key={log._id || idx} className="hover:bg-slate-800/40">
                      <td className="py-3 px-4 font-mono text-xs text-slate-300">
                        {log.recordedAt
                          ? new Date(log.recordedAt).toLocaleString("en-IN")
                          : "-"}
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2.5 py-0.5 rounded text-xs font-medium ${
                            log.xMotorOnOff
                              ? "bg-emerald-500/15 text-emerald-400"
                              : "bg-rose-500/15 text-rose-400"
                          }`}
                        >
                          {log.event || (log.xMotorOnOff ? "MOTOR_STARTED" : "MOTOR_STOPPED")}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-sky-400">
                        {log.iCycleCount ?? 0}
                      </td>
                      <td className="py-3 px-4 font-mono text-amber-400">
                        {formatRunTime(log.diRunSeconds ?? 0)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}