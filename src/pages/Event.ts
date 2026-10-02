// ============================================================
// PÁGINA: Event
// ------------------------------------------------------------
// Tela principal do eleitor após login. Mostra o evento ativo
// com os gladiadores e seus votos atuais.
// ============================================================

import { api, ApiError } from '../lib/api';
import { session } from '../lib/session';
import { navigate } from '../lib/router';
import { Button } from '../components/Button';
import { GladiatorCard } from '../components/GladiatorCard';
import { TokenModal } from '../components/TokenModal';
import { Modal } from '../components/Modal';
import type { Evento, GladiadorComVotos, FinishedEvent } from '../lib/type';
import { showToast } from '../components/Toast';
import { formatarTempoRestante } from '../lib/tempo';

// Guarda o ID do intervalo que atualiza o countdown, pra
// poder limpá-lo quando a tela mudar (evita vazamento de memória).
let intervaloCountdown: number | null = null;

export async function EventPage(): Promise<void> {
    // 1. Container principal
    const app = document.querySelector<HTMLDivElement>('#app');
    if (!app) throw new Error('Elemento #app não foi encontrado');
    app.innerHTML = '';

    // 2. Se não tá logado, manda pro login
    if (!session.isLoggedIn()) {
        navigate('/login');
        return;
    }

    // 3. Estado de carregamento
    renderLoading(app);

    // 4. Busca dados da API
    try {
        const evento = await api.getEventoAtivo();
        const gladiadores = await api.getPlacar(evento.id);

        renderEvento(app, evento, gladiadores);
    } catch (err) {
        // 404 = não tem evento ativo → estado especial (não é erro)
        if (err instanceof ApiError && err.status === 404) {
            renderSemEvento(app);
            return;
        }
        // Qualquer outro erro (401, 500, rede) → tela de erro
        renderErro(app, err);
    }
}

// ============================================================
// RENDERIZADORES
// ============================================================

function renderLoading(app: HTMLDivElement): void {
    app.innerHTML = `
    <main class="min-h-screen min-h-dvh flex flex-col items-center justify-center p-6">
      <div class="w-10 h-10 border-4 border-arena-700 border-t-sangue-500 rounded-full animate-spin"></div>
      <p class="text-arena-500 mt-4 text-sm">A carregar evento...</p>
    </main>
  `;
}


// ============================================================
// ESTADO: SEM EVENTO ATIVO
// ------------------------------------------------------------
// Renderiza uma tela amigável quando não há batalha acontecendo.
// Diferente de erro — é um estado esperado da plataforma.
// ============================================================

function renderSemEvento(app: HTMLDivElement): void {
    app.innerHTML = '';

    // Container principal
    const main = document.createElement('main');
    main.className =
        'min-h-screen min-h-dvh flex flex-col p-6 max-w-md mx-auto w-full';

    // -- Topo: botão Sair discreto (canto superior direito) --
    const topBar = document.createElement('div');
    topBar.className = 'flex justify-end';
    topBar.innerHTML = `
        <button
            id="btn-sair"
            class="text-xs text-arena-500 hover:text-sangue-500 transition"
        >
            Sair
        </button>
    `;

    // -- Corpo central: ícone + mensagens + botão --
    const body = document.createElement('div');
    body.className =
        'flex-1 flex flex-col items-center justify-center text-center opacity-0 animate-[fadeInUp_0.5s_ease-out_forwards]';

    body.innerHTML = `
        <div class="text-7xl mb-6">🎤</div>
        <h1 class="text-2xl font-bold text-arena-100 mb-3">
            Sem batalhas no momento
        </h1>
        <p class="text-arena-500 text-sm mb-8 max-w-xs">
            As próximas batalhas da liga serão anunciadas em breve.
            Fica ligado! 🔥
        </p>
    `;

    // -- Botão Atualizar (principal) --
    const btnAtualizar = Button({
        label: 'Atualizar',
        variant: 'primary',
        onClick: () => {
            window.location.reload();
        },
    });
    btnAtualizar.classList.remove('w-full');
    btnAtualizar.classList.add('w-48');

    body.appendChild(btnAtualizar);

    // -- Monta árvore --
    main.appendChild(topBar);
    main.appendChild(body);
    adicionarFooterHistorico(main);
    app.appendChild(main);

    // -- Evento do botão Sair --
    document.querySelector('#btn-sair')?.addEventListener('click', () => {
        session.clear();
        navigate('/login');
    });
}



function renderErro(app: HTMLDivElement, err: unknown): void {
    let mensagem = 'Não foi possível carregar o evento.';
    if (err instanceof ApiError) {
        if (err.status === 401) mensagem = 'Sessão expirada. Entre novamente.';
        else if (err.status === 404) mensagem = 'Nenhum evento ativo no momento.';
        else mensagem = err.message;
    }

    app.innerHTML = '';

    const main = document.createElement('main');
    main.className =
        'min-h-screen min-h-dvh flex flex-col items-center justify-center p-6 max-w-md mx-auto';

    main.innerHTML = `
    <div class="text-5xl mb-4">⚠️</div>
    <p class="text-arena-100 text-center mb-6">${mensagem}</p>
  `;

    const btnVoltar = Button({
        label: 'Voltar pro login',
        variant: 'primary',
        onClick: () => {
            session.clear();
            navigate('/login');
        },
    });
    btnVoltar.classList.remove('w-full');
    btnVoltar.classList.add('w-auto', 'px-6');

    main.appendChild(btnVoltar);
    app.appendChild(main);
}

function renderEvento(
    app: HTMLDivElement,
    evento: Evento,
    gladiadores: GladiadorComVotos[],
): void {
    // Descobre quem é o líder (maior totalVotes)
    const maiorVotos =
        gladiadores.length > 0
            ? Math.max(...gladiadores.map((g) => g.totalVotes))
            : 0;

    // Soma todos os votos dos gladiadores (total do evento)
    const totalVotos = gladiadores.reduce(
        (soma, g) => soma + g.totalVotes,
        0,
    );

    const user = session.getUser();

    app.innerHTML = '';

    const main = document.createElement('main');
    main.className = [
        'min-h-screen',
        'min-h-dvh',
        'flex',
        'flex-col',
        'max-w-3xl',
        'mx-auto',
        'w-full',
        'bg-[radial-gradient(circle_at_50%_35%,rgba(225,29,72,0.12),transparent_65%]',
    ].join(' ');

    // -- Cabeçalho --
    const header = document.createElement('header');
    header.className = 'p-6 flex flex-col gap-4';

    // Calcula o tempo restante UMA VEZ, no momento em que a tela é montada
    const tempoRestante = formatarTempoRestante(evento.finishedAt);

    header.innerHTML = `
    <div class="flex justify-between items-center">
      <span class="text-xs text-arena-500">
        Olá, <strong class="text-arena-100">${user?.name ?? 'eleitor'}</strong>
      </span>
      <button
        id="btn-sair"
        class="text-xs text-arena-500 hover:text-sangue-500 transition"
      >
        Sair
      </button>
    </div>

    <div>
      <div class="text-xs text-trofeu-500 font-semibold tracking-widest mb-1 flex items-center gap-2">
        <span>🏆 BATALHA ATIVA</span>
        <span class="text-arena-500 font-normal normal-case tracking-normal"></span>
        <span id="countdown" class="text-arena-500 font-normal normal-case tracking-normal">${tempoRestante}</span>
      </div>
      <h1 class="text-2xl font-bold text-arena-100">${evento.name}</h1>
      ${evento.description ? `<p class="text-arena-500 text-sm mt-1">${evento.description}</p>` : ''}

      <p class="text-xs text-arena-500 mt-3 flex items-center gap-1.5">
         <span> 👥</span> 
         <spna class="font-semibold text-trofeu-500">${gladiadores.length}</span>
         <span>${gladiadores.length === 1 ? 'gladiador' : 'gladiadores'}</span>

         <span class="text-arena-700">.</span>
         <span class="font-semibold text-trofeu-500">${totalVotos}</span>
         <span>${totalVotos === 1 ? 'voto' : 'votos'}</span>
      </p>
    </div>
  `;

    // -- Grid de gladiadores --
    const section = document.createElement('section');
    section.className = 'p-6 flex-1';

    const titulo = document.createElement('h2');
    titulo.className = 'text-sm text-arena-500 uppercase tracking-wider mb-4';
    titulo.textContent = 'Escolha o seu gladiador';

    const grid = document.createElement('div');
    grid.className = 'grid grid-cols-2 gap-4';

    if (gladiadores.length === 0) {
        grid.className = 'text-center py-12 text-arena-500';
        grid.textContent = 'Nenhum gladiador cadastrado neste evento.';
    } else {
        gladiadores.forEach((g) => {
            const card = GladiatorCard({
                gladiador: g,
                isLeader: g.totalVotes === maiorVotos && maiorVotos > 0,
                totalVotosEvento: totalVotos,
                onVotar: (gladiador) => {
                    // 🚪 Porta aberta: aqui vai abrir o popup de voto
                    const modal = TokenModal({
                        gladiador,
                        onConfirmar: async (token) => {
                            // 1. Pega o UUID do eleitor (decodificado do token no login)
                            const user = session.getUser();
                            if (!user) {
                                throw new Error('Sessão expirada. Entre novamente.');
                            }

                            // 2. Chama a API pra registrar o voto
                            try {
                                await api.votar({
                                    publicToken: token,
                                    eventId: evento.id,
                                    gladiatorId: gladiador.id,
                                    voterId: user.id,
                                    urnId: null,
                                });
                            } catch (err) {
                                // Repassa o erro com mensagem legível (o TokenModal vai exibir)
                                if (err instanceof ApiError) {
                                    throw new Error(err.message);
                                }
                                throw new Error('Erro ao votar. Tente novamente.');

                            }

                            // 3. Sucesso: mostra toast
                            showToast({
                                message: 'Voto registrado com sucesso!',
                                type: 'success',
                            });

                            // 4. Recarrega o placar e redesenha a tela
                            try {
                                const gladiadoresAtualizados = await api.getPlacar(evento.id);
                                renderEvento(app, evento, gladiadoresAtualizados);
                            } catch {
                                // Se falhar o reload, não é crítico — o voto já foi registrado
                                console.warn('Falha ao carregar placar após voto');
                            }


                        },
                        
                    });
                    modal.open();
    
                },
            });
            grid.appendChild(card);
        });
    }

    section.appendChild(titulo);
    section.appendChild(grid);


    // -- Monta árvore --
    main.appendChild(header);
    main.appendChild(section);
    adicionarFooterHistorico(main);

    app.appendChild(main);

    // -- Countdown dinâmico: atualiza a cada 60 segundos --
    // Limpa intervalo anterior (se existir) pra evitar duplicação
    if (intervaloCountdown) clearInterval(intervaloCountdown);

    intervaloCountdown = window.setInterval(() => {
        const el = document.querySelector('#countdown');
        if (!el) return;

        const novoTempo = formatarTempoRestante(evento.finishedAt);
        el.textContent = novoTempo;

        // Se o tempo esgotou, para o intervalo (economia)
        if (novoTempo === 'Tempo esgostado') {
            if (intervaloCountdown) clearInterval(intervaloCountdown);
            intervaloCountdown = null;
        }
    }, 60_000);


    // -- Eventos --
    document.querySelector('#btn-sair')?.addEventListener('click', () => {
        // Limpa o intervalo antes de sair
        if (intervaloCountdown) {
            clearInterval(intervaloCountdown);
            intervaloCountdown = null;
        }
        session.clear();
        navigate('/login');
    });


}


// ============================================================
// HELPER: adiciona o footer com botão de histórico
// ============================================================

function adicionarFooterHistorico(parent: HTMLElement): void {
    const footer = document.createElement('footer');
    footer.className = 'p-6 pt-0 text-center';

    const btnHistorico = document.createElement('button');
    btnHistorico.type = 'button';
    btnHistorico.id = 'btn-historico';
    btnHistorico.className = 'text-xs text-arena-500 hover:text-trofeu-500 transition hidden';
    btnHistorico.textContent = '📜 Ver eventos anteriores';

    footer.appendChild(btnHistorico);
    parent.appendChild(footer);

    
    api.getEventosEncerrados()
        .then((eventos) => {
            if (eventos.length > 0) {
                btnHistorico.classList.remove('hidden');
                btnHistorico.addEventListener('click', () => {
                    abrirModalHistorico(eventos);
                });
            }
        })
        .catch(() => {
            // Silencioso
        });
}



// ============================================================
// MODAL: HISTÓRICO DE EVENTOS
// ============================================================
function abrirModalHistorico(eventos: FinishedEvent[]): void {
    // 1. Container do conteúdo (mutável — troca entre lista e evento)
    const conteudo = document.createElement('div');
    conteudo.className = 'flex flex-col gap-3';

    // 2. Abre o modal
    const modal = Modal({
        title: '📜 Eventos Anteriores',
        content: conteudo,
    });
    document.body.appendChild(modal.element);

    // 3. Função que renderiza a LISTA de eventos
    function renderLista(): void {
        conteudo.innerHTML = '';
        conteudo.className = 'flex flex-col gap-3';

        eventos.forEach((evento) => {
            conteudo.appendChild(
                criarCardEvento(evento, () => {
                    renderEventoEncerrado(evento, conteudo,  renderLista);
                }),
            );
        });
    }

    // 4. Roda a lista na primeira vez
    renderLista();
}


// ============================================================
// MODAL: TELA DO EVENTO ENCERRADO (dentro do modal de histórico)
// ============================================================

function renderEventoEncerrado(
    evento: FinishedEvent,
    conteudo: HTMLDivElement,
    voltar: () => void,
): void {
    // Mostra loading
    conteudo.className = 'flex flex-col gap-3';
    conteudo.innerHTML = `
    <button id="btn-voltar-lista" class="text-xs text-arena-500 hover:text-trofeu-500 mb-3 self-start flex items-center gap-1">
      ← Voltar pra lista
    </button>
    <div class="text-center py-8">
      <div class="w-8 h-8 border-3 border-arena-700 border-t-sangue-500 rounded-full animate-spin mx-auto"></div>
      <p class="text-arena-500 mt-3 text-sm">A carregar evento...</p>
    </div>
  `;

    document.querySelector('#btn-voltar-lista')?.addEventListener('click', voltar);

    // Busca o placar
    api.getPlacar(evento.id)
        .then((gladiadores) => {
            conteudo.className = 'flex flex-col gap-3';
            conteudo.innerHTML = '';

            // Botão voltar
            const btnVoltar = document.createElement('button');
            btnVoltar.type = 'button';
            btnVoltar.className = 'text-xs text-arena-500 hover:text-trofeu-500 self-start flex items-center gap-1';
            btnVoltar.textContent = '← Voltar pra lista';
            btnVoltar.addEventListener('click', voltar);
            conteudo.appendChild(btnVoltar);

            // Header do evento
            const header = document.createElement('div');
            header.className = 'mb-2';
            const dataEncerramento = evento.finishedAt
                ? new Date(evento.finishedAt).toLocaleDateString('pt-BR')
                : '—';
            header.innerHTML = `
        <h3 class="text-base font-bold text-arena-100">${evento.name}</h3>
        ${evento.description ? `<p class="text-xs text-arena-500 mt-0.5">${evento.description}</p>` : ''}
        <p class="text-xs text-arena-500 mt-1">Encerrado em ${dataEncerramento}</p>
      `;
            conteudo.appendChild(header);

            // Cards dos gladiadores
            const grid = document.createElement('div');
            grid.className = 'grid grid-cols-2 gap-3';

            const totalVotosEvento = gladiadores.reduce((s, g) => s + g.totalVotes, 0);

            gladiadores.forEach((g) => {
                const isWinner = g.id === evento.winnerGladiatorId;

                const cardEl = GladiatorCard({
                    gladiador: g,
                    isLeader: isWinner,
                    totalVotosEvento,
                    onVotar: () => {
                        // Nada — evento encerrado
                    },
                });

                // Remove o botão "Votar" do card
                const btnVotar = cardEl.querySelector('button');
                if (btnVotar) btnVotar.remove();

                grid.appendChild(cardEl);
            });

            conteudo.appendChild(grid);
        })
        .catch(() => {
            conteudo.className = 'flex flex-col gap-3';
            conteudo.innerHTML = `
        <button id="btn-voltar-lista" class="text-xs text-arena-500 hover:text-trofeu-500 mb-3 self-start">
          ← Voltar pra lista
        </button>
        <p class="text-center text-erro-500 text-sm py-8">Erro ao carregar evento.</p>
      `;
            document.querySelector('#btn-voltar-lista')?.addEventListener('click', voltar);
        });
}


// ============================================================
// CARD: EVENTO ENCERRADO (na lista do modal)
// ============================================================

function criarCardEvento(evento: FinishedEvent, onClick: () => void): HTMLElement {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'w-full text-left p-4 rounded-xl bg-arena-800 border border-arena-700 hover:border-trofeu-500 hover:bg-arena-700 transiton cursor-ponter';
    card.addEventListener('click', onClick);

    const data = evento.finishedAt
        ? new Date(evento.finishedAt).toLocaleDateString('pt-BR')
        : '—';

    // Bloco do vencedor (se tiver)
    const vencedorHtml = evento.winnerStageName
        ? `
      <div class="flex items-center gap-2 mt-3 pt-3 border-t border-arena-700">
        <span class="text-lg">🏆</span>
        <div class="flex flex-col">
          <span class="text-xs text-arena-500">Vencedor</span>
          <span class="text-sm font-bold text-trofeu-500">${evento.winnerStageName}</span>
        </div>
      </div>
    `
        : '';

    card.innerHTML = `
    <div class="flex justify-between items-start gap-3">
      <div class="flex flex-col min-w-0">
        <span class="font-semibold text-arena-100 truncate">${evento.name}</span>
        ${evento.description ? `<span class="text-xs text-arena-500 mt-0.5 truncate">${evento.description}</span>` : ''}
      </div>
      <span class="text-xs text-arena-500 whitespace-nowrap">${data}</span>
    </div>

    ${vencedorHtml}

    <div class="flex justify-between items-center mt-3 text-xs text-arena-500">
      <span>👥 ${evento.totalGladiators} ${evento.totalGladiators === 1 ? 'gladiador' : 'gladiadores'}</span>
      <span>${evento.totalVotes.toLocaleString('pt-BR')} votos</span>
    </div>
  `;

    return card;
}
