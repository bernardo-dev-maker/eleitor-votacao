// ============================================
// Router simples baseado em hash (#/rota)
// ============================================

type RouteHandler = () => void;

const routes: Record<string, RouteHandler> = {};

/**
 * Registra uma rota e o que deve ser renderizado quando ela for acessada.
 * Exemplo: register('/login', LoginPage)
 */
export function register(path: string, handler: RouteHandler): void {
    routes[path] = handler;
}

/**
 * Navega para uma rota (muda o hash da URL).
 * Exemplo: navigate('/login')
 */
export function navigate(path: string): void {
    window.location.hash = path;
}


/**
 * Lê a rota atual da URL e chama o handler correspondente.
 */
function renderCurrentRoute(): void {
    // Pega o hash atual, ex: "#login" => "/login"
    const hash = window.location.hash.replace(/^#/, '') || '/';

    // Busca o handler registrado para essa rota
    const handler = routes[hash];

    if (handler) {
        handler();
    } else {
        // Rota não encontra e volta pra home
        // (isso é uma "porta" pra evitar tela branca se alguém digitar URL errada)
        navigate('/');
    }
}

/**
* Inicializa o router: escuta mudanças de hash e renderiza a rota inicial.
*/
export function startRouter(): void {
    window.addEventListener('hashchange', renderCurrentRoute);
    renderCurrentRoute();
}