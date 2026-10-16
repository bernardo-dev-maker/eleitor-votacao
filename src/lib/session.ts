// ============================================================
// SESSÃO DO USUÁRIO
// ------------------------------------------------------------
// Centraliza o estado do usuário logado (token + dados).
// Usa sessionStorage: some quando a aba é fechada — importante
// pra dispositivos compartilhados.
// ============================================================

import type { LoginResponse, TokenPayload, UserRole } from './type';
import { decodeToken } from './jwt';

// ------------------------------------------------------------
// CHAVES DO sessionStorage (evita erro de digitação)
// ------------------------------------------------------------

const KEY_TOKEN = 'auth_token';
const KEY_USER = 'auth_user';

// ------------------------------------------------------------
// TIPO DE USUÁRIO LOGADO (o que o front consome)
// ------------------------------------------------------------

export interface LoggedUser {
    id: string;          // UUID (nameid do token)
    name: string;        // Nome de exibição
    email: string;
    role: UserRole;
    expiresAt: number;   // Timestamp em ms (quando o token expira)
}

// ------------------------------------------------------------
// SESSION
// ------------------------------------------------------------

export const session = {
    /**
     * Guarda o token e os dados do usuário após login bem-sucedido.
     * Decodifica o token pra extrair id, email e exp.
     */
    setAuth(login: LoginResponse): void {
        // 1. Guarda o token puro
        sessionStorage.setItem(KEY_TOKEN, login.token);

        // 2. Decodifica o token pra pegar os dados que a API não retornou
        const payload = decodeToken(login.token);
        if (!payload) {
            // Token inválido — não faz sentido continuar logado
            session.clear();
            throw new Error('Token inválido recebido do servidor');
        }

        // 3. Monta o objeto de usuário logado
        const user: LoggedUser = {
            id: payload.nameid,
            name: payload.unique_name,
            email: payload.email,
            role: payload.role,
            expiresAt: payload.exp * 1000, // segundos → milissegundos
        };

        // 4. Guarda serializado (sessionStorage só aceita string)
        sessionStorage.setItem(KEY_USER, JSON.stringify(user));
    },


    /**
    * Atualiza apenas o nome do usuário logado (sem alterar o token).
    * Usado quando o próprio usuário edita o próprio nome.
    */
    updateName(newName: string): void {
        const user = session.getUser();
        if (!user) return;

        user.name = newName;
        sessionStorage.setItem(KEY_USER, JSON.stringify(user));
    },

    /**
     * Retorna o token JWT do usuário logado (ou null).
     */
    getToken(): string | null {
        return sessionStorage.getItem(KEY_TOKEN);
    },

    /**
     * Retorna os dados do usuário logado (ou null se não estiver).
     */
    getUser(): LoggedUser | null {
        const raw = sessionStorage.getItem(KEY_USER);
        if (!raw) return null;

        try {
            return JSON.parse(raw) as LoggedUser;
        } catch {
            // Dado corrompido — limpa e retorna null
            session.clear();
            return null;
        }
    },

    /**
     * Retorna true se há um usuário logado com token válido.
     */
    isLoggedIn(): boolean {
        const token = session.getToken();
        const user = session.getUser();
        if (!token || !user) return false;

        // Checa expiração
        return Date.now() < user.expiresAt;
    },

    /**
     * Limpa tudo (logout).
     */
    clear(): void {
        sessionStorage.removeItem(KEY_TOKEN);
        sessionStorage.removeItem(KEY_USER);
    },
};