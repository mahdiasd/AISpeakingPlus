/**
 * Minimal incremental Server-Sent-Events frame parser.
 *
 * Buffers partial UTF-8 chunks (via {@link push}) and yields complete `data:`
 * payloads on blank-line frame boundaries. Comment/keep-alive lines (`: keep-alive`)
 * are ignored.
 */
export class SseParser {
  private buffer = '';

  /** Appends a decoded chunk and returns every complete `data:` payload it completed. */
  push(chunk: string): string[] {
    this.buffer += chunk;
    // Normalize CRLF boundaries; a lone trailing CR is completed by the next chunk.
    this.buffer = this.buffer.replace(/\r\n/g, '\n');

    const payloads: string[] = [];
    let boundary = this.buffer.indexOf('\n\n');
    while (boundary !== -1) {
      const rawFrame = this.buffer.slice(0, boundary);
      this.buffer = this.buffer.slice(boundary + 2);
      const data = extractDataPayload(rawFrame);
      if (data !== null) payloads.push(data);
      boundary = this.buffer.indexOf('\n\n');
    }
    return payloads;
  }

  /** Flushes any trailing frame not terminated by a blank line. */
  flush(): string[] {
    const remaining = this.buffer;
    this.buffer = '';
    if (remaining.trim().length === 0) return [];
    const data = extractDataPayload(remaining);
    return data !== null ? [data] : [];
  }
}

/** Extracts and joins the `data:` field lines of a single raw SSE frame. */
function extractDataPayload(rawFrame: string): string | null {
  const dataLines: string[] = [];
  for (const line of rawFrame.split('\n')) {
    const trimmed = line.trimStart();
    if (trimmed.length === 0 || trimmed.startsWith(':')) continue;
    if (trimmed.startsWith('data:')) {
      dataLines.push(trimmed.slice(5).replace(/^ /, ''));
    }
  }
  if (dataLines.length === 0) return null;
  return dataLines.join('\n');
}
