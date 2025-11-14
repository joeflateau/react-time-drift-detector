export interface DriftEntry {
  id?: number;
  timestamp: number;
  performanceTime: number;
  performanceTimeRounded: number;
  dateTime: number;
  drift: number;
  timeOrigin: number;
  sessionId: string;
  pageInstanceId: string;
  note?: string;
}
