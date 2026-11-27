// 📮 Почтовый Сортировщик — файл Telegram.gs (часть программы: нужны все 3 файла — Code, Telegram, Panel)

// ======================= 🐥 TELEGRAM ======================

// Подключить Telegram: сначала напишите своему боту /start, потом запустите эту функцию.
function connectTelegram() {
  if (!CONFIG.TELEGRAM_BOT_TOKEN) {
    throw new Error('Сначала вставьте токен бота в TELEGRAM_BOT_TOKEN (в начале файла) и сохраните 💾');
  }
  const updates = tgApi_('getUpdates', { limit: 100 });
  const last = updates.filter(u => u.message && u.message.chat).pop();
  if (!last) throw new Error('Бот пока не видит ваших сообщений. Откройте бота в Telegram, нажмите «Старт» (или напишите /start) и запустите connectTelegram ещё раз.');
  const props = PropertiesService.getUserProperties();
  props.setProperty('tgChat', String(last.message.chat.id));
  props.setProperty('tgSince', String(Date.now()));
  const email = Session.getEffectiveUser().getEmail();
  tgApi_('sendMessage', {
    chat_id: last.message.chat.id,
    parse_mode: 'HTML',
    text: '🐥 <b>Кря! Я на связи.</b>\n\nТеперь я буду сразу сообщать о важных письмах из <b>' + escHtml_(email) +
      '</b>.\nРекламу и рассылки беспокоить не буду — ими займутся 🤑 и 🥱.' +
      (CONFIG.QUIET_HOURS.length === 2 ? '\n\n🌙 С ' + CONFIG.QUIET_HOURS[0] + ':00 до ' + CONFIG.QUIET_HOURS[1] + ':00 молчу, ночные письма пришлю утром.' : ''),
    reply_markup: panelButton_(),
  });
  Logger.log('Telegram подключён! Проверьте сообщение от бота.');
}

// 🩺 ПРОВЕРКА: почему бот молчит? Запустите эту функцию — отчёт придёт в Telegram и в «Журнал выполнения».
function checkTelegram() {
  const props = PropertiesService.getUserProperties();
  const tz = Session.getScriptTimeZone();
  const fmt = d => Utilities.formatDate(d, tz, 'dd.MM HH:mm');
  const L = [];
  L.push('📮 Почта: ' + Session.getEffectiveUser().getEmail());
  L.push('🕐 Часовой пояс проекта: ' + tz + ', сейчас там ' + fmt(new Date()));
  if (isQuietNow_()) L.push('🌙 Сейчас ТИХИЕ ЧАСЫ (' + CONFIG.QUIET_HOURS.join(':00–') + ':00) — уведомления ждут утра');
  L.push((CONFIG.TELEGRAM_BOT_TOKEN ? '✅' : '❌') + ' Токен бота ' + (CONFIG.TELEGRAM_BOT_TOKEN ? 'вставлен' : 'НЕ вставлен'));
  L.push((props.getProperty('tgChat') ? '✅ Telegram подключён' : '❌ Telegram не подключён — запустите connectTelegram'));
  const trig = ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'sortInbox').length;
  L.push(trig ? '✅ Автосортировка включена' : '❌ Автосортировка ВЫКЛЮЧЕНА — запустите setup в файле Code');
  const lastRun = Number(props.getProperty('lastRun') || 0);
  L.push(lastRun ? '🔁 Последняя сортировка: ' + fmt(new Date(lastRun)) : '🔁 Сортировка ещё ни разу не запускалась');
  const since = Number(props.getProperty('tgSince') || 0);
  if (since) L.push('🔔 Уведомляю о письмах, пришедших после ' + fmt(new Date(since)));

  // Что из важного пришло за 2 дня и почему о нём (не) сообщили
  const label = CATEGORIES.important.label;
  let sentIds = [];
  try { sentIds = JSON.parse(props.getProperty('tgSent') || '[]'); } catch (e) {}
  const recent = GmailApp.search('in:inbox newer_than:2d', 0, 100)
    .filter(t => t.getLabels().some(l => l.getName() === label));
  L.push('');
  L.push('🐥 Важных писем за 2 дня: ' + recent.length);
  recent.slice(0, 8).forEach(t => {
    const msgs = t.getMessages(); const m = msgs[msgs.length - 1];
    let why;
    if (sentIds.indexOf(m.getId()) !== -1) why = 'уже отправлено в Telegram';
    else if (m.getDate().getTime() < since) why = 'пришло до подключения бота';
    else if (!m.isUnread()) why = 'вы его уже прочитали';
    else why = 'ждёт отправки';
    L.push('• ' + (t.getFirstMessageSubject() || '(без темы)').slice(0, 50) + ' — ' + why);
  });
  const unsorted = GmailApp.search(CONFIG.QUERY, 0, 50).length;
  if (unsorted) L.push('\n⏳ Ещё не разложено писем: ' + unsorted + (unsorted >= 50 ? '+' : ''));

  const text = L.join('\n');
  Logger.log(text);
  const chatId = props.getProperty('tgChat');
  if (CONFIG.TELEGRAM_BOT_TOKEN && chatId) {
    tgApi_('sendMessage', { chat_id: chatId, text: '🩺 Проверка связи\n\n' + text });
  }
}

// Отключить уведомления в Telegram для этой почты.
function disconnectTelegram() {
  PropertiesService.getUserProperties().deleteProperty('tgChat');
  Logger.log('Уведомления в Telegram выключены.');
}

// Шлёт в Telegram новые непрочитанные письма от выбранных персонажей. Вызывается после каждой сортировки.
function notifyTelegram_() {
  const props = PropertiesService.getUserProperties();
  const chatId = props.getProperty('tgChat');
  if (!CONFIG.TELEGRAM_BOT_TOKEN || !chatId || isQuietNow_()) return 0;

  const since = Number(props.getProperty('tgSince') || Date.now());
  let sentIds = [];
  try { sentIds = JSON.parse(props.getProperty('tgSent') || '[]'); } catch (e) {}
  const watch = {};
  CONFIG.TELEGRAM_NOTIFY.forEach(k => { if (CATEGORIES[k]) watch[CATEGORIES[k].label] = k; });
  const email = Session.getEffectiveUser().getEmail();

  let count = 0;
  const threads = GmailApp.search('in:inbox is:unread newer_than:2d', 0, 50);
  for (const t of threads) {
    if (count >= 10) break;
    const key = t.getLabels().map(l => watch[l.getName()]).filter(Boolean)[0];
    if (!key) continue;
    const msgs = t.getMessages();
    const m = msgs[msgs.length - 1];
    if (!m.isUnread() || m.getDate().getTime() < since || sentIds.indexOf(m.getId()) !== -1) continue;

    const c = CATEGORIES[key];
    const fromRaw = m.getFrom();
    const fromName = fromRaw.replace(/<.*>/, '').replace(/"/g, '').trim() || extractEmail_(fromRaw);
    const snippet = (m.getPlainBody() || '').replace(/\s+/g, ' ').trim().slice(0, 220);
    tgApi_('sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
      text: c.hero + ' <b>' + (key === 'important' ? 'Кря! Важное письмо' : c.name + ': новое письмо') + '</b>\n\n' +
        '👤 <b>' + escHtml_(fromName) + '</b>\n' +
        '✉️ ' + escHtml_(t.getFirstMessageSubject() || '(без темы)') + '\n' +
        (snippet ? '\n<i>' + escHtml_(snippet) + (snippet.length >= 220 ? '…' : '') + '</i>\n' : '') +
        '\n📮 ' + escHtml_(email),
      reply_markup: { inline_keyboard: [[{
        text: '📬 Открыть письмо',
        url: 'https://mail.google.com/mail/?authuser=' + encodeURIComponent(email) + '#all/' + t.getId(),
      }]] },
    });
    sentIds.push(m.getId());
    count++;
  }
  props.setProperty('tgSent', JSON.stringify(sentIds.slice(-150)));
  return count;
}

function tgApi_(method, payload) {
  const res = UrlFetchApp.fetch('https://api.telegram.org/bot' + CONFIG.TELEGRAM_BOT_TOKEN + '/' + method, {
    method: 'post', contentType: 'application/json', payload: JSON.stringify(payload), muteHttpExceptions: true,
  });
  const json = JSON.parse(res.getContentText());
  if (!json.ok) throw new Error('Telegram ответил: ' + json.description);
  return json.result;
}

function panelButton_() {
  let url = null;
  try { url = ScriptApp.getService().getUrl(); } catch (e) {}
  return url ? { inline_keyboard: [[{ text: '📮 Открыть панель', url: url }]] } : undefined;
}

function isQuietNow_() {
  if (CONFIG.QUIET_HOURS.length !== 2) return false;
  const h = Number(Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'H'));
  const from = CONFIG.QUIET_HOURS[0], to = CONFIG.QUIET_HOURS[1];
  return from > to ? (h >= from || h < to) : (h >= from && h < to);
}

function escHtml_(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// ======================= 🧹 ГЕНЕРАЛЬНАЯ УБОРКА =============

// Находит отправителей, которые присылают больше всего рекламы и рассылок.
function findSpammers() {
  const start = Date.now();
  const labels = ensureLabels_();
  const rules = getRules_();
  const stats = {};
  for (const key of ['junk', 'promo', 'news']) {
    for (let offset = 0; offset < 1500 && Date.now() - start < 150000; offset += 100) {
      const threads = labels[key].getThreads(offset, 100);
      if (!threads.length) break;
      GmailApp.getMessagesForThreads(threads).forEach(msgs => {
        const m = msgs[msgs.length - 1];
        const fromRaw = m.getFrom();
        const email = extractEmail_(fromRaw);
        if (!email) return;
        const s = stats[email] || (stats[email] = {
          email: email, name: fromRaw.replace(/<.*>/, '').replace(/"/g, '').trim() || email,
          count: 0, unread: 0, sampleId: m.getId(), sampleDate: 0,
        });
        s.count++;
        if (msgs.some(x => x.isUnread())) s.unread++;
        if (m.getDate().getTime() > s.sampleDate) { s.sampleDate = m.getDate().getTime(); s.sampleId = m.getId(); }
      });
    }
  }
  const top = Object.keys(stats).map(k => stats[k])
    .filter(s => s.count >= 3 && rules[s.email] !== 'important' && rules[s.email] !== 'useful')
    .sort((a, b) => b.count - a.count)
    .slice(0, 20);
  top.forEach(s => {
    s.unsub = { oneClick: null, http: null, mailto: null };
    try {
      const m = GmailApp.getMessageById(s.sampleId);
      const header = safeHeader_(m, 'List-Unsubscribe');
      const post = safeHeader_(m, 'List-Unsubscribe-Post');
      (header.match(/<[^>]+>/g) || []).map(x => x.slice(1, -1).trim()).forEach(u => {
        if (/^https:/i.test(u)) { s.unsub.http = s.unsub.http || u; if (/one-click/i.test(post)) s.unsub.oneClick = s.unsub.oneClick || u; }
        else if (/^mailto:/i.test(u)) s.unsub.mailto = s.unsub.mailto || u;
      });
    } catch (e) {}
    s.done = rules[s.email] === 'junk';
    delete s.sampleId; delete s.sampleDate;
  });
  try { CacheService.getUserCache().put('spammers', JSON.stringify(top), 21600); } catch (e) {}
  return top;
}

// «Отписаться и убрать»: отписывается (если сервис это позволяет одним нажатием),
// запоминает отправителя как «🤡 Можно удалить» и убирает его письма из «Входящих» в архив.
// НИЧЕГО НЕ УДАЛЯЕТ.
function unsubscribeSender(email) {
  email = String(email).toLowerCase();
  let list = [];
  try { list = JSON.parse(CacheService.getUserCache().get('spammers') || '[]'); } catch (e) {}
  const s = list.filter(x => x.email === email)[0];
  let unsubscribed = false;
  if (s && s.unsub && s.unsub.oneClick) {
    try {
      const r = UrlFetchApp.fetch(s.unsub.oneClick, {
        method: 'post', payload: 'List-Unsubscribe=One-Click',
        contentType: 'application/x-www-form-urlencoded', muteHttpExceptions: true, followRedirects: true,
      });
      unsubscribed = r.getResponseCode() < 400;
    } catch (e) {}
  }
  // будущие письма — сразу к Клоуну
  const rules = getRules_();
  rules[email] = 'junk';
  PropertiesService.getUserProperties().setProperty('rules', JSON.stringify(rules));
  // уже пришедшие — к Клоуну и из «Входящих» в архив
  const labels = ensureLabels_();
  let moved = 0;
  const start = Date.now();
  let threads;
  while ((threads = GmailApp.search('in:inbox from:' + email, 0, 100)).length && Date.now() - start < 120000) {
    CATEGORY_KEYS.forEach(k => { if (k !== 'junk') labels[k].removeFromThreads(threads); });
    labels.junk.addToThreads(threads);
    GmailApp.moveThreadsToArchive(threads);
    moved += threads.length;
  }
  if (s) {
    s.done = true;
    try { CacheService.getUserCache().put('spammers', JSON.stringify(list), 21600); } catch (e) {}
  }
  return { unsubscribed: unsubscribed, moved: moved };
}

// Последний найденный список спамеров (без нового поиска).
function getCachedSpammers() {
  try { return JSON.parse(CacheService.getUserCache().get('spammers') || 'null'); } catch (e) { return null; }
}
