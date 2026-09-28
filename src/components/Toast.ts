// ============================================================
// COMPONENTE: Toast
// ------------------------------------------------------------
// Notificação temporária que aparece no topo da tela e
// desaparece sozinha após alguns segundos.
// ============================================================

// ------------------------------------------------------------
// TIPOS
// ------------------------------------------------------------

export type ToastType = 'success' | 'error' | 'info';

export interface ToastOptions {
    /** Mensagem a exibir */
    message: string;

    /** Tipo (muda a cor/ícone). Padrão info */
    type?: ToastType;

    /** Duração em milissegundos. Padrão: 3000(3s) */
    duration?: number;
}


// ------------------------------------------------------------
// CONFIGURAÇÃO VISUAL POR TIPO
// ------------------------------------------------------------

const TYPE_CONFIG: Record<ToastType, { bg: string; icon: string }> = {
    success: { bg: 'bg-sucesso-500', icon: '✅' },
    error: { bg: 'bg-erro-500', icon: '⚠️' },
    info: { bg: 'bg-arena-700', icon: 'ℹ️' },
}


// ------------------------------------------------------------
// COMPONENTE
// ------------------------------------------------------------

export function showToast(options: ToastOptions): void {
    const { message, type = 'info', duration = 3000 } = options;
    const config = TYPE_CONFIG[type];

    // 1. Container principal
    const toast = document.createElement('div');
    toast.className = [
        'fixed',
        'top-4',
        'left-1/2',
        '-translate-x-1/2',
        'z-[100]',
        'flex',
        'items-center',
        'gap-3',
        'px-5',
        'py-3',
        'rounded-xl',
        'shadow-lg',
        'text-white',
        'font-medium',
        'text-sm',
        'max-w-[90vw]',
        'transition-all',
        'duration-300',
        'opacity-0',
        '-translate-y-2',
        config.bg,
    ].join(' ');


    // 2. Ícone + mensagem
    toast.innerHTML = `
        <span class="text-lg">${config.icon}</span>
        <span>${message}</span>
    `;

    // 3. Adiciona ao body
    document.body.appendChild(toast);

    // 4. Anima entrada (pequeno delay pra o navegador registrar o estado inicial)
    requestAnimationFrame(() => {
        toast.classList.remove('opacity-0', '-translate-y-2');
    });


    // 5. Animação de saída + remoção
    setTimeout(() => {
        toast.classList.add('opacity-0', '-translate-y-2');
        setTimeout(() => toast.remove(), 300); // espera a transição terminar
    }, duration);
}
