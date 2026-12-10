import { describe, expect, it } from 'vitest';
import { countToolCall, durationBucket, type DataPoint } from './counter';
import { handleMcp } from './server';

/** A binding that keeps every point it is given. */
function recorder() {
  const points: DataPoint[] = [];
  return { points, binding: { writeDataPoint: (p: DataPoint) => void points.push(p) } };
}

describe('durationBucket', () => {
  it('puts a duration in one of four buckets', () => {
    expect(durationBucket(0)).toBe(0);
    expect(durationBucket(9.9)).toBe(0);
    expect(durationBucket(10)).toBe(1);
    expect(durationBucket(99)).toBe(1);
    expect(durationBucket(100)).toBe(2);
    expect(durationBucket(999)).toBe(2);
    expect(durationBucket(1000)).toBe(3);
    expect(durationBucket(60_000)).toBe(3);
  });
});

describe('countToolCall', () => {
  it('writes the tool, the outcome and the bucket, and nothing else', () => {
    const { points, binding } = recorder();
    countToolCall({ MCP_USAGE: binding }, 'json_format', true, 42);
    expect(points).toEqual([{ indexes: ['json_format'], blobs: ['json_format', 'ok'], doubles: [1] }]);
    expect(Object.keys(points[0]!)).toEqual(['indexes', 'blobs', 'doubles']);
  });

  it('records a failure as fail', () => {
    const { points, binding } = recorder();
    countToolCall({ MCP_USAGE: binding }, 'json_validate', false, 5);
    expect(points[0]!.blobs).toEqual(['json_validate', 'fail']);
  });

  it('does nothing when the binding is absent', () => {
    expect(() => countToolCall(undefined, 'json_format', true, 1)).not.toThrow();
    expect(() => countToolCall({}, 'json_format', true, 1)).not.toThrow();
  });

  it('swallows a binding that throws', () => {
    const broken = {
      writeDataPoint() {
        throw new Error('dataset unavailable');
      },
    };
    expect(() => countToolCall({ MCP_USAGE: broken }, 'json_format', true, 1)).not.toThrow();
  });
});

describe('the endpoint counts tool calls only', () => {
  const post = (body: unknown, env?: Parameters<typeof handleMcp>[1]) =>
    handleMcp(
      new Request('https://toolspace.tech/mcp', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
      env,
    );

  const call = (name: string, args: Record<string, unknown>, id = 1) => ({ jsonrpc: '2.0', id, method: 'tools/call', params: { name, arguments: args } });

  it('writes one point for a successful call, without the input or the result', async () => {
    const { points, binding } = recorder();
    const res = await post(call('json_format', { text: '{"secret":"hunter2"}' }), { MCP_USAGE: binding });
    expect(res.status).toBe(200);
    expect(points).toHaveLength(1);
    const written = JSON.stringify(points[0]);
    expect(written).not.toContain('secret');
    expect(written).not.toContain('hunter2');
    expect(points[0]!.blobs).toEqual(['json_format', 'ok']);
  });

  it('writes fail for a tool-level failure', async () => {
    const { points, binding } = recorder();
    await post(call('json_validate', { text: '{' }), { MCP_USAGE: binding });
    expect(points[0]!.blobs).toEqual(['json_validate', 'fail']);
  });

  it('writes fail for arguments that break the schema', async () => {
    const { points, binding } = recorder();
    await post(call('json_validate', { text: 7 }), { MCP_USAGE: binding });
    expect(points[0]!.blobs).toEqual(['json_validate', 'fail']);
  });

  it('writes nothing for initialize, tools/list or an unknown tool', async () => {
    const { points, binding } = recorder();
    const env = { MCP_USAGE: binding };
    await post({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } }, env);
    await post({ jsonrpc: '2.0', id: 2, method: 'tools/list' }, env);
    await post(call('nope', {}), env);
    expect(points).toHaveLength(0);
  });

  it('still answers when the counter is broken', async () => {
    const broken = {
      writeDataPoint() {
        throw new Error('down');
      },
    };
    const res = await post(call('base64_encode', { text: 'hi' }), { MCP_USAGE: broken });
    const body = await res.json();
    expect(body.result.content[0].text).toBe('aGk=');
  });
});
