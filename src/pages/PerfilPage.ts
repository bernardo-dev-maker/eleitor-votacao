// ============================================================
// PÁGINA: Perfil
// ------------------------------------------------------------
// O eleitor vê seus dados e pode editar o próprio nome.
// Email e role são read-only (só a Plataforma pode mudar email).
// ============================================================

import { api, ApiError } from '../lib/api';
import { session } from '../lib/session';
import { navigate } from '../lib/router';
import { Button } from '../components/Button';
import { Input } from '../components/Input';
import { showToast } from '../components/Toast';

export function PerfilPage(): void {
    const app = document.querySelector<HTMLDivElement>('#app');
    if (!app) throw new Error('Elemento #app não foi encontrado');
    app.innerHTML = '';

    // Só eleitor logado
    if (!session.isLoggedIn()) {
        navigate('/login');
        return;
    }

    const user = session.getUser();
    if (!user) {
        session.clear();
        navigate('/login');
        return;
    }

    const main = document.createElement('main');
    main.className =
        'min-h-screen min-h-dvh flex flex-col p-6 max-w-md mx-auto w-full';

    // ── Topo: botão voltar ──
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

    // ── Cabeçalho ──
    const header = document.createElement('header');
    header.className = 'mb-8';
    header.innerHTML = `
        <h1 class="text-2xl font-bold text-trofeu-500 mb-1">Meu perfil</h1>
        <p class="text-arena-500 text-sm">Gerencie as suas informações.</p>
    `;

    // ── Formulário ──
    const form = document.createElement('form');
    form.className = 'flex flex-col gap-4';
    form.noValidate = true;
    form.addEventListener('submit', (e) => e.preventDefault());

    // Nome (editável)
    const nameInput = Input({
        label: 'Nome',
        type: 'text',
        placeholder: 'O seu nome',
        value: user.name,
        required: true,
    });

    // Email (read-only, visual)
    const emailWrapper = document.createElement('div');
    emailWrapper.className = 'flex flex-col gap-1.5';
    emailWrapper.innerHTML = `
        <label class="text-sm font-medium text-arena-100">Email</label>
        <input
            type="email"
            value="${user.email}"
            disabled
            class="w-full px-4 py-3 rounded-xl bg-arena-900/50 border border-arena-800 text-arena-500 cursor-not-allowed"
        />
        <p class="text-xs text-arena-500">O email só pode ser alterado pela equipa da plataforma.</p>
    `;

    // Role (read-only, visual)
    const roleWrapper = document.createElement('div');
    roleWrapper.className = 'flex flex-col gap-1.5';
    roleWrapper.innerHTML = `
        <label class="text-sm font-medium text-arena-100">Tipo de conta</label>
        <input
            type="text"
            value="${user.role}"
            disabled
            class="w-full px-4 py-3 rounded-xl bg-arena-900/50 border border-arena-800 text-arena-500 cursor-not-allowed"
        />
    `;

    // Botão guardar
    const btnSalvar = Button({
        label: 'Guardar alterações',
        variant: 'primary',
        onClick: async () => {
            nameInput.clearError();

            const novoNome = nameInput.getValue().trim();

            if (!novoNome) {
                nameInput.setError('Informe o nome');
                return;
            }

            if (novoNome.length < 2) {
                nameInput.setError('Mínimo de 2 caracteres');
                return;
            }

            if (novoNome === user.name) {
                showToast({ message: 'Nada foi alterado.', type: 'success' });
                return;
            }

            try {
                await api.atualizarNomeUsuario(user.id, novoNome);

                // Atualiza o sessionStorage com o novo nome
                session.updateName(novoNome);

                showToast({ message: 'Nome atualizado.', type: 'success' });

                // Volta pra home depois de 800ms
                setTimeout(() => navigate('/'), 800);
            } catch (err) {
                showToast({
                    message: err instanceof ApiError ? err.message : 'Erro ao atualizar nome.',
                    type: 'error',
                });
            }
        },
    });

    form.appendChild(nameInput.element);
    form.appendChild(emailWrapper);
    form.appendChild(roleWrapper);
    form.appendChild(btnSalvar);

    main.appendChild(topBar);
    main.appendChild(header);
    main.appendChild(form);
    app.appendChild(main);
}