import { check } from '@tauri-apps/plugin-updater';
import { relaunch } from '@tauri-apps/plugin-process';

const CHECK_EVERY_MS = 6 * 60 * 60 * 1000;
const FIRST_CHECK_MS = 20 * 1000;

/**
 * Checks for a new version now and then, and installs it when `busy()` is false.
 * A failed check is ignored and tried again on the next round.
 * Returns a function that stops the checks.
 */
export function startAutoUpdate(busy: () => boolean): () => void {
  let stopped = false;
  let running = false;

  const round = async () => {
    if (stopped || running || busy()) return;
    running = true;
    try {
      const update = await check();
      if (!update || stopped || busy()) return;
      await update.downloadAndInstall();
      await relaunch();
    } catch {
      // Network or signature problems: the next round tries again.
    } finally {
      running = false;
    }
  };

  const first = setTimeout(round, FIRST_CHECK_MS);
  const timer = setInterval(round, CHECK_EVERY_MS);
  return () => {
    stopped = true;
    clearTimeout(first);
    clearInterval(timer);
  };
}
