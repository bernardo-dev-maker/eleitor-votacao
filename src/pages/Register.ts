// ============================================================
// PÁGINA: Register
// ------------------------------------------------------------
// Formulário de cadastro do eleitor. Reutiliza Input e Button
// pra manter consistência visual com o resto do app.
// ============================================================

import { Input } from '../components/Input';
import { Button } from '../components/Button';
import { navigate } from '../lib/router';
import { api, ApiError } from '../lib/api';


interface ErrosCadastro {
    name?: string;
    email?: string;
    password?: string;
    confirm?: string;
}

// Validações 
function validarCadastro(dados: {
    name: string;
    email: string;
    password: string;
    confirm: string;

}): ErrosCadastro {
    const erros: ErrosCadastro = {};

    // 1. Todos os campos preenchidos?
    if (!dados.name.trim()) {
        erros.name = 'Informe o seu nome';
    }

    if (!dados.email.trim()) {
        erros.email = 'Informe o seu email';

    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dados.email)) {
        erros.email = 'Email inválido';
    }

    if (!dados.password) {
        erros.password = 'Informe uma password';

    } else if (dados.password.length < 8) {
        erros.password = 'Mínimo de 8 caracteres';
    }

    if (!dados.confirm) {
        erros.confirm = 'Confirma a password';

    } else if (dados.confirm !== dados.password) {
        erros.confirm = 'As passwords não coincidem';
    }

    return erros;
}

export function RegisterPage(): void {
    // 1. Container principal
    const app = document.querySelector<HTMLDivElement>('#app');
    if (!app) throw new Error('Elemento #app não foi encontrado');
    app.innerHTML = '';

    // 2. Estrutura da tela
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
    btnBack.classList.remove('w-full');
    btnBack.classList.add('w-auto', 'px-4');
    topBar.appendChild(btnBack);


    // -- Cabeçalho --
    const header = document.createElement('header');
    header.className = 'mb-8';
    header.innerHTML = `
        <h1 class="text-2xl font-bold text-trofeu-500 mb-1">Criar conta</h1>
        <p class="text-arena-500 text-sm">Cadastre-se para votar</p>
    `;

    // -- Formulário --
    const form = document.createElement('form');
    form.className = 'flex flex-col gap-4';
    form.noValidate = true;

    // Input: Nome
    const nameInput = Input({
        label: 'Nome',
        type: 'text',
        placeholder: 'Nome completo',
        required: true,
    });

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
        placeholder: 'Mínimo 8 caracteres',
        required: true,
    });

    // Input: Confirmar Password
    const confirmInput = Input({
        label: 'Confirmar password',
        type: 'password',
        placeholder: 'Mínimo 8 caracteres',
        required: true,
    });

    // Botão: Criar conta
    const btnSubmit = Button({
        label: 'Criar conta',
        variant: 'primary',
        onClick: async () => {
            // 🚪 Porta aberta: validações e chamada à API virão no próximo bloco

            // 1. Limpa erros anteriores
            nameInput.clearError();
            emailInput.clearError();
            passwordInput.clearError();
            confirmInput.clearError();

            // 2. Lê os valores atuais
            const dados = {
                name: nameInput.getValue(),
                email: emailInput.getValue(),
                password: passwordInput.getValue(),
                confirm: confirmInput.getValue(),
            };

            // 3. Valida
            const erros = validarCadastro(dados);

            // 4. Se tem erro, mostra no campo e para
            if (erros.name) nameInput.setError(erros.name);
            if (erros.email) emailInput.setError(erros.email);
            if (erros.password) passwordInput.setError(erros.password);
            if (erros.confirm) confirmInput.setError(erros.confirm);

            const temErro = Object.keys(erros).length > 0;

            if (temErro) {
                // Foca no primmeiro campo com erro
                if (erros.name) {
                    nameInput.element.querySelector('input')?.focus();

                } else if (erros.email) {
                    emailInput.element.querySelector('input')?.focus();

                } else if (erros.password) {
                    passwordInput.element.querySelector('input')?.focus();

                } else if (erros.confirm) {
                    confirmInput.element.querySelector('input')?.focus();

                }
                return; // para aqui, não continua
            }

            // 5. Envia pro backend
            try {
                await api.cadastrar({
                    name: dados.name.trim(),
                    email: dados.email.trim(),
                    password: dados.password,
                });

                // Sucesso — volta pro login
                navigate('/login');
            } catch (err) {
                const msg = err instanceof ApiError
                    ? err.message
                    : 'Erro ao criar conta. Tente novamente.';

                // Se o backend reclamar de senha, mostra no campo certo
                if (msg.toLowerCase().includes('senha')) {
                    passwordInput.setError(msg);
                } else {
                    // Qualquer outro erro (email duplicado, etc) cai no email
                    emailInput.setError(msg);
                }
            }
        },
    });


    // -- Rodapé: link "Já tem conta?" --
    const footer = document.createElement('p');
    footer.className = 'text-center text-sm text-arena-500 mt-6';
    footer.innerHTML = `
        Já tem conta?
        <button
            type="button"
            id="link-login"
            class="text-sangue-500 hover:text-sangue-400 font-medium ml-1"
        >
            Entrar
        </button>
    `;

    // 3. Monta a árvore
    form.appendChild(nameInput.element);
    form.appendChild(emailInput.element);
    form.appendChild(passwordInput.element);
    form.appendChild(confirmInput.element);
    form.appendChild(btnSubmit);
    form.appendChild(footer);

    main.appendChild(topBar);
    main.appendChild(header);
    main.appendChild(form);

    app.appendChild(main);

    // 4. Evento do link "Entrar"
    document.querySelector('#link-login')?.addEventListener('click', () => {
        navigate('/login');
    });
}