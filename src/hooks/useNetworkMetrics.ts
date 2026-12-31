import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { openLiveSocket } from '../services/liveSocket';
import { NetworkPacket } from '../types/api';
import { addPacketBatch, EMPTY_STATISTICS, MAX_PACKETS, metricsFromResponse, NetworkStatistics } from '../utils/network';

/**
 * Loads the packet history once, then keeps packets and totals current from the
 * live WebSocket stream.
 */
export function useNetworkMetrics() {
  const [packets, setPackets] = useState<NetworkPacket[]>([]);
  const [statistics, setStatistics] = useState<NetworkStatistics>(EMPTY_STATISTICS);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.getNetworkMetrics()
      .then(data => {
        if (!active) return;
        const history = metricsFromResponse(data);
        setPackets(history.packets);
        setStatistics(history.statistics);
      })
      .catch(() => { if (active) setError('Unable to fetch network history from the API.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  useEffect(() => openLiveSocket({
    onConnectedChange: setConnected,
    onMessage: message => {
      if (message.type !== 'network' || !Array.isArray(message.payload)) return;
      const batch: NetworkPacket[] = message.payload;
      setPackets(previous => [...batch, ...previous].slice(0, MAX_PACKETS));
      setStatistics(previous => addPacketBatch(previous, batch));
    }
  }), []);

  return { packets, statistics, connected, error, loading };
}
