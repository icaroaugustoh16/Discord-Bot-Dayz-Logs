const { 
    EmbedBuilder, 
    WebhookClient, 
    Colors,
    codeBlock 
} = require("discord.js");
const { inspect } = require("util");
const fs = require("fs").promises;
const path = require("path");
const config = require('./config');

class AntiCrashSystem {
    constructor() {
        this.webhook = config.Logs_Error ? new WebhookClient({ url: config.Logs_Error }) : null;
        this.errorCount = 0;
        this.warningCount = 0;
        this.lastErrors = new Map();
        this.errorCooldown = new Map();
        this.maxErrorsPerMinute = 10;
        this.logDirectory = path.join(__dirname, 'crash-logs');
        this.client = null;
        
        // Criar diretório de logs se não existir
        this.initLogDirectory();
        
        // Configurações
        this.config = {
            maxMessageLength: 4000, // Discord webhook limit
            maxStackTrace: 1500,
            cooldownTime: 60000, // 1 minuto
            enableFileLogging: config.enableFileLogging || true,
            enableConsoleLogging: config.enableConsoleLogging !== false,
            enableWebhookLogging: config.enableWebhookLogging !== false,
            errorThreshold: config.errorThreshold || 50,
            criticalErrorKeywords: ['ECONNRESET', 'ETIMEDOUT', 'ENOTFOUND', 'Rate limited', 'Invalid token'],
            ignoredErrors: config.ignoredErrors || []
        };
    }

    async initLogDirectory() {
        try {
            await fs.mkdir(this.logDirectory, { recursive: true });
        } catch (error) {
            console.error('Erro ao criar diretório de logs:', error);
        }
    }

    // Função para truncar texto de forma inteligente
    truncateText(text, maxChars, preserveStack = true) {
        if (!text || typeof text !== 'string') return String(text) || 'undefined';
        
        if (text.length <= maxChars) return text;
        
        if (preserveStack && text.includes('\n')) {
            const lines = text.split('\n');
            let result = '';
            
            for (const line of lines) {
                if (result.length + line.length + 1 <= maxChars - 3) {
                    result += line + '\n';
                } else {
                    break;
                }
            }
            
            return result.trim() + '...';
        }
        
        return text.slice(0, maxChars - 3) + '...';
    }

    // Verifica se o erro deve ser ignorado
    shouldIgnoreError(error) {
        const errorString = String(error).toLowerCase();
        return this.config.ignoredErrors.some(ignored => 
            errorString.includes(ignored.toLowerCase())
        );
    }

    // Verifica se é um erro crítico
    isCriticalError(error) {
        const errorString = String(error).toLowerCase();
        return this.config.criticalErrorKeywords.some(keyword => 
            errorString.includes(keyword.toLowerCase())
        );
    }

    // Sistema de cooldown para evitar spam
    isOnCooldown(errorKey) {
        const now = Date.now();
        const lastTime = this.errorCooldown.get(errorKey);
        
        if (lastTime && now - lastTime < this.config.cooldownTime) {
            return true;
        }
        
        this.errorCooldown.set(errorKey, now);
        return false;
    }

    // Gera uma chave única para o erro
    generateErrorKey(error, origin = '') {
        const errorString = String(error);
        const stack = error?.stack || errorString;
        
        // Usa as primeiras linhas do stack trace para identificar o erro
        const relevantStack = stack.split('\n').slice(0, 3).join('\n');
        return `${origin}_${Buffer.from(relevantStack).toString('base64').slice(0, 50)}`;
    }

    // Salva erro em arquivo
    async saveErrorToFile(errorData) {
        if (!this.config.enableFileLogging) return;
        
        try {
            const date = new Date();
            const fileName = `error-${date.toISOString().split('T')[0]}.json`;
            const filePath = path.join(this.logDirectory, fileName);
            
            let existingErrors = [];
            try {
                const data = await fs.readFile(filePath, 'utf8');
                existingErrors = JSON.parse(data);
            } catch (error) {
                // Arquivo não existe ainda
            }
            
            existingErrors.push({
                timestamp: date.toISOString(),
                ...errorData
            });
            
            // Manter apenas os últimos 1000 erros por arquivo
            if (existingErrors.length > 1000) {
                existingErrors = existingErrors.slice(-1000);
            }
            
            await fs.writeFile(filePath, JSON.stringify(existingErrors, null, 2));
        } catch (error) {
            console.error('Erro ao salvar log de erro:', error);
        }
    }

    // Cria embed formatado para o erro
    createErrorEmbed(title, error, origin, type = 'error') {
        const errorString = String(error);
        const stack = error?.stack || errorString;
        
        const colors = {
            error: Colors.Red,
            warning: Colors.Orange,
            critical: Colors.DarkRed,
            info: Colors.Blue
        };

        const embed = new EmbedBuilder()
            .setTitle(`🚨 ${title}`)
            .setColor(this.isCriticalError(error) ? colors.critical : colors[type])
            .setTimestamp()
            .addFields([
                {
                    name: '📍 Localização',
                    value: codeBlock(origin || 'Desconhecido'),
                    inline: true
                },
                {
                    name: '📊 Estatísticas',
                    value: [
                        `Erros hoje: ${this.errorCount}`,
                        `Avisos hoje: ${this.warningCount}`,
                        `Uptime: ${this.formatUptime()}`
                    ].join('\n'),
                    inline: true
                }
            ])
            .setFooter({ 
                text: `Bot: ${this.client?.user?.tag || 'Desconhecido'} | Processo: ${process.pid}` 
            });

        // Adicionar informações do erro
        if (error?.name) {
            embed.addFields([{
                name: '🏷️ Tipo do Erro',
                value: codeBlock(error.name),
                inline: true
            }]);
        }

        // Adicionar stack trace truncado
        const truncatedStack = this.truncateText(stack, this.config.maxStackTrace, true);
        if (truncatedStack && truncatedStack !== 'undefined') {
            embed.addFields([{
                name: '📋 Stack Trace',
                value: codeBlock('js', truncatedStack),
                inline: false
            }]);
        }

        // Adicionar informações do sistema se for crítico
        if (this.isCriticalError(error)) {
            embed.addFields([{
                name: '⚠️ ERRO CRÍTICO',
                value: 'Este erro pode afetar significativamente o funcionamento do bot!',
                inline: false
            }]);
        }

        return embed;
    }

    // Formata uptime
    formatUptime() {
        const uptime = process.uptime();
        const days = Math.floor(uptime / 86400);
        const hours = Math.floor(uptime / 3600) % 24;
        const minutes = Math.floor(uptime / 60) % 60;
        
        if (days > 0) return `${days}d ${hours}h ${minutes}m`;
        if (hours > 0) return `${hours}h ${minutes}m`;
        return `${minutes}m`;
    }

    // Envia notificação
    async sendNotification(embed, content = null) {
        if (!this.webhook || !this.config.enableWebhookLogging) return;
        
        try {
            const payload = { embeds: [embed] };
            if (content) payload.content = this.truncateText(content, 2000);
            
            await this.webhook.send(payload);
        } catch (error) {
            console.error('Erro ao enviar webhook:', error);
        }
    }

    // Log no console
    logToConsole(type, message, error = null) {
        if (!this.config.enableConsoleLogging) return;
        
        const timestamp = new Date().toISOString();
        const prefix = `[${timestamp}] [${type.toUpperCase()}]`;
        
        console.log(`${prefix} ${message}`);
        if (error && error.stack) {
            console.error(error.stack);
        }
    }

    // Handler principal de erros
    async handleError(error, origin, type = 'error', title = 'Erro Detectado') {
        if (this.shouldIgnoreError(error)) return;
        
        const errorKey = this.generateErrorKey(error, origin);
        
        // Verificar cooldown
        if (this.isOnCooldown(errorKey)) return;
        
        // Incrementar contadores
        if (type === 'error') this.errorCount++;
        if (type === 'warning') this.warningCount++;
        
        // Criar dados do erro
        const errorData = {
            type,
            title,
            error: {
                name: error?.name,
                message: error?.message || String(error),
                stack: error?.stack
            },
            origin,
            timestamp: new Date().toISOString(),
            process: {
                pid: process.pid,
                uptime: process.uptime(),
                memoryUsage: process.memoryUsage()
            },
            client: {
                tag: this.client?.user?.tag,
                guilds: this.client?.guilds?.cache?.size,
                users: this.client?.users?.cache?.size
            }
        };

        // Log no console
        this.logToConsole(type, `${title}: ${error?.message || String(error)}`, error);
        
        // Salvar em arquivo
        await this.saveErrorToFile(errorData);
        
        // Criar embed e enviar notificação
        const embed = this.createErrorEmbed(title, error, origin, type);
        await this.sendNotification(embed);
        
        // Verificar se atingiu limite crítico
        if (this.errorCount >= this.config.errorThreshold) {
            await this.sendCriticalAlert();
        }
    }

    // Alerta crítico
    async sendCriticalAlert() {
        const embed = new EmbedBuilder()
            .setTitle('🚨 ALERTA CRÍTICO - MUITOS ERROS')
            .setDescription([
                `O bot atingiu ${this.errorCount} erros!`,
                'Isso pode indicar um problema sério.',
                '',
                `**Uptime:** ${this.formatUptime()}`,
                `**Processo:** ${process.pid}`,
                `**Memória:** ${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)}MB`
            ].join('\n'))
            .setColor(Colors.DarkRed)
            .setTimestamp()
            .addFields([{
                name: '🔧 Ações Recomendadas',
                value: [
                    '• Verificar logs detalhados',
                    '• Reiniciar o bot se necessário',
                    '• Investigar causa raiz dos erros',
                    '• Verificar conectividade de rede'
                ].join('\n'),
                inline: false
            }]);

        await this.sendNotification(embed, '@everyone');
    }

    // Relatório diário
    async sendDailyReport() {
        const embed = new EmbedBuilder()
            .setTitle('📊 Relatório Diário - Sistema AntiCrash')
            .setDescription([
                `**Erros hoje:** ${this.errorCount}`,
                `**Avisos hoje:** ${this.warningCount}`,
                `**Uptime atual:** ${this.formatUptime()}`,
                `**Status:** ${this.errorCount < 10 ? '✅ Estável' : this.errorCount < 50 ? '⚠️ Instável' : '🚨 Crítico'}`
            ].join('\n'))
            .setColor(this.errorCount < 10 ? Colors.Green : this.errorCount < 50 ? Colors.Orange : Colors.Red)
            .setTimestamp()
            .setFooter({ text: 'Relatório gerado automaticamente' });

        await this.sendNotification(embed);
        
        // Reset contadores
        this.errorCount = 0;
        this.warningCount = 0;
    }

    // Inicializar sistema
    async init(client) {
        this.client = client;
        
        // Eventos do cliente Discord
        client.on("error", (error) => {
            this.handleError(error, 'Discord Client', 'error', 'Erro da API do Discord');
        });

        client.on("warn", (warning) => {
            this.handleError(warning, 'Discord Client', 'warning', 'Aviso da API do Discord');
        });

        // Eventos do processo Node.js
        process.on("unhandledRejection", (reason, promise) => {
            this.handleError(reason, `Promise: ${inspect(promise, { depth: 0 }).slice(0, 100)}`, 'error', 'Promise Rejeitada');
        });

        process.on("uncaughtException", (error, origin) => {
            this.handleError(error, origin, 'error', 'Exceção Não Capturada');
        });

        process.on("uncaughtExceptionMonitor", (error, origin) => {
            this.handleError(error, origin, 'error', 'Monitor de Exceção');
        });

        process.on("warning", (warning) => {
            this.handleError(warning, 'Node.js Process', 'warning', 'Aviso do Node.js');
        });

        // Eventos específicos do sistema
        process.on("SIGTERM", () => {
            this.logToConsole('info', 'Recebido SIGTERM, encerrando graciosamente...');
            process.exit(0);
        });

        process.on("SIGINT", () => {
            this.logToConsole('info', 'Recebido SIGINT, encerrando graciosamente...');
            process.exit(0);
        });

        // Relatório diário (a cada 24 horas)
        setInterval(() => {
            this.sendDailyReport();
        }, 24 * 60 * 60 * 1000);

        // Limpeza de cooldowns (a cada hora)
        setInterval(() => {
            const now = Date.now();
            for (const [key, timestamp] of this.errorCooldown.entries()) {
                if (now - timestamp > this.config.cooldownTime * 10) {
                    this.errorCooldown.delete(key);
                }
            }
        }, 60 * 60 * 1000);

        this.logToConsole('info', 'Sistema AntiCrash inicializado com sucesso!');
        
        // Notificação de inicialização
        const embed = new EmbedBuilder()
            .setTitle('🛡️ Sistema AntiCrash Ativo')
            .setDescription([
                '✅ Monitoramento de erros ativo',
                '✅ Logs em arquivo habilitados',
                '✅ Webhooks configurados',
                '✅ Relatórios automáticos ativados'
            ].join('\n'))
            .setColor(Colors.Green)
            .setTimestamp()
            .setFooter({ text: `PID: ${process.pid}` });

        await this.sendNotification(embed);
    }

    // Método para testar o sistema
    async test() {
        await this.handleError(new Error('Este é um teste do sistema AntiCrash'), 'Sistema de Teste', 'warning', 'Teste do Sistema');
    }

    // Estatísticas atuais
    getStats() {
        return {
            errorCount: this.errorCount,
            warningCount: this.warningCount,
            uptime: this.formatUptime(),
            memoryUsage: process.memoryUsage(),
            pid: process.pid
        };
    }
}

// Instância global
const antiCrashSystem = new AntiCrashSystem();

// Função compatível com a versão anterior
const antiCrash = async function (client) {
    await antiCrashSystem.init(client);
};

module.exports = {
    antiCrash,
    AntiCrashSystem,
    antiCrashSystem
};