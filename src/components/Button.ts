// ============================================
// Componente Button — botão padrão do sistema
// ============================================

// ---Tipos---

export type ButtonVarient = 'primary' | 'secondary' | 'ghost';

export interface ButtonOptions {
    label: string;
    variant?: ButtonVarient;
    onClick?: () => void;
    disabled?: boolean;
    loading?: boolean;
}


// ---- Estilos por variante ----

const VARIANT_CLASSES: Record<ButtonVarient, string> = {
    primary:
        'bg-sangue-500 hover:bg-sangue-600 text-white hover:shadow-lg hover:shadow-sangue-500/30',

    secondary:
        'bg-arena-800 hover:bg-arena-700 text-arena-100',

    ghost:
        'bg-transparent hover:bg-arena-800 text-arena-100 border border-arena-700',
};

// ---- Componente ----

export function Button(options: ButtonOptions): HTMLButtonElement {
    const {
        label,
        variant = 'primary',
        onClick,
        disabled = false,
        loading = false,
    } = options;


    // Cria o botão
    const btn = document.createElement('button');
    btn.type = 'button';

    // Classes base (sempre presentes, independente da variante)
    const baseClasses = [
        'w-full',
        'py-4',
        'rounded-xl',
        'font-semibold',
        'text-base',
        'transition-all',
        'duration-200',
        'hover:-translate-y-0.5',
        'active:scale-[0.98]',
        'disabled:opacity-50',
        'disabled:cursor-not-allowed',
        'flex',
        'items-center',
        'justify-center',
        'gap-2',
    ].join(' ');


    // Junta base + variant
    const variantClasses: string = VARIANT_CLASSES[variant];
    btn.className = `${baseClasses} ${variantClasses}`;

    // Estado: desabilitado se vier desabilitado OU carregando
    btn.disabled = disabled || loading;

    // Conteúdo: spinner + texto se tiver carregando, senão só texto
    if (loading) {
        btn.innerHTML = `
            <svg class="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"/>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v 4a4 4 0 00-4 4H4z"/>
            </svg>
            <span>A carregar...</span>
        `;
    } else {
        btn.textContent = label;
    }

    // Evento de clique (só dispara se não estiver desabilitado/carregando)
    if (onClick) {
        btn.addEventListener('click', () => {
            if (btn.disabled) return;
            onClick();
        });
    }

    return btn;
}