// Pretends to be Claude Code in limit tests: answers the SDK protocol, sends nothing and uses no subscription.
import readline from 'node:readline'; import fs from 'node:fs'; import path from 'node:path';
const mode = fs.readFileSync(path.join(import.meta.dirname, '..', '_tmp-mode.txt'), 'utf8').trim(), sid = '11111111-2222-4333-8444-555555555555'; let n = 0;
const write = (o: object) => process.stdout.write(`${JSON.stringify({ uuid: `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`, session_id: sid, ...o })}\n`);
const speaks = (text: string, error?: string) => write({ type: 'assistant', parent_tool_use_id: null, ...(error && { error }), message: { id: 'm', type: 'message', roles: 'assistant', model: 'fake', content: [{ type: 'text', text }], stop_reason: null, usage: {} } });
const finish = (is_error: boolean, result: string) => write({ type: 'result', subtype: 'success', is_error, result, duration_ms: 1, duration_api_ms: 1, num_turns: 1, total_cost_usd: 0, usage: {}, modelUsage: {}, permission_denials: [] });
readline.createInterface({ input: process.stdin }).on('line', (l): void | boolean => {
  const m = JSON.parse(l);
  if (m.type === 'control_request') return write({ type: 'control_response', response: { subtype: 'success', request_id: m.request_id, response: { commands: [], agents: [], output_style: 'default', available_output_styles: [], models: [], account: {} } } });
  if (m.type !== 'user') return;
  if (mode === 'key') write({ type: 'system', subtype: 'init', model: 'fake', apiKeySource: 'ANTHROPIC_API_KEY', tools: [], mcp_servers: [] });
  if (mode === 'limit') { write({ type: 'rate_limit_event', rate_limit_info: { status: 'rejected', resetsAt: 1893456000, rateLimitType: 'five_hour' } }); speaks("You've hit your limit · resets 1am", 'rate_limit'); finish(true, "You've hit your limit"); }
  else if (mode === 'limit-without-date') { speaks("You've hit your limit", 'rate_limit'); finish(true, "You've hit your limit"); }
  else if (mode === 'warning') { write({ type: 'rate_limit_event', rate_limit_info: { status: 'allowed_warning', utilization: 0.9 } }); speaks('Jasne, zaczynamy.'); finish(false, 'ok'); }
  else if (mode === 'overloaded') { speaks('API Error: Overloaded', 'overloaded'); finish(true, 'API Error: Overloaded'); }
  else { speaks('Jasne, zaczynamy.'); finish(false, 'ok'); }
}).on('close', () => process.exit(0));
