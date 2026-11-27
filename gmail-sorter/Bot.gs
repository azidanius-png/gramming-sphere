// 📮 Почтовый Сортировщик — файл Bot.gs: поиск писем через Telegram-бота
// Нужны также файлы Code, Telegram и Panel.
//
// Как включить: запустите один раз функцию enableBotSearch.
// Потом просто пишите боту, кого или что найти: «Ozon», «Анна Петрова», «налоговая», «boss@company.ru».
// Бот проверяет сообщения раз в минуту и отвечает ТОЛЬКО вам (чужим людям он не ответит).

// Включить поиск через бота.
function enableBotSearch() {
  const props = PropertiesService.getUserProperties();
  const chatId = props.getProperty('tgChat');
  if (!CONFIG.TELEGRAM_BOT_TOKEN || !chatId) {
    throw new Error('Сначала подключите Telegram: функция connectTelegram в файле Telegram.gs');
  }
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'pollTelegram')
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('pollTelegram').timeBased().everyMinutes(1).create();

  // старые сообщения пропускаем, отвечаем только на новые
  const ups = tgApi_('getUpdates', { offset: -1 });
  props.setProperty('tgLastUpdate', String(ups.length ? ups[ups.length - 1].update_id : 0));

  try {
    tgApi_('setMyCommands', { commands: [
      { command: 'important', description: '🐥 Последние важные письма' },
      { command: 'help', description: '🔎 Как искать письма' },
    ] });
  } catch (e) {}
  tgApi_('sendMessage', { chat_id: chatId, parse_mode: 'HTML', text: botHelpText_(true) });
  Logger.log('Поиск через бота включён! Напишите боту, что найти.');
}

// Выключить поиск через бота (уведомления о важных письмах продолжат работать).
function disableBotSearch() {
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'pollTelegram')
    .forEach(t => ScriptApp.deleteTrigger(t));
  Logger.log('Поиск через бота выключен.');
}

// Запускается автоматически раз в минуту: читает новые сообщения боту и отвечает.
function pollTelegram() {
  const props = PropertiesService.getUserProperties();
  const chatId = props.getProperty('tgChat');
  if (!CONFIG.TELEGRAM_BOT_TOKEN || !chatId) return;
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(500)) return;
  try {
    let last = Number(props.getProperty('tgLastUpdate') || 0);
    // offset -50 — последние 50 сообщений. Так одного бота могут слушать обе почты.
    const fresh = tgApi_('getUpdates', { offset: -50 }).filter(u => u.update_id > last);
    if (!fresh.length) return;
    fresh.forEach(u => { last = Math.max(last, u.update_id); });
    props.setProperty('tgLastUpdate', String(last)); // сначала запоминаем, чтобы не ответить дважды

    fresh.forEach(u => {
      const msg = u.message;
      if (!msg || !msg.text || String(msg.chat.id) !== chatId) return; // отвечаем только хозяину
      try {
        handleBotText_(msg.text.trim(), chatId);
      } catch (e) {
        tgApi_('sendMessage', { chat_id: chatId, text: '😵 Не получилось поискать: ' + e.message });
      }
    });
  } finally {
    lock.releaseLock();
  }
}

function handleBotText_(text, chatId) {
  const email = Session.getEffectiveUser().getEmail();
  if (/^\/(start|help)\b/i.test(text)) {
    tgApi_('sendMessage', { chat_id: chatId, parse_mode: 'HTML', text: botHelpText_(false) });
    return;
  }
  if (/^\/important\b/i.test(text)) {
    const threads = GmailApp.getUserLabelByName(CATEGORIES.important.label).getThreads(0, 5);
    sendResults_(chatId, '🐥 <b>Последние важные письма</b>', threads,
      '#label/' + encodeURIComponent(CATEGORIES.important.label).replace(/%20/g, '+'), email);
    return;
  }

  const found = searchMail_(text);
  if (!found) return;
  if (!found.threads.length) {
    tgApi_('sendMessage', {
      chat_id: chatId, parse_mode: 'HTML',
      text: '🤷 В почте <b>' + escHtml_(email) + '</b> ничего не нашёл по «' + escHtml_(found.text) + '».\n\n' +
        'Попробуй короче: одно слово из названия компании, имя или адрес почты.',
    });
    return;
  }
  sendResults_(chatId, '🔎 <b>«' + escHtml_(found.text) + '»</b>', found.threads,
    '#search/' + encodeURIComponent('in:anywhere ' + found.query), email);
}

// Ищет письма. Сначала по отправителю, потом по всему тексту; везде, включая архив, спам и корзину.
function searchMail_(raw) {
  let text = raw.replace(/^\/\S+\s*/, '')
    .replace(/^(найди|найти|поищи|ищи|где|покажи)\s+/i, '')
    .replace(/^(мне\s+)?(письм[оаи]|сообщени[еяй])\s+/i, '')
    .replace(/^от\s+/i, '')
    .replace(/[?!.]+$/, '')
    .trim();
  if (!text) return null;

  // знатоки могут писать прямо поисковые команды Gmail: from:ozon subject:заказ
  if (/\b[a-z]+:\S/i.test(text)) {
    return { text: text, query: text, threads: GmailApp.search('in:anywhere ' + text, 0, 5) };
  }

  const words = text.replace(/["()]/g, ' ').split(/\s+/).filter(Boolean);
  const plain = words.join(' ');
  const stem = words.map(stemRu_).join(' ');
  const tries = ['from:(' + plain + ')', plain];
  if (stem !== plain) tries.push('from:(' + stem + ')', stem);
  if (words.length > 1) tries.push('{' + words.concat(stem.split(' ')).join(' ') + '}'); // хотя бы одно из слов

  for (const q of tries) {
    const threads = GmailApp.search('in:anywhere ' + q, 0, 5);
    if (threads.length) return { text: text, query: q, threads: threads };
  }
  return { text: text, query: plain, threads: [] };
}

// «сбербанка» → «сбербанк», «Анны» → «Анн»: убираем окончание, чтобы найти другие формы слова
function stemRu_(w) {
  if (!/[а-яё]/i.test(w) || w.length < 5) return w;
  return w.replace(/(ами|ями|ого|его|ому|ему|ой|ей|ом|ем|ам|ям|ах|ях|ов|ев|а|я|у|ю|е|ы|и|о)$/i, '');
}

function sendResults_(chatId, title, threads, gmailHash, email) {
  const heroes = {};
  CATEGORY_KEYS.forEach(k => { heroes[CATEGORIES[k].label] = CATEGORIES[k].hero; });
  const tz = Session.getScriptTimeZone();
  const lines = [title + ' — ' + escHtml_(email), ''];
  const buttons = [];
  threads.forEach((t, i) => {
    const msgs = t.getMessages();
    const first = msgs[0];
    const fromRaw = first.getFrom();
    const fromName = fromRaw.replace(/<.*>/, '').replace(/"/g, '').trim() || extractEmail_(fromRaw);
    const hero = t.getLabels().map(l => heroes[l.getName()]).filter(Boolean)[0] || '✉️';
    const where = t.isInTrash() ? '🗑 в корзине' : t.isInSpam() ? '⚠️ в спаме' : t.isInInbox() ? '📥 во Входящих' : '🗄 в архиве';
    const subject = t.getFirstMessageSubject() || '(без темы)';
    lines.push((i + 1) + '. ' + hero + ' <b>' + escHtml_(fromName) + '</b>');
    lines.push('    ' + escHtml_(subject.slice(0, 90)));
    lines.push('    📅 ' + Utilities.formatDate(t.getLastMessageDate(), tz, 'dd.MM.yyyy') + ' · ' + where +
      (msgs.length > 1 ? ' · писем в переписке: ' + msgs.length : ''));
    lines.push('');
    buttons.push([{
      text: (i + 1) + '. ' + subject.slice(0, 40),
      url: 'https://mail.google.com/mail/?authuser=' + encodeURIComponent(email) + '#all/' + t.getId(),
    }]);
  });
  buttons.push([{
    text: '🔍 Все результаты в Gmail',
    url: 'https://mail.google.com/mail/?authuser=' + encodeURIComponent(email) + gmailHash,
  }]);
  tgApi_('sendMessage', {
    chat_id: chatId, parse_mode: 'HTML', disable_web_page_preview: true,
    text: lines.join('\n'), reply_markup: { inline_keyboard: buttons },
  });
}

function botHelpText_(first) {
  return (first ? '🔎 <b>Поиск включён!</b>\n\n' : '🔎 <b>Как искать письма</b>\n\n') +
    'Просто напиши мне, кого или что найти:\n' +
    '• <code>Ozon</code>\n• <code>Анна Петрова</code>\n• <code>налоговая</code>\n• <code>boss@company.ru</code>\n\n' +
    'Ищу везде: во Входящих, архиве, спаме и даже в корзине. Отвечаю в течение минуты.\n\n' +
    '🐥 /important — последние важные письма';
}
