import { useCallback, useEffect, useRef, useState } from "react";
import { DriftEntry } from "../types";
import {
  clearAllDriftEntries,
  getAllDriftEntries,
  saveDriftEntry,
  updateDriftEntry,
} from "../utils/driftStorage";
import { getPageIdentity } from "../utils/pageIdentity";

const useTimeDrift = (
  checkIntervalMs: number = 100,
  driftThreshold: number = 1.25
) => {
  const [currentDrift, setCurrentDrift] = useState<number>(0);
  const [driftEntries, setDriftEntries] = useState<DriftEntry[]>([]);
  const [performanceTime, setPerformanceTime] = useState<number>(0);
  const [performanceTimeRounded, setPerformanceTimeRounded] =
    useState<number>(0);
  const [dateTime, setDateTime] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const previousDriftRef = useRef<number | null>(null);

  // Load entries from IndexedDB on mount
  useEffect(() => {
    const loadEntries = async () => {
      try {
        const entries = await getAllDriftEntries();
        setDriftEntries(entries);
        if (entries.length > 0) {
          // Set the previous drift to the last entry's drift
          previousDriftRef.current = entries[entries.length - 1].drift;
        }
      } catch (error) {
        console.error("Failed to load drift entries:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadEntries();
  }, []);

  const calculateDrift = useCallback(() => {
    const timeOrigin = performance.timeOrigin;
    const perfTime = performance.now() + timeOrigin;
    const perfTimeRounded = Math.floor(perfTime);
    const dateNow = Date.now();
    const drift = perfTimeRounded - dateNow;

    setPerformanceTime(perfTime);
    setPerformanceTimeRounded(perfTimeRounded);
    setDateTime(dateNow);
    setCurrentDrift(drift);

    // Detect drift: either first reading or significant change
    const shouldLog =
      previousDriftRef.current === null ||
      Math.abs(drift - previousDriftRef.current) >= driftThreshold;

    if (shouldLog) {
      const { sessionId, pageInstanceId } = getPageIdentity();

      const entry: DriftEntry = {
        timestamp: dateNow,
        performanceTime: perfTime,
        performanceTimeRounded: perfTimeRounded,
        dateTime: dateNow,
        drift: drift,
        timeOrigin: timeOrigin,
        sessionId,
        pageInstanceId,
      };

      // Save to IndexedDB and get the auto-generated ID
      saveDriftEntry(entry)
        .then((id) => {
          const entryWithId = { ...entry, id };
          setDriftEntries((prevEntries) => {
            // Replace the entry without ID with the one that has the ID
            const newEntries = [...prevEntries];
            newEntries[newEntries.length - 1] = entryWithId;
            return newEntries;
          });
        })
        .catch((error) => {
          console.error("Failed to save drift entry:", error);
        });

      // Add entry to state immediately (ID will be updated when save completes)
      setDriftEntries((prevEntries) => [...prevEntries, entry]);

      console.log(
        `Drift detected: ${drift.toFixed(3)} ms at ${new Date(
          dateNow
        ).toISOString()}`
      );
      previousDriftRef.current = drift;
    }
  }, [driftThreshold]);

  const clearEntries = useCallback(async () => {
    try {
      await clearAllDriftEntries();
      setDriftEntries([]);
      previousDriftRef.current = null;
    } catch (error) {
      console.error("Failed to clear drift entries:", error);
    }
  }, []);

  const updateEntry = useCallback(
    async (entryId: number, note: string) => {
      try {
        const entryIndex = driftEntries.findIndex((e) => e.id === entryId);
        if (entryIndex === -1) return;

        const updatedEntry = { ...driftEntries[entryIndex], note };
        await updateDriftEntry(updatedEntry);

        setDriftEntries((prevEntries) =>
          prevEntries.map((e) => (e.id === entryId ? updatedEntry : e))
        );
      } catch (error) {
        console.error("Failed to update drift entry:", error);
      }
    },
    [driftEntries]
  );

  useEffect(() => {
    // Wait for entries to load before starting drift detection
    if (isLoading) return;

    // Initial calculation
    calculateDrift();

    const interval = setInterval(calculateDrift, checkIntervalMs);
    return () => clearInterval(interval);
  }, [calculateDrift, checkIntervalMs, isLoading]);

  return {
    currentDrift,
    driftEntries,
    performanceTime,
    performanceTimeRounded,
    dateTime,
    clearEntries,
    updateEntry,
    isLoading,
  };
};

export default useTimeDrift;
