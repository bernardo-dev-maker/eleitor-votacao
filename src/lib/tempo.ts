// ============================================================
// UTILITÁRIO: Tempo
// ------------------------------------------------------------
// Funções para formatar tempo restante de forma legível.
// ============================================================

/**
 * Formata o tempo restante até uma data, no formato "HH:MM".
 * Retorna "Tempo esgotado" se a data já passou.
 *
 * Exemplos:
 *   formatarTempoRestante("2026-09-27T23:15:00Z") → "02:15"
 *   formatarTempoRestante("2020-01-01T00:00:00Z") → "Tempo esgotado"
 */

export function formatarTempoRestante(finishedAt: string | null): string {
    // 1. Se não tem data de fim, não mostra nada
    if (!finishedAt) return '';

    // 2. Converte a data de término para timestamp
    const fim = new Date(finishedAt).getTime();

    // 3. Calcula a diferença em relação a agora
    const agora = Date.now();
    const diferencaMs = fim - agora;

    // 4. Se já passou do prazo
    if (diferencaMs <= 0) return 'Tempo esgotado';


    // 5. Converte pra horas e minutos
    const totalMinutos = Math.floor(diferencaMs / 1000 / 60);
    const horas = Math.floor(totalMinutos / 60);
    const minutos = totalMinutos % 60;

    // 6. Formata com 2 dígitos
    const horasFmt = String(horas).padStart(2, '0');
    const minutosFmt = String(minutos).padStart(2, '0');

    return `${horasFmt}:${minutosFmt}`;
}