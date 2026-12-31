import { NetworkMetricsResponse, NetworkPacket } from '../types/api';

export interface NetworkStatistics {
  packet_count: number;
  total_bytes: number;
  protocol_stats: Record<string, number>;
}

/** How many live packets the monitor keeps in memory. */
export const MAX_PACKETS = 200;

export const EMPTY_STATISTICS: NetworkStatistics = { packet_count: 0, total_bytes: 0, protocol_stats: {} };

/** Reads the packet history and totals from a /api/network/metrics response, tolerating missing fields. */
export function metricsFromResponse(data: Partial<NetworkMetricsResponse>) {
  return {
    packets: Array.isArray(data.packets) ? data.packets : [],
    statistics: {
      packet_count: Number(data.packet_count) || 0,
      total_bytes: Number(data.total_bytes) || 0,
      protocol_stats: data.protocol_stats || {}
    } as NetworkStatistics
  };
}

/** Adds a live batch of packets to the running totals and per-protocol counts. */
export function addPacketBatch(previous: NetworkStatistics, batch: NetworkPacket[]): NetworkStatistics {
  const counts = { ...previous.protocol_stats };
  for (const p of batch) counts[p.protocol || 'other'] = (counts[p.protocol || 'other'] || 0) + 1;
  return {
    packet_count: previous.packet_count + batch.length,
    total_bytes: previous.total_bytes + batch.reduce((sum, p) => sum + (Number(p.length) || 0), 0),
    protocol_stats: counts
  };
}
