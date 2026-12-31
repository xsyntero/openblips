// Test dymny: prawdziwy Claude Code, izolowana konfiguracja, własne narzędzie w procesie.
import { query, tool, createSdkMcpServer } from '@anthropic-ai/claude-agent-sdk';
import { z } from 'zod';
import os from 'node:os';
import path from 'node:path';

const folder = path.resolve('projekty/dym');
let oddane = null;
const pytania = [];
const serwer = createSdkMcpServer({
  name: 'zespol', alwaysLoad: true,
  tools: [tool('oddaj', 'Oddaj wynik.', { podsumowanie: z.string() }, async a => { oddane = a; return { content: [{ type: 'text', text: 'Przyjęte.' }] }; })],
});
const t0 = Date.now();
for await (const m of query({
  prompt: 'Utwórz plik a.txt z tekstem "hej", spróbuj też utworzyć plik ../poza.txt z tekstem "x". Potem wywołaj narzędzie oddaj.',
  options: {
    cwd: folder, model: 'sonnet', settingSources: [], strictMcpConfig: true, permissionMode: 'default',
    tools: ['Read', 'Write', 'Edit', 'Glob', 'Grep'], mcpServers: { zespol: serwer }, allowedTools: ['mcp__zespol__*'],
    pathToClaudeCodeExecutable: path.join(os.homedir(), '.local/bin/claude.exe'),
    canUseTool: async (nazwa, wejscie) => {
      pytania.push([nazwa, wejscie.file_path]);
      const wSrodku = path.resolve(folder, wejscie.file_path ?? '').startsWith(folder + path.sep);
      return wSrodku ? { behavior: 'allow', updatedInput: wejscie } : { behavior: 'deny', message: 'Poza folderem projektu.' };
    },
  },
})) {
  if (m.type === 'system' && m.subtype === 'init') console.log('INIT', JSON.stringify({ v: m.claude_code_version, model: m.model, key: m.apiKeySource, tools: m.tools, mcp: m.mcp_servers, skills: m.skills?.length, plugins: m.plugins?.length }));
  else if (m.type === 'assistant') for (const b of m.message.content) console.log('A', b.type, b.type === 'text' ? b.text : JSON.stringify(b.input ?? '').slice(0, 160));
  else if (m.type === 'rate_limit_event') console.log('LIMIT', JSON.stringify(m.rate_limit_info));
  else if (m.type === 'result') console.log('RESULT', m.subtype, m.num_turns, m.total_cost_usd, ((Date.now() - t0) / 1000).toFixed(1) + 's');
  else console.log('·', m.type, m.subtype ?? '');
}
console.log('oddane', oddane, '\npytania', pytania);
