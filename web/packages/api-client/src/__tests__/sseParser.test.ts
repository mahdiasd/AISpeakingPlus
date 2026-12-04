import { describe, expect, it } from 'vitest';
import { SseParser } from '../http/sseParser.js';

describe('SseParser', () => {
  it('extracts data payloads on blank-line boundaries and ignores keep-alive comments', () => {
    const parser = new SseParser();
    const frames = parser.push(': keep-alive\n\ndata: {"type":"chunk","delta":"Hi"}\n\n');
    expect(frames).toEqual(['{"type":"chunk","delta":"Hi"}']);
  });

  it('buffers partial UTF-8 chunks split mid-frame', () => {
    const parser = new SseParser();
    expect(parser.push('data: {"type":"chu')).toEqual([]);
    expect(parser.push('nk","delta":"Hello"}\n\n')).toEqual([
      '{"type":"chunk","delta":"Hello"}',
    ]);
  });

  it('handles CRLF frame boundaries', () => {
    const parser = new SseParser();
    const frames = parser.push('data: one\r\n\r\ndata: two\r\n\r\n');
    expect(frames).toEqual(['one', 'two']);
  });

  it('flushes a trailing unterminated frame', () => {
    const parser = new SseParser();
    expect(parser.push('data: trailing')).toEqual([]);
    expect(parser.flush()).toEqual(['trailing']);
  });
});
