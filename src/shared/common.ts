// Small types used in many places. Only types, nothing here runs.

/** Writes a line to the log. */
export type Log = (...t: unknown[]) => void;
/** An error the app made itself. `reason` or `code` is for the program and the window, `message` for the log. */
export type Failure = Error & { reason?: string; code?: string; status?: number; when?: number | null };
/** An object from outside (a file, the network), before anyone checked what is in it. */
export type Unchecked = Record<string, unknown>;
