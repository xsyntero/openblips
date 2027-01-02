// A project's file sent to the page. With its length and in the part the browser asks for, because without them a recording or a film has no known length and can't be moved forward.
export function fileResponse(data: Uint8Array<ArrayBuffer>, headers: Record<string, string>, range: string | null) {
  const all = data.length, [, a, b] = /^bytes=(\d*)-(\d*)$/.exec(range ?? '') ?? [], base = { ...headers, 'accept-ranges': 'bytes' };
  if (!a && !b) return new Response(data, { headers: { ...base, 'content-length': String(all) } });
  const from = a ? +a : Math.max(0, all - +b!), to = a && b ? Math.min(+b, all - 1) : all - 1;
  if (from > to) return new Response('', { status: 416, headers: { 'content-range': `bytes */${all}` } });
  return new Response(data.subarray(from, to + 1), { status: 206, headers: { ...base, 'content-length': String(to - from + 1), 'content-range': `bytes ${from}-${to}/${all}` } });
}
