// ============================================================
// COMPONENTE: Input
// ------------------------------------------------------------
// Campo de texto padrão do sistema. Suporta label, validação,
// estado de erro, estado desabilitado e callback de digitação.
// ============================================================

// ------------------------------------------------------------
// TIPOS
// ------------------------------------------------------------

export type InputType = 'text' | 'email' | 'password' | 'number' | 'tel';

export interface InputOptions {
    /** Texto exibido em cima do campo*/
    label: string;

    /** Tipo do campo. Padrão: 'text' */
    type?: InputType;

    /** Texto de exemplo mostrado quandi vazio */
    placeholder?: string;

    /** Valor inicial. Padrão: '' (vazio) */
    value?: string;

    /** Mensagem de erro. Se preenchida, mostra o erro. Paddrão: vazio*/
    error?: string;

    /** Se true, campo fica desabilitado. Padrão: false */
    disabled?: boolean;

    /**  Se true, marca o campo como obrigatório. Padrão: false*/
    required?: boolean;

    /** Função chamada a cada digitação, recebendo o valor atual*/
    onChange?: (value: string) => void;
}

/** O que o componente Input retorna ao ser criado */
export interface InputInstance {
    /** O elemento HTML pronto pra inserir na tela */
    element: HTMLElement;

    /** Lê o valor atual do campo */
    getValue: () => string;

    /** Define um novo valor no campo */
    setValue: (value: string) => void;

    /** Mostra uma mensagem de erro */
    setError: (message: string) => void;

    /** Limpa a mensagem de erro */
    clearError: () => void;
}


// ------------------------------------------------------------
// CLASSES BASE (sempre presentes)
// ------------------------------------------------------------

const BASE_INPUT_CLASSES = [
    'w-full',
    'px-4',
    'py-3',
    'rounded-xl',
    'bg-arena-900',
    'border',
    'border-arena-700',
    'text-arena-100',
    'placeholder:text-arena-500',
    'transition',
    'focus:outline-none',
    'focus:border-sangue-500',
    'focus:ring-2',
    'focus:ring-sangue-500/30',
    'disabled:opacity-50',
    'disabled:cursor-not-allowed',
].join(' ');

const ERROR_INPUT_CLASSES = [
    'border-erro-500',
    'focus:border-erro-500',
    'focus:ring-erro-500/30',
].join(' ');


// ------------------------------------------------------------
// COMPONENTE
// ------------------------------------------------------------

export function Input(options: InputOptions): InputInstance {
    // 1. Desestrutura com valores padrão
    const label: string = options.label;
    const type: InputType = options.type ?? 'text';
    const placeholder: string = options.placeholder ?? '';
    const initialValue: string = options.value ?? '';
    const initialError: string = options.error ?? '';
    const disabled: boolean = options.disabled ?? false;
    const required: boolean = options.required ?? false;
    const onChange = options.onChange;

    // 2. Cria o container principal
    const element = document.createElement('div');
    element.className = 'flex flex-col gap-1.5 w-full';

    // 3. Cria o <label>
    const labelEl = document.createElement('label');
    labelEl.className = 'text-sm font-medium text-arena-100';
    labelEl.textContent = label;

    // 4. Cria o <input>
    const inputEl = document.createElement('input');
    inputEl.type = type;
    inputEl.placeholder = placeholder;
    inputEl.value = initialValue;
    inputEl.disabled = disabled;
    inputEl.required = required;
    inputEl.className = BASE_INPUT_CLASSES;

    // 5. Cria a área de erro (reservada pra não "pular" o layout)
    const errorEl = document.createElement('p');
    errorEl.className = 'text-xs text-erro-500 min-h-[16px]';
    errorEl.textContent = initialError;


    // 6. Liga o label ao input (acessibilidade)
    //    Usa um id único pra evitar conflito entre vários inputs na tela
    const inputId = `input-${Math.random().toString(36).slice(2, 9)}`;
    inputEl.id = inputId;
    labelEl.htmlFor = inputId;

    // 7. Se veio erro inicial, aplica o estilo de erro
    if (initialError) {
        inputEl.className = `${BASE_INPUT_CLASSES} ${ERROR_INPUT_CLASSES}`;
    }

    // 8. Escuta digitação e chama o onChange (se existir)
    if (onChange) {
        inputEl.addEventListener('input', () => {
            onChange(inputEl.value);
        });
    }

    // 9. Monta a árvore: label + input + erro dentro do container
    element.appendChild(labelEl);
    element.appendChild(inputEl);
    element.appendChild(errorEl);


    // 10. Retorna a instância com os métodos úteis
    return {
        element,

        getValue: () => inputEl.value,

        setValue: (value: string) => {
            inputEl.value = value;
        },

        setError: (message: string) => {
            errorEl.textContent = message;
            inputEl.className = `${BASE_INPUT_CLASSES} ${ERROR_INPUT_CLASSES}`;
        },

        clearError: () => {
            errorEl.textContent = '';
            inputEl.className = BASE_INPUT_CLASSES;
        }
    };
}