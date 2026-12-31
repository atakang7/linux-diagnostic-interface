import { addPacketBatch, EMPTY_STATISTICS, metricsFromResponse } from './network';
import { readableBytes } from './format';
import { NetworkPacket } from '../types/api';

const packet = (protocol: string, length: number) => ({ protocol, length } as NetworkPacket);

test('history response falls back to empty values for missing fields', () => {
  expect(metricsFromResponse({})).toEqual({ packets: [], statistics: EMPTY_STATISTICS });
  const history = metricsFromResponse({ packet_count: 3, total_bytes: 90, protocol_stats: { tcp: 3 }, packets: [packet('tcp', 30)] });
  expect(history.statistics).toEqual({ packet_count: 3, total_bytes: 90, protocol_stats: { tcp: 3 } });
  expect(history.packets).toHaveLength(1);
});

test('a live batch adds to totals and per-protocol counts without mutating the previous totals', () => {
  const previous = { packet_count: 1, total_bytes: 10, protocol_stats: { tcp: 1 } };
  const next = addPacketBatch(previous, [packet('tcp', 20), packet('', 5), packet('udp', NaN)]);
  expect(next).toEqual({ packet_count: 4, total_bytes: 35, protocol_stats: { tcp: 2, other: 1, udp: 1 } });
  expect(previous.protocol_stats).toEqual({ tcp: 1 });
});

test('byte counts are shown in B, KB or MB', () => {
  expect(readableBytes(0)).toBe('0 B');
  expect(readableBytes(NaN)).toBe('0 B');
  expect(readableBytes(512)).toBe('512 B');
  expect(readableBytes(1536)).toBe('1.5 KB');
  expect(readableBytes(5 * 1024 * 1024)).toBe('5.0 MB');
});
