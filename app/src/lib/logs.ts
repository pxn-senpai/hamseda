// Writes log lines through the desktop app. In the browser these do nothing.
import { invoke } from '@tauri-apps/api/core';

export type LogFile = 'chat' | 'debug';

const IS_TAURI = typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window;

/** Appends one line to the chat or debug log. The app removes the oldest lines past maxMb. */
export function writeLog(file: LogFile, line: string, maxMb: number): void {
  if (!IS_TAURI) return;
  invoke('append_log', { file, line, maxBytes: Math.round(maxMb * 1024 * 1024) }).catch(() => {});
}

/** Opens the folder that holds the log files. */
export function openLogsDir(): void {
  if (IS_TAURI) invoke('open_logs_dir').catch(() => {});
}
