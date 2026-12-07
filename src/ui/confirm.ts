import styles from './dialog-base.css?style';
import motion from './motion.css?style';
import { bindTheme } from './theme';
import { isolateKeyboard } from './modal';
import { createIcon } from './icons';

export function confirmAction(title: string, message: string, accept = '继续', decline = '取消', { danger = false } = {}): Promise<boolean> {
  return new Promise(resolve => {
    const host = document.createElement('div'), root = host.attachShadow({ mode: 'open' });
    const stopKeyboard = isolateKeyboard(root);
    root.append(styles.cloneNode(true), motion.cloneNode(true));
    const dialog = document.createElement('dialog'); dialog.className = 'gy-win gy-confirm-win guanyu-themed';
    dialog.setAttribute('aria-labelledby', 'gy-confirm-title');
    dialog.setAttribute('aria-describedby', 'gy-confirm-message');
    const theme = bindTheme(dialog);
    const body = document.createElement('div'); body.className = 'gy-confirm-body';
    const header = document.createElement('div'); header.className = 'gy-confirm-head';
    const icon = document.createElement('span'); icon.className = danger ? 'gy-confirm-icon danger' : 'gy-confirm-icon';
    icon.append(createIcon(danger ? 'trash' : 'warning'));
    const copy = document.createElement('div');
    const heading = document.createElement('h2'); heading.id = 'gy-confirm-title'; heading.textContent = title;
    const text = document.createElement('p'); text.id = 'gy-confirm-message'; text.textContent = message;
    const actions = document.createElement('div'); actions.className = 'gy-confirm-actions';
    const cancel = document.createElement('button'); cancel.className = 'gy-btn'; cancel.textContent = decline;
    const proceed = document.createElement('button'); proceed.className = danger ? 'gy-btn danger' : 'gy-btn primary'; proceed.textContent = accept;
    const finish = (value: boolean) => { stopKeyboard(); theme.destroy(); dialog.close(); host.remove(); resolve(value); };
    cancel.onclick = () => finish(false); proceed.onclick = () => finish(true);
    dialog.oncancel = event => { event.preventDefault(); finish(false); };
    actions.append(cancel, proceed);
    copy.append(heading, text); header.append(icon, copy); body.append(header, actions);
    dialog.append(body); root.append(dialog);
    (document.fullscreenElement || document.body).append(host); dialog.showModal(); cancel.focus({ preventScroll: true });
  });
}
