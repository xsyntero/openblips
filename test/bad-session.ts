// What Claude Code does when the resumed session does not exist.
import { query } from '@anthropic-ai/claude-agent-sdk'; import os from 'node:os'; import path from 'node:path';
try {
  for await (const m of query({ prompt: 'Odpisz: ok', options: { cwd: path.resolve('projekty/dym'), model: 'haiku', tools: [], settingSources: [], strictMcpConfig: true, resume: '11111111-2222-4333-8444-555555555555', pathToClaudeCodeExecutable: path.join(os.homedir(), '.local/bin/claude.exe'), stderr: d => console.log('STDERR', d.trim()) } }))
    console.log(m.type, m.subtype ?? '', m.type === 'result' ? JSON.stringify({ e: m.is_error, errors: m.errors, r: m.result }) : '', m.session_id ?? '');
} catch (e) { console.log('EXCEPTION', e.message); }
