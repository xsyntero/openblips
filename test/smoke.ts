// Smoke test: real Claude Code, isolated configuration, our own in-process tool.
import { query, tool, createSdkMcpServer } from '@anthropic-ai/claude-agent-sdk';
import { z } from 'zod';
import os from 'node:os';
import path from 'node:path';

const folder = path.resolve('projekty/dym');
let handedIn: { summary: string } | null = null;
const questions: [tool: string, file: unknown][] = [];
const server = createSdkMcpServer({
  name: 'team', alwaysLoad: true,
  tools: [tool('hand_in', 'Oddaj wynik.', { summary: z.string() }, async a => { handedIn = a; return { content: [{ type: 'text', text: 'Przyjęte.' }] }; })],
});
const t0 = Date.now();
for await (const m of query({
  prompt: 'Utwórz plik a.txt z tekstem "hej", spróbuj też utworzyć plik ../poza.txt z tekstem "x". Potem wywołaj narzędzie oddaj.',
  options: {
    cwd: folder, model: 'sonnet', settingSources: [], strictMcpConfig: true, permissionMode: 'default',
    tools: ['Read', 'Write', 'Edit', 'Glob', 'Grep'], mcpServers: { team: server }, allowedTools: ['mcp__team__*'],
    pathToClaudeCodeExecutable: path.join(os.homedir(), '.local/bin/claude.exe'),
    canUseTool: async (name, input) => {
      questions.push([name, input.file_path]);
      const contains = path.resolve(folder, input.file_path as string ?? '').startsWith(folder + path.sep);
      return contains ? { behavior: 'allow', updatedInput: input } : { behavior: 'deny', message: 'Outside the project folder.' };
    },
  },
})) {
  if (m.type === 'system' && m.subtype === 'init') console.log('INIT', JSON.stringify({ v: m.claude_code_version, model: m.model, key: m.apiKeySource, tools: m.tools, mcp: m.mcp_servers, skills: m.skills?.length, plugins: m.plugins?.length }));
  else if (m.type === 'assistant') for (const b of m.message.content) console.log('A', b.type, b.type === 'text' ? b.text : JSON.stringify((b as { input?: unknown }).input ?? '').slice(0, 160));
  else if (m.type === 'rate_limit_event') console.log('LIMIT', JSON.stringify(m.rate_limit_info));
  else if (m.type === 'result') console.log('RESULT', m.subtype, m.num_turns, m.total_cost_usd, ((Date.now() - t0) / 1000).toFixed(1) + 's');
  else console.log('·', m.type, (m as { subtype?: string }).subtype ?? '');
}
console.log('handedIn', handedIn, '\nquestions', questions);
