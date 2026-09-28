// ============================================================
// COMPONENTE: GladiatorCard
// ------------------------------------------------------------
// Card visual de um gladiador com foto, nome, votos e botão
// de voto. Reutilizável em qualquer tela que liste gladiadores.
// ============================================================

import type { GladiadorComVotos } from '../lib/type';
import { Button } from './Button';

// ------------------------------------------------------------
// TIPOS
// ------------------------------------------------------------

export interface GladiatorCardOptions {
    /** Dados do gladiador (vindos da API) */
    gladiador: GladiadorComVotos;

    /** True se este gladiador é o líder de votos */
    isLeader?: boolean;

    /** Total de votos de TODOS os gladiadores do evento (pra calcular o % deste) */
    totalVotosEvento: number;

    /** Callback quando o usuário clica em "Votar" */
    onVotar: (gladiador: GladiadorComVotos) => void;
}

// ------------------------------------------------------------
// COMPONENTE
// ------------------------------------------------------------

export function GladiatorCard(options: GladiatorCardOptions): HTMLDivElement {
    const {
        gladiador,
        isLeader = false,
        totalVotosEvento,
        onVotar,
    } = options;

    // 1. Container principal
    const card = document.createElement('div');
    card.className = [
        'flex',
        'flex-col',
        'items-center',
        'gap-3',
        'p-5',
        'rounded-2xl',
        'bg-arena-900',
        'shadow-lg',
        'shadow-sangue-500/20',
        'border',
        'transition',
        isLeader ? 'border-trofeu-500' : 'border-arena-800',
        'hover:border-arena-700',
    ].join(' ');

    // 2. Avatar (foto ou placeholder)
    const avatar = document.createElement('div');
    const ringClass = isLeader
        ? 'ring-2 ring-trofeu-500'
        : 'ring-1 ring-arena-700';
    avatar.className = `w-24 h-24 rounded-full overflow-hidden flex items-center justify-center bg-arena-800 ${ringClass}`;

    if (gladiador.photoUrl) {
        const img = document.createElement('img');
        img.src = gladiador.photoUrl;
        img.alt = gladiador.stageName;
        img.className = 'w-full h-full object-cover';
        img.loading = 'lazy';
        avatar.appendChild(img);
    } else {
        // Placeholder: inicial do stageName
        const inicial = gladiador.stageName.charAt(0).toUpperCase();
        avatar.innerHTML = `
      <span class="text-3xl font-bold text-arena-500">${inicial}</span>
    `;
    }

    // 3. Nome (stageName grande + name pequeno)
    const nameBlock = document.createElement('div');
    nameBlock.className = 'text-center';

    const stageNameEl = document.createElement('h3');
    stageNameEl.className = isLeader
        ? 'text-lg font-bold text-trofeu-500'
        : 'text-lg font-bold text-arena-100';
    stageNameEl.textContent = gladiador.stageName;

    const nameEl = document.createElement('p');
    nameEl.className = 'text-xs text-arena-500';
    nameEl.textContent = gladiador.name;

    nameBlock.appendChild(stageNameEl);
    nameBlock.appendChild(nameEl);

    // 4. Votos
    const votosBlock = document.createElement('div');
    votosBlock.className = 'flex items-baseline gap-1.5';
    votosBlock.innerHTML = `
    <span class="text-2xl font-bold ${isLeader ? 'text-trofeu-500' : 'text-arena-100'}">
      ${gladiador.totalVotes}
    </span>
    <span class="text-xs text-arena-500">
      ${gladiador.totalVotes === 1 ? 'voto' : 'votos'}
    </span>
  `;

    // 5. Botão Votar (reutiliza o componente Button)
    const btnVotar = Button({
        label: 'Votar',
        variant: 'primary',
        onClick: () => onVotar(gladiador),
    });


    //  6. Barra de progresso (percentual do MC no evento)
    const percentual =
        totalVotosEvento > 0
            ? Math.round((gladiador.totalVotes / totalVotosEvento) * 100)
            : 0;

    const progresso = document.createElement('div');
    progresso.className = 'w-full flex items-center gap-2';


    // -- Trilho da barra (fundo) --
    const trilho = document.createElement('div');
    trilho.className = 'flex-1 h-1.5 bg-arena-800 rounded-full overflow-hidden';

    // -- Preenchimento (a fatia do MC) --
    const preenchimento = document.createElement('div');
    preenchimento.className = `h-full rounded-full transition-all ${
        isLeader ?  'bg-trofeu-500' : 'bg-arena-700'
    }`;
    preenchimento.style.width = `${percentual}%`;

    trilho.appendChild(preenchimento);

    // -- Percentual ao lado --
    const percentualEl = document.createElement('span');
    percentualEl.className = `text-xs font-medium w-9 text-right ${
        isLeader ? 'text-trofeu-500' : 'text-arena-500'
    }`;
    percentualEl.textContent = `${percentual}%`;

    progresso.appendChild(trilho);
    progresso.appendChild(percentualEl);


    // 7. Monta a árvore
    card.appendChild(avatar);
    card.appendChild(nameBlock);
    card.appendChild(votosBlock);
    card.appendChild(progresso);
    card.appendChild(btnVotar);

    return card;
}