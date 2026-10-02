// ============================================================
// PÁGINA: Redefinir Senha
// ------------------------------------------------------------
// Eleitor cola o token recebido por email + define nova senha.
// Email vem pré-preenchido do sessionStorage.
// ============================================================

import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { navigate } from '../lib/router';
import { api, ApiError } from '../lib/api';

export function ResetPasswordPage(): void {
    const app = document.querySelector<HTMLDivElement>('#app');
    if (!app) throw new Error('Elemento #app não foi encontrado');
    app.innerHTML = '';

    // Pega o email salvo (da tela anterior) — pode ser null
    const emailSalvo = sessionStorage.getItem('reset_email') ?? '';

    const main = document.createElement('main');
    main.className =
        'min-h-screen min-h-dvh flex flex-col p-6 max-w-md mx-auto w-full';

    // -- Topo: botão voltar --
    const topBar = document.createElement('div');
    topBar.className = 'mb-8';

    const btnBack = Button({
        label: '← Voltar',
        variant: 'ghost',
        onClick: () => navigate('/esqueci-senha'),
    });
    btnBack.classList.remove('w-full');
    btnBack.classList.add('w-auto', 'px-4');
    topBar.appendChild(btnBack);

    // -- Cabeçalho --
    const header = document.createElement('header');
    header.className = 'mb-8';
    header.innerHTML = `
    <h1 class="text-2xl font-bold text-trofeu-500 mb-1">Redefinir senha</h1>
    <p class="text-arena-500 text-sm">
      Cole o código recebido por email e defina uma nova senha.
    </p>
  `;

    // -- Formulário --
    const form = document.createElement('form');
    form.className = 'flex flex-col gap-4';
    form.noValidate = true;

    form.addEventListener('submit', (e) => e.preventDefault());

    const emailInput = Input({
        label: 'Email',
        type: 'email',
        placeholder: 'seu@email.com',
        value: emailSalvo,
        required: true,
    });

    const tokenInput = Input({
        label: 'Código recebido',
        type: 'text',
        placeholder: 'Cole o código aqui',
        required: true,
    });

    const passwordInput = Input({
        label: 'Nova senha',
        type: 'password',
        placeholder: '••••••••',
        required: true,
    });

    const confirmInput = Input({
        label: 'Confirmar nova senha',
        type: 'password',
        placeholder: '••••••••',
        required: true,
    });

    const btnSubmit = Button({
        label: 'Redefinir senha',
        variant: 'primary',
        onClick: async () => {
            // Limpa erros anteriores
            emailInput.clearError();
            tokenInput.clearError();
            passwordInput.clearError();
            confirmInput.clearError();

            const email = emailInput.getValue().trim();
            const token = tokenInput.getValue().trim();
            const newPassword = passwordInput.getValue();
            const confirm = confirmInput.getValue();

            // Validações
            if (!email) {
                emailInput.setError('Informe o seu email');
                return;
            }
            if (!token) {
                tokenInput.setError('Cole o código recebido');
                return;
            }
            if (!newPassword) {
                passwordInput.setError('Informe a nova senha');
                return;
            }
            if (newPassword.length < 6) {
                passwordInput.setError('Mínimo de 6 caracteres');
                return;
            }
            if (newPassword !== confirm) {
                confirmInput.setError('As senhas não coincidem');
                return;
            }

            // Chama a API
            try {
                await api.resetPassword(email, token, newPassword);

                // Limpa o email guardado (não precisa mais)
                sessionStorage.removeItem('reset_email');

                // Mostra tela de sucesso
                mostrarSucesso(main);
            } catch (err) {
                const msg =
                    err instanceof ApiError
                        ? err.message
                        : 'Erro ao redefinir senha. Tente novamente.';
                tokenInput.setError(msg);
            }
        },
    });

    // -- Rodapé: link pra login --
    const footer = document.createElement('p');
    footer.className = 'text-center text-sm text-arena-500 mt-6';
    footer.innerHTML = `
    Lembrou a senha?
    <a href="#/login" class="text-sangue-500 hover:text-sangue-400 font-medium ml-1">
      Fazer login
    </a>
  `;

    // -- Monta a árvore --
    form.appendChild(emailInput.element);
    form.appendChild(tokenInput.element);
    form.appendChild(passwordInput.element);
    form.appendChild(confirmInput.element);
    form.appendChild(btnSubmit);
    form.appendChild(footer);

    main.appendChild(topBar);
    main.appendChild(header);
    main.appendChild(form);
    app.appendChild(main);
}

// ------------------------------------------------------------
// Tela de sucesso
// ------------------------------------------------------------

function mostrarSucesso(main: HTMLElement): void {
    main.innerHTML = '';

    const content = document.createElement('div');
    content.className = 'flex-1 flex flex-col items-center justify-center text-center';
    content.innerHTML = `
    <div class="text-6xl mb-6">✅</div>
    <h1 class="text-2xl font-bold text-trofeu-500 mb-2">Senha redefinida!</h1>
    <p class="text-arena-500 text-sm mb-8">
      Sua senha foi atualizada. Agora você pode fazer login com a nova senha.
    </p>
  `;

    const btnIr = Button({
        label: 'Fazer login',
        variant: 'primary',
        onClick: () => navigate('/login'),
    });

    main.appendChild(content);
    main.appendChild(btnIr);
}