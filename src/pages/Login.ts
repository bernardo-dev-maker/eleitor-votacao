// ============================================================
// PÁGINA: Login
// ------------------------------------------------------------
// Formulário de entrada do eleitor. Usa os componentes Input
// e Button pra manter consistência visual com o resto do app.
// ============================================================

import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { navigate } from '../lib/router';
import { api, ApiError } from '../lib/api';

import { session } from '../lib/session';

export function LoginPage(): void {
    // 1. Container principal
    const app = document.querySelector<HTMLDivElement>('#app');
    if (!app) throw new Error('Elemento #app não foi encontrado');
    app.innerHTML = '';

    // 2. Estrutura visual da tela
    const main = document.createElement('main');
    main.className =
        'min-h-screen min-h-dvh flex flex-col p-6 max-w-md mx-auto w-full';

    // -- Topo: botão voltar --
    const topBar = document.createElement('div');
    topBar.className = 'mb-8';

    const btnBack = Button({
        label: '← Voltar',
        variant: 'ghost',
        onClick: () => navigate('/'),
    });
    // Ajuste: botão voltar não ocupa tela toda
    btnBack.classList.remove('w-full');
    btnBack.classList.add('w-auto', 'px-4');
    topBar.appendChild(btnBack);

    // -- Cabeçalho --
    const header = document.createElement('header');
    header.className = 'mb-8';
    header.innerHTML = `
    <h1 class="text-2xl font-bold text-trofeu-500 mb-1">Entrar</h1>
    <p class="text-arena-500 text-sm">Entre com a sua conta pra votar</p>
  `;

    // -- Formulário --
    const form = document.createElement('form');
    form.className = 'flex flex-col gap-4';
    form.noValidate = true; // validação controlada por nós

    // Input: Email
    const emailInput = Input({
        label: 'Email',
        type: 'email',
        placeholder: 'seu@email.com',
        required: true,
    });

    // Input: Password
    const passwordInput = Input({
        label: 'Password',
        type: 'password',
        placeholder: '••••••••',
        required: true,
    });


    // Link "Esqueci minha senha" (alinhado à direita, abaixo do input)
    const forgotLink = document.createElement('div');
    forgotLink.className = 'text-center -mt-2';
    forgotLink.innerHTML = `
        <a href="#/esqueci-senha" class="text-xs text-sangue-500 hover:text-sangue-400 transition">
            Esqueci minha senha
        </a>
    `;



    // Botão: Entrar
    const btnSubmit = Button({
        label: 'Entrar',
        variant: 'primary',
        onClick: async () => {
            // 🚪 Porta aberta: aqui vai a chamada à API depois
            // Limpa erros anteriores
            emailInput.clearError();
            passwordInput.clearError();

            const email = emailInput.getValue().trim();
            const password = passwordInput.getValue();

            // Validação básica
            if (!email) {
                emailInput.setError('Informe o seu email');
                return;
            }
            if (!password) {
                passwordInput.setError('Informe a password');
                return;
            }

            try {
                const resposta = await api.login(email, password);
                session.setAuth(resposta);

                // Só eleitores podem entrar nesta tela
                const user = session.getUser();
                if (!user || user.role !== 'Eleitor') {
                    session.clear();
                    passwordInput.setError('Esta tela é apenas para eleitores.');
                    return;
                }

                navigate('/event');
            } catch (err) {
                // Mostra a mensagem exata que o backend enviou
                // (cobre 401 senha errada, 403 bloqueado, 429 rate limit, etc.)
                const msg = err instanceof ApiError
                    ? err.message
                    : 'Erro ao entrar. Tente novamente.';

                passwordInput.setError(msg);
            }
        },
    });

    // -- Rodapé do form: link criar conta --
    const footer = document.createElement('p');
    footer.className = 'text-center text-sm text-arena-500 mt-6';
    footer.innerHTML = `
    Não tem conta?
    <button
      type="button"
      id="link-register"
      class="text-sangue-500 hover:texta-sangue-400 font-medium ml-1"
    >
      Criar agora
    </button>
  `;

    // 3. Monta a árvore
    form.appendChild(emailInput.element);
    form.appendChild(passwordInput.element);
    form.appendChild(btnSubmit);
    form.appendChild(forgotLink);
    form.appendChild(footer);
   


    main.appendChild(topBar);
    main.appendChild(header);
    main.appendChild(form);

    app.appendChild(main);

    // 4. Evento do link "Criar agora" (porta aberta)
    document.querySelector('#link-register')?.addEventListener('click', () => {
        //console.log('→ clicou em Criar agora');
         navigate('/register');
    });
}