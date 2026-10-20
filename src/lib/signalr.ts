// ============================================================
// SIGNALR — Conexão em tempo real
// ------------------------------------------------------------
// Gerencia a conexão WebSocket com o backend para receber
// atualizações em tempo real (placar de votação).
//
// Uso típico no EventPage:
//   await signalr.conectar();
//   await signalr.entrarNoEvento(evento.id);
//   const cancelar = signalr.onPlacarAtualizado(() => recarregar());
//   // ao sair:
//   cancelar();
//   await signalr.desconectar();
// ============================================================

import * as signalR from '@microsoft/signalr';
import { session } from './session';

const HUB_URL = 'https://votacao-api-production.up.railway.app/hubs/placar';

let connection: signalR.HubConnection | null = null;

// Callbacks registados pelos componentes que querem ser avisados
let onPlacarAtualizadoCallbacks: (() => void)[] = [];

export const signalr = {
    /**
     * Abre a conexão com o hub (se ainda não estiver aberta).
     * É seguro chamar várias vezes — só conecta uma vez.
     */
    async conectar(): Promise<void> {
        if (connection) return;

        connection = new signalR.HubConnectionBuilder()
            .withUrl(HUB_URL, {
                accessTokenFactory: () => session.getToken() ?? '',
            })
            .withAutomaticReconnect()
            .configureLogging(signalR.LogLevel.Warning)
            .build();

        // Handler do evento que o backend envia quando há voto novo
        connection.on('PlacarAtualizado', () => {
            onPlacarAtualizadoCallbacks.forEach((cb) => cb());
        });

        try {
            await connection.start();
            console.log('✅ SignalR conectado');
        } catch (err) {
            console.error('❌ SignalR falhou ao conectar:', err);
            connection = null;
        }
    },

    /**
     * Regista um callback para quando o placar é atualizado.
     * Retorna uma função para cancelar o registo (importante
     * para evitar vazamentos quando o utilizador sai da tela).
     */
    onPlacarAtualizado(callback: () => void): () => void {
        onPlacarAtualizadoCallbacks.push(callback);
        return () => {
            onPlacarAtualizadoCallbacks = onPlacarAtualizadoCallbacks.filter(
                (cb) => cb !== callback,
            );
        };
    },

    /**
     * Entra no grupo de um evento específico.
     * A partir daí, recebe notificações de voto desse evento.
     */
    async entrarNoEvento(eventId: string): Promise<void> {
        if (!connection) return;
        try {
            await connection.invoke('EntrarNoEvento', eventId);
            console.log(`✅ SignalR entrou no evento ${eventId}`);
        } catch (err) {
            console.warn('⚠️ SignalR: falha ao entrar no evento', err);
        }
    },

    /**
     * Sai do grupo de um evento (ao trocar de tela, por exemplo).
     */
    async sairDoEvento(eventId: string): Promise<void> {
        if (!connection) return;
        try {
            await connection.invoke('SairDoEvento', eventId);
        } catch (err) {
            console.warn('⚠️ SignalR: falha ao sair do evento', err);
        }
    },

    /**
     * Fecha a conexão e limpa os callbacks.
     */
    async desconectar(): Promise<void> {
        if (!connection) return;
        try {
            await connection.stop();
        } catch {
            // ignora
        }
        connection = null;
        onPlacarAtualizadoCallbacks = [];
    },
};