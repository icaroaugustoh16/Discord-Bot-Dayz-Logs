# 🎮 DayZ Apocalypse Logger Bot

<div align="center">

![Discord.js](https://img.shields.io/badge/discord.js-v14-blue?style=for-the-badge&logo=discord)
![Node.js](https://img.shields.io/badge/Node.js-18+-green?style=for-the-badge&logo=node.js)
![License](https://img.shields.io/badge/License-MIT-yellow?style=for-the-badge)

**Um bot completo de logging para servidores Discord, desenvolvido especialmente para comunidades de DayZ**

[Funcionalidades](#-funcionalidades) •
[Instalação](#-instalação) •
[Configuração](#-configuração) •
[Screenshots](#-screenshots) •
[Contribuição](#-contribuição)

</div>

---

## 📋 Sobre o Projeto

O **DayZ Apocalypse Logger Bot** é um bot de Discord robusto e completo para monitoramento e logging de atividades em servidores. Desenvolvido com **discord.js v14**, ele oferece rastreamento detalhado de eventos com embeds profissionais e sistema anti-crash avançado.

## ✨ Funcionalidades

### 📝 Logs de Mensagens
- ✅ Mensagens deletadas (com conteúdo e anexos)
- ✅ Mensagens editadas (antes/depois)
- ✅ Deleção em massa de mensagens
- ✅ Reações adicionadas/removidas
- ✅ Identificação do executor via Audit Logs

### 🔊 Logs de Canais de Voz
- ✅ Entrada/saída de canais de voz
- ✅ Mudança entre canais
- ✅ **Rastreamento de tempo conectado**
- ✅ Início/fim de transmissões (streaming)
- ✅ **Duração de streams**
- ✅ Estados de voz (mute, deaf, câmera, etc.)

### 👥 Logs de Membros
- ✅ Membros entrando no servidor
- ✅ Membros saindo do servidor
- ✅ Cargos adicionados/removidos
- ✅ Mudanças de nickname
- ✅ Atualizações de avatar

### 🔨 Logs de Moderação
- ✅ Bans e unbans
- ✅ Expulsões (kicks)
- ✅ Timeouts (castigos)
- ✅ Identificação automática do moderador

### 🏰 Logs de Servidor
- ✅ Canais criados/deletados/atualizados
- ✅ Cargos criados/deletados/atualizados
- ✅ Mudanças de permissões
- ✅ Convites criados/deletados
- ✅ Eventos agendados

### 🚀 Logs de Boost
- ✅ Novos boosts do servidor
- ✅ Boosts removidos/expirados
- ✅ Mudanças de nível de boost
- ✅ Identificação do booster

### 🛡️ Sistema Anti-Crash
- ✅ Captura de erros não tratados
- ✅ Logs de erros via webhook
- ✅ Salvamento de logs em arquivo
- ✅ Cooldown para evitar spam de erros
- ✅ Truncamento inteligente de mensagens

### 📊 Recursos Adicionais
- ✅ Status rotativo personalizado
- ✅ Sistema de backup de logs em arquivos JSON
- ✅ Estatísticas de atividade
- ✅ Embeds coloridos e profissionais
- ✅ Suporte a múltiplos canais de log

## 🚀 Instalação

### Pré-requisitos

- [Node.js](https://nodejs.org/) v18.0.0 ou superior
- Uma aplicação de bot no [Discord Developer Portal](https://discord.com/developers/applications)

### Passos

1. **Clone o repositório**
   ```bash
   git clone https://github.com/seu-usuario/Bot-Dayz-Apocalypse-Logs.git
   cd Bot-Dayz-Apocalypse-Logs
   ```

2. **Instale as dependências**
   ```bash
   npm install
   ```

3. **Configure o bot** (veja a seção [Configuração](#-configuração))

4. **Inicie o bot**
   ```bash
   node bes_logger.js
   ```

## ⚙️ Configuração

Crie ou edite o arquivo `config.js` na raiz do projeto:

```javascript
module.exports = {
    // Token do seu bot Discord (obtenha no Discord Developer Portal)
    token: "SEU_TOKEN_AQUI",
    
    // Status exibido pelo bot
    presence: "DayZ Apocalypse",
    
    // ID do canal principal de logs
    logChannelID: "ID_DO_CANAL_DE_LOGS",
    
    // Sistema de estatísticas (desative em servidores grandes)
    statSystem: true,
    
    // Webhook para logs de erros (opcional)
    Logs_Error: "URL_DO_WEBHOOK_DE_ERROS",
    
    // Canais de logs separados (opcional - usa logChannelID se não definido)
    moderationLogChannelID: "ID_CANAL_MODERACAO",
    voiceLogChannelID: "ID_CANAL_VOZ",
    messageLogChannelID: "ID_CANAL_MENSAGENS",
    memberLogChannelID: "ID_CANAL_MEMBROS",
    serverLogChannelID: "ID_CANAL_SERVIDOR"
}
```

### ⚠️ Importante sobre Segurança

**Nunca compartilhe seu token ou webhooks publicamente!**

Para maior segurança, você pode usar variáveis de ambiente:

```javascript
module.exports = {
    token: process.env.DISCORD_TOKEN,
    logChannelID: process.env.LOG_CHANNEL_ID,
    Logs_Error: process.env.ERROR_WEBHOOK_URL,
    // ...
}
```

### Permissões Necessárias

O bot precisa das seguintes permissões para funcionar corretamente:

| Permissão | Motivo |
|-----------|--------|
| View Audit Log | Identificar executores de ações |
| View Channels | Acessar canais para logs |
| Send Messages | Enviar logs nos canais |
| Embed Links | Enviar embeds formatados |
| Read Message History | Rastrear mensagens deletadas |
| Manage Webhooks | Sistema de logs de erro |

### Intents Necessários

Ative os seguintes Privileged Gateway Intents no [Discord Developer Portal](https://discord.com/developers/applications):

- ✅ Presence Intent
- ✅ Server Members Intent
- ✅ Message Content Intent

## 📸 Screenshots

<details>
<summary>🖼️ Clique para ver as screenshots</summary>

### Membro Entrou
![Membro Entrou](Screenshots/01-membro-entrou.png)

### Membro Saiu
![Membro Saiu](Screenshots/02-membro-saiu.png)

### Entrou no Canal de Voz
![Entrou Canal de Voz](Screenshots/03-entrou-canal-voz.png)

### Saiu do Canal de Voz
![Saiu Canal de Voz](Screenshots/04-saiu-canal-voz.png)

### Estado de Voz Alterado
![Estado Voz Alterado](Screenshots/05-estado-voz-alterado.png)

### Cargos Adicionados
![Cargos Adicionados](Screenshots/06-cargos-adicionados.png)

### Estatísticas do Dia
![Estatísticas do Dia](Screenshots/07-estatisticas-dia.png)

### Transmissão Iniciada
![Transmissão Iniciada](Screenshots/08-transmissao-iniciada.png)

### Boosts Expirados
![Boosts Expirados](Screenshots/09-boost-expirados.png)

### Mensagem Editada
![Mensagem Editada](Screenshots/10-mensagem-editada.png)

### Mensagem Deletada
![Mensagem Deletada](Screenshots/11-mensagem-deletada.png)

</details>

## 📁 Estrutura do Projeto

```
Bot-Dayz-Apocalypse-Logs/
├── 📄 bes_logger.js      # Arquivo principal do bot
├── 📄 config.js          # Configurações do bot
├── 📄 antiCrash.js       # Sistema anti-crash
├── 📄 package.json       # Dependências
├── 📁 logs/              # Logs salvos em JSON (criado automaticamente)
├── 📁 crash-logs/        # Logs de erros (criado automaticamente)
└── 📁 Screenshots/       # Screenshots das funcionalidades
```

## 🔧 Tecnologias Utilizadas

- **[discord.js](https://discord.js.org/)** v14 - Biblioteca principal para interação com a API do Discord
- **Node.js** - Runtime JavaScript

## 🤝 Contribuição

Contribuições são bem-vindas! Sinta-se à vontade para:

1. Fazer um fork do projeto
2. Criar uma branch para sua feature (`git checkout -b feature/NovaFuncionalidade`)
3. Commitar suas mudanças (`git commit -m 'Adiciona nova funcionalidade'`)
4. Fazer push para a branch (`git push origin feature/NovaFuncionalidade`)
5. Abrir um Pull Request

## 📝 Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.

## 💬 Suporte

Se você encontrar algum problema ou tiver sugestões, abra uma [issue](https://github.com/seu-usuario/Bot-Dayz-Apocalypse-Logs/issues) no GitHub.

---

<div align="center">

**Feito com ❤️ para a comunidade DayZ Apocalypse**

⭐ Se este projeto te ajudou, considere dar uma estrela!

</div>
