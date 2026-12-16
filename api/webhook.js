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
  const chatType = message?.chat?.type;
  const text = message?.text?.trim();

  if (!chatId || !text || !text.startsWith('/')) {
    return res.status(200).json({ ok: true });
  }

  const parts = text.split(/\s+/);
  const command = parts[0].split('@')[0].toLowerCase();
  const arg = parts.slice(1).join(' ').trim();
  const isTeamGroup = String(chatId) === '-1005990459088';

  let reply = '';

  switch (command) {
    case '/start':
      reply =
        'Assalamu Alaikum! Welcome to AdDeen BOT.\n\n' +
        'Available commands:\n' +
        '/q <number> - Open question by number (e.g. /q 34)\n' +
        '/search <topic> - Search Q&A\n' +
        '/latest - Latest published answers\n' +
        '/ask - Submit a new question\n' +
        '/site - Visit AdDeen Website\n' +
        '/help - Show help menu';
      break;

    case '/help':
      reply =
        'Commands:\n' +
        '• /q 34 — Direct link to Question #34\n' +
        '• /search <keyword> — Search Islamic Q&A\n' +
        '• /latest — Latest 5 answers\n' +
        '• /ask — Ask a question\n' +
        '• /ans — All Q&A archive\n' +
        '• /site — https://addeenweb.com' +
        (isTeamGroup ? '\n\nTeam Commands:\n• /pending — Unanswered questions queue' : '');
      break;

    case '/site':
      reply = 'Visit AdDeen Website:\nhttps://addeenweb.com';
      break;

    case '/ans':
      reply = 'Browse Islamic Questions & Answers:\nhttps://addeenweb.com/answer';
      break;

    case '/ask':
      reply = 'Submit your question here:\nhttps://addeenweb.com/ask'; // update slug if different
      break;

    case '/q':
      if (!arg || !/^\d+$/.test(arg)) {
        reply = 'Please provide a question number. Example: /q 34';
      } else {
        reply = `Question #${arg}:\nhttps://addeenweb.com/answer/${arg}/`;
      }
      break;

    case '/latest': {
      const wpRes = await fetch('https://addeenweb.com/wp-json/wp/v2/answer?per_page=5&_fields=title,link,slug');
      const posts = wpRes.ok ? await wpRes.json() : [];
      if (!posts.length) {
        reply = 'No recent answers found.';
      } else {
        reply =
          'Latest Answers:\n\n' +
          posts
            .map((p) => `• #${p.slug}: ${p.title.rendered.replace(/<[^>]*>/g, '')}\n${p.link}`)
            .join('\n\n');
      }
      break;
    }

    case '/search': {
      if (!arg) {
        reply = 'Write a topic after /search. Example: /search সালাত';
        break;
      }
      const wpRes = await fetch(
        `https://addeenweb.com/wp-json/wp/v2/answer?search=${encodeURIComponent(arg)}&per_page=3&_fields=title,link,slug`
      );
      const posts = wpRes.ok ? await wpRes.json() : [];
      if (!posts.length) {
        reply = `No answers found for "${arg}".`;
      } else {
        reply =
          `Top results for "${arg}":\n\n` +
          posts
            .map((p) => `• #${p.slug}: ${p.title.rendered.replace(/<[^>]*>/g, '')}\n${p.link}`)
            .join('\n\n');
      }
      break;
    }

    case '/pending':
      if (!isTeamGroup) {
        return res.status(200).json({ ok: true });
      }
      reply =
        'Pending Questions Queue:\nhttps://addeenweb.com/wp-admin/edit.php?post_type=user_question&question_status=not-answered';
      break;

    default:
      if (chatType !== 'private') {
        return res.status(200).json({ ok: true });
      }
      reply = 'Unknown command. Tap /help to see available options.';
  }

  const token = process.env.BOT_TOKEN;
  await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text: reply,
      disable_web_page_preview: true,
    }),
  });

  return res.status(200).json({ ok: true });
}
