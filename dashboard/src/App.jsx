import { useState, useEffect, useCallback, useRef } from "react";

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
      const res = await fetch("/api/logs");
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
        const res = await fetch("/api/plc");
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
        const res = await fetch("/api/logs");
        if (res.ok && isMounted) {
          const logs = await res.json();
          setDbLogs(Array.isArray(logs) ? logs : []);
        }
      } catch (err) {
        console.error("Failed to fetch initial Atlas logs:", err);
      }
    })();

    const liveInterval = setInterval(pollLivePlc, 1000);

    const wsProtocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const ws = new WebSocket(`${wsProtocol}//${window.location.host}/ws/logs`);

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
    const nextMotorState = action === "START";

    ignorePollUntilRef.current = Date.now() + 1500;
    setPlcData((prev) => ({ ...prev, xMotorOnOff: nextMotorState }));

    try {
      await fetch("/api/plc/control", {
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
                WS: {wsConnected ? "LIVE" : "OFF"}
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