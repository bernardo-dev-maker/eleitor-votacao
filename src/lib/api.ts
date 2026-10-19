// ============================================================
// CAMADA DE API
// ------------------------------------------------------------
// Centraliza todas as chamadas HTTP ao backend .NET.
// Cada função corresponde a 1 endpoint real.
// ============================================================

import type {
    Evento,
    GladiadorComVotos,
    LoginResponse,
    VotoRequest,
    CadastroRequest,
    ForgotPasswordRequest,
    ResetPasswordRequest,
    FinishedEvent,
} from './type';
import { session } from './session';

// ------------------------------------------------------------
// URL BASE DA API
// ------------------------------------------------------------
// Aponta pro backend .NET. Se um dia mudar (produção), é só
// trocar aqui.

const API_URL = 'https://votacao-api-production.up.railway.app';

// ------------------------------------------------------------
// TIPO DE ERRO DA API
// ------------------------------------------------------------

export class ApiError extends Error {
    status: number;

    constructor(message: string, status: number) {
        super(message);
        this.status = status;
        this.name = 'ApiError';
    }
}

// ------------------------------------------------------------
// HELPER: faz a chamada HTTP e trata a resposta
// ------------------------------------------------------------

async function request<T>(
    path: string,
    options: RequestInit = {},
): Promise<T> {
    // 1. Prepara o header com o token (se existir)
    const token = session.getToken();
    const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...((options.headers as Record<string, string>) ?? {}),
    };
    if (token) {
        headers['Authorization'] = `Bearer ${token}`;
    }

    // 2. Faz a chamada
    const response = await fetch(`${API_URL}${path}`, {
        ...options,
        headers,
    });

    // 3. Se a resposta não é 2xx, tenta ler a mensagem do erro
    if (!response.ok) {
        let message = `Erro ${response.status}`;
        try {
            const erro = await response.json();
            if (erro?.message) message = erro.message;
            else if (erro?.title) message = erro.title;
        } catch {
            // Não conseguiu ler o JSON do erro — mantém a mensagem padrão
        }
        throw new ApiError(message, response.status);
    }

    // 4. Se for 204 (sem conteúdo), retorna vazio
    if (response.status === 204) return undefined as T;

    // 5. Retorna o JSON
    return (await response.json()) as T;
}

// ------------------------------------------------------------
// API
// ------------------------------------------------------------

export const api = {
    /**
     * Autentica um usuário.
     * POST /api/Auth/login
     */
    async login(email: string, password: string): Promise<LoginResponse> {
        return request<LoginResponse>('/api/Auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password }),
        });
    },

    /**
     * Cadastra um novo eleitor.
     * POST /api/User/CadastroEleitor
     */
    async cadastrar(dados: CadastroRequest): Promise<void> {
        return request<void>('/api/User/CadastroEleitor', {
            method: 'POST',
            body: JSON.stringify(dados),
        });
    },

    /**
     * Retorna o evento atualmente ativo.
     * GET /api/Events/active
     */
    async getEventoAtivo(): Promise<Evento> {
        return request<Evento>('/api/Events/active');
    },


    /**
     * Retorna a lista de eventos encerrados (histórico).
     * GET /api/Events/finished
     */
    async getEventosEncerrados(): Promise<FinishedEvent[]> {
        return request<FinishedEvent[]>('/api/Events/finished');
    },


    /**
     * Solicita reset de senha — envia token por email.
     * POST /api/Auth/forgot-password
     */
    async forgotPassword(email: string): Promise<void> {
        return request<void>('/api/Auth/forgot-password', {
            method: 'POST',
            body: JSON.stringify({ email } as ForgotPasswordRequest),
        });
    },

    /**
     * Redefine a senha com o token recebido por email.
     * POST /api/Auth/reset-password
     */
    async resetPassword(
        email: string,
        token: string,
        newPassword: string,
    ): Promise<void> {
        return request<void>('/api/Auth/reset-password', {
            method: 'POST',
            body: JSON.stringify({
                email,
                token,
                newPassword,
            } as ResetPasswordRequest),
        });
    },

    /**
    * Atualiza o nome do próprio usuário logado.
    * PUT /api/User/{id}/name
    */
    async atualizarNomeUsuario(id: string, name: string): Promise<void> {
        return request<void>(`/api/User/${id}/name`, {
            method: 'PUT',
            body: JSON.stringify({ name }),
        });
    },

    /**
     * Retorna o placar parcial (lista de gladiadores + votos).
     * GET /api/Votes/PlacarParcial?eventId={uuid}
     */
    async getPlacar(eventoId: string): Promise<GladiadorComVotos[]> {
        return request<GladiadorComVotos[]>(
            `/api/Votes/PlacarParcial?eventId=${eventoId}`,
        );
    },

    /**
     * Registra um voto.
     * POST /api/Votes
     */
    async votar(dados: VotoRequest): Promise<void> {
        return request<void>('/api/Votes', {
            method: 'POST',
            body: JSON.stringify(dados),
        });
    },


};