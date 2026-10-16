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
import { signalr } from '../lib/signalr';


// Guarda o ID do intervalo que atualiza o countdown, pra
// poder limpá-lo quando a tela mudar (evita vazamento de memória).
let intervaloCountdown: number | null = null;
let cancelarListenerSignalr: (() => void) | null = null;

// ------------------------------------------------------------
// PERSISTÊNCIA: guarda o último evento conhecido em localStorage
// Mesma estratégia usada na Urna — permite mostrar o vencedor
// quando o evento encerra e o /active retorna 404.
// ------------------------------------------------------------

const KEY_LAST_EVENT = 'eleitor:last_event';
const KEY_CELEBRATION = 'eleitor:celebration';
const MAX_IDADE_EVENTO_LOCAL_MS = 12 * 60 * 60 * 1000; // 12h
const DURACAO_CELEBRACAO_MS = 7 * 24 * 60 * 60 * 1000;

function guardarUltimoEvento(eventoId: string): void {
    localStorage.setItem(
        KEY_LAST_EVENT,
        JSON.stringify({ id: eventoId, ts: Date.now() }),
    );
}

function obterUltimoEventoValido(): string | null {
    const raw = localStorage.getItem(KEY_LAST_EVENT);
    if (!raw) return null;
    try {
        const dados = JSON.parse(raw);
        if (!dados.id || !dados.ts) return null;
        const idade = Date.now() - dados.ts;
        if (idade > MAX_IDADE_EVENTO_LOCAL_MS) {
            localStorage.removeItem(KEY_LAST_EVENT);
            return null;
        }
        return dados.id;
    } catch {
        localStorage.removeItem(KEY_LAST_EVENT);
        return null;
    }
}

function limparUltimoEvento(): void {
    localStorage.removeItem(KEY_LAST_EVENT);
}

function guardarCelebracao(eventoId: string): void {
    localStorage.setItem(
        KEY_CELEBRATION,
        JSON.stringify({ eventoId, ts: Date.now() }),
    );
}

function obterCelebracao(): { eventId: string; ts: number } | null {
    const raw = localStorage.getItem(KEY_CELEBRATION);
    if (!raw) return null;
    try {
        const dados = JSON.parse(raw);
        if (!dados.eventId || !dados.ts) return null;
        const idade = Date.now() - dados.ts;
        if (idade > DURACAO_CELEBRACAO_MS) {
            localStorage.removeItem(KEY_CELEBRATION);
            return null;
        }
        return dados;
    } catch {
        localStorage.removeItem(KEY_CELEBRATION);
        return null;
    }
}

function limparCelebracao(): void {
    localStorage.removeItem(KEY_CELEBRATION);
}


export async function EventPage(): Promise<void> {
    const app = document.querySelector<HTMLDivElement>('#app');
    if (!app) throw new Error('Elemento #app não foi encontrado');
    app.innerHTML = '';

    if (!session.isLoggedIn()) {
        navigate('/login');
        return;
    }

    const user = session.getUser();
    if (!user || user.role !== 'Eleitor') {
        session.clear();
        navigate('/login');
        return;
    }

    renderLoading(app);

    try {
        const evento = await api.getEventoAtivo();
        const gladiadores = await api.getPlacar(evento.id);

        limparCelebracao();
        guardarUltimoEvento(evento.id);

        renderEvento(app, evento, gladiadores);
    } catch (err) {
        if (err instanceof ApiError && err.status === 404) {
            const celeb = obterCelebracao();
            if (celeb) {
                const ok = await renderVencedorDoEvento(app, celeb.eventId);
                if (ok) return;
            }

            const ultimoId = obterUltimoEventoValido();
            if (ultimoId) {
                const ok = await renderVencedorDoEvento(app, ultimoId);
                if (ok) return;
            }

            renderSemEvento(app);
            return;
        }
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

function renderSemEvento(app: HTMLDivElement): void {
    app.innerHTML = '';

    const main = document.createElement('main');
    main.className =
        'min-h-screen min-h-dvh flex flex-col p-6 max-w-md mx-auto w-full';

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

    main.appendChild(topBar);
    main.appendChild(body);
    adicionarFooterHistorico(main);
    app.appendChild(main);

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
    const maiorVotos =
        gladiadores.length > 0
            ? Math.max(...gladiadores.map((g) => g.totalVotes))
            : 0;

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

    const header = document.createElement('header');
    header.className = 'p-6 flex flex-col gap-4';

    const tempoRestante = formatarTempoRestante(evento.finishedAt);

    header.innerHTML = `
    <div class="flex justify-between items-center">
      <button
        id="btn-perfil"
        type="button"
        class="text-xs text-arena-500 hover:text-trofeu-500 transition cursor-pointer group"
        title="Ver meu perfil"
      >
        Olá, <strong class="text-arena-100 group-hover:text-trofeu-500 group-hover:underline">${user?.name ?? 'eleitor'}</strong>
      </button>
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
                    const modal = TokenModal({
                        gladiador,
                        onConfirmar: async (token) => {
                            const user = session.getUser();
                            if (!user) {
                                throw new Error('Sessão expirada. Entre novamente.');
                            }

                            try {
                                await api.votar({
                                    publicToken: token,
                                    eventId: evento.id,
                                    gladiatorId: gladiador.id,
                                    voterId: user.id,
                                    urnId: null,
                                });
                            } catch (err) {
                                if (err instanceof ApiError) {
                                    throw new Error(err.message);
                                }
                                throw new Error('Erro ao votar. Tente novamente.');

                            }

                            showToast({
                                message: 'Voto registrado com sucesso!',
                                type: 'success',
                            });

                            try {
                                const gladiadoresAtualizados = await api.getPlacar(evento.id);
                                renderEvento(app, evento, gladiadoresAtualizados);
                            } catch {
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


    main.appendChild(header);
    main.appendChild(section);
    adicionarFooterHistorico(main);

    app.appendChild(main);

    if (intervaloCountdown) clearInterval(intervaloCountdown);

    intervaloCountdown = window.setInterval(() => {
        const el = document.querySelector('#countdown');
        if (!el) return;

        const novoTempo = formatarTempoRestante(evento.finishedAt);
        el.textContent = novoTempo;

        if (novoTempo === 'Tempo esgostado') {
            if (intervaloCountdown) clearInterval(intervaloCountdown);
            intervaloCountdown = null;
        }
    }, 60_000);

    // ── SignalR: recebe atualizações em tempo real do placar ──
    (async () => {
        try {
            await signalr.conectar();
            await signalr.entrarNoEvento(evento.id);

            // Cancela listener antigo (se houver) antes de registar novo
            if (cancelarListenerSignalr) {
                cancelarListenerSignalr();
                cancelarListenerSignalr = null;
            }

            cancelarListenerSignalr = signalr.onPlacarAtualizado(async () => {
                try {
                    const novos = await api.getPlacar(evento.id);
                    renderEvento(app, evento, novos);
                } catch {
                    // Silencioso — próximo broadcast tenta novamente
                }
            });
        } catch {
            // Se SignalR falhar, o sistema continua a funcionar
            // (só não atualiza em tempo real)
        }
    })();

    document.querySelector('#btn-sair')?.addEventListener('click', async () => {
        if (intervaloCountdown) {
            clearInterval(intervaloCountdown);
            intervaloCountdown = null;
        }
        if (cancelarListenerSignalr) {
            cancelarListenerSignalr();
            cancelarListenerSignalr = null;
        }
        try {
            await signalr.sairDoEvento(evento.id);
            await signalr.desconectar();
        } catch { /* silencioso */ }
        session.clear();
        navigate('/login');
    });

    document.querySelector('#btn-perfil')?.addEventListener('click', async () => {
        if (intervaloCountdown) {
            clearInterval(intervaloCountdown);
            intervaloCountdown = null;
        }
        if (cancelarListenerSignalr) {
            cancelarListenerSignalr();
            cancelarListenerSignalr = null;
        }
        try {
            await signalr.sairDoEvento(evento.id);
            await signalr.desconectar();
        } catch { /* silencioso */ }
        navigate('/perfil');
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
    const conteudo = document.createElement('div');
    conteudo.className = 'flex flex-col gap-3';

    const modal = Modal({
        title: '📜 Eventos Anteriores',
        content: conteudo,
    });
    document.body.appendChild(modal.element);

    function renderLista(): void {
        conteudo.innerHTML = '';
        conteudo.className = 'flex flex-col gap-3';

        eventos.forEach((evento) => {
            conteudo.appendChild(
                criarCardEvento(evento, () => {
                    renderEventoEncerrado(evento, conteudo, renderLista);
                }),
            );
        });
    }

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
    conteudo.className = 'flex flex-col gap-3';
    conteudo.innerHTML = `
    <button id="btn-voltar-lista" class="text-xs text-arena-100/70 hover:text-trofeu-500 mb-3 self-start flex items-center gap-1">
      ← Voltar pra lista
    </button>
    <div class="text-center py-8">
      <div class="w-8 h-8 border-3 border-arena-700 border-t-sangue-500 rounded-full animate-spin mx-auto"></div>
      <p class="text-arena-100/70 mt-3 text-sm">A carregar evento...</p>
    </div>
  `;

    document.querySelector('#btn-voltar-lista')?.addEventListener('click', voltar);

    api.getPlacar(evento.id)
        .then((gladiadores) => {
            conteudo.className = 'flex flex-col gap-3';
            conteudo.innerHTML = '';

            const btnVoltar = document.createElement('button');
            btnVoltar.type = 'button';
            btnVoltar.className = 'text-xs text-arena-100/70 hover:text-trofeu-500 self-start flex items-center gap-1';
            btnVoltar.textContent = '← Voltar pra lista';
            btnVoltar.addEventListener('click', voltar);
            conteudo.appendChild(btnVoltar);

            const header = document.createElement('div');
            header.className = 'mb-2';
            const dataEncerramento = evento.finishedAt
                ? new Date(evento.finishedAt).toLocaleDateString('pt-BR')
                : '—';
            header.innerHTML = `
        <h3 class="text-base font-bold text-arena-100">${evento.name}</h3>
        ${evento.description ? `<p class="text-xs text-arena-100/70 mt-0.5">${evento.description}</p>` : ''}
        <p class="text-xs text-arena-100/70 mt-1">Encerrado em ${dataEncerramento}</p>
      `;
            conteudo.appendChild(header);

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

                const btnVotar = cardEl.querySelector('button');
                if (btnVotar) btnVotar.remove();

                grid.appendChild(cardEl);
            });

            conteudo.appendChild(grid);
        })
        .catch(() => {
            conteudo.className = 'flex flex-col gap-3';
            conteudo.innerHTML = `
        <button id="btn-voltar-lista" class="text-xs text-arena-100/70 hover:text-trofeu-500 mb-3 self-start">
          ← Voltar pra lista
        </button>
        <p class="text-center text-erro-500 text-sm py-8">Erro ao carregar evento.</p>
      `;
            document.querySelector('#btn-voltar-lista')?.addEventListener('click', voltar);
        });
}


// ============================================================
// CARD: EVENTO ENCERRADO (na lista do modal)
// ------------------------------------------------------------
// Contraste melhorado: textos em branco translúcido para
// leitura confortável sobre o fundo escuro.
// ============================================================

function criarCardEvento(evento: FinishedEvent, onClick: () => void): HTMLElement {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'w-full text-left p-4 rounded-xl bg-arena-800 border border-arena-700 hover:border-trofeu-500 hover:bg-arena-700 transition cursor-pointer';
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
          <span class="text-xs text-arena-100/70">Vencedor</span>
          <span class="text-sm font-bold text-trofeu-500">${evento.winnerStageName}</span>
        </div>
      </div>
    `
        : '';

    card.innerHTML = `
    <div class="flex justify-between items-start gap-3">
      <div class="flex flex-col min-w-0">
        <span class="font-semibold text-arena-100 truncate">${evento.name}</span>
        ${evento.description ? `<span class="text-xs text-arena-100/70 mt-0.5 truncate">${evento.description}</span>` : ''}
      </div>
      <span class="text-xs text-arena-100/70 whitespace-nowrap">${data}</span>
    </div>

    ${vencedorHtml}

    <div class="flex justify-between items-center mt-3 text-xs text-arena-100/80 font-medium">
      <span>👥 ${evento.totalGladiators} ${evento.totalGladiators === 1 ? 'gladiador' : 'gladiadores'}</span>
      <span><strong class="text-trofeu-500 font-bold">${evento.totalVotes.toLocaleString('pt-BR')}</strong> votos</span>
    </div>
  `;

    return card;
}



// ============================================================
// VENCEDOR — quando o evento encerra
// ============================================================

async function renderVencedorDoEvento(
    app: HTMLDivElement,
    eventoId: string,
): Promise<boolean> {
    try {
        const encerrados = await api.getEventosEncerrados();
        const evento = encerrados.find((e) => e.id === eventoId);

        if (!evento) {
            limparCelebracao();
            limparUltimoEvento();
            return false;
        }

        const gladiadores = await api.getPlacar(evento.id);

        guardarCelebracao(eventoId);

        renderVencedor(app, evento, gladiadores);
        return true;
    } catch {
        return false;
    }
}

function renderVencedor(
    app: HTMLDivElement,
    evento: FinishedEvent,
    gladiadores: GladiadorComVotos[],
): void {
    const user = session.getUser();
    const totalVotos = gladiadores.reduce((s, g) => s + g.totalVotes, 0);
    const vencedor = gladiadores.find((g) => g.id === evento.winnerGladiatorId);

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
        'bg-[radial-gradient(circle_at_50%_40%,rgba(245,158,11,0.18),transparent_70%)]',
    ].join(' ');

    const topBar = document.createElement('div');
    topBar.className = 'p-6 flex justify-between items-center';
    topBar.innerHTML = `
        <button
            id="btn-perfil"
            type="button"
            class="text-xs text-arena-500 hover:text-trofeu-500 transition cursor-pointer group"
            title="Ver meu perfil"
        >
            Olá, <strong class="text-arena-100 group-hover:text-trofeu-500 group-hover:underline">${user?.name ?? 'eleitor'}</strong>
        </button>
        <button
            id="btn-sair"
            class="text-xs text-arena-500 hover:text-sangue-500 transition"
        >
            Sair
        </button>
    `;
    main.appendChild(topBar);

    const body = document.createElement('div');
    body.className = 'flex-1 flex flex-col items-center justify-center text-center px-6';

    if (!vencedor) {
        body.innerHTML = `
            <div class="text-8xl mb-6">🏆</div>
            <h1 class="text-3xl font-black text-trofeu-500 mb-3">Batalha encerrada</h1>
            <p class="text-lg text-arena-500">${evento.name}</p>
        `;
        main.appendChild(body);
        adicionarFooterHistorico(main);
        app.appendChild(main);

        document.querySelector('#btn-sair')?.addEventListener('click', async () => {
            if (cancelarListenerSignalr) {
                cancelarListenerSignalr();
                cancelarListenerSignalr = null;
            }
            try {
                await signalr.desconectar();
            } catch { /* silencioso */ }
            session.clear();
            navigate('/login');
        });

        document.querySelector('#btn-perfil')?.addEventListener('click', async () => {
            if (cancelarListenerSignalr) {
                cancelarListenerSignalr();
                cancelarListenerSignalr = null;
            }
            try {
                await signalr.desconectar();
            } catch { /* silencioso */ }
            navigate('/perfil');
        });
        return;
    }

    const iniciais = vencedor.stageName.charAt(0).toUpperCase();
    const pct = totalVotos > 0
        ? Math.round((vencedor.totalVotes / totalVotos) * 100)
        : 0;

    body.innerHTML = `
        <div class="text-7xl md:text-8xl mb-6">🏆</div>

        <p class="text-xs text-trofeu-500 uppercase tracking-widest mb-4 font-bold">
            Vencedor · ${evento.name}
        </p>

        <div class="w-32 h-32 md:w-40 md:h-40 rounded-full overflow-hidden flex items-center justify-center bg-arena-800 ring-4 ring-trofeu-500 mb-6">
            ${vencedor.photoUrl
            ? `<img src="${vencedor.photoUrl}" alt="${vencedor.stageName}" class="w-full h-full object-cover" />`
            : `<span class="text-6xl font-black text-arena-500">${iniciais}</span>`
        }
        </div>

        <h1 class="text-4xl md:text-5xl font-black text-trofeu-500 mb-2">
            ${vencedor.stageName}
        </h1>
        <p class="text-base text-arena-500 mb-8">${vencedor.name}</p>

        <p class="text-3xl md:text-4xl font-black text-arena-100 mb-2">
            ${vencedor.totalVotes.toLocaleString('pt-BR')} votos
        </p>
        <p class="text-sm text-arena-500">
            ${pct}% dos ${totalVotos.toLocaleString('pt-BR')} votos totais
        </p>
    `;

    main.appendChild(body);
    adicionarFooterHistorico(main);
    app.appendChild(main);

    document.querySelector('#btn-sair')?.addEventListener('click', async () => {
        if (cancelarListenerSignalr) {
            cancelarListenerSignalr();
            cancelarListenerSignalr = null;
        }
        try {
            await signalr.desconectar();
        } catch { /* silencioso */ }
        session.clear();
        navigate('/login');
    });

    document.querySelector('#btn-perfil')?.addEventListener('click', async () => {
        if (cancelarListenerSignalr) {
            cancelarListenerSignalr();
            cancelarListenerSignalr = null;
        }
        try {
            await signalr.desconectar();
        } catch { /* silencioso */ }
        navigate('/perfil');
    });
}