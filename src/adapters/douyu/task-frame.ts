const mainOrigin = 'https://www.douyu.com';
const yubaOrigin = 'https://yuba.douyu.com';
const followPath = '/directory/myFollow';
const taskHash = '#guanyu-daily-tasks';
const ready = 'guanyu:task-frame:ready';
const start = 'guanyu:task-frame:start';
const reminder = 'guanyu:task-frame:reminder';

type PageKind = 'room' | 'badge' | 'tasks' | 'yuba' | 'task-frame';

export function pageKind(): PageKind | undefined {
  const { origin, pathname, hash } = location;
  if (window !== window.top) {
    if (window.parent === window.top && origin === mainOrigin && pathname === followPath && hash === taskHash) return 'task-frame';
    return;
  }
  if (origin === yubaOrigin) return 'yuba';
  if (origin !== mainOrigin) return;
  if (/^\/(?:\d|beta\/|topic\/)/.test(pathname)) return 'room';
  if (pathname === '/member/cp/getFansBadgeList') return 'badge';
  return 'tasks';
}

type ShowReminder = (title: string, content: string) => Promise<boolean>;

export function mountTaskFrame(showReminder: ShowReminder) {
  const frame = document.createElement('iframe');
  frame.hidden = true;
  frame.title = '观鱼每日任务';
  frame.sandbox.add('allow-scripts', 'allow-same-origin');
  frame.src = `${mainOrigin}${followPath}${taskHash}`;

  function receive(event: MessageEvent) {
    if (event.origin !== mainOrigin || event.source !== frame.contentWindow) return;
    if (event.data === ready) frame.contentWindow?.postMessage(start, mainOrigin);
    else if (event.data?.type === reminder && typeof event.data.title === 'string' && typeof event.data.content === 'string') {
      void showReminder(event.data.title, event.data.content);
    }
  }
  // 调度保留在主站同源文档，才能与主站标签页共用配置、进度和 Web Locks。
  window.addEventListener('message', receive);
  document.body.append(frame);
  return () => {
    window.removeEventListener('message', receive);
    frame.remove();
  };
}

export function connectTaskFrame(run: (showReminder: ShowReminder) => () => void) {
  let dispose: (() => void) | undefined;
  function receive(event: MessageEvent) {
    if (event.origin !== yubaOrigin || event.source !== window.parent || event.data !== start) return;
    window.removeEventListener('message', receive);
    dispose = run(async (title, content) => {
      window.parent.postMessage({ type: reminder, title, content }, yubaOrigin);
      return false;
    });
  }
  window.addEventListener('message', receive);
  window.parent.postMessage(ready, yubaOrigin);
  return () => {
    window.removeEventListener('message', receive);
    dispose?.();
  };
}
