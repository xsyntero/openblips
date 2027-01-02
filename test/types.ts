// Types shared by the tests. Nothing in this file runs.

/** What a tool of an agent answers: a text first and sometimes a picture after it. */
export interface Reply { isError?: boolean; content: { text: string; data?: string }[] }
/** A tool called directly by a test, with whatever arguments the test needs. The real one checks them with its own schema. */
export interface TestTool { name: string; handler: (a: object, extra?: unknown) => Promise<Reply> }
/** The tools of the Tester's browser by name. */
export type BrowserTools = Record<'open' | 'click_element' | 'type_text' | 'press' | 'screenshot' | 'readability', TestTool['handler']>;
/** An open page listed by a browser that is driven from outside. */
export interface Target { url: string; title: string; webSocketDebuggerUrl: string }
/** What the driven browser answers. Each command fills only its own fields. */
export interface Answer { id: number; result: { data: string; result: { value?: unknown }; exceptionDetails?: { text: string; exception?: { description?: string } } } }
