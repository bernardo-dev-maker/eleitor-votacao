// ------------------------------------------------------------
// 1. EVENTO
// ------------------------------------------------------------
// Origem: GET /api/Events/active
// Retorna o evento atualmente em votação.

export type EventoStatus = 'DRAFT' | 'ACTIVE' | 'FINISHED';

export interface Evento {
    id: string;
    name: string;
    description: string | null;
    status: EventoStatus;
    createdByUserId: string;
    createdAt: string;
    finishedAt: string | null;
}


// ------------------------------------------------------------
// 2. GLADIADOR COM VOTOS
// ------------------------------------------------------------
// Origem: GET /api/Votes/PlacarParcial?eventId={uuid}
// Retorna a lista de gladiadores + placar de votos atual.

export interface GladiadorComVotos {
    id: number;
    eventId: string;
    name: string;
    stageName: string;
    photoUrl: string | null;
    totalVotes: number;
}



// ------------------------------------------------------------
// Roles conhecidas do sistema
// ------------------------------------------------------------
export type UserRole = 'Eleitor' | 'Admin' | 'Caixa' | 'Urna';


// ------------------------------------------------------------
// 3. LOGIN
// ------------------------------------------------------------
// Origem: POST /api/Auth/login
// Usado pra tipar a resposta do login.

export interface LoginResponse {
    name: string;
    role: UserRole;
    token: string;
}


// ------------------------------------------------------------
// 4. PAYLOAD DO TOKEN JWT
// ------------------------------------------------------------
// Não vem da API — vem DECODIFICADO do token no front.
// Reflete o que vimos no jwt.io.

export interface TokenPayload {
    nameid: string;
    email: string;
    unique_name: string;
    role: UserRole;
    nbf: number;
    exp: number;
    iat: number;
}


// ------------------------------------------------------------
// 5. REQUEST DE VOTO
// ------------------------------------------------------------
// Origem: POST /api/Votes
// É o que o front ENVIA pra registrar um voto.

export interface VotoRequest {
    publicToken: string;
    eventId: string;
    gladiatorId: number;
    voterId: string;
    urnId: string | null;
}



// ------------------------------------------------------------
// 6. REQUEST DE CADASTRO
// ------------------------------------------------------------
// Origem: POST /api/User/CadastroEleitor
// É o que o front ENVIA pra criar conta de eleitor.

export interface CadastroRequest {
    name: string;
    email: string;
    password: string;
}



// ------------------------------------------------------------
// 9. RECUPERAÇÃO DE SENHA
// ------------------------------------------------------------
// Origem: POST /api/Auth/forgot-password
//         POST /api/Auth/reset-password

export interface ForgotPasswordRequest {
    email: string;
}

export interface ResetPasswordRequest {
    email: string;
    token: string;
    newPassword: string;
}


// ------------------------------------------------------------
// 10. EVENTO ENCERRADO (histórico)
// ------------------------------------------------------------
// Origem: GET /api/Events/finished

export interface FinishedEvent {
    id: string;
    name: string;
    description: string | null;
    status: string;
    createdAt: string;
    finishedAt: string | null;
    winnerGladiatorId: number | null;
    winnerName: string | null;
    winnerStageName: string | null;
    winnerPhotoUrl: string | null;
    totalVotes: number;
    totalGladiators: number;
}