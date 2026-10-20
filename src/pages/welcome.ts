
// ============================================================
// PÁGINA: Welcome
// ------------------------------------------------------------
// Primeira tela do eleitor. Apresenta a marca e oferece
// dois caminhos: Entrar (login) ou Criar conta (cadastro).
// ============================================================

import { Button } from '../components/Button';
import { navigate } from '../lib/router';

export function WelcomePage(): void {
    // 1. Pega o container principal
    const app = document.querySelector<HTMLDivElement>('#app');
    if (!app) {
        throw new Error('Elemento #app não foi encontrado no index.html');
    }

    // 2. Limpa qualquer conteúdo anterior
    app.innerHTML = '';

    // 3. Cria a estrutura da página (main + título + subtítulo + área dos botões)
    const main = document.createElement('main');
    main.className =
        'min-h-screen min-h-dvh flex flex-col p-6 '

        +

        'bg-[radial-gradient(circle_at_50%_40%,rgba(225,29,72,0.18),transparent_60%)]';


    // -- Cabeçalho (marca) --
    const header = document.createElement('header');
    header.className = 'text-center mb-10';
    header.innerHTML = `

     <div class="flex items-center justify-center gap-2 mb-4 opacity-0 animate-[fadeInUp_0.5s_ease-out_forwards]">
       <span class="w-2 h-2 rounded-full bg-sucesso-500 animate-[pulseSoft_1.5s_ease-in-out_infinite]"></span>
       <span class="text-xs font-semibold text-sucesso-500 tracking-widest">BATALHA ATIVA</span>
    </div>

    <h1 class="text-3xl font-bold text-trofeu-500 mb-2 [text-shadow:_0_0_20px_rgba(245,158,11,0.4)] opacity-0 animate-[fadeInUp_0.5s_ease-out_forwards]">
      Liga de Rompimento
    </h1>
    <p class="text-arena-500 opacity-0 animate-[fadeInUp_0.5s_ease-out_forwards] [animation-delay:150ms]">
        Bem-vindo, eleitor
    </p>
  `;

    // -- Área dos botões --
    const actions = document.createElement('div');
    actions.className = 'w-full max-w-xs space-y-3';

    // Botão: Entrar (variante primária = vermelho sangue)
    const btnLogin = Button({
        label: 'Entrar',
        variant: 'primary',
        onClick: () => {
            // 🚪 Porta aberta: quando a tela de login existir, troca por:
            navigate('/login');
            //console.log('→ clicou em Entrar');
        },
    });
    btnLogin.classList.add(
        'opacity-0',
        'animate-[fadeInUp_0.5s_ease-out_forwards]',
        '[animation-delay:400ms]',
    );

    // Botão: Criar conta (variante secundária = cinza)
    const btnRegister = Button({
        label: 'Criar conta',
        variant: 'secondary',
        onClick: () => {
            // 🚪 Porta aberta: quando a tela de cadastro existir, troca por:
            navigate('/register');
        },
    });
    btnRegister.classList.add(
        'opacity-0',
        'animate-[fadeInUp_0.5s_ease-out_forwards]',
        '[animation-delay:550ms]',
    );

    // 4. Monta a árvore: header + botões dentro de actions
    actions.appendChild(btnLogin);
    actions.appendChild(btnRegister);

    // 5.0 Coloca tudo dentro do main
    // 5.1 Wrapper centralizador (ocupa o espaço disponível)
    const content = document.createElement('div');
    content.className =
        'flex-1 flex flex-col items-center justify-center';
    content.appendChild(header);
    content.appendChild(actions);

    // 5.2 Monta árvore: content + footer dentro do main
    main.appendChild(content);

    // -- Footer: redes sociais --
    const footer = document.createElement('footer');
    footer.className = 'text-center text-xs pt-6 mt-auto pb-6';
    footer.innerHTML = `
      <div class="flex flex-wrap justify-center gap-x-4 gap-y-2 mb-3">
        <a href="#" class="text-arena-100 hover:text-trofeu-500 transition font-medium">Facebook</a>
        <a href="#" class="text-arena-100 hover:text-trofeu-500 transition font-medium">Instagram</a>
        <a href="#" class="text-arena-100 hover:text-trofeu-500 transition font-medium">YouTube</a>
        <a href="#" class="text-arena-100 hover:text-trofeu-500 transition font-medium">WhatsApp</a>
        <a href="#" class="text-arena-100 hover:text-trofeu-500 transition font-medium">TikTok</a>
      </div>
      <p class="text-[10px] text-arena-500">
        © 2027 Reis do Rompimento Primeira Liga
      </p>
    `;

    main.appendChild(footer);


    // 6. Injeta o main dentro do #app
    app.appendChild(main);
}