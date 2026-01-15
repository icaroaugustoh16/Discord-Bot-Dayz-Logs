// Copie este arquivo para config.js e preencha com suas credenciais
// NUNCA compartilhe o config.js com suas credenciais reais!

module.exports = {
    // Token do seu bot Discord
    // Obtenha em: https://discord.com/developers/applications
    token: "SEU_TOKEN_DO_BOT_AQUI",
    
    // Status/presença exibido pelo bot
    presence: "DayZ Apocalypse",
    
    // ID do canal principal de logs
    logChannelID: "ID_DO_CANAL_DE_LOGS",
    
    // Sistema de estatísticas (on-line/off-line)
    // ⚠️ Defina como 'false' em servidores com muitos membros
    statSystem: true,
    
    // URL do Webhook para logs de erros (opcional)
    // Crie um webhook no canal desejado e cole a URL aqui
    Logs_Error: "URL_DO_WEBHOOK_PARA_LOGS_DE_ERRO",

    // ==================== CANAIS DE LOGS SEPARADOS (opcional) ====================
    // Se não definidos, todos os logs irão para o logChannelID principal
    
    // Canal para logs de moderação (bans, kicks, timeouts)
    // moderationLogChannelID: "ID_DO_CANAL",
    
    // Canal para logs de canais de voz
    // voiceLogChannelID: "ID_DO_CANAL",
    
    // Canal para logs de mensagens
    // messageLogChannelID: "ID_DO_CANAL",
    
    // Canal para logs de membros
    // memberLogChannelID: "ID_DO_CANAL",
    
    // Canal para logs do servidor
    // serverLogChannelID: "ID_DO_CANAL",

    // ==================== CONFIGURAÇÕES DO SISTEMA ANTI-CRASH ====================
    
    // Salvar logs em arquivo
    // enableFileLogging: true,
    
    // Mostrar logs no console
    // enableConsoleLogging: true,
    
    // Enviar logs via webhook
    // enableWebhookLogging: true,
    
    // Limite de erros antes de alerta crítico
    // errorThreshold: 50,
    
    // Erros a serem ignorados (opcional)
    // ignoredErrors: []
}
