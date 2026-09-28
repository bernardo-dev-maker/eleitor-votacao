// ============================================================
// COMPONENTE: Modal
// ------------------------------------------------------------
// Modal genérico reutilizável. Abre sobre a tela com overlay
// escuro, centraliza o conteúdo e oferece formas de fechar.
// ============================================================

// ------------------------------------------------------------
// TIPOS
// ------------------------------------------------------------

export interface ModalOptions {
    /** Título exibido no topo*/
    title: string;

    /** Conteúdo do modal (elemento HTML já montado) */
    content: HTMLElement;

    /** Se true, permite fechar clicando fora/ESC/X. Padrão: true */
    dismissible?: boolean;

    /** callback chamado quando o modal fecha (qualquer motivo) */
    onClose?: () => void;
}

export interface ModalInstance {
    /** O elemento HTML pronto para inserir no body */
    element: HTMLDivElement;

    /** Fecha o modal programaticamente */
    close: () => void;
}

// ------------------------------------------------------------
// COMPONENTE
// ------------------------------------------------------------

export function Modal(options: ModalOptions): ModalInstance {
    const { title, content, dismissible = true, onClose } = options;

    // 1. Overlay escuro (cobre a tela toda)
    const overlay = document.createElement('div');
    overlay.className = [
        'fixed',
        'inset-0',
        'bg-black/70',
        'flex',
        'items-center',
        'justify-center',
        'p-4',
        'z-50',
        'animate-in',
    ].join(' ');

    // 2. Cartão do modal
    const card = document.createElement('div');
    card.className = [
        'w-full',
        'max-w-md',
        'bg-arena-900',
        'border',
        'border-arena-700',
        'rounded-2xl',
        'shadow-2xl',
        'flex',
        'flex-col',
        'max-h-[90vh]',
        'overflow-hidden',
    ].join(' ');

    // 3. Cabeçalho
    const header = document.createElement('header');
    header.className =
        'flex items-center justify-between p-5 border-b border-arena-800';

    const titleEl = document.createElement('h2');
    titleEl.className = 'text-lg font-bold text-arena-100';
    titleEl.textContent = title;

    const btnClose = document.createElement('button');
    btnClose.type = 'button';
    btnClose.className =
        'text-arena-500 hover:text-arena-100 transition text-xl leading-none w-8 h-8 flex items-center justify-center rounded-lg hover:bg-arena-800';
    btnClose.innerHTML = '✕';
    btnClose.setAttribute('aria-label', 'Fechar');

    header.appendChild(titleEl);
    header.appendChild(btnClose);

    // 4. Corpo (onde o conteúdo vai)
    const body = document.createElement('div');
    body.className = 'p-5 overflow-y-auto';
    body.appendChild(content);

    // 5. Monta o cartão
    card.appendChild(header);
    card.appendChild(body);
    overlay.appendChild(card);


    // ------------------------------------------------------------
    // LÓGICA DE FECHAMENTO
    // ------------------------------------------------------------

    let closed = false;

    function close(): void {
        if (closed) return;
        closed = true;
        overlay.remove();
        document.removeEventListener('kedydown', handleEsc);
        onClose?.();
    }

    function handleEsc(e: Event): void {
        if ((e as KeyboardEvent).key === 'Escape' && dismissible) close();
    }


    // Fechar no X
    btnClose.addEventListener('click', () => {
        if (dismissible) close();
    });

    // Fechar clicando fora (no overlay, não no card)
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay && dismissible) close();
    });

    // Fechar com ESC
    document.addEventListener('keydown', handleEsc);

    return { element: overlay, close };
}