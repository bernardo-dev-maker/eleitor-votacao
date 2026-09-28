// ============================================================
// COMPONENTE: TokenModal
// ------------------------------------------------------------
// Modal de votação. Recebe o gladiador escolhido e permite
// ao eleitor inserir o token de voto.
// ============================================================

import { Modal } from './Modal';
import { Input } from './Input';
import { Button } from './Button';
import type { GladiadorComVotos } from '../lib/type';


// ------------------------------------------------------------
// TIPOS
// ------------------------------------------------------------

export interface TokenModalOptions {
    /** Gladiador em quem o eleitor vai votar */
    gladiador: GladiadorComVotos;


    /**
   * Callback chamado quando o eleitor confirma o voto.
   * Recebe o token digitado. Deve retornar uma Promise que
   * resolve em sucesso ou rejeita em erro.
   */
    onConfirmar: (token: string) => Promise<void>;

    onClose?: () => void;

}

export interface TokenModalInstance {
    /** Abre o modal */
    open: () => void;

    /** Fecha o modal */
    close: () => void;
}


// ------------------------------------------------------------
// COMPONENTE
// ------------------------------------------------------------

export function TokenModal(
    options: TokenModalOptions,

): TokenModalInstance {
    const { gladiador, onConfirmar, onClose } = options;

    // 1. Input do token
    const tokenInput = Input({
        label: 'Token de voto',
        type: 'text',
        placeholder: 'LR-XXXXXX',
        required: true,
    });

    // 2. Bloco de contexto: nome do MC escolhido
    const context = document.createElement('div');
    context.className = 'flex items-center gap-3 mb-5 p-3 rounded-xl bg-arena-800';
    context.innerHTML = `
        <div class="w-12 h-12 rounded-full bg-arena-700 flex items-center justify-center tex-xl">
            ⚔️
        </div>
        <div class="flex flex-col">
            <span class="font-bold text-arena-100">${gladiador.stageName}</span>
            <span class="text-xs text-arena-500">${gladiador.name}</span>
        </div>
    `;

    // 3. Botão de votar
    // Função auxiliar que reconstrói o botão conforme o estado
    function criarBotaoVotar(loading: boolean): HTMLButtonElement {
        return Button({
            label: 'Votar',
            variant: 'primary',
            loading,
            onClick: async () => {
                tokenInput.clearError();

                const token = tokenInput.getValue().trim();
                if (!token) {
                    tokenInput.setError('Insira o seu token de voto');
                    return;
                }

                setLoading(true);

                try {
                    await onConfirmar(token);
                    modal.close();
                } catch (err) {
                    const msg =
                        err instanceof Error
                            ? err.message
                            : 'Erro ao votar. Tente novamente.';
                    tokenInput.setError(msg);
                    setLoading(false);
                }
            },
        });
    }

    // Estado do botão (loading ou não)
    let btnVotar = criarBotaoVotar(false);

    // Troca o botão atual por um novo, mantendo a posição
    function setLoading(loading: boolean): void {
        const novo = criarBotaoVotar(loading);
        btnVotar.replaceWith(novo);
        btnVotar = novo;
    }

    // 4. Container do conteúdo do modal
    const content = document.createElement('div');
    content.className = 'flex flex-col gap-4';
    content.appendChild(context);
    content.appendChild(tokenInput.element);
    content.appendChild(btnVotar);


    // 5. Cria o modal genérico, passando o conteúdo
    const modal = Modal({
        title: `Votar em\u00A0${gladiador.stageName}`,
        content,
        dismissible: true,
        onClose,
    });

    // 6. Retorna interface simplificada
    return {
        open: () => {
            document.body.appendChild(modal.element);
            // Foco automático no input (UX)
            setTimeout(() => {
                tokenInput.element.querySelector('input')?.focus();
            }, 50);
        },
        close: () => {
            modal.close();
        },
    };

}