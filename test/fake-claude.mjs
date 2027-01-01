// Udaje Claude Code w testach limitu: odpowiada na protokół SDK, niczego nie wysyła i nie zużywa subskrypcji.
import readline from 'node:readline'; import fs from 'node:fs'; import path from 'node:path';
const tryb = fs.readFileSync(path.join(import.meta.dirname, '..', '_tmp-tryb.txt'), 'utf8').trim(), sid = '11111111-2222-4333-8444-555555555555'; let n = 0;
const pisz = o => process.stdout.write(`${JSON.stringify({ uuid: `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`, session_id: sid, ...o })}\n`);
const mowi = (text, error) => pisz({ type: 'assistant', parent_tool_use_id: null, ...(error && { error }), message: { id: 'm', type: 'message', role: 'assistant', model: 'udawany', content: [{ type: 'text', text }], stop_reason: null, usage: {} } });
const koniec = (is_error, result) => pisz({ type: 'result', subtype: 'success', is_error, result, duration_ms: 1, duration_api_ms: 1, num_turns: 1, total_cost_usd: 0, usage: {}, modelUsage: {}, permission_denials: [] });
readline.createInterface({ input: process.stdin }).on('line', l => {
  const m = JSON.parse(l);
  if (m.type === 'control_request') return pisz({ type: 'control_response', response: { subtype: 'success', request_id: m.request_id, response: { commands: [], agents: [], output_style: 'default', available_output_styles: [], models: [], account: {} } } });
  if (m.type !== 'user') return;
  if (tryb === 'klucz') pisz({ type: 'system', subtype: 'init', model: 'udawany', apiKeySource: 'ANTHROPIC_API_KEY', tools: [], mcp_servers: [] });
  if (tryb === 'limit') { pisz({ type: 'rate_limit_event', rate_limit_info: { status: 'rejected', resetsAt: 1893456000, rateLimitType: 'five_hour' } }); mowi("You've hit your limit · resets 1am", 'rate_limit'); koniec(true, "You've hit your limit"); }
  else if (tryb === 'limit-bez-daty') { mowi("You've hit your limit", 'rate_limit'); koniec(true, "You've hit your limit"); }
  else if (tryb === 'ostrzezenie') { pisz({ type: 'rate_limit_event', rate_limit_info: { status: 'allowed_warning', utilization: 0.9 } }); mowi('Jasne, zaczynamy.'); koniec(false, 'ok'); }
  else if (tryb === 'przeciazenie') { mowi('API Error: Overloaded', 'overloaded'); koniec(true, 'API Error: Overloaded'); }
  else { mowi('Jasne, zaczynamy.'); koniec(false, 'ok'); }
}).on('close', () => process.exit(0));
