import { unsafeWindow } from '$';
import { preferFirstStreamQuality } from './adapters/douyu/first-stream-quality';
import { connectTaskFrame, mountTaskFrame, pageKind } from './adapters/douyu/task-frame';
import { start } from './core/bootstrap';
import { startDailyTaskPage } from './core/daily-task-page';
import { diagnostics } from './core/diagnostics';
import { version } from './core/version';
import { confirmAction } from './ui/confirm';
import { mountErrorNotices } from './ui/error-notices';

const page = pageKind();
const firstStreamQuality = page === 'room' ? preferFirstStreamQuality(unsafeWindow) : undefined;
let dispose: (() => void) | undefined, removeErrorNotices: (() => void) | undefined;
let startupTimer: number | undefined;

function initialize() {
  try {
    if (page === 'task-frame') {
      dispose = connectTaskFrame(showReminder => {
        diagnostics.start(version);
        return startDailyTaskPage(showReminder);
      });
      return;
    }
    diagnostics.start(version);
    removeErrorNotices = mountErrorNotices();
    if (page === 'yuba') {
      dispose = mountTaskFrame((title, content) => confirmAction(title, content, '留在鱼吧', '继续自动重试'));
    } else if (page === 'tasks') {
      dispose = startDailyTaskPage((title, content) => confirmAction(title, content, '前往鱼吧', '继续自动重试'));
    } else {
      dispose = start(firstStreamQuality);
    }
  }
  catch (cause) { diagnostics.failure('启动', cause); throw cause; }
}

function startAfterDomReady() { startupTimer = window.setTimeout(initialize, 0); }

if (page) {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startAfterDomReady, { once: true });
  else startAfterDomReady();
  window.addEventListener('pagehide', onPageHide);
}

function releaseStartup() {
  document.removeEventListener('DOMContentLoaded', startAfterDomReady);
  window.clearTimeout(startupTimer);
  firstStreamQuality?.dispose();
  dispose?.();
  removeErrorNotices?.();
  diagnostics.stop();
  window.removeEventListener('pagehide', onPageHide);
}
if (import.meta.hot) {
  import.meta.hot.dispose(releaseStartup);
}
function onPageHide(event: PageTransitionEvent) { if (!event.persisted) releaseStartup(); }
