const { 
  Client, 
  GatewayIntentBits, 
  Partials, 
  EmbedBuilder, 
  AuditLogEvent, 
  ChannelType,
  PermissionFlagsBits,
  Colors,
  AttachmentBuilder,
  time,
  TimestampStyles
} = require('discord.js');
const fs = require('fs').promises;
const path = require('path');
const config = require('./config.js');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildModeration,
    GatewayIntentBits.GuildEmojisAndStickers,
    GatewayIntentBits.GuildIntegrations,
    GatewayIntentBits.GuildWebhooks,
    GatewayIntentBits.GuildInvites,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildPresences,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.GuildMessageTyping,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildScheduledEvents,
    GatewayIntentBits.AutoModerationConfiguration,
    GatewayIntentBits.AutoModerationExecution
  ],
  partials: [
    Partials.Message, 
    Partials.Channel, 
    Partials.Reaction, 
    Partials.User, 
    Partials.GuildMember, 
    Partials.ThreadMember, 
    Partials.GuildScheduledEvent
  ]
});

// Sistema de status rotativo melhorado
const status = [
  { name: 'Dayz Apocalypse', type: 0 },
  { name: 'os logs do servidor', type: 3 },
  { name: 'por atividades suspeitas', type: 3 },
  { name: `/help para comandos`, type: 2 }
];
let statusIndex = 0;

setInterval(() => {
  if (client.user) {
    const currentStatus = status[statusIndex];
    client.user.setActivity(currentStatus.name, { type: currentStatus.type });
    statusIndex = (statusIndex + 1) % status.length;
  }
}, 15000);

// Sistema de logs melhorado com diferentes canais
const logChannels = {
  main: config.logChannelID,
  moderation: config.moderationLogChannelID || config.logChannelID,
  voice: config.voiceLogChannelID || config.logChannelID,
  messages: config.messageLogChannelID || config.logChannelID,
  members: config.memberLogChannelID || config.logChannelID,
  server: config.serverLogChannelID || config.logChannelID
};

// Função de Log melhorada
client.log = (embed, channelType = 'main') => {
  const logChannelId = logChannels[channelType] || logChannels.main;
  const logChannel = client.channels.cache.get(logChannelId);
  
  if (logChannel) {
    logChannel.send({ embeds: [embed] }).catch(console.error);
  } else {
    console.log(`Canal de logs "${channelType}" não encontrado. ID: ${logChannelId}`);
  }
};

// Cores padronizadas
const LogColors = {
  CREATE: Colors.Green,
  DELETE: Colors.Red,
  UPDATE: Colors.Yellow,
  MODERATION: Colors.Orange,
  VOICE: Colors.Blue,
  MESSAGE: Colors.Purple,
  MEMBER: Colors.Aqua,
  SERVER: Colors.Gold,
  ERROR: Colors.DarkRed
};

// Mapeamento completo de tipos de canal
const channelTypes = {
  [ChannelType.GuildText]: "Canal de Texto",
  [ChannelType.DM]: "Mensagem Direta",
  [ChannelType.GuildVoice]: "Canal de Voz",
  [ChannelType.GroupDM]: "Mensagem em Grupo",
  [ChannelType.GuildCategory]: "Categoria",
  [ChannelType.GuildAnnouncement]: "Canal de Anúncios",
  [ChannelType.AnnouncementThread]: "Thread de Anúncio",
  [ChannelType.PublicThread]: "Thread Pública",
  [ChannelType.PrivateThread]: "Thread Privada",
  [ChannelType.GuildStageVoice]: "Canal de Palco",
  [ChannelType.GuildDirectory]: "Diretório",
  [ChannelType.GuildForum]: "Fórum",
  [ChannelType.GuildMedia]: "Canal de Mídia"
};

// ==================== SISTEMA DE RASTREAMENTO DE TEMPO ====================
const voiceConnections = new Map(); // userId -> { joinTime, channelId, streaming: { startTime } }

// Função para formatar usuário com menção, tag e ID
function formatUser(user) {
  if (!user) return 'Usuário Desconhecido';
  return `${user} (\`${user.tag}\`) [\`${user.id}\`]`;
}

// Função para formatar membro com menção, tag e ID
function formatMember(member) {
  if (!member || !member.user) return 'Membro Desconhecido';
  return `${member} (\`${member.user.tag}\`) [\`${member.user.id}\`]`;
}

// Função para formatar duração
function formatDuration(startTime, endTime = new Date()) {
  const duration = endTime - startTime;
  const seconds = Math.floor(duration / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  
  if (hours > 0) {
    return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
  } else if (minutes > 0) {
    return `${minutes}m ${seconds % 60}s`;
  } else {
    return `${seconds}s`;
  }
}

// ==================== SISTEMA DE ESTATÍSTICAS ====================
const stats = {
  messagesDeleted: 0,
  membersJoined: 0,
  membersLeft: 0,
  channelsCreated: 0,
  rolesCreated: 0
};

// ==================== SISTEMA DE BACKUP DE LOGS ====================
// Função para salvar logs importantes em arquivo
client.saveLog = async (logData, type) => {
  try {
    const logsDir = path.join(__dirname, 'logs');
    await fs.mkdir(logsDir, { recursive: true });
    
    const today = new Date().toISOString().split('T')[0];
    const fileName = `${type}-${today}.json`;
    const filePath = path.join(logsDir, fileName);
    
    let existingLogs = [];
    try {
      const data = await fs.readFile(filePath, 'utf8');
      existingLogs = JSON.parse(data);
    } catch (error) {
      // Arquivo não existe ainda
    }
    
    existingLogs.push({
      timestamp: new Date().toISOString(),
      ...logData
    });
    
    await fs.writeFile(filePath, JSON.stringify(existingLogs, null, 2));
  } catch (error) {
    console.error('Erro ao salvar log:', error);
  }
};

// ==================== EVENTOS DE MENSAGENS MELHORADOS ====================
client.on('messageDelete', async (message) => {
  if (!message.guild || message.author?.bot) return;

  if (message.partial) {
    try {
      await message.fetch();
    } catch (error) {
      console.error('Erro ao buscar mensagem deletada:', error);
      return;
    }
  }

  let executor = 'Desconhecido';
  try {
    const fetchedLogs = await message.guild.fetchAuditLogs({
      limit: 1,
      type: AuditLogEvent.MessageDelete,
    });
    const deleteLog = fetchedLogs.entries.first();
    if (deleteLog) executor = formatUser(deleteLog.executor);
  } catch (error) {
    console.error('Erro ao buscar audit logs:', error);
  }

  const embed = new EmbedBuilder()
    .setTitle('🗑️ Mensagem Deletada')
    .setDescription([
      `**Autor:** ${formatUser(message.author)}`,
      `**Canal:** ${message.channel}`,
      `**Deletado por:** ${executor}`,
      message.attachments.size > 0 ? `**Anexos:** ${message.attachments.size}` : '',
      `**ID da mensagem:** \`${message.id}\``
    ].filter(Boolean).join('\n'))
    .addFields([{
      name: '💬 Conteúdo',
      value: message.content ? `\`\`\`${message.content.slice(0, 1000)}${message.content.length > 1000 ? '...' : ''}\`\`\`` : '*Sem conteúdo de texto*',
      inline: false
    }])
    .setColor(LogColors.DELETE)
    .setTimestamp()
    .setThumbnail(message.author?.displayAvatarURL({ dynamic: true }))
    .setAuthor({ 
      name: message.author?.tag || 'Usuário Desconhecido', 
      iconURL: message.author?.displayAvatarURL({ dynamic: true }) 
    })
    .setFooter({ text: `Message ID: ${message.id}` });

  client.log(embed, 'messages');
  stats.messagesDeleted++;
});

client.on('messageUpdate', (oldMessage, newMessage) => {
  if (!newMessage.guild || newMessage.author?.bot) return;
  if (oldMessage.partial || newMessage.partial) return;
  if (oldMessage.content === newMessage.content) return;

  const embed = new EmbedBuilder()
    .setTitle('✏️ Mensagem Editada')
    .setDescription([
      `**Autor:** ${formatUser(oldMessage.author)}`,
      `**Canal:** ${oldMessage.channel}`,
      `**[Ir para mensagem](${newMessage.url})**`
    ].join('\n'))
    .addFields([
      {
        name: '📝 Antes',
        value: oldMessage.content ? `\`\`\`${oldMessage.content.slice(0, 500)}${oldMessage.content.length > 500 ? '...' : ''}\`\`\`` : '*Sem conteúdo*',
        inline: false
      },
      {
        name: '📝 Depois',
        value: newMessage.content ? `\`\`\`${newMessage.content.slice(0, 500)}${newMessage.content.length > 500 ? '...' : ''}\`\`\`` : '*Sem conteúdo*',
        inline: false
      }
    ])
    .setColor(LogColors.UPDATE)
    .setTimestamp()
    .setThumbnail(oldMessage.author.displayAvatarURL({ dynamic: true }))
    .setAuthor({ 
      name: oldMessage.author.tag, 
      iconURL: oldMessage.author.displayAvatarURL({ dynamic: true }) 
    })
    .setFooter({ text: `Message ID: ${oldMessage.id}` });

  client.log(embed, 'messages');
});

// Mensagens em massa deletadas
client.on('messageDeleteBulk', async (messages, channel) => {
  const messageArray = Array.from(messages.values());
  
  let executor = 'Desconhecido';
  try {
    const fetchedLogs = await channel.guild.fetchAuditLogs({
      limit: 1,
      type: AuditLogEvent.MessageBulkDelete,
    });
    const bulkDeleteLog = fetchedLogs.entries.first();
    if (bulkDeleteLog) executor = formatUser(bulkDeleteLog.executor);
  } catch (error) {
    console.error('Erro ao buscar audit logs:', error);
  }

  const embed = new EmbedBuilder()
    .setTitle('🗑️ Mensagens Deletadas em Massa')
    .setDescription([
      `**Canal:** ${channel}`,
      `**Quantidade:** ${messages.size} mensagens`,
      `**Deletado por:** ${executor}`,
      `**Período:** ${time(messageArray[0]?.createdAt || new Date(), TimestampStyles.RelativeTime)} até ${time(messageArray[messageArray.length - 1]?.createdAt || new Date(), TimestampStyles.RelativeTime)}`
    ].join('\n'))
    .setColor(LogColors.DELETE)
    .setTimestamp()
    .setFooter({ text: `Channel ID: ${channel.id}` });

  client.log(embed, 'messages');
});

// ==================== EVENTOS DE REAÇÕES ====================
client.on('messageReactionAdd', async (reaction, user) => {
  // Ignorar bots
  if (user.bot) return;

  // Se a reação for parcial, buscar dados completos
  if (reaction.partial) {
    try {
      await reaction.fetch();
    } catch (error) {
      console.error('Erro ao buscar reação:', error);
      return;
    }
  }

  // Se a mensagem for parcial, buscar dados completos
  if (reaction.message.partial) {
    try {
      await reaction.message.fetch();
    } catch (error) {
      console.error('Erro ao buscar mensagem da reação:', error);
      return;
    }
  }

  // Verificar se é um servidor
  if (!reaction.message.guild) return;

  const emoji = reaction.emoji.id ? 
    `<${reaction.emoji.animated ? 'a' : ''}:${reaction.emoji.name}:${reaction.emoji.id}>` : 
    reaction.emoji.name;

  const embed = new EmbedBuilder()
    .setTitle('👍 Reação Adicionada')
    .setDescription([
      `**Usuário:** ${formatUser(user)}`,
      `**Canal:** ${reaction.message.channel}`,
      `**Emoji:** ${emoji}`,
      `**Mensagem:** [Clique para ver](${reaction.message.url})`,
      `**Autor da mensagem:** ${formatUser(reaction.message.author)}`,
      `**Total desta reação:** ${reaction.count}`
    ].join('\n'))
    .addFields([{
      name: '💬 Conteúdo da Mensagem',
      value: reaction.message.content ? 
        `${reaction.message.content.slice(0, 200)}${reaction.message.content.length > 200 ? '...' : ''}` : 
        '*Sem conteúdo de texto*',
      inline: false
    }])
    .setColor(LogColors.CREATE)
    .setTimestamp()
    .setThumbnail(user.displayAvatarURL({ dynamic: true }))
    .setAuthor({ 
      name: user.tag, 
      iconURL: user.displayAvatarURL({ dynamic: true }) 
    })
    .setFooter({ text: `Message ID: ${reaction.message.id} | User ID: ${user.id}` });

  client.log(embed, 'messages');
});

client.on('messageReactionRemove', async (reaction, user) => {
  // Ignorar bots
  if (user.bot) return;

  // Se a reação for parcial, buscar dados completos
  if (reaction.partial) {
    try {
      await reaction.fetch();
    } catch (error) {
      console.error('Erro ao buscar reação:', error);
      return;
    }
  }

  // Se a mensagem for parcial, buscar dados completos
  if (reaction.message.partial) {
    try {
      await reaction.message.fetch();
    } catch (error) {
      console.error('Erro ao buscar mensagem da reação:', error);
      return;
    }
  }

  // Verificar se é um servidor
  if (!reaction.message.guild) return;

  const emoji = reaction.emoji.id ? 
    `<${reaction.emoji.animated ? 'a' : ''}:${reaction.emoji.name}:${reaction.emoji.id}>` : 
    reaction.emoji.name;

  const embed = new EmbedBuilder()
    .setTitle('👎 Reação Removida')
    .setDescription([
      `**Usuário:** ${formatUser(user)}`,
      `**Canal:** ${reaction.message.channel}`,
      `**Emoji:** ${emoji}`,
      `**Mensagem:** [Clique para ver](${reaction.message.url})`,
      `**Autor da mensagem:** ${formatUser(reaction.message.author)}`,
      `**Total desta reação:** ${reaction.count}`
    ].join('\n'))
    .addFields([{
      name: '💬 Conteúdo da Mensagem',
      value: reaction.message.content ? 
        `${reaction.message.content.slice(0, 200)}${reaction.message.content.length > 200 ? '...' : ''}` : 
        '*Sem conteúdo de texto*',
      inline: false
    }])
    .setColor(LogColors.DELETE)
    .setTimestamp()
    .setThumbnail(user.displayAvatarURL({ dynamic: true }))
    .setAuthor({ 
      name: user.tag, 
      iconURL: user.displayAvatarURL({ dynamic: true }) 
    })
    .setFooter({ text: `Message ID: ${reaction.message.id} | User ID: ${user.id}` });

  client.log(embed, 'messages');
});

client.on('messageReactionRemoveAll', async (message) => {
  // Se a mensagem for parcial, buscar dados completos
  if (message.partial) {
    try {
      await message.fetch();
    } catch (error) {
      console.error('Erro ao buscar mensagem:', error);
      return;
    }
  }

  // Verificar se é um servidor
  if (!message.guild) return;

  let executor = 'Desconhecido';
  try {
    const fetchedLogs = await message.guild.fetchAuditLogs({
      limit: 1,
      type: AuditLogEvent.MessageDelete,
    });
    const deleteLog = fetchedLogs.entries.first();
    if (deleteLog) executor = formatUser(deleteLog.executor);
  } catch (error) {
    console.error('Erro ao buscar audit logs:', error);
  }

  const embed = new EmbedBuilder()
    .setTitle('🧹 Todas as Reações Removidas')
    .setDescription([
      `**Canal:** ${message.channel}`,
      `**Mensagem:** [Clique para ver](${message.url})`,
      `**Autor da mensagem:** ${formatUser(message.author)}`,
      `**Removido por:** ${executor}`,
      `**Horário:** ${time(new Date(), TimestampStyles.ShortTime)}`
    ].join('\n'))
    .addFields([{
      name: '💬 Conteúdo da Mensagem',
      value: message.content ? 
        `${message.content.slice(0, 300)}${message.content.length > 300 ? '...' : ''}` : 
        '*Sem conteúdo de texto*',
      inline: false
    }])
    .setColor(LogColors.MODERATION)
    .setTimestamp()
    .setThumbnail(message.author?.displayAvatarURL({ dynamic: true }))
    .setFooter({ text: `Message ID: ${message.id}` });

  client.log(embed, 'messages');
});

client.on('messageReactionRemoveEmoji', async (reaction) => {
  // Se a reação for parcial, buscar dados completos
  if (reaction.partial) {
    try {
      await reaction.fetch();
    } catch (error) {
      console.error('Erro ao buscar reação:', error);
      return;
    }
  }

  // Verificar se é um servidor
  if (!reaction.message.guild) return;

  const emoji = reaction.emoji.id ? 
    `<${reaction.emoji.animated ? 'a' : ''}:${reaction.emoji.name}:${reaction.emoji.id}>` : 
    reaction.emoji.name;

  let executor = 'Desconhecido';
  try {
    const fetchedLogs = await reaction.message.guild.fetchAuditLogs({
      limit: 1,
      type: AuditLogEvent.MessageDelete,
    });
    const deleteLog = fetchedLogs.entries.first();
    if (deleteLog) executor = formatUser(deleteLog.executor);
  } catch (error) {
    console.error('Erro ao buscar audit logs:', error);
  }

  const embed = new EmbedBuilder()
    .setTitle('🚫 Emoji de Reação Removido')
    .setDescription([
      `**Canal:** ${reaction.message.channel}`,
      `**Emoji removido:** ${emoji}`,
      `**Mensagem:** [Clique para ver](${reaction.message.url})`,
      `**Autor da mensagem:** ${formatUser(reaction.message.author)}`,
      `**Removido por:** ${executor}`,
      `**Tinha:** ${reaction.count} reações`
    ].join('\n'))
    .addFields([{
      name: '💬 Conteúdo da Mensagem',
      value: reaction.message.content ? 
        `${reaction.message.content.slice(0, 200)}${reaction.message.content.length > 200 ? '...' : ''}` : 
        '*Sem conteúdo de texto*',
      inline: false
    }])
    .setColor(LogColors.MODERATION)
    .setTimestamp()
    .setFooter({ text: `Message ID: ${reaction.message.id}` });

  client.log(embed, 'messages');
});

// ==================== EVENTOS DE VOZ MELHORADOS ====================
client.on('voiceStateUpdate', async (oldState, newState) => {
  if (oldState.member?.user?.bot) return;

  const member = newState.member || oldState.member;
  const userId = member.id;

  // Entrou no canal
  if (!oldState.channelId && newState.channelId) {
    // Registrar entrada no canal
    voiceConnections.set(userId, {
      joinTime: new Date(),
      channelId: newState.channelId,
      streaming: null
    });

    const embed = new EmbedBuilder()
      .setTitle('🔊 Entrou no Canal de Voz')
      .setDescription([
        `**Usuário:** ${formatMember(member)}`,
        `**Canal:** ${newState.channel}`,
        `**Membros no canal:** ${newState.channel.members.size}`,
        `**Conectado:** ${time(new Date(), TimestampStyles.ShortTime)}`
      ].join('\n'))
      .setColor(LogColors.VOICE)
      .setTimestamp()
      .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
      .setAuthor({ 
        name: member.user.tag, 
        iconURL: member.user.displayAvatarURL({ dynamic: true }) 
      })
      .setFooter({ text: `User ID: ${member.id} | Channel ID: ${newState.channelId}` });

    client.log(embed, 'voice');
  }

  // Saiu do canal
  if (oldState.channelId && !newState.channelId) {
    const connectionData = voiceConnections.get(userId);
    let timeConnected = 'Desconhecido';
    
    if (connectionData && connectionData.joinTime) {
      timeConnected = formatDuration(connectionData.joinTime);
    }

    const embed = new EmbedBuilder()
      .setTitle('🔇 Saiu do Canal de Voz')
      .setDescription([
        `**Usuário:** ${formatMember(member)}`,
        `**Canal:** ${oldState.channel}`,
        `**Tempo conectado:** ${timeConnected}`,
        `**Desconectado:** ${time(new Date(), TimestampStyles.ShortTime)}`
      ].join('\n'))
      .setColor(LogColors.DELETE)
      .setTimestamp()
      .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
      .setAuthor({ 
        name: member.user.tag, 
        iconURL: member.user.displayAvatarURL({ dynamic: true }) 
      })
      .setFooter({ text: `User ID: ${member.id} | Channel ID: ${oldState.channelId}` });

    client.log(embed, 'voice');
    
    // Remover do rastreamento
    voiceConnections.delete(userId);
  }

  // Mudou de canal
  if (oldState.channelId && newState.channelId && oldState.channelId !== newState.channelId) {
    // Atualizar dados de conexão
    const connectionData = voiceConnections.get(userId);
    if (connectionData) {
      connectionData.channelId = newState.channelId;
    }

    const embed = new EmbedBuilder()
      .setTitle('🔄 Mudou de Canal de Voz')
      .setDescription([
        `**Usuário:** ${formatMember(member)}`,
        `**De:** ${oldState.channel}`,
        `**Para:** ${newState.channel}`,
        `**Horário:** ${time(new Date(), TimestampStyles.ShortTime)}`
      ].join('\n'))
      .setColor(LogColors.UPDATE)
      .setTimestamp()
      .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
      .setAuthor({ 
        name: member.user.tag, 
        iconURL: member.user.displayAvatarURL({ dynamic: true }) 
      })
      .setFooter({ text: `User ID: ${member.id}` });

    client.log(embed, 'voice');
  }

  // Log específico para transmissão (streaming)
  if (!oldState.streaming && newState.streaming) {
    // Registrar início da transmissão
    const connectionData = voiceConnections.get(userId) || {};
    connectionData.streaming = { startTime: new Date() };
    voiceConnections.set(userId, connectionData);

    const embed = new EmbedBuilder()
      .setTitle('🎥 Transmissão Iniciada')
      .setDescription([
        `**Usuário:** ${formatMember(member)}`,
        `**Canal:** ${newState.channel}`,
        `**Iniciado:** ${time(new Date(), TimestampStyles.ShortTime)}`,
        `**Espectadores no canal:** ${newState.channel.members.size - 1}`
      ].join('\n'))
      .setColor(LogColors.CREATE)
      .setTimestamp()
      .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
      .setAuthor({ 
        name: member.user.tag, 
        iconURL: member.user.displayAvatarURL({ dynamic: true }) 
      })
      .setFooter({ text: `User ID: ${member.id} | Channel ID: ${newState.channelId}` });

    client.log(embed, 'voice');
  }

  // Log específico para parar transmissão
  if (oldState.streaming && !newState.streaming) {
    const connectionData = voiceConnections.get(userId);
    let streamDuration = 'Desconhecido';
    
    if (connectionData && connectionData.streaming && connectionData.streaming.startTime) {
      streamDuration = formatDuration(connectionData.streaming.startTime);
      // Limpar dados de streaming
      connectionData.streaming = null;
      voiceConnections.set(userId, connectionData);
    }

    const embed = new EmbedBuilder()
      .setTitle('🎥 Transmissão Finalizada')
      .setDescription([
        `**Usuário:** ${formatMember(member)}`,
        `**Canal:** ${oldState.channel || newState.channel}`,
        `**Finalizado:** ${time(new Date(), TimestampStyles.ShortTime)}`,
        `**Duração:** ${streamDuration}`
      ].join('\n'))
      .setColor(LogColors.DELETE)
      .setTimestamp()
      .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
      .setAuthor({ 
        name: member.user.tag, 
        iconURL: member.user.displayAvatarURL({ dynamic: true }) 
      })
      .setFooter({ text: `User ID: ${member.id} | Channel ID: ${(oldState.channelId || newState.channelId)}` });

    client.log(embed, 'voice');
  }

  // Outros estados de voz (mute, deaf, câmera) - SEM streaming
  const voiceChanges = [];
  if (oldState.mute !== newState.mute) {
    voiceChanges.push(`**Mutado:** ${newState.mute ? 'Sim' : 'Não'}`);
  }
  if (oldState.deaf !== newState.deaf) {
    voiceChanges.push(`**Ensurdecido:** ${newState.deaf ? 'Sim' : 'Não'}`);
  }
  if (oldState.selfVideo !== newState.selfVideo) {
    voiceChanges.push(`**Câmera:** ${newState.selfVideo ? 'Ligada' : 'Desligada'}`);
  }
  if (oldState.selfMute !== newState.selfMute) {
    voiceChanges.push(`**Auto-mutado:** ${newState.selfMute ? 'Sim' : 'Não'}`);
  }
  if (oldState.selfDeaf !== newState.selfDeaf) {
    voiceChanges.push(`**Auto-ensurdecido:** ${newState.selfDeaf ? 'Sim' : 'Não'}`);
  }

  if (voiceChanges.length > 0) {
    const embed = new EmbedBuilder()
      .setTitle('🎤 Estado de Voz Alterado')
      .setDescription([
        `**Usuário:** ${formatMember(member)}`,
        `**Canal:** ${newState.channel || oldState.channel}`,
        '',
        ...voiceChanges
      ].join('\n'))
      .setColor(LogColors.UPDATE)
      .setTimestamp()
      .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
      .setAuthor({ 
        name: member.user.tag, 
        iconURL: member.user.displayAvatarURL({ dynamic: true }) 
      })
      .setFooter({ text: `User ID: ${member.id}` });

    client.log(embed, 'voice');
  }
});

// ==================== EVENTOS DE CANAL ====================
client.on('channelCreate', async (channel) => {
  let executor = 'Desconhecido';
  
  try {
    const fetchedLogs = await channel.guild.fetchAuditLogs({
      limit: 1,
      type: AuditLogEvent.ChannelCreate,
    });
    const createLog = fetchedLogs.entries.first();
    if (createLog) executor = formatUser(createLog.executor);
  } catch (error) {
    console.error('Erro ao buscar audit logs:', error);
  }

  const embed = new EmbedBuilder()
    .setTitle('✅ Canal Criado')
    .setDescription([
      `**Canal:** ${channel}`,
      `**ID:** \`${channel.id}\``,
      `**Tipo:** ${channelTypes[channel.type] || 'Desconhecido'}`,
      `**Criado por:** ${executor}`,
      `**Criado:** ${time(channel.createdAt, TimestampStyles.RelativeTime)}`,
      channel.parent ? `**Categoria:** ${channel.parent.name}` : ''
    ].filter(Boolean).join('\n'))
    .setColor(LogColors.CREATE)
    .setTimestamp()
    .setFooter({ text: `Canal ID: ${channel.id}` });

  client.log(embed, 'server');
  stats.channelsCreated++;
});

client.on('channelDelete', async (channel) => {
  let executor = 'Desconhecido';
  
  try {
    const fetchedLogs = await channel.guild.fetchAuditLogs({
      limit: 1,
      type: AuditLogEvent.ChannelDelete,
    });
    const deleteLog = fetchedLogs.entries.first();
    if (deleteLog) executor = formatUser(deleteLog.executor);
  } catch (error) {
    console.error('Erro ao buscar audit logs:', error);
  }

  const embed = new EmbedBuilder()
    .setTitle('❌ Canal Excluído')
    .setDescription([
      `**Nome:** \`${channel.name}\``,
      `**ID:** \`${channel.id}\``,
      `**Tipo:** ${channelTypes[channel.type] || 'Desconhecido'}`,
      `**Excluído por:** ${executor}`,
      channel.parent ? `**Categoria:** ${channel.parent.name}` : ''
    ].filter(Boolean).join('\n'))
    .setColor(LogColors.DELETE)
    .setTimestamp()
    .setFooter({ text: `Canal ID: ${channel.id}` });

  client.log(embed, 'server');
});

// ==================== EVENTOS DE MODERAÇÃO COMPLETOS ====================
client.on('guildBanAdd', async (ban) => {
  let executor = 'Desconhecido';
  let reason = ban.reason || 'Não especificado';

  try {
    const fetchedLogs = await ban.guild.fetchAuditLogs({
      limit: 1,
      type: AuditLogEvent.MemberBanAdd,
    });
    const banLog = fetchedLogs.entries.first();
    if (banLog) {
      executor = formatUser(banLog.executor);
      reason = banLog.reason || reason;
    }
  } catch (error) {
    console.error('Erro ao buscar audit logs:', error);
  }

  const embed = new EmbedBuilder()
    .setTitle('🔨 Usuário Banido')
    .setDescription([
      `**Usuário:** ${formatUser(ban.user)}`,
      `**Banido por:** ${executor}`,
      `**Motivo:** ${reason}`,
      `**Data:** ${time(new Date(), TimestampStyles.ShortDateTime)}`
    ].join('\n'))
    .setColor(LogColors.MODERATION)
    .setTimestamp()
    .setThumbnail(ban.user.displayAvatarURL({ dynamic: true }))
    .setAuthor({ 
      name: ban.user.tag, 
      iconURL: ban.user.displayAvatarURL({ dynamic: true }) 
    })
    .setFooter({ text: `User ID: ${ban.user.id}` });

  client.log(embed, 'moderation');
});

client.on('guildBanRemove', async (ban) => {
  let executor = 'Desconhecido';

  try {
    const fetchedLogs = await ban.guild.fetchAuditLogs({
      limit: 1,
      type: AuditLogEvent.MemberBanRemove,
    });
    const unbanLog = fetchedLogs.entries.first();
    if (unbanLog) executor = formatUser(unbanLog.executor);
  } catch (error) {
    console.error('Erro ao buscar audit logs:', error);
  }

  const embed = new EmbedBuilder()
    .setTitle('✅ Usuário Desbanido')
    .setDescription([
      `**Usuário:** ${formatUser(ban.user)}`,
      `**Desbanido por:** ${executor}`,
      `**Data:** ${time(new Date(), TimestampStyles.ShortDateTime)}`
    ].join('\n'))
    .setColor(LogColors.CREATE)
    .setTimestamp()
    .setThumbnail(ban.user.displayAvatarURL({ dynamic: true }))
    .setAuthor({ 
      name: ban.user.tag, 
      iconURL: ban.user.displayAvatarURL({ dynamic: true }) 
    })
    .setFooter({ text: `User ID: ${ban.user.id}` });

  client.log(embed, 'moderation');
});

// Detectar expulsões através do audit log
client.on('guildMemberRemove', async (member) => {
  // Aguardar um pouco para o audit log ser atualizado
  setTimeout(async () => {
    try {
      const fetchedLogs = await member.guild.fetchAuditLogs({
        limit: 1,
        type: AuditLogEvent.MemberKick,
      });
      const kickLog = fetchedLogs.entries.first();
      
      // Verificar se o log é recente (últimos 5 segundos) e corresponde ao usuário
      if (kickLog && 
          kickLog.target.id === member.user.id && 
          Date.now() - kickLog.createdTimestamp < 5000) {
        
        const executor = formatUser(kickLog.executor);
        const reason = kickLog.reason || 'Não especificado';
        
        const embed = new EmbedBuilder()
          .setTitle('👢 Membro Expulso')
          .setDescription([
            `**Membro:** ${formatMember(member)}`,
            `**Expulso por:** ${executor}`,
            `**Motivo:** ${reason}`,
            `**Data:** ${time(new Date(), TimestampStyles.ShortDateTime)}`,
            `**Tempo no servidor:** ${member.joinedAt ? formatDuration(member.joinedAt) : 'Desconhecido'}`
          ].join('\n'))
          .setColor(LogColors.MODERATION)
          .setTimestamp()
          .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
          .setAuthor({ 
            name: member.user.tag, 
            iconURL: member.user.displayAvatarURL({ dynamic: true }) 
          })
          .setFooter({ text: `User ID: ${member.id}` });

        client.log(embed, 'moderation');
        return; // Impedir que execute a log normal de saída
      }
    } catch (error) {
      console.error('Erro ao verificar expulsão:', error);
    }
  }, 1000); // Aguardar 1 segundo
});

// Detectar timeouts/castigos através do guildMemberUpdate
client.on('guildMemberUpdate', async (oldMember, newMember) => {
  // Verificar timeout primeiro
  if (oldMember.communicationDisabledUntil !== newMember.communicationDisabledUntil) {
    let executor = 'Desconhecido';
    let reason = 'Não especificado';
    
    try {
      const fetchedLogs = await newMember.guild.fetchAuditLogs({
        limit: 1,
        type: AuditLogEvent.MemberUpdate,
      });
      const updateLog = fetchedLogs.entries.first();
      if (updateLog && updateLog.target.id === newMember.user.id) {
        executor = formatUser(updateLog.executor);
        reason = updateLog.reason || reason;
      }
    } catch (error) {
      console.error('Erro ao buscar audit logs:', error);
    }

    if (newMember.communicationDisabledUntil) {
      // Membro foi colocado de castigo
      const timeoutDuration = formatDuration(new Date(), newMember.communicationDisabledUntil);
      
      const embed = new EmbedBuilder()
        .setTitle('⏰ Membro em Timeout')
        .setDescription([
          `**Membro:** ${formatMember(newMember)}`,
          `**Aplicado por:** ${executor}`,
          `**Motivo:** ${reason}`,
          `**Duração:** ${timeoutDuration}`,
          `**Término:** ${time(newMember.communicationDisabledUntil, TimestampStyles.LongDateTime)}`,
          `**Término (relativo):** ${time(newMember.communicationDisabledUntil, TimestampStyles.RelativeTime)}`
        ].join('\n'))
        .setColor(LogColors.MODERATION)
        .setTimestamp()
        .setThumbnail(newMember.user.displayAvatarURL({ dynamic: true }))
        .setAuthor({ 
          name: newMember.user.tag, 
          iconURL: newMember.user.displayAvatarURL({ dynamic: true }) 
        })
        .setFooter({ text: `User ID: ${newMember.id}` });

      client.log(embed, 'moderation');
    } else {
      // Timeout foi removido
      const embed = new EmbedBuilder()
        .setTitle('✅ Timeout Removido')
        .setDescription([
          `**Membro:** ${formatMember(newMember)}`,
          `**Removido por:** ${executor}`,
          `**Motivo:** ${reason}`,
          `**Removido em:** ${time(new Date(), TimestampStyles.ShortDateTime)}`
        ].join('\n'))
        .setColor(LogColors.CREATE)
        .setTimestamp()
        .setThumbnail(newMember.user.displayAvatarURL({ dynamic: true }))
        .setAuthor({ 
          name: newMember.user.tag, 
          iconURL: newMember.user.displayAvatarURL({ dynamic: true }) 
        })
        .setFooter({ text: `User ID: ${newMember.id}` });

      client.log(embed, 'moderation');
    }
    return; // Impedir execução do resto do código de guildMemberUpdate
  }

  // Resto do código de guildMemberUpdate (cargos, etc.) continua aqui...
  const changes = [];

  // Verificar mudanças de nickname
  if (oldMember.nickname !== newMember.nickname) {
    changes.push(`**Nickname:** \`${oldMember.nickname || 'Nenhum'}\` → \`${newMember.nickname || 'Nenhum'}\``);
  }

  // Verificar mudanças de avatar no servidor
  if (oldMember.avatar !== newMember.avatar) {
    changes.push(`**Avatar do servidor:** ${oldMember.avatar ? 'Alterado' : 'Definido'}`);
  }

  // Verificar mudanças de cargos - LOGS SEPARADAS
  const oldRoles = oldMember.roles.cache;
  const newRoles = newMember.roles.cache;
  
  const addedRoles = newRoles.filter(role => !oldRoles.has(role.id));
  const removedRoles = oldRoles.filter(role => !newRoles.has(role.id));

  // Buscar executor para cargos
  let executor = 'Desconhecido';
  try {
    const fetchedLogs = await newMember.guild.fetchAuditLogs({
      limit: 1,
      type: AuditLogEvent.MemberRoleUpdate,
    });
    const updateLog = fetchedLogs.entries.first();
    if (updateLog) executor = formatUser(updateLog.executor);
  } catch (error) {
    console.error('Erro ao buscar audit logs:', error);
  }

  // LOG SEPARADA - Cargos Adicionados
  if (addedRoles.size > 0) {
    const embed = new EmbedBuilder()
      .setTitle('➕ Cargos Adicionados')
      .setDescription([
        `**Membro:** ${formatMember(newMember)}`,
        `**Adicionado por:** ${executor}`,
        `**Cargos:** ${addedRoles.map(r => r.name).join(', ')}`
      ].join('\n'))
      .setColor(LogColors.CREATE)
      .setTimestamp()
      .setThumbnail(newMember.user.displayAvatarURL({ dynamic: true }))
      .setAuthor({ 
        name: newMember.user.tag, 
        iconURL: newMember.user.displayAvatarURL({ dynamic: true }) 
      })
      .setFooter({ text: `User ID: ${newMember.id}` });

    client.log(embed, 'members');
  }
  
  // LOG SEPARADA - Cargos Removidos
  if (removedRoles.size > 0) {
    const embed = new EmbedBuilder()
      .setTitle('➖ Cargos Removidos')
      .setDescription([
        `**Membro:** ${formatMember(newMember)}`,
        `**Removido por:** ${executor}`,
        `**Cargos:** ${removedRoles.map(r => r.name).join(', ')}`
      ].join('\n'))
      .setColor(LogColors.DELETE)
      .setTimestamp()
      .setThumbnail(newMember.user.displayAvatarURL({ dynamic: true }))
      .setAuthor({ 
        name: newMember.user.tag, 
        iconURL: newMember.user.displayAvatarURL({ dynamic: true }) 
      })
      .setFooter({ text: `User ID: ${newMember.id}` });

    client.log(embed, 'members');
  }

  // LOG DE MEMBRO ATUALIZADO - Apenas para outras mudanças (sem cargos e timeout)
  if (changes.length > 0) {
    // Buscar executor para outras mudanças
    let memberExecutor = 'Desconhecido';
    try {
      const fetchedLogs = await newMember.guild.fetchAuditLogs({
        limit: 1,
        type: AuditLogEvent.MemberUpdate,
      });
      const updateLog = fetchedLogs.entries.first();
      if (updateLog) memberExecutor = formatUser(updateLog.executor);
    } catch (error) {
      console.error('Erro ao buscar audit logs:', error);
    }

    const embed = new EmbedBuilder()
      .setTitle('👤 Membro Atualizado')
      .setDescription([
        `**Membro:** ${formatMember(newMember)}`,
        `**Alterado por:** ${memberExecutor}`,
        '',
        ...changes
      ].join('\n'))
      .setColor(LogColors.UPDATE)
      .setTimestamp()
      .setThumbnail(newMember.user.displayAvatarURL({ dynamic: true }))
      .setAuthor({ 
        name: newMember.user.tag, 
        iconURL: newMember.user.displayAvatarURL({ dynamic: true }) 
      })
      .setFooter({ text: `User ID: ${newMember.id}` });

    client.log(embed, 'members');
  }
});

// ==================== EVENTOS DE BOOST E SERVIDOR ====================
client.on('guildUpdate', async (oldGuild, newGuild) => {
  const changes = [];

  if (oldGuild.name !== newGuild.name) {
    changes.push(`**Nome:** \`${oldGuild.name}\` → \`${newGuild.name}\``);
  }
  if (oldGuild.description !== newGuild.description) {
    changes.push(`**Descrição:** \`${oldGuild.description || 'Nenhuma'}\` → \`${newGuild.description || 'Nenhuma'}\``);
  }
  if (oldGuild.vanityURLCode !== newGuild.vanityURLCode) {
    changes.push(`**URL Personalizada:** \`${oldGuild.vanityURLCode || 'Nenhuma'}\` → \`${newGuild.vanityURLCode || 'Nenhuma'}\``);
  }
  if (oldGuild.banner !== newGuild.banner) {
    changes.push(`**Banner:** ${oldGuild.banner ? 'Tinha banner' : 'Sem banner'} → ${newGuild.banner ? 'Novo banner' : 'Banner removido'}`);
  }
  if (oldGuild.splash !== newGuild.splash) {
    changes.push(`**Splash:** ${oldGuild.splash ? 'Tinha splash' : 'Sem splash'} → ${newGuild.splash ? 'Novo splash' : 'Splash removido'}`);
  }
  if (oldGuild.discoverySplash !== newGuild.discoverySplash) {
    changes.push(`**Discovery Splash:** ${oldGuild.discoverySplash ? 'Tinha' : 'Sem'} → ${newGuild.discoverySplash ? 'Novo' : 'Removido'}`);
  }

  // DETECÇÃO DE MUDANÇA DE NÍVEL DE BOOST
  if (oldGuild.premiumTier !== newGuild.premiumTier) {
    const tierNames = {
      0: 'Nenhum',
      1: 'Nível 1',
      2: 'Nível 2', 
      3: 'Nível 3'
    };
    
    const embed = new EmbedBuilder()
      .setTitle('🚀 Nível de Boost Alterado!')
      .setDescription([
        `**Nível anterior:** ${tierNames[oldGuild.premiumTier]}`,
        `**Novo nível:** ${tierNames[newGuild.premiumTier]}`,
        `**Total de boosts:** ${newGuild.premiumSubscriptionCount || 0}`,
        `**Boosts necessários para próximo nível:** ${getBoostsNeededForNextTier(newGuild.premiumTier)}`
      ].join('\n'))
      .setColor(newGuild.premiumTier > oldGuild.premiumTier ? LogColors.CREATE : LogColors.DELETE)
      .setTimestamp()
      .setThumbnail(newGuild.iconURL({ dynamic: true }));

    if (newGuild.premiumTier > oldGuild.premiumTier) {
      embed.addFields([{
        name: '🎉 Benefícios Desbloqueados',
        value: getBoostBenefits(newGuild.premiumTier),
        inline: false
      }]);
    }

    client.log(embed, 'server');
  }

  // DETECÇÃO DE MUDANÇA NO NÚMERO DE BOOSTS
  if (oldGuild.premiumSubscriptionCount !== newGuild.premiumSubscriptionCount) {
    const boostDiff = newGuild.premiumSubscriptionCount - oldGuild.premiumSubscriptionCount;
    const isIncrease = boostDiff > 0;
    
    const embed = new EmbedBuilder()
      .setTitle(isIncrease ? '🚀 Servidor Recebeu Boost!' : '💔 Boost Removido')
      .setDescription([
        `**Boosts anteriores:** ${oldGuild.premiumSubscriptionCount || 0}`,
        `**Boosts atuais:** ${newGuild.premiumSubscriptionCount || 0}`,
        `**Diferença:** ${isIncrease ? '+' : ''}${boostDiff}`,
        `**Nível atual:** ${getPremiumTierName(newGuild.premiumTier)}`,
        `**Para próximo nível:** ${getBoostsNeededForNextTier(newGuild.premiumTier)} boosts`
      ].join('\n'))
      .setColor(isIncrease ? LogColors.CREATE : LogColors.DELETE)
      .setTimestamp()
      .setThumbnail(newGuild.iconURL({ dynamic: true }))
      .setFooter({ text: `Guild ID: ${newGuild.id}` });

    client.log(embed, 'server');
  }

  if (changes.length > 0) {
    let executor = 'Desconhecido';
    try {
      const fetchedLogs = await newGuild.fetchAuditLogs({
        limit: 1,
        type: AuditLogEvent.GuildUpdate,
      });
      const updateLog = fetchedLogs.entries.first();
      if (updateLog) executor = formatUser(updateLog.executor);
    } catch (error) {
      console.error('Erro ao buscar audit logs:', error);
    }

    const embed = new EmbedBuilder()
      .setTitle('🏰 Servidor Atualizado')
      .setDescription([
        `**Alterado por:** ${executor}`,
        '',
        ...changes
      ].join('\n'))
      .setColor(LogColors.UPDATE)
      .setTimestamp()
      .setThumbnail(newGuild.iconURL({ dynamic: true }))
      .setFooter({ text: `Guild ID: ${newGuild.id}` });

    client.log(embed, 'server');
  }
});

// Detectar quando um membro específico boosta
client.on('guildMemberUpdate', async (oldMember, newMember) => {
  // Verificar se começou a boostar
  if (!oldMember.premiumSince && newMember.premiumSince) {
    const embed = new EmbedBuilder()
      .setTitle('🚀 Membro Começou a Boostar!')
      .setDescription([
        `**Membro:** ${formatMember(newMember)}`,
        `**Boostando desde:** ${time(newMember.premiumSince, TimestampStyles.RelativeTime)}`,
        `**Total de boosts do servidor:** ${newMember.guild.premiumSubscriptionCount || 0}`,
        `**Nível do servidor:** ${getPremiumTierName(newMember.guild.premiumTier)}`
      ].join('\n'))
      .setColor(LogColors.CREATE)
      .setTimestamp()
      .setThumbnail(newMember.user.displayAvatarURL({ dynamic: true }))
      .setAuthor({ 
        name: newMember.user.tag, 
        iconURL: newMember.user.displayAvatarURL({ dynamic: true }) 
      })
      .setFooter({ text: `User ID: ${newMember.id}` });

    client.log(embed, 'server');
    return;
  }

  // Verificar se parou de boostar
  if (oldMember.premiumSince && !newMember.premiumSince) {
    const boostDuration = formatDuration(oldMember.premiumSince);
    
    const embed = new EmbedBuilder()
      .setTitle('💔 Membro Parou de Boostar')
      .setDescription([
        `**Membro:** ${formatMember(newMember)}`,
        `**Boostou por:** ${boostDuration}`,
        `**Total de boosts do servidor:** ${newMember.guild.premiumSubscriptionCount || 0}`,
        `**Nível do servidor:** ${getPremiumTierName(newMember.guild.premiumTier)}`
      ].join('\n'))
      .setColor(LogColors.DELETE)
      .setTimestamp()
      .setThumbnail(newMember.user.displayAvatarURL({ dynamic: true }))
      .setAuthor({ 
        name: newMember.user.tag, 
        iconURL: newMember.user.displayAvatarURL({ dynamic: true }) 
      })
      .setFooter({ text: `User ID: ${newMember.id}` });

    client.log(embed, 'server');
    return;
  }

  // Resto das outras verificações de membro (cargos, etc.)
  // ... código existente do guildMemberUpdate continua aqui
});

// ==================== EVENTOS AGENDADOS ====================
client.on('guildScheduledEventCreate', (guildScheduledEvent) => {
  const creatorText = guildScheduledEvent.creator ? formatUser(guildScheduledEvent.creator) : 'Desconhecido';
  
  const embed = new EmbedBuilder()
    .setTitle('📅 Evento Agendado Criado')
    .setDescription([
      `**Nome:** ${guildScheduledEvent.name}`,
      `**Descrição:** ${guildScheduledEvent.description || 'Nenhuma'}`,
      `**Início:** ${time(guildScheduledEvent.scheduledStartAt, TimestampStyles.LongDateTime)}`,
      `**Local:** ${guildScheduledEvent.channel ? guildScheduledEvent.channel.name : guildScheduledEvent.entityMetadata?.location || 'Externo'}`,
      `**Criador:** ${creatorText}`
    ].join('\n'))
    .setColor(LogColors.CREATE)
    .setTimestamp()
    .setImage(guildScheduledEvent.coverImageURL())
    .setFooter({ text: `Event ID: ${guildScheduledEvent.id}` });

  client.log(embed, 'server');
});

client.on('guildScheduledEventUpdate', (oldEvent, newEvent) => {
  const changes = [];
  
  if (oldEvent.name !== newEvent.name) {
    changes.push(`**Nome:** \`${oldEvent.name}\` → \`${newEvent.name}\``);
  }
  
  if (oldEvent.description !== newEvent.description) {
    changes.push(`**Descrição:** \`${oldEvent.description || 'Nenhuma'}\` → \`${newEvent.description || 'Nenhuma'}\``);
  }
  
  if (oldEvent.scheduledStartAt.getTime() !== newEvent.scheduledStartAt.getTime()) {
    changes.push(`**Início:** ${time(oldEvent.scheduledStartAt, TimestampStyles.ShortDateTime)} → ${time(newEvent.scheduledStartAt, TimestampStyles.ShortDateTime)}`);
  }
  
  if (oldEvent.scheduledEndAt?.getTime() !== newEvent.scheduledEndAt?.getTime()) {
    changes.push(`**Fim:** ${oldEvent.scheduledEndAt ? time(oldEvent.scheduledEndAt, TimestampStyles.ShortDateTime) : 'Não definido'} → ${newEvent.scheduledEndAt ? time(newEvent.scheduledEndAt, TimestampStyles.ShortDateTime) : 'Não definido'}`);
  }
  
  if (oldEvent.status !== newEvent.status) {
    const statusNames = {
      1: 'Agendado',
      2: 'Ativo', 
      3: 'Finalizado',
      4: 'Cancelado'
    };
    changes.push(`**Status:** ${statusNames[oldEvent.status]} → ${statusNames[newEvent.status]}`);
  }

  if (changes.length > 0) {
    const embed = new EmbedBuilder()
      .setTitle('📅 Evento Agendado Atualizado')
      .setDescription([
        `**Evento:** ${newEvent.name}`,
        `**Participantes:** ${newEvent.userCount || 0}`,
        '',
        ...changes
      ].join('\n'))
      .setColor(LogColors.UPDATE)
      .setTimestamp()
      .setImage(newEvent.coverImageURL())
      .setFooter({ text: `Event ID: ${newEvent.id}` });

    client.log(embed, 'server');
  }
});

client.on('guildScheduledEventDelete', (guildScheduledEvent) => {
  const embed = new EmbedBuilder()
    .setTitle('📅 Evento Agendado Cancelado')
    .setDescription([
      `**Nome:** ${guildScheduledEvent.name}`,
      `**Era para:** ${time(guildScheduledEvent.scheduledStartAt, TimestampStyles.RelativeTime)}`,
      `**Participantes:** ${guildScheduledEvent.userCount || 0}`
    ].join('\n'))
    .setColor(LogColors.DELETE)
    .setTimestamp()
    .setFooter({ text: `Event ID: ${guildScheduledEvent.id}` });

  client.log(embed, 'server');
});

// Funções auxiliares para boost
function getPremiumTierName(tier) {
  const tierNames = {
    0: 'Nenhum',
    1: 'Nível 1',
    2: 'Nível 2',
    3: 'Nível 3'
  };
  return tierNames[tier] || 'Desconhecido';
}

function getBoostsNeededForNextTier(currentTier) {
  const boostsRequired = {
    0: '2 boosts para Nível 1',
    1: '15 boosts para Nível 2', 
    2: '30 boosts para Nível 3',
    3: 'Nível máximo atingido!'
  };
  return boostsRequired[currentTier] || 'Desconhecido';
}

function getBoostBenefits(tier) {
  const benefits = {
    1: '• 50 slots de emoji\n• Qualidade de áudio 128kbps\n• Banner do servidor\n• Convite personalizado',
    2: '• 150 slots de emoji\n• Qualidade de áudio 256kbps\n• Banner do servidor animado\n• Upload até 50MB',
    3: '• 250 slots de emoji\n• Qualidade de áudio 384kbps\n• URL personalizada\n• Upload até 100MB'
  };
  return benefits[tier] || 'Nenhum benefício conhecido';
}

// ==================== EVENTOS DE CONVITES ====================
client.on('inviteCreate', (invite) => {
  const inviterText = invite.inviter ? formatUser(invite.inviter) : 'Desconhecido';
  
  const embed = new EmbedBuilder()
    .setTitle('📬 Convite Criado')
    .setDescription([
      `**Código:** \`${invite.code}\``,
      `**Canal:** ${invite.channel}`,
      `**Criado por:** ${inviterText}`,
      `**Expiração:** ${invite.expiresAt ? time(invite.expiresAt, TimestampStyles.RelativeTime) : 'Nunca'}`,
      `**Usos máximos:** ${invite.maxUses || 'Ilimitado'}`,
      `**Temporário:** ${invite.temporary ? 'Sim' : 'Não'}`
    ].join('\n'))
    .setColor(LogColors.CREATE)
    .setTimestamp()
    .setFooter({ text: `Invite: ${invite.code}` });

  client.log(embed, 'server');
});

client.on('inviteDelete', (invite) => {
  const embed = new EmbedBuilder()
    .setTitle('📬 Convite Deletado')
    .setDescription([
      `**Código:** \`${invite.code}\``,
      `**Canal:** ${invite.channel || 'Desconhecido'}`,
      `**Usos:** ${invite.uses || 0}`
    ].join('\n'))
    .setColor(LogColors.DELETE)
    .setTimestamp()
    .setFooter({ text: `Invite: ${invite.code}` });

  client.log(embed, 'server');
});

client.on('channelUpdate', async (oldChannel, newChannel) => {
  const changes = [];
  
  // Verificar mudanças básicas
  if (oldChannel.name !== newChannel.name) {
    changes.push(`**Nome:** \`${oldChannel.name}\` → \`${newChannel.name}\``);
  }
  
  if (oldChannel.topic !== newChannel.topic) {
    changes.push(`**Tópico:** \`${oldChannel.topic || 'Nenhum'}\` → \`${newChannel.topic || 'Nenhum'}\``);
  }
  
  if (oldChannel.nsfw !== newChannel.nsfw) {
    changes.push(`**NSFW:** ${oldChannel.nsfw ? 'Sim' : 'Não'} → ${newChannel.nsfw ? 'Sim' : 'Não'}`);
  }

  if (oldChannel.rateLimitPerUser !== newChannel.rateLimitPerUser) {
    changes.push(`**Slowmode:** ${oldChannel.rateLimitPerUser}s → ${newChannel.rateLimitPerUser}s`);
  }

  if (oldChannel.bitrate !== newChannel.bitrate) {
    changes.push(`**Bitrate:** ${oldChannel.bitrate || 'N/A'} → ${newChannel.bitrate || 'N/A'}`);
  }

  if (oldChannel.userLimit !== newChannel.userLimit) {
    changes.push(`**Limite de usuários:** ${oldChannel.userLimit || 'Ilimitado'} → ${newChannel.userLimit || 'Ilimitado'}`);
  }

  // Verificar mudanças de permissões
  const oldPermissions = oldChannel.permissionOverwrites?.cache || new Map();
  const newPermissions = newChannel.permissionOverwrites?.cache || new Map();
  
  const permissionChanges = [];
  
  // Verificar permissões adicionadas ou modificadas
  for (const [id, newOverwrite] of newPermissions) {
    const oldOverwrite = oldPermissions.get(id);
    const targetName = newOverwrite.type === 0 ? 
      (newChannel.guild.roles.cache.get(id)?.name || 'Cargo Desconhecido') : 
      (newChannel.guild.members.cache.get(id)?.user?.tag || 'Usuário Desconhecido');
    
    if (!oldOverwrite) {
      // Nova permissão adicionada
      const allows = newOverwrite.allow.toArray();
      const denies = newOverwrite.deny.toArray();
      
      if (allows.length > 0 || denies.length > 0) {
        permissionChanges.push(`**${targetName}:** Permissões adicionadas`);
        if (allows.length > 0) {
          permissionChanges.push(`  ✅ Permitido: ${allows.map(p => `\`${p}\``).join(', ')}`);
        }
        if (denies.length > 0) {
          permissionChanges.push(`  ❌ Negado: ${denies.map(p => `\`${p}\``).join(', ')}`);
        }
      }
    } else {
      // Permissão modificada
      const oldAllows = oldOverwrite.allow.toArray();
      const newAllows = newOverwrite.allow.toArray();
      const oldDenies = oldOverwrite.deny.toArray();
      const newDenies = newOverwrite.deny.toArray();
      
      const addedAllows = newAllows.filter(p => !oldAllows.includes(p));
      const removedAllows = oldAllows.filter(p => !newAllows.includes(p));
      const addedDenies = newDenies.filter(p => !oldDenies.includes(p));
      const removedDenies = oldDenies.filter(p => !newDenies.includes(p));
      
      if (addedAllows.length > 0 || removedAllows.length > 0 || addedDenies.length > 0 || removedDenies.length > 0) {
        permissionChanges.push(`**${targetName}:** Permissões modificadas`);
        
        if (addedAllows.length > 0) {
          permissionChanges.push(`  ✅ Adicionado: ${addedAllows.map(p => `\`${p}\``).join(', ')}`);
        }
        if (removedAllows.length > 0) {
          permissionChanges.push(`  ➖ Removido (Permitir): ${removedAllows.map(p => `\`${p}\``).join(', ')}`);
        }
        if (addedDenies.length > 0) {
          permissionChanges.push(`  ❌ Negado: ${addedDenies.map(p => `\`${p}\``).join(', ')}`);
        }
        if (removedDenies.length > 0) {
          permissionChanges.push(`  ➕ Removido (Negar): ${removedDenies.map(p => `\`${p}\``).join(', ')}`);
        }
      }
    }
  }
  
  // Verificar permissões removidas
  for (const [id, oldOverwrite] of oldPermissions) {
    if (!newPermissions.has(id)) {
      const targetName = oldOverwrite.type === 0 ? 
        (newChannel.guild.roles.cache.get(id)?.name || 'Cargo Desconhecido') : 
        (newChannel.guild.members.cache.get(id)?.user?.tag || 'Usuário Desconhecido');
      
      permissionChanges.push(`**${targetName}:** Todas as permissões removidas`);
    }
  }

  // Combinar todas as mudanças
  const allChanges = [...changes, ...permissionChanges];

  if (allChanges.length > 0) {
    // Buscar quem fez a alteração
    let executor = 'Desconhecido';
    try {
      const fetchedLogs = await newChannel.guild.fetchAuditLogs({
        limit: 1,
        type: AuditLogEvent.ChannelUpdate,
      });
      const updateLog = fetchedLogs.entries.first();
      if (updateLog) executor = formatUser(updateLog.executor);
    } catch (error) {
      console.error('Erro ao buscar audit logs:', error);
    }

    // Dividir em embeds se houver muitas mudanças
    const maxChangesPerEmbed = 10;
    const embedChunks = [];
    
    for (let i = 0; i < allChanges.length; i += maxChangesPerEmbed) {
      const chunk = allChanges.slice(i, i + maxChangesPerEmbed);
      
      const embed = new EmbedBuilder()
        .setTitle(i === 0 ? '🔨 Canal Atualizado' : '🔨 Canal Atualizado (Continuação)')
        .setDescription([
          i === 0 ? `**Canal:** ${newChannel}` : '',
          i === 0 ? `**Alterado por:** ${executor}` : '',
          i === 0 ? '' : '',
          ...chunk
        ].filter(Boolean).join('\n'))
        .setColor(LogColors.UPDATE)
        .setTimestamp()
        .setFooter({ text: `Canal ID: ${newChannel.id} | Página ${Math.floor(i/maxChangesPerEmbed) + 1}` });

      embedChunks.push(embed);
    }

    // Enviar todos os embeds
    for (const embed of embedChunks) {
      client.log(embed, 'server');
      // Pequeno delay entre embeds para evitar rate limit
      if (embedChunks.length > 1) {
        await new Promise(resolve => setTimeout(resolve, 500));
      }
    }
  }
});

// ==================== EVENTOS DE THREADS ====================
client.on('threadCreate', (thread) => {
  const creatorUser = thread.ownerId ? thread.guild.members.cache.get(thread.ownerId) : null;
  const creatorText = creatorUser ? formatMember(creatorUser) : `<@${thread.ownerId}> (\`ID: ${thread.ownerId}\`)`;
  
  const embed = new EmbedBuilder()
    .setTitle('🧵 Thread Criada')
    .setDescription([
      `**Thread:** ${thread}`,
      `**Canal Pai:** ${thread.parent}`,
      `**Criador:** ${creatorText}`,
      `**Tipo:** ${channelTypes[thread.type] || 'Desconhecido'}`,
      `**Auto-arquivar:** ${thread.autoArchiveDuration} minutos`
    ].join('\n'))
    .setColor(LogColors.CREATE)
    .setTimestamp();

  client.log(embed, 'server');
});

client.on('threadDelete', (thread) => {
  const embed = new EmbedBuilder()
    .setTitle('🧵 Thread Excluída')
    .setDescription([
      `**Nome:** \`${thread.name}\``,
      `**Canal Pai:** ${thread.parent}`,
      `**Arquivada:** ${thread.archived ? 'Sim' : 'Não'}`,
      `**Mensagens:** ${thread.messageCount || 0}`
    ].join('\n'))
    .setColor(LogColors.DELETE)
    .setTimestamp();

  client.log(embed, 'server');
});

// ==================== EVENTOS DE MEMBROS ====================
client.on('guildMemberAdd', async (member) => {
  const accountAge = Date.now() - member.user.createdTimestamp;
  const daysSinceCreation = Math.floor(accountAge / (1000 * 60 * 60 * 24));
  
  const embed = new EmbedBuilder()
    .setTitle('👋 Membro Entrou')
    .setDescription([
      `**Membro:** ${formatMember(member)}`,
      `**Conta criada:** ${time(member.user.createdAt, TimestampStyles.RelativeTime)}`,
      `**Idade da conta:** ${daysSinceCreation} dias`,
      `**Total de membros:** ${member.guild.memberCount}`
    ].join('\n'))
    .setColor(daysSinceCreation < 7 ? LogColors.ERROR : LogColors.CREATE)
    .setTimestamp()
    .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
    .setAuthor({ 
      name: member.user.tag, 
      iconURL: member.user.displayAvatarURL({ dynamic: true }) 
    })
    .setFooter({ text: `User ID: ${member.id}` });

  if (daysSinceCreation < 7) {
    embed.addFields([{
      name: '⚠️ Conta Nova',
      value: 'Esta conta foi criada há menos de 7 dias!',
      inline: false
    }]);
  }

  client.log(embed, 'members');
  stats.membersJoined++;
});

client.on('guildMemberRemove', (member) => {
  const joinedAgo = Date.now() - member.joinedTimestamp;
  const daysInServer = Math.floor(joinedAgo / (1000 * 60 * 60 * 24));

  const embed = new EmbedBuilder()
    .setTitle('👋 Membro Saiu')
    .setDescription([
      `**Membro:** ${formatMember(member)}`,
      `**Entrou:** ${member.joinedAt ? time(member.joinedAt, TimestampStyles.RelativeTime) : 'Desconhecido'}`,
      `**Tempo no servidor:** ${daysInServer} dias`,
      `**Cargos:** ${member.roles.cache.filter(r => r.id !== member.guild.id).map(r => r.name).join(', ') || 'Nenhum'}`,
      `**Total de membros:** ${member.guild.memberCount}`
    ].join('\n'))
    .setColor(LogColors.DELETE)
    .setTimestamp()
    .setThumbnail(member.user.displayAvatarURL({ dynamic: true }))
    .setAuthor({ 
      name: member.user.tag, 
      iconURL: member.user.displayAvatarURL({ dynamic: true }) 
    })
    .setFooter({ text: `User ID: ${member.id}` });

  client.log(embed, 'members');
  stats.membersLeft++;
});

// ==================== EVENTOS DE CARGOS ====================
client.on('roleCreate', async (role) => {
  let executor = 'Desconhecido';
  try {
    const fetchedLogs = await role.guild.fetchAuditLogs({
      limit: 1,
      type: AuditLogEvent.RoleCreate,
    });
    const createLog = fetchedLogs.entries.first();
    if (createLog) executor = formatUser(createLog.executor);
  } catch (error) {
    console.error('Erro ao buscar audit logs:', error);
  }

  const embed = new EmbedBuilder()
    .setTitle('🎭 Cargo Criado')
    .setDescription([
      `**Cargo:** ${role}`,
      `**ID:** \`${role.id}\``,
      `**Criado por:** ${executor}`,
      `**Cor:** ${role.hexColor}`,
      `**Hoisted:** ${role.hoist ? 'Sim' : 'Não'}`,
      `**Mencionável:** ${role.mentionable ? 'Sim' : 'Não'}`,
      `**Posição:** ${role.position}`
    ].join('\n'))
    .setColor(role.color || LogColors.CREATE)
    .setTimestamp()
    .setFooter({ text: `Role ID: ${role.id}` });

  client.log(embed, 'server');
  stats.rolesCreated++;
});

client.on('roleDelete', async (role) => {
  let executor = 'Desconhecido';
  try {
    const fetchedLogs = await role.guild.fetchAuditLogs({
      limit: 1,
      type: AuditLogEvent.RoleDelete,
    });
    const deleteLog = fetchedLogs.entries.first();
    if (deleteLog) executor = formatUser(deleteLog.executor);
  } catch (error) {
    console.error('Erro ao buscar audit logs:', error);
  }

  const embed = new EmbedBuilder()
    .setTitle('🎭 Cargo Deletado')
    .setDescription([
      `**Nome:** \`${role.name}\``,
      `**ID:** \`${role.id}\``,
      `**Deletado por:** ${executor}`,
      `**Cor:** ${role.hexColor}`,
      `**Membros com o cargo:** ${role.members.size}`
    ].join('\n'))
    .setColor(LogColors.DELETE)
    .setTimestamp()
    .setFooter({ text: `Role ID: ${role.id}` });

  client.log(embed, 'server');
});

client.on('roleUpdate', async (oldRole, newRole) => {
  const changes = [];
  const permissionChanges = [];

  // Verificar mudanças básicas
  if (oldRole.name !== newRole.name) {
    changes.push(`**Nome:** \`${oldRole.name}\` → \`${newRole.name}\``);
  }

  if (oldRole.position !== newRole.position) {
    changes.push(`**Posição:** \`${oldRole.position}\` → \`${newRole.position}\``);
  }

  if (oldRole.hexColor !== newRole.hexColor) {
    changes.push(`**Cor:** \`${oldRole.hexColor}\` → \`${newRole.hexColor}\``);
  }

  if (oldRole.hoist !== newRole.hoist) {
    changes.push(`**Exibir separadamente:** ${oldRole.hoist ? 'Sim' : 'Não'} → ${newRole.hoist ? 'Sim' : 'Não'}`);
  }

  if (oldRole.mentionable !== newRole.mentionable) {
    changes.push(`**Mencionável:** ${oldRole.mentionable ? 'Sim' : 'Não'} → ${newRole.mentionable ? 'Sim' : 'Não'}`);
  }

  // Verificar mudanças de permissões
  const oldPermissions = oldRole.permissions.toArray();
  const newPermissions = newRole.permissions.toArray();
  
  const addedPermissions = newPermissions.filter(p => !oldPermissions.includes(p));
  const removedPermissions = oldPermissions.filter(p => !newPermissions.includes(p));

  if (addedPermissions.length > 0) {
    permissionChanges.push(`**Permissões adicionadas:**`);
    permissionChanges.push(`✅ ${addedPermissions.map(p => `\`${p}\``).join(', ')}`);
  }

  if (removedPermissions.length > 0) {
    permissionChanges.push(`**Permissões removidas:**`);
    permissionChanges.push(`❌ ${removedPermissions.map(p => `\`${p}\``).join(', ')}`);
  }

  // Combinar todas as mudanças
  const allChanges = [...changes, ...permissionChanges];

  if (allChanges.length > 0) {
    // Buscar executor
    let executor = 'Desconhecido';
    try {
      const fetchedLogs = await newRole.guild.fetchAuditLogs({
        limit: 1,
        type: AuditLogEvent.RoleUpdate,
      });
      const updateLog = fetchedLogs.entries.first();
      if (updateLog) executor = formatUser(updateLog.executor);
    } catch (error) {
      console.error('Erro ao buscar audit logs:', error);
    }

    const embed = new EmbedBuilder()
      .setTitle('🎭 Cargo Atualizado')
      .setDescription([
        `**Cargo:** ${newRole}`,
        `**Alterado por:** ${executor}`,
        '',
        ...allChanges.slice(0, 10) // Limitar para evitar embeds muito grandes
      ].join('\n'))
      .setColor(newRole.color || LogColors.UPDATE)
      .setTimestamp()
      .setFooter({ text: `Role ID: ${newRole.id}` });

    client.log(embed, 'server');
  }
});

// ==================== EVENTOS DO BOT ====================
client.once('ready', () => {
  console.log(`🤖 Bot conectado como ${client.user.tag}`);
  console.log(`📊 Monitorando ${client.guilds.cache.size} servidor(es)`);
  console.log(`👥 Observando ${client.users.cache.size} usuário(s)`);
  
  const embed = new EmbedBuilder()
    .setTitle('🟢 Bot Online')
    .setDescription([
      `**Bot:** ${client.user.tag}`,
      `**Servidores:** ${client.guilds.cache.size}`,
      `**Usuários:** ${client.users.cache.size}`,
      `**Versão Discord.js:** 14.22.1`
    ].join('\n'))
    .setColor(LogColors.CREATE)
    .setTimestamp()
    .setThumbnail(client.user.displayAvatarURL({ dynamic: true }));

  client.log(embed, 'server');
});

// ==================== TRATAMENTO DE ERROS ====================
process.on('unhandledRejection', (reason, promise) => {
  console.error('🚫 Unhandled Rejection:', reason);
  
  const embed = new EmbedBuilder()
    .setTitle('⚠️ Erro Não Tratado')
    .setDescription(`\`\`\`${reason.toString().slice(0, 1000)}\`\`\``)
    .setColor(LogColors.ERROR)
    .setTimestamp();

  client.log(embed, 'server');
});

client.on('error', error => {
  console.error('🚫 Client Error:', error);
  
  const embed = new EmbedBuilder()
    .setTitle('❌ Erro do Cliente')
    .setDescription(`\`\`\`${error.toString().slice(0, 1000)}\`\`\``)
    .setColor(LogColors.ERROR)
    .setTimestamp();

  client.log(embed, 'server');
});

// ==================== COMANDOS BÁSICOS ====================
client.on('messageCreate', async (message) => {
  if (!message.content.startsWith('!log') || message.author.bot) return;

  const args = message.content.slice(4).trim().split(/ +/);
  const command = args.shift().toLowerCase();

  // Comando para testar logs
  if (command === 'test') {
    const embed = new EmbedBuilder()
      .setTitle('🧪 Teste de Log')
      .setDescription('Este é um teste do sistema de logs!')
      .setColor(LogColors.SERVER)
      .setTimestamp();

    client.log(embed, 'server');
    message.reply('✅ Log de teste enviado!');
  }

  // Comando para mostrar estatísticas
  if (command === 'stats') {
    const embed = new EmbedBuilder()
      .setTitle('📊 Estatísticas Atuais')
      .setDescription([
        `**Mensagens deletadas hoje:** ${stats.messagesDeleted}`,
        `**Membros que entraram:** ${stats.membersJoined}`,
        `**Membros que saíram:** ${stats.membersLeft}`,
        `**Canais criados:** ${stats.channelsCreated}`,
        `**Cargos criados:** ${stats.rolesCreated}`
      ].join('\n'))
      .setColor(LogColors.SERVER)
      .setTimestamp();

    message.reply({ embeds: [embed] });
  }
});

// Limpeza automática de dados de conexão órfãos (a cada 30 minutos)
setInterval(() => {
  for (const [userId, data] of voiceConnections.entries()) {
    // Verificar se o usuário ainda está em algum canal de voz
    const member = client.users.cache.get(userId);
    if (!member) {
      voiceConnections.delete(userId);
      continue;
    }
    
    // Se passou mais de 12 horas, limpar dados antigos
    const now = new Date();
    if (data.joinTime && (now - data.joinTime) > (12 * 60 * 60 * 1000)) {
      voiceConnections.delete(userId);
    }
  }
}, 30 * 60 * 1000); // 30 minutos

// Função para salvar estatísticas periodicamente
setInterval(() => {
  const embed = new EmbedBuilder()
    .setTitle('📊 Estatísticas do Dia')
    .setDescription([
      `**Mensagens deletadas:** ${stats.messagesDeleted}`,
      `**Membros que entraram:** ${stats.membersJoined}`,
      `**Membros que saíram:** ${stats.membersLeft}`,
      `**Canais criados:** ${stats.channelsCreated}`,
      `**Cargos criados:** ${stats.rolesCreated}`
    ].join('\n'))
    .setColor(LogColors.SERVER)
    .setTimestamp()
    .setFooter({ text: 'Estatísticas resetam a cada 24h' });

  client.log(embed, 'server');

  // Reset das estatísticas
  Object.keys(stats).forEach(key => stats[key] = 0);
}, 24 * 60 * 60 * 1000); // 24 horas

// Login do bot
client.login(config.token);