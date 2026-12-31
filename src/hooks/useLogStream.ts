import { useEffect, useState } from 'react';
import { openLiveSocket } from '../services/liveSocket';
import { LogEntry } from '../types/api';

export function useLogStream(file: string) {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!file) return;
    setLogs([]);
    setConnected(false);

    return openLiveSocket({
      onConnectedChange: setConnected,
      onOpen: socket => socket.send(JSON.stringify({ type: 'view_file', payload: file })),
      onMessage: message => {
        if (message.type !== 'log' || message.payload?.filename !== file) return;
        setLogs(previous => [message.payload as LogEntry, ...previous].slice(0, 1000));
      }
    });
  }, [file]);

  return { logs, connected };
}
