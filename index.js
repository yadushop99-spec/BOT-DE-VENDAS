require("dotenv").config();

const {
  Client,
  GatewayIntentBits,
  Partials,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  StringSelectMenuBuilder,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  PermissionsBitField,
  ChannelType
} = require("discord.js");

const fs = require("fs-extra");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ],
  partials: [Partials.Channel]
});

const painelsPath = "./painels.json";

if (!fs.existsSync(painelsPath)) {
  fs.writeJsonSync(painelsPath, []);
}

function getPainels() {
  return fs.readJsonSync(painelsPath);
}

function savePainels(data) {
  fs.writeJsonSync(painelsPath, data);
}

client.once("ready", () => {
  console.log(`${client.user.tag} online`);
});

client.on("messageCreate", async (message) => {

  if (message.author.bot) return;

  if (message.content === ".vendas") {

    const embed = new EmbedBuilder()
      .setColor("#6a00ff")
      .setTitle("Novo Painel")
      .setDescription("Configure seu painel.");

    const row = new ActionRowBuilder().addComponents(

      new ButtonBuilder()
        .setCustomId("configurar")
        .setLabel("⚙ Configurar")
        .setStyle(ButtonStyle.Secondary),

      new ButtonBuilder()
        .setCustomId("produto")
        .setLabel("➕ Adicionar Produto")
        .setStyle(ButtonStyle.Success)

    );

    const painelMsg = await message.channel.send({
      embeds: [embed],
      components: [row]
    });

    const painels = getPainels();

    painels.push({
      guildId: message.guild.id,
      canalId: message.channel.id,
      mensagemId: painelMsg.id,
      nome: "Novo Painel",
      descricao: "Configure seu painel.",
      imagem: "",
      chavePix: "",
      produtos: []
    });

    savePainels(painels);

  }

});

client.on("interactionCreate", async (interaction) => {

  // CONFIGURAR
  if (
    interaction.isButton() &&
    interaction.customId === "configurar"
  ) {

    const modal = new ModalBuilder()
      .setCustomId("modalConfig")
      .setTitle("Configurar Painel");

    const nome = new TextInputBuilder()
      .setCustomId("nome")
      .setLabel("Nome do Painel")
      .setStyle(TextInputStyle.Short);

    const descricao = new TextInputBuilder()
      .setCustomId("descricao")
      .setLabel("Descrição")
      .setStyle(TextInputStyle.Paragraph);

    const imagem = new TextInputBuilder()
      .setCustomId("imagem")
      .setLabel("URL da Imagem")
      .setStyle(TextInputStyle.Short);

    const pix = new TextInputBuilder()
      .setCustomId("pix")
      .setLabel("Chave Pix")
      .setStyle(TextInputStyle.Short);

    modal.addComponents(
      new ActionRowBuilder().addComponents(nome),
      new ActionRowBuilder().addComponents(descricao),
      new ActionRowBuilder().addComponents(imagem),
      new ActionRowBuilder().addComponents(pix)
    );

    return interaction.showModal(modal);

  }

  // SALVAR CONFIG
  if (
    interaction.isModalSubmit() &&
    interaction.customId === "modalConfig"
  ) {

    const painels = getPainels();

    const painel = painels.find(
      p => p.mensagemId === interaction.message.id
    );

    if (!painel) return;

    painel.nome = interaction.fields.getTextInputValue("nome");
    painel.descricao = interaction.fields.getTextInputValue("descricao");
    painel.imagem = interaction.fields.getTextInputValue("imagem");
    painel.chavePix = interaction.fields.getTextInputValue("pix");

    savePainels(painels);

    const embed = new EmbedBuilder()
      .setColor("#6a00ff")
      .setTitle(painel.nome)
      .setDescription(painel.descricao);

    if (painel.imagem) {
      embed.setImage(painel.imagem);
    }

    const row1 = new ActionRowBuilder().addComponents(

      new ButtonBuilder()
        .setCustomId("configurar")
        .setLabel("⚙ Configurar")
        .setStyle(ButtonStyle.Secondary),

      new ButtonBuilder()
        .setCustomId("produto")
        .setLabel("➕ Adicionar Produto")
        .setStyle(ButtonStyle.Success)

    );

    if (painel.produtos.length > 0) {

      const menu = new StringSelectMenuBuilder()
        .setCustomId("comprar")
        .setPlaceholder("Selecione um Produto");

      painel.produtos.forEach((p, i) => {

        menu.addOptions({
          label: p.nome,
          description: `R$ ${p.valor}`,
          value: `${i}`
        });

      });

      const row2 = new ActionRowBuilder().addComponents(menu);

      await interaction.message.edit({
        embeds: [embed],
        components: [row1, row2]
      });

    } else {

      await interaction.message.edit({
        embeds: [embed],
        components: [row1]
      });

    }

    interaction.reply({
      content: "Painel atualizado.",
      ephemeral: true
    });

  }

  // ADD PRODUTO
  if (
    interaction.isButton() &&
    interaction.customId === "produto"
  ) {

    const modal = new ModalBuilder()
      .setCustomId("modalProduto")
      .setTitle("Adicionar Produto");

    const nome = new TextInputBuilder()
      .setCustomId("nome")
      .setLabel("Nome Produto")
      .setStyle(TextInputStyle.Short);

    const valor = new TextInputBuilder()
      .setCustomId("valor")
      .setLabel("Valor")
      .setStyle(TextInputStyle.Short);

    const estoque = new TextInputBuilder()
      .setCustomId("estoque")
      .setLabel("Estoque")
      .setPlaceholder("login:senha")
      .setStyle(TextInputStyle.Paragraph);

    modal.addComponents(
      new ActionRowBuilder().addComponents(nome),
      new ActionRowBuilder().addComponents(valor),
      new ActionRowBuilder().addComponents(estoque)
    );

    return interaction.showModal(modal);

  }

  // SALVAR PRODUTO
  if (
    interaction.isModalSubmit() &&
    interaction.customId === "modalProduto"
  ) {

    const painels = getPainels();

    const painel = painels.find(
      p => p.mensagemId === interaction.message.id
    );

    if (!painel) return;

    painel.produtos.push({
      nome: interaction.fields.getTextInputValue("nome"),
      valor: interaction.fields.getTextInputValue("valor"),
      estoque: interaction.fields
        .getTextInputValue("estoque")
        .split("\n")
    });

    savePainels(painels);

    const embed = new EmbedBuilder()
      .setColor("#6a00ff")
      .setTitle(painel.nome)
      .setDescription(painel.descricao);

    if (painel.imagem) {
      embed.setImage(painel.imagem);
    }

    const row1 = new ActionRowBuilder().addComponents(

      new ButtonBuilder()
        .setCustomId("configurar")
        .setLabel("⚙ Configurar")
        .setStyle(ButtonStyle.Secondary),

      new ButtonBuilder()
        .setCustomId("produto")
        .setLabel("➕ Adicionar Produto")
        .setStyle(ButtonStyle.Success)

    );

    const menu = new StringSelectMenuBuilder()
      .setCustomId("comprar")
      .setPlaceholder("Selecione um Produto");

    painel.produtos.forEach((p, i) => {

      menu.addOptions({
        label: p.nome,
        description: `R$ ${p.valor}`,
        value: `${i}`
      });

    });

    const row2 = new ActionRowBuilder().addComponents(menu);

    await interaction.message.edit({
      embeds: [embed],
      components: [row1, row2]
    });

    interaction.reply({
      content: "Produto adicionado.",
      ephemeral: true
    });

  }

  // COMPRAR
  if (
    interaction.isStringSelectMenu() &&
    interaction.customId === "comprar"
  ) {

    const painels = getPainels();

    const painel = painels.find(
      p => p.mensagemId === interaction.message.id
    );

    if (!painel) return;

    const produto = painel.produtos[interaction.values[0]];

    const canal = await interaction.guild.channels.create({
      name: `carrinho-${interaction.user.username}`,
      type: ChannelType.GuildText,
      permissionOverwrites: [

        {
          id: interaction.guild.id,
          deny: [PermissionsBitField.Flags.ViewChannel]
        },

        {
          id: interaction.user.id,
          allow: [PermissionsBitField.Flags.ViewChannel]
        }

      ]
    });

    const embed = new EmbedBuilder()
      .setColor("#6a00ff")
      .setTitle(produto.nome)
      .setDescription(`
💸 Valor: R$ ${produto.valor}

⏰ Você possui 10 minutos para pagar.
      `);

    const row = new ActionRowBuilder().addComponents(

      new ButtonBuilder()
        .setCustomId("pagar")
        .setLabel("💸 Pagar")
        .setStyle(ButtonStyle.Success)

    );

    canal.send({
      content: `${interaction.user}`,
      embeds: [embed],
      components: [row]
    });

    interaction.reply({
      content: `Carrinho criado: ${canal}`,
      ephemeral: true
    });

    setTimeout(() => {

      if (canal.deletable) {
        canal.delete().catch(() => {});
      }

    }, 600000);

  }

  // PAGAR
  if (
    interaction.isButton() &&
    interaction.customId === "pagar"
  ) {

    const painels = getPainels();

    const painel = painels.find(
      p => p.guildId === interaction.guild.id
    );

    if (!painel) return;

    const modal = new ModalBuilder()
      .setCustomId("modalComprovante")
      .setTitle("Pagamento Pix");

    const comprovante = new TextInputBuilder()
      .setCustomId("comprovante")
      .setLabel("Link da Foto do Comprovante")
      .setStyle(TextInputStyle.Paragraph)
      .setRequired(true);

    modal.addComponents(
      new ActionRowBuilder().addComponents(comprovante)
    );

    interaction.showModal(modal);

  }

  // COMPROVANTE
  if (
    interaction.isModalSubmit() &&
    interaction.customId === "modalComprovante"
  ) {

    const painels = getPainels();

    const painel = painels[0];

    const comprovante =
      interaction.fields.getTextInputValue("comprovante");

    const embed = new EmbedBuilder()
      .setColor("#6a00ff")
      .setTitle("Pagamento Pix")
      .setDescription(`
💸 Chave Pix:

\`\`\`
${painel.chavePix}
\`\`\`

📎 Comprovante:
${comprovante}

⏰ Aguarde o suporte confirmar.
      `);

    const row = new ActionRowBuilder().addComponents(

      new ButtonBuilder()
        .setCustomId("confirmar")
        .setLabel("✅ Confirmar")
        .setStyle(ButtonStyle.Success),

      new ButtonBuilder()
        .setCustomId("fechar")
        .setLabel("🗑 Excluir Canal")
        .setStyle(ButtonStyle.Danger)

    );

    interaction.reply({
      embeds: [embed],
      components: [row]
    });

  }

  // CONFIRMAR
  if (
    interaction.isButton() &&
    interaction.customId === "confirmar"
  ) {

    if (
      !interaction.member.roles.cache.has(
        "1510007036795162664"
      )
    ) {

      return interaction.reply({
        content: "Sem permissão.",
        ephemeral: true
      });

    }

    const embed = new EmbedBuilder()
      .setColor("Green")
      .setTitle("Pagamento Confirmado")
      .setDescription(`
✅ Pagamento confirmado.

📦 Produto entregue na DM.
      `);

    await interaction.channel.send({
      embeds: [embed]
    });

    interaction.reply({
      content: "Pagamento aprovado.",
      ephemeral: true
    });

  }

  // FECHAR
  if (
    interaction.isButton() &&
    interaction.customId === "fechar"
  ) {

    if (
      !interaction.member.roles.cache.has(
        "1510007036795162664"
      )
    ) {

      return interaction.reply({
        content: "Sem permissão.",
        ephemeral: true
      });

    }

    interaction.reply({
      content: "Excluindo...",
      ephemeral: true
    });

    setTimeout(() => {

      interaction.channel.delete().catch(() => {});

    }, 2000);

  }

});

client.login(process.env.TOKEN);
