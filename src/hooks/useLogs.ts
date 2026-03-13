import { startTransition, useCallback, useEffect, useRef, useState } from "react";
import { stopLogStream, streamLogs } from "../services/ddevService";
import type { LogEvent, LogLine } from "../types/ddev";

const FLUSH_INTERVAL_MS = 50;
const FLUSH_BATCH_SIZE = 100;
const MAX_LOG_LINES = 2000;

export function useLogs(projectName: string) {
  const [lines, setLines] = useState<LogLine[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef(false);
  const pendingLinesRef = useRef<LogLine[]>([]);
  const flushTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nextLineIdRef = useRef(0);
  const streamIdRef = useRef(0);

  const flushPendingLines = useCallback(() => {
    if (flushTimeoutRef.current) {
      clearTimeout(flushTimeoutRef.current);
      flushTimeoutRef.current = null;
    }

    if (pendingLinesRef.current.length === 0) {
      return;
    }

    const pending = pendingLinesRef.current;
    pendingLinesRef.current = [];

    startTransition(() => {
      setLines((prev) => {
        const next = prev.concat(pending);
        return next.length > MAX_LOG_LINES
          ? next.slice(next.length - MAX_LOG_LINES)
          : next;
      });
    });
  }, []);

  const scheduleFlush = useCallback(() => {
    if (flushTimeoutRef.current) {
      return;
    }

    flushTimeoutRef.current = setTimeout(() => {
      flushPendingLines();
    }, FLUSH_INTERVAL_MS);
  }, [flushPendingLines]);

  const start = useCallback(
    async (service: string | null, follow: boolean) => {
      streamIdRef.current += 1;
      const streamId = streamIdRef.current;

      pendingLinesRef.current = [];
      if (flushTimeoutRef.current) {
        clearTimeout(flushTimeoutRef.current);
        flushTimeoutRef.current = null;
      }

      setLines([]);
      setError(null);
      setIsStreaming(true);
      abortRef.current = false;

      try {
        await streamLogs(projectName, service, follow, (event: LogEvent) => {
          if (abortRef.current || streamId !== streamIdRef.current) return;
          switch (event.type) {
            case "Line":
              pendingLinesRef.current.push({
                id: nextLineIdRef.current++,
                text: event.content ?? "",
              });
              if (pendingLinesRef.current.length >= FLUSH_BATCH_SIZE) {
                flushPendingLines();
              } else {
                scheduleFlush();
              }
              break;
            case "Error":
              flushPendingLines();
              setError(event.message ?? "Unknown error");
              break;
            case "Finished":
              flushPendingLines();
              if (streamId === streamIdRef.current) {
                setIsStreaming(false);
              }
              break;
          }
        });
      } catch (err) {
        if (streamId === streamIdRef.current) {
          setError(err instanceof Error ? err.message : String(err));
        }
      } finally {
        flushPendingLines();
        if (streamId === streamIdRef.current) {
          setIsStreaming(false);
        }
      }
    },
    [flushPendingLines, projectName, scheduleFlush],
  );

  const stop = useCallback(() => {
    abortRef.current = true;
    streamIdRef.current += 1;
    pendingLinesRef.current = [];
    if (flushTimeoutRef.current) {
      clearTimeout(flushTimeoutRef.current);
      flushTimeoutRef.current = null;
    }
    setIsStreaming(false);
    void stopLogStream().catch((err) => {
      setError(err instanceof Error ? err.message : String(err));
    });
  }, []);

  const clear = useCallback(() => {
    pendingLinesRef.current = [];
    if (flushTimeoutRef.current) {
      clearTimeout(flushTimeoutRef.current);
      flushTimeoutRef.current = null;
    }
    setLines([]);
    setError(null);
  }, []);

  useEffect(() => () => {
    abortRef.current = true;
    streamIdRef.current += 1;
    pendingLinesRef.current = [];
    if (flushTimeoutRef.current) {
      clearTimeout(flushTimeoutRef.current);
      flushTimeoutRef.current = null;
    }
    void stopLogStream();
  }, []);

  return { lines, isStreaming, error, start, stop, clear };
}
