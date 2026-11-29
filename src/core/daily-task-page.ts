import { createSettings } from '../config/settings';
import { createSign } from '../features/sign/feature';
import { afterPageLoad } from './background-work';
import { diagnostics } from './diagnostics';
import { syncSignLogs } from './feature-logs';
import { observeSignLogs } from './runtime-logs';

export function startDailyTaskPage(showReminder: (title: string, content: string) => Promise<boolean>) {
  const startup = new AbortController();
  const settings = createSettings(localStorage, window);
  const stopSettings = settings.subscribe(value => {
    diagnostics.setVerbose(value.debugLogs);
    syncSignLogs(value);
  });
  const sign = createSign(settings, undefined, showReminder, afterPageLoad(startup.signal));
  const stopLogs = observeSignLogs(sign);
  return () => {
    startup.abort();
    stopLogs();
    sign.dispose();
    stopSettings();
    settings.dispose();
  };
}
