// @ts-check
function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = String(text);
  return n;
}

export function createQuickCommandPalette({ getCommands }) {
  /** @type {HTMLElement | null} */
  let backdrop = null;

  function close() {
    if (backdrop) {
      backdrop.remove();
      backdrop = null;
    }
  }

  function open() {
    if (typeof document === 'undefined') return;
    close();
    const commands = typeof getCommands === 'function' ? getCommands() : [];

    backdrop = el('div', 'iqa-palette-backdrop');
    backdrop.id = 'iqa-command-palette';
    backdrop.addEventListener('click', (ev) => {
      if (ev.target === backdrop) close();
    });

    const card = el('div', 'iqa-palette-card');
    card.setAttribute('role', 'dialog');
    card.setAttribute('aria-modal', 'true');

    const input = document.createElement('input');
    input.type = 'text';
    input.id = 'iqa-palette-input';
    input.className = 'iqa-palette-input';
    input.placeholder = 'Buscar Iqa, polirritmia, licao, tema ou acao... (Esc)';

    const list = el('div', 'iqa-palette-list');
    list.id = 'iqa-palette-list';

    const renderItems = (q) => {
      const needle = String(q || '').toLowerCase().trim();
      const hits = needle
        ? commands.filter((c) => (c.title + ' ' + c.cat + ' ' + (c.keywords || '')).toLowerCase().includes(needle))
        : commands;
      const frag = document.createDocumentFragment();
      hits.slice(0, 30).forEach((cmd) => {
        const b = el('button', 'iqa-palette-item');
        b.type = 'button';
        b.append(el('strong', '', cmd.title), el('span', 'iqa-muted', cmd.cat));
        b.addEventListener('click', () => {
          close();
          cmd.run?.();
        });
        frag.append(b);
      });
      list.replaceChildren(frag);
    };

    input.addEventListener('input', () => renderItems(input.value));
    input.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') {
        ev.preventDefault();
        close();
      } else if (ev.key === 'Enter') {
        const first = /** @type {HTMLButtonElement | null} */ (list.querySelector('button'));
        first?.click();
      }
    });

    card.append(input, list);
    backdrop.append(card);
    document.body.append(backdrop);
    renderItems('');
    input.focus();
  }

  return { open, close, isOpen: () => Boolean(backdrop) };
}
