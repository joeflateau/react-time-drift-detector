import Papa from "papaparse";
import prettyMilliseconds from "pretty-ms";
import React, { useState } from "react";
import useTimeDrift from "../hooks/useTimeDrift";

const TimeDriftDetector: React.FC = () => {
  const [checkInterval, setCheckInterval] = useState<number>(100);
  const [driftThreshold, setDriftThreshold] = useState<number>(1.25);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingNote, setEditingNote] = useState<string>("");

  const {
    currentDrift,
    driftEntries,
    performanceTime,
    performanceTimeRounded,
    dateTime,
    clearEntries,
    updateEntry,
    isLoading,
  } = useTimeDrift(checkInterval, driftThreshold);

  const formatTime = (timestamp: number) => {
    const date = new Date(timestamp);
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    const hours24 = date.getHours();
    const hours12 = hours24 % 12 || 12;
    const ampm = hours24 >= 12 ? "PM" : "AM";
    const minutes = String(date.getMinutes()).padStart(2, "0");
    const seconds = String(date.getSeconds()).padStart(2, "0");
    const ms = String(date.getMilliseconds()).padStart(3, "0");
    return `${year}-${month}-${day} ${hours12}:${minutes}:${seconds}.${ms} ${ampm}`;
  };

  const formatNumber = (num: number) => {
    return num.toFixed(3);
  };

  const formatInteger = (num: number) => {
    return num.toFixed(0);
  };

  const handleStartEdit = (
    entryId: number | undefined,
    currentNote: string | undefined
  ) => {
    if (entryId !== undefined) {
      setEditingId(entryId);
      setEditingNote(currentNote || "");
    }
  };

  const handleSaveNote = async (entryId: number) => {
    await updateEntry(entryId, editingNote);
    setEditingId(null);
    setEditingNote("");
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setEditingNote("");
  };

  const handleExport = () => {
    // Prepare data for CSV export
    const data = driftEntries.map((entry, index) => {
      const prevEntry = driftEntries[index - 1];
      const driftChange = prevEntry ? entry.drift - prevEntry.drift : "";

      return {
        "#": driftEntries.length - index,
        "Performance Time (Raw)": formatTime(entry.performanceTime),
        "Performance Time (Floored)": formatTime(entry.performanceTimeRounded),
        "Date.now()": formatTime(entry.dateTime),
        "Drift (ms)": entry.drift,
        "Drift Change (ms)": driftChange,
        "Time Origin":
          entry.timeOrigin !== undefined ? formatTime(entry.timeOrigin) : "N/A",
        "Page ID": entry.sessionId || "N/A",
        "bfcache Instance ID": entry.pageInstanceId || "N/A",
        Note: entry.note || "",
      };
    });

    // Convert to CSV using papaparse
    const csv = Papa.unparse(data);

    // Create download link
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute(
      "download",
      `time-drift-entries-${new Date().toISOString()}.csv`
    );
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Group entries by sessionId, then by pageInstanceId
  const groupedEntries = React.useMemo(() => {
    const sessions = new Map<string, Map<string, typeof driftEntries>>();

    driftEntries.forEach((entry) => {
      const sessionId = entry.sessionId || "unknown";
      const pageInstanceId = entry.pageInstanceId || "unknown";

      if (!sessions.has(sessionId)) {
        sessions.set(sessionId, new Map());
      }

      const sessionGroup = sessions.get(sessionId)!;
      if (!sessionGroup.has(pageInstanceId)) {
        sessionGroup.set(pageInstanceId, []);
      }

      sessionGroup.get(pageInstanceId)!.push(entry);
    });

    return sessions;
  }, [driftEntries]);

  return (
    <div className="min-h-screen bg-gray-100 py-8 px-4">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">
            Time Drift Detector
          </h1>
          <p className="text-gray-600">
            Monitoring drift between{" "}
            <code className="bg-gray-100 px-2 py-1 rounded">
              performance.now() + performance.timeOrigin
            </code>{" "}
            and{" "}
            <code className="bg-gray-100 px-2 py-1 rounded">Date.now()</code>
          </p>
        </div>

        {/* Current Status */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">
            Current Status
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-blue-50 p-4 rounded-lg">
              <div className="text-sm text-gray-600 mb-1">
                Performance Time (Raw)
              </div>
              <div className="text-lg font-mono font-semibold text-blue-700">
                {performanceTime.toFixed(3)} ms
              </div>
            </div>
            <div className="bg-purple-50 p-4 rounded-lg">
              <div className="text-sm text-gray-600 mb-1">
                Performance Time (Floored)
              </div>
              <div className="text-lg font-mono font-semibold text-purple-700">
                {performanceTimeRounded.toFixed(0)} ms
              </div>
            </div>
            <div className="bg-green-50 p-4 rounded-lg">
              <div className="text-sm text-gray-600 mb-1">Date.now()</div>
              <div className="text-lg font-mono font-semibold text-green-700">
                {dateTime.toFixed(0)} ms
              </div>
            </div>
            <div
              className={`p-4 rounded-lg ${
                Math.abs(currentDrift) > 1 ? "bg-red-50" : "bg-gray-50"
              }`}
            >
              <div className="text-sm text-gray-600 mb-1">Current Drift</div>
              <div
                className={`text-lg font-mono font-semibold ${
                  Math.abs(currentDrift) > 1 ? "text-red-700" : "text-gray-700"
                }`}
              >
                {currentDrift >= 0 ? "+" : ""}
                {formatInteger(currentDrift)} ms
              </div>
            </div>
          </div>
        </div>

        {/* Settings */}
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">Settings</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Check Interval: {checkInterval} ms
              </label>
              <input
                type="range"
                min="50"
                max="1000"
                step="50"
                value={checkInterval}
                onChange={(e) => setCheckInterval(Number(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Drift Threshold: {driftThreshold} ms
              </label>
              <input
                type="range"
                min="0.1"
                max="10"
                step="0.1"
                value={driftThreshold}
                onChange={(e) => setDriftThreshold(Number(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Drift Entries */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-semibold text-gray-800">
              Drift Entries ({driftEntries.length})
              {isLoading && (
                <span className="ml-2 text-sm text-gray-500">(Loading...)</span>
              )}
            </h2>
            <div className="flex gap-2">
              <button
                onClick={handleExport}
                disabled={isLoading || driftEntries.length === 0}
                className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Export CSV
              </button>
              <button
                onClick={clearEntries}
                disabled={isLoading}
                className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Clear Entries
              </button>
            </div>
          </div>

          {isLoading ? (
            <div className="text-center text-gray-500 py-8">
              Loading drift entries from IndexedDB...
            </div>
          ) : driftEntries.length === 0 ? (
            <div className="text-center text-gray-500 py-8">
              No drift entries detected yet. Waiting for drift changes...
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      #
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Perf Time (Raw)
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Perf Time (Floored)
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Date.now()
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Drift
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Drift Change
                    </th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Time Origin
                    </th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Note
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white">
                  {Array.from(groupedEntries.entries())
                    .reverse()
                    .map(([sessionId, pageInstances], sessionIndex) => (
                      <React.Fragment key={sessionId}>
                        {/* Page Header */}
                        <tr className="bg-indigo-50">
                          <td
                            colSpan={8}
                            className="px-4 py-2 text-sm font-semibold text-indigo-900"
                          >
                            Page: {sessionId.substring(0, 8)}...
                          </td>
                        </tr>

                        {/* bfcache Instance Groups within Page */}
                        {Array.from(pageInstances.entries())
                          .reverse()
                          .map(([pageInstanceId, entries]) => (
                            <React.Fragment
                              key={`${sessionId}-${pageInstanceId}`}
                            >
                              {/* bfcache Instance Header */}
                              <tr className="bg-blue-50">
                                <td
                                  colSpan={8}
                                  className="px-4 py-1 text-xs font-medium text-blue-800 pl-8"
                                >
                                  bfcache Instance:{" "}
                                  {pageInstanceId.substring(0, 8)}... (
                                  {entries.length}{" "}
                                  {entries.length === 1 ? "entry" : "entries"})
                                </td>
                              </tr>

                              {/* Entries for this bfcache Instance */}
                              {entries
                                .slice()
                                .reverse()
                                .map((entry, index) => {
                                  const reversedEntries = entries
                                    .slice()
                                    .reverse();
                                  const prevEntry = reversedEntries[index + 1];
                                  const driftChange = prevEntry
                                    ? entry.drift - prevEntry.drift
                                    : null;
                                  const timeOriginChanged =
                                    prevEntry &&
                                    entry.timeOrigin !== prevEntry.timeOrigin;
                                  const sessionChanged =
                                    prevEntry &&
                                    entry.sessionId !== prevEntry.sessionId;
                                  const pageInstanceChanged =
                                    prevEntry &&
                                    entry.pageInstanceId !==
                                      prevEntry.pageInstanceId;

                                  const hasNote =
                                    entry.note || editingId === entry.id;
                                  const cellPadding = hasNote
                                    ? "pt-3 pb-1"
                                    : "py-3";

                                  return (
                                    <React.Fragment
                                      key={driftEntries.length - index}
                                    >
                                      <tr className="hover:bg-gray-50">
                                        <td
                                          className={`px-4 whitespace-nowrap text-sm text-gray-500 ${cellPadding}`}
                                        >
                                          {driftEntries.length - index}
                                        </td>
                                        <td
                                          className={`px-4 whitespace-nowrap text-sm font-mono text-right text-blue-600 ${cellPadding}`}
                                        >
                                          <div className="text-[9px] text-gray-400 leading-tight mb-0.5">
                                            {formatTime(entry.performanceTime)}
                                          </div>
                                          <div>
                                            {formatNumber(
                                              entry.performanceTime
                                            )}
                                          </div>
                                        </td>
                                        <td
                                          className={`px-4 whitespace-nowrap text-sm font-mono text-right text-purple-600 ${cellPadding}`}
                                        >
                                          <div className="text-[9px] text-gray-400 leading-tight mb-0.5">
                                            {formatTime(
                                              entry.performanceTimeRounded
                                            )}
                                          </div>
                                          <div>
                                            {formatInteger(
                                              entry.performanceTimeRounded
                                            )}
                                          </div>
                                        </td>
                                        <td
                                          className={`px-4 whitespace-nowrap text-sm font-mono text-right text-green-600 ${cellPadding}`}
                                        >
                                          <div className="text-[9px] text-gray-400 leading-tight mb-0.5">
                                            {formatTime(entry.dateTime)}
                                          </div>
                                          <div>
                                            {formatInteger(entry.dateTime)}
                                          </div>
                                        </td>
                                        <td
                                          className={`px-4 whitespace-nowrap text-sm font-mono text-right font-semibold ${cellPadding} ${
                                            Math.abs(entry.drift) > 1
                                              ? "text-red-600"
                                              : "text-gray-600"
                                          }`}
                                        >
                                          <div className="text-[9px] text-gray-400 leading-tight mb-0.5 font-normal">
                                            {prettyMilliseconds(
                                              Math.abs(entry.drift)
                                            )}
                                          </div>
                                          <div>
                                            {entry.drift >= 0 ? "+" : ""}
                                            {formatInteger(entry.drift)} ms
                                          </div>
                                        </td>
                                        <td
                                          className={`px-4 whitespace-nowrap text-sm font-mono text-right font-semibold ${cellPadding} ${
                                            driftChange === null
                                              ? "text-gray-400"
                                              : Math.abs(driftChange) > 1
                                              ? "text-orange-600"
                                              : "text-gray-600"
                                          }`}
                                        >
                                          <div className="text-[9px] text-gray-400 leading-tight mb-0.5 font-normal">
                                            {driftChange !== null
                                              ? prettyMilliseconds(
                                                  Math.abs(driftChange)
                                                )
                                              : "—"}
                                          </div>
                                          <div>
                                            {driftChange === null
                                              ? "—"
                                              : `${
                                                  driftChange >= 0 ? "+" : ""
                                                }${formatInteger(
                                                  driftChange
                                                )} ms`}
                                          </div>
                                        </td>
                                        <td
                                          className={`px-4 whitespace-nowrap text-sm font-mono text-right ${cellPadding} ${
                                            timeOriginChanged
                                              ? "text-red-600 font-bold"
                                              : entry.timeOrigin === undefined
                                              ? "text-gray-400 italic"
                                              : "text-gray-600"
                                          }`}
                                        >
                                          <div className="text-[9px] text-gray-400 leading-tight mb-0.5 font-normal">
                                            {entry.timeOrigin !== undefined
                                              ? formatTime(entry.timeOrigin)
                                              : "—"}
                                          </div>
                                          <div>
                                            {entry.timeOrigin !== undefined
                                              ? formatInteger(entry.timeOrigin)
                                              : "N/A"}
                                            {timeOriginChanged && " ⚠️"}
                                          </div>
                                        </td>
                                        <td
                                          className={`px-4 text-sm text-gray-900 ${cellPadding}`}
                                        >
                                          <button
                                            onClick={() =>
                                              handleStartEdit(
                                                entry.id,
                                                entry.note
                                              )
                                            }
                                            className="text-blue-500 hover:text-blue-700 text-xs"
                                          >
                                            {entry.note ? "Edit" : "Add"} Note
                                          </button>
                                        </td>
                                      </tr>
                                      {/* Note row */}
                                      {entry.note || editingId === entry.id ? (
                                        <tr className="border-b border-gray-200">
                                          <td></td>
                                          <td
                                            colSpan={7}
                                            className="px-4 pb-3 pt-1"
                                          >
                                            {editingId === entry.id ? (
                                              <div className="flex items-center gap-2">
                                                <input
                                                  type="text"
                                                  value={editingNote}
                                                  onChange={(e) =>
                                                    setEditingNote(
                                                      e.target.value
                                                    )
                                                  }
                                                  onKeyDown={(e) => {
                                                    if (
                                                      e.key === "Enter" &&
                                                      entry.id
                                                    ) {
                                                      handleSaveNote(entry.id);
                                                    } else if (
                                                      e.key === "Escape"
                                                    ) {
                                                      handleCancelEdit();
                                                    }
                                                  }}
                                                  className="flex-1 px-2 py-1 border border-gray-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                                                  placeholder="Add a note..."
                                                  autoFocus
                                                />
                                                <button
                                                  onClick={() =>
                                                    entry.id &&
                                                    handleSaveNote(entry.id)
                                                  }
                                                  className="px-3 py-1 bg-blue-500 text-white rounded text-sm hover:bg-blue-600"
                                                >
                                                  Save
                                                </button>
                                                <button
                                                  onClick={handleCancelEdit}
                                                  className="px-3 py-1 bg-gray-300 text-gray-700 rounded text-sm hover:bg-gray-400"
                                                >
                                                  Cancel
                                                </button>
                                              </div>
                                            ) : (
                                              <div className="text-sm text-gray-700 italic">
                                                {entry.note}
                                              </div>
                                            )}
                                          </td>
                                        </tr>
                                      ) : (
                                        <tr className="border-b border-gray-200" />
                                      )}
                                    </React.Fragment>
                                  );
                                })}
                            </React.Fragment>
                          ))}
                      </React.Fragment>
                    ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Information */}
        <div className="bg-blue-50 rounded-lg p-6 mt-6">
          <h3 className="text-lg font-semibold text-blue-900 mb-2">
            ℹ️ About Time Drift
          </h3>
          <p className="text-blue-800 text-sm">
            This application monitors the difference between two JavaScript
            timing APIs:
          </p>
          <ul className="list-disc list-inside text-blue-800 text-sm mt-2 space-y-1">
            <li>
              <strong>performance.now() + performance.timeOrigin</strong>:
              High-resolution time relative to page load, converted to Unix
              timestamp
            </li>
            <li>
              <strong>Date.now()</strong>: Current Unix timestamp from the
              system clock
            </li>
          </ul>
          <p className="text-blue-800 text-sm mt-2">
            Drift can occur due to system clock adjustments, NTP
            synchronization, or browser-specific timing implementations. The app
            creates an entry whenever the drift changes by more than the
            configured threshold.
          </p>
        </div>

        {/* Common Drift Scenarios */}
        <div className="bg-amber-50 rounded-lg p-6 mt-6">
          <h3 className="text-lg font-semibold text-amber-900 mb-3">
            🔍 Common Scenarios Where Drift Occurs
          </h3>
          <div className="space-y-4">
            <div>
              <h4 className="text-sm font-semibold text-amber-900 mb-1">
                💻 System Sleep/Wake
              </h4>
              <p className="text-amber-800 text-sm">
                When your computer goes to sleep and wakes up, the system clock
                may jump forward by the sleep duration, while
                performance.timeOrigin remains anchored to when the page loaded.
                This often causes significant drift.
              </p>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-amber-900 mb-1">
                🌐 NTP (Network Time Protocol) Synchronization
              </h4>
              <p className="text-amber-800 text-sm">
                Your operating system periodically synchronizes with internet
                time servers. When this happens, Date.now() may suddenly jump
                forward or backward, while performance time continues
                unaffected.
              </p>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-amber-900 mb-1">
                ⏰ Manual Clock Adjustments
              </h4>
              <p className="text-amber-800 text-sm">
                If you manually change your system time (e.g., changing time
                zones, daylight saving time, or manually setting the clock),
                Date.now() will reflect the change immediately while performance
                time stays constant.
              </p>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-amber-900 mb-1">
                🖥️ Virtual Machine Time Sync
              </h4>
              <p className="text-amber-800 text-sm">
                VMs often synchronize their time with the host machine. When the
                host time changes or the VM is paused and resumed, the system
                clock can jump, creating drift with performance time.
              </p>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-amber-900 mb-1">
                🕐 Clock Skew Correction
              </h4>
              <p className="text-amber-800 text-sm">
                Operating systems may gradually adjust the system clock speed to
                correct drift (called "slewing"). This creates small, gradual
                changes in drift over time rather than sudden jumps.
              </p>
            </div>

            <div>
              <h4 className="text-sm font-semibold text-amber-900 mb-1">
                🔬 Testing Tip
              </h4>
              <p className="text-amber-800 text-sm">
                To test drift detection, try: manually changing your system time
                in settings, putting your computer to sleep for a few seconds,
                or adjusting your time zone. You should see drift entries appear
                in the table.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TimeDriftDetector;
