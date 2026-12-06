const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: { args: ['--no-sandbox', '--disable-setuid-sandbox'] }
});

client.on('qr', qr => {
    console.log('امسح الكود ده بالواتساب:');
    qrcode.generate(qr, { small: true });
});

client.on('ready', () => console.log('البوت اشتغل ✅'));

const isAdmin = async (chat, senderId) => {
    try {
        const participants = chat.participants;
        const me = participants.find(p => p.id._serialized === senderId);
        return me && (me.isAdmin || me.isSuperAdmin);
    } catch { return false; }
};

client.on('message', async msg => {
    if (!msg.from.endsWith('@g.us')) return;
    const chat = await msg.getChat();
    const senderId = msg.author || msg.from;
    const text = msg.body.trim();
    const senderIsAdmin = await isAdmin(chat, senderId);

    if (text === '!مساعدة' || text === '!help') {
        return msg.reply(`*أوامر البوت:*\n\n!مساعدة - القايمة دي\n!الجميع - منشن للكل\n!معلومات - معلومات الجروب\n\n*للمشرفين بس:*\n!طرد @شخص - طرد عضو\n!ترقية @شخص - تخليه مشرف\n!تنزيل @شخص - تشيل الاشراف\n!اسم + الاسم الجديد - تغيير اسم الجروب\n!وصف + الوصف - تغيير وصف الجروب\n!قفل - قفل الجروب\n!فتح - فتح الجروب\n!نشر + رسالتك - نشر رسالة في الجروب\n!حذف - رد على رسالة لحذفها`);
    }
    if (text === '!الجميع' || text === '!tagall') {
        let mentions = [];
        let txt = '*منشن للكل:*\n';
        for (let p of chat.participants) {
            mentions.push(p.id._serialized);
            txt += `@${p.id.user} `;
        }
        return chat.sendMessage(txt, { mentions });
    }
    if (text === '!معلومات') {
        return msg.reply(`*اسم الجروب:* ${chat.name}\n*عدد الأعضاء:* ${chat.participants.length}\n*الوصف:* ${chat.description || 'مفيش وصف'}`);
    }

    if (!senderIsAdmin) return;

    if (text.startsWith('!طرد') || text.startsWith('!kick')) {
        const mentioned = await msg.getMentions();
        if (!mentioned.length) return msg.reply('منشن الشخص اللي عايز تطرده');
        for (let c of mentioned) await chat.removeParticipants([c.id._serialized]);
        return msg.reply('تم الطرد ✅');
    }
    if (text.startsWith('!ترقية')) {
        const mentioned = await msg.getMentions();
        for (let c of mentioned) await chat.promoteParticipants([c.id._serialized]);
        return msg.reply('بقى مشرف ✅');
    }
    if (text.startsWith('!تنزيل')) {
        const mentioned = await msg.getMentions();
        for (let c of mentioned) await chat.demoteParticipants([c.id._serialized]);
        return msg.reply('اتشال منه الاشراف ✅');
    }
    if (text.startsWith('!اسم ')) {
        await chat.setSubject(text.replace('!اسم ', ''));
        return msg.reply('تم تغيير الاسم ✅');
    }
    if (text.startsWith('!وصف ')) {
        await chat.setDescription(text.replace('!وصف ', ''));
        return msg.reply('تم تغيير الوصف ✅');
    }
    if (text === '!قفل') { await chat.setMessagesAdminsOnly(true); return msg.reply('الجروب اتقفل 🔒'); }
    if (text === '!فتح') { await chat.setMessagesAdminsOnly(false); return msg.reply('الجروب اتفتح 🔓'); }
    if (text.startsWith('!نشر ')) {
        const toSend = text.replace('!نشر ', '');
        await chat.sendMessage(`📢 *إعلان:*\n\n${toSend}`);
        return;
    }
    if (text === '!حذف' && msg.hasQuotedMsg) {
        const quoted = await msg.getQuotedMessage();
        await quoted.delete(true);
        return;
    }
});

client.initialize();
