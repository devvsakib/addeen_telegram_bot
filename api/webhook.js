export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(200).send('AdDeen BOT webhook is running.');
  }

  const secret = process.env.WEBHOOK_SECRET;
  if (secret && req.headers['x-telegram-bot-api-secret-token'] !== secret) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const message = req.body?.message;
  const chatId = message?.chat?.id;
  const text = message?.text?.trim();

  if (!chatId || !text) {
    return res.status(200).json({ ok: true });
  }

  const command = text.split(' ')[0].split('@')[0].toLowerCase();
  let reply = '';

  switch (command) {
    case '/start':
      reply =
        'Assalamu Alaikum! Welcome to AdDeen BOT.\n\n' +
        'Use these commands:\n' +
        '/site - Visit AdDeen Website\n' +
        '/ans - Read Islamic Q&A\n' +
        '/help - Show help menu';
      break;

    case '/help':
      reply =
        'Available Commands:\n' +
        '• /site — https://addeenweb.com\n' +
        '• /ans — https://addeenweb.com/answer';
      break;

    case '/site':
      reply = 'Visit AdDeen Website:\nhttps://addeenweb.com';
      break;

    case '/ans':
      reply = 'Browse Islamic Questions & Answers:\nhttps://addeenweb.com/answer';
      break;

    default:
      reply = 'Unknown command. Tap /help to see available options.';
  }

  const token = process.env.BOT_TOKEN;
  await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text: reply,
    }),
  });

  return res.status(200).json({ ok: true });
}
