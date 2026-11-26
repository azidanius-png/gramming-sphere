/**
 * 📮 Почтовый Сортировщик для Gmail
 * ------------------------------------------------------------
 * ГЛАВНОЕ ПРАВИЛО: скрипт НИКОГДА не удаляет письма.
 * Он только ставит ярлыки-«персонажи» и (по вашему желанию)
 * убирает неважное из «Входящих» в архив — откуда всё можно вернуть.
 *
 * Как установить — см. README.md (раздел «Установка»).
 * Первый запуск: выберите функцию setup и нажмите «Выполнить».
 */

// ======================= НАСТРОЙКИ =========================
const CONFIG = {
  // Отправители, которые ВСЕГДА важные. Адрес или домен целиком (с @).
  // Пример: ['mama@mail.ru', '@mycompany.ru', 'boss@gmail.com']
  VIP_SENDERS: [],

  // Отправители, которых ВСЕГДА можно считать хламом.
  JUNK_SENDERS: [],

  // Через сколько дней непрочитанная реклама становится «Можно удалить»
  JUNK_PROMO_AFTER_DAYS: 14,
  // Через сколько дней непрочитанная рассылка становится «Можно удалить»
  JUNK_NEWSLETTER_AFTER_DAYS: 45,

  // Убирать ли из «Входящих» в архив (НЕ удалять!) — по умолчанию выключено.
  ARCHIVE_JUNK: false,
  ARCHIVE_PROMO: false,

  // ---- 🐥 Утя в Telegram ----
  // 1) В Telegram откройте @BotFather → /newbot → придумайте имя → он пришлёт токен.
  // 2) Вставьте токен между кавычками ниже (для второй почты — тот же самый токен).
  // 3) Напишите своему боту /start и запустите функцию connectTelegram.
  TELEGRAM_BOT_TOKEN: '',
  // О каких персонажах сообщать: 'important' (Утя), можно добавить 'useful' (Ботан)
  TELEGRAM_NOTIFY: ['important'],
  // Ночью не беспокоить: с 23:00 до 8:00 (письма придут утром). [] — сообщать всегда.
  QUIET_HOURS: [23, 8],

  // Как часто проверять новую почту (минуты: 1, 5, 10, 15 или 30)
  TRIGGER_EVERY_MINUTES: 10,

  // Технические параметры
  BATCH_SIZE: 100,
  MAX_RUNTIME_MS: 4.5 * 60 * 1000, // лимит Google — 6 минут на запуск
  QUERY: 'in:inbox has:nouserlabels', // сортируем только ещё не разложенное
};

// ======================= ПЕРСОНАЖИ =========================
// Порядок = порядок важности. Цифра в начале — чтобы Gmail показывал ярлыки по порядку.
const CATEGORIES = {
  important: {
    label: '1 🐥 Важное', legacy: ['1 👑 Важное'],
    hero: '🐥', anim: '1f425', name: 'Утя',
    phrase: 'Кря! Тут важное! Банки, документы и люди, с которыми ты переписываешься.',
    color: { backgroundColor: '#fb4c2f', textColor: '#ffffff' },
  },
  useful: {
    label: '2 🤓 Полезное', legacy: ['2 🦉 Полезное'],
    hero: '🤓', anim: '1f913', name: 'Ботан',
    phrase: 'Заказы, чеки, билеты, доставки. У меня всё по полочкам.',
    color: { backgroundColor: '#16a766', textColor: '#ffffff' },
  },
  news: {
    label: '3 🥱 Рассылки', legacy: ['3 🐿️ Рассылки', '3 🐿 Рассылки'],
    hero: '🥱', anim: '1f971', name: 'Соня',
    phrase: 'Новости, соцсети, уведомления… Почитаешь, когда будет время.',
    color: { backgroundColor: '#4a86e8', textColor: '#ffffff' },
  },
  promo: {
    label: '4 🤑 Реклама', legacy: ['4 🦊 Реклама'],
    hero: '🤑', anim: '1f911', name: 'Жадина',
    phrase: 'Скидки! Акции! Купи-купи! Ничего срочного.',
    color: { backgroundColor: '#ffad47', textColor: '#000000' },
  },
  junk: {
    label: '5 🤡 Можно удалить', legacy: ['5 🧟 Можно удалить'],
    hero: '🤡', anim: '1f921', name: 'Клоун',
    phrase: 'Тут один цирк, ты это даже не открывал. Можно смело удалять.',
    color: { backgroundColor: '#cccccc', textColor: '#000000' },
  },
};
const CATEGORY_KEYS = Object.keys(CATEGORIES);

// ======================= СЛОВАРИ ===========================
// Всегда важно, даже если пришло рассылкой (безопасность, долги, госорганы)
const STRONG_WORDS = [
  'пароль', 'код подтверждения', 'код для входа', 'вход в аккаунт', 'новый вход', 'подозрительн',
  'заблокир', 'безопасност', 'задолженн', 'просроч', 'штраф', 'налог', 'фнс', 'госуслуг',
  'судебн', 'исковое', 'повестк', 'пенсион', 'нотариус',
  'password', 'security alert', 'verification code', 'sign-in', 'new login', 'suspicious',
  'overdue', 'account locked', 'unusual activity',
];
// Важно, если письмо не похоже на массовую рассылку
const IMPORTANT_WORDS = [
  'счет', 'счёт', 'оплат', 'договор', 'контракт', 'акт ', 'документ', 'банк', 'кредит', 'перевод',
  'срочно', 'важно', 'собеседован', 'вакансия', 'резюме', 'встреча', 'приглаш', 'зарплат',
  'invoice', 'payment', 'contract', 'urgent', 'interview', 'meeting', 'agreement',
];
const USEFUL_WORDS = [
  'заказ', 'доставк', 'посылк', 'трек', 'отправлен', 'чек', 'квитанц', 'билет', 'бронир',
  'рейс', 'посадочн', 'запись', 'подтвержд', 'выписк', 'гарант', 'возврат',
  'order', 'shipped', 'delivery', 'tracking', 'receipt', 'ticket', 'booking', 'reservation',
  'flight', 'boarding', 'statement', 'refund', 'confirmation',
];
const PROMO_WORDS = [
  'скидк', 'распродаж', 'акция', 'акции', 'акцию', 'промокод', 'купон', 'кэшбэк', 'кешбэк', 'выгод', 'подарок',
  'только сегодня', 'бесплатн', 'спецпредложен', 'black friday', 'чёрная пятница', 'черная пятница',
  'sale', 'discount', 'promo', 'coupon', '% off', ' deal', 'free shipping',
];
const BULK_SENDER_RE = /(no-?reply|noreply|do-?not-?reply|mailer|newsletter|news@|info@|marketing|promo|digest|notification|notify)/i;

// ======================= УСТАНОВКА =========================

/** Запустите ОДИН раз: создаёт ярлыки, раскрашивает их, ставит автозапуск и сортирует почту. */
function setup() {
  ensureLabels_();
  colorLabels_();
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'sortInbox')
    .forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('sortInbox').timeBased().everyMinutes(CONFIG.TRIGGER_EVERY_MINUTES).create();
  const n = sortInbox();
  Logger.log('Готово! Разложено писем (цепочек): ' + n +
    '. Остальное досортируется автоматически каждые ' + CONFIG.TRIGGER_EVERY_MINUTES + ' мин.');
}

/** Выключить автосортировку (ярлыки и письма остаются). */
function stopAutoSort() {
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'sortInbox')
    .forEach(t => ScriptApp.deleteTrigger(t));
  Logger.log('Автосортировка выключена.');
}

/** Снять ярлыки сортировщика со всех писем (сами письма не трогаются), чтобы разложить заново. */
function resetSorting() {
  const start = Date.now();
  CATEGORY_KEYS.forEach(key => {
    const label = GmailApp.getUserLabelByName(CATEGORIES[key].label);
    if (!label) return;
    let threads;
    while ((threads = label.getThreads(0, 100)).length && Date.now() - start < CONFIG.MAX_RUNTIME_MS) {
      label.removeFromThreads(threads);
    }
  });
  Logger.log('Ярлыки сняты. Запустите sortInbox, чтобы разложить почту заново.');
}

// ======================= СОРТИРОВКА ========================

/** Основная функция: раскладывает неразобранные письма из «Входящих». Возвращает число цепочек. */
function sortInbox() {
  const lock = LockService.getUserLock();
  if (!lock.tryLock(1000)) return 0; // уже идёт другой запуск
  try {
    const start = Date.now();
    const labels = ensureLabels_();
    const ctx = buildContext_();
    const log = [];
    let total = 0;

    while (Date.now() - start < CONFIG.MAX_RUNTIME_MS) {
      const threads = GmailApp.search(CONFIG.QUERY, 0, CONFIG.BATCH_SIZE);
      if (!threads.length) break;
      ctx.cats = gmailCategorySets_();

      const groups = {};
      CATEGORY_KEYS.forEach(k => (groups[k] = []));
      threads.forEach(thread => {
        try {
          const info = describeThread_(thread, ctx);
          const decision = classify_(info, ctx);
          groups[decision.key].push(thread);
          log.push({ k: decision.key, s: info.subject.slice(0, 70), f: info.from, r: decision.reason });
        } catch (e) {
          groups.useful.push(thread); // при любой ошибке — в «Полезное», а не в хлам
        }
      });

      let labeled = 0;
      CATEGORY_KEYS.forEach(k => {
        if (!groups[k].length) return;
        labels[k].addToThreads(groups[k]);
        labeled += groups[k].length;
        if ((k === 'junk' && CONFIG.ARCHIVE_JUNK) || (k === 'promo' && CONFIG.ARCHIVE_PROMO)) {
          GmailApp.moveThreadsToArchive(groups[k]);
        }
      });
      total += labeled;
      if (!labeled) break;
    }

    saveLog_(log);
    try { notifyTelegram_(); } catch (e) { Logger.log('Telegram: ' + e); }
    const props = PropertiesService.getUserProperties();
    props.setProperty('lastRun', String(Date.now()));
    props.setProperty('lastRunCount', String(total));
    return total;
  } finally {
    lock.releaseLock();
  }
}

function buildContext_() {
  const me = new Set([Session.getEffectiveUser().getEmail().toLowerCase()]);
  try { GmailApp.getAliases().forEach(a => me.add(a.toLowerCase())); } catch (e) {}
  return {
    me: me,
    known: getKnownCorrespondents_(me),
    rules: getRules_(),
    now: Date.now(),
  };
}

/** Какие письма Gmail сам отнёс к «Промоакциям», «Соцсетям», «Оповещениям», «Форумам». */
function gmailCategorySets_() {
  const out = {};
  ['promotions', 'social', 'updates', 'forums'].forEach(c => {
    out[c] = new Set();
    try {
      GmailApp.search(CONFIG.QUERY + ' category:' + c, 0, 500).forEach(t => out[c].add(t.getId()));
    } catch (e) {}
  });
  return out;
}

function describeThread_(thread, ctx) {
  const msgs = thread.getMessages();
  const first = msgs[0];
  const fromRaw = first.getFrom();
  const listUnsub = safeHeader_(first, 'List-Unsubscribe');
  const precedence = safeHeader_(first, 'Precedence');
  const from = extractEmail_(fromRaw);
  const id = thread.getId();
  return {
    id: id,
    from: from,
    fromName: fromRaw.replace(/<.*>/, '').replace(/"/g, '').trim() || from,
    subject: thread.getFirstMessageSubject() || '(без темы)',
    bulk: !!listUnsub || /bulk|list|junk/i.test(precedence) || BULK_SENDER_RE.test(from),
    iWrote: msgs.some(m => ctx.me.has(extractEmail_(m.getFrom()))),
    starred: thread.hasStarredMessages(),
    gmailImportant: thread.isImportant(),
    unread: thread.isUnread(),
    ageDays: (ctx.now - thread.getLastMessageDate().getTime()) / 86400000,
    promoCat: ctx.cats ? ctx.cats.promotions.has(id) : false,
    socialCat: ctx.cats ? ctx.cats.social.has(id) : false,
    updatesCat: ctx.cats ? (ctx.cats.updates.has(id) || ctx.cats.forums.has(id)) : false,
  };
}

/** Мозг сортировщика. Возвращает { key, reason }. */
function classify_(i, ctx) {
  const text = (i.subject + ' ' + i.fromName).toLowerCase();
  const has = words => words.some(w => text.indexOf(w) !== -1);

  // 1. Ваши собственные правила (из панели или настроек) — главнее всего
  const ruled = ctx.rules[i.from] || ctx.rules['@' + i.from.split('@')[1]];
  if (ruled && CATEGORIES[ruled]) return { key: ruled, reason: 'Ваше правило для отправителя' };
  if (matchSender_(i.from, CONFIG.VIP_SENDERS)) return { key: 'important', reason: 'VIP-отправитель' };
  if (matchSender_(i.from, CONFIG.JUNK_SENDERS)) return { key: 'junk', reason: 'Отправитель в чёрном списке' };

  // 2. Безопасность, долги, госорганы — всегда важно
  if (has(STRONG_WORDS)) return { key: 'important', reason: 'Безопасность / долги / госорганы' };

  // 3. Живая переписка
  if (i.iWrote) return { key: 'important', reason: 'Вы отвечали в этой переписке' };
  if (i.starred) return { key: 'important', reason: 'Помечено звёздочкой' };
  if (!i.bulk && ctx.known.has(i.from)) return { key: 'important', reason: 'Вы раньше писали этому человеку' };
  if (!i.bulk && !i.promoCat && has(IMPORTANT_WORDS)) return { key: 'important', reason: 'Деловое письмо (счёт, договор, встреча…)' };
  if (!i.bulk && !i.promoCat && !i.socialCat && i.gmailImportant) return { key: 'important', reason: 'Gmail пометил как важное' };

  // 4. Полезные уведомления
  if (has(USEFUL_WORDS) && !has(PROMO_WORDS)) return { key: 'useful', reason: 'Заказ / чек / билет / доставка' };

  // 5. Реклама
  if (i.promoCat || (i.bulk && has(PROMO_WORDS))) {
    if (i.unread && i.ageDays > CONFIG.JUNK_PROMO_AFTER_DAYS) {
      return { key: 'junk', reason: 'Реклама, не открыта ' + Math.round(i.ageDays) + ' дн.' };
    }
    return { key: 'promo', reason: 'Рекламная рассылка' };
  }

  // 6. Рассылки и соцсети
  if (i.bulk || i.socialCat || i.updatesCat) {
    if (i.unread && i.ageDays > CONFIG.JUNK_NEWSLETTER_AFTER_DAYS) {
      return { key: 'junk', reason: 'Рассылка, не открыта ' + Math.round(i.ageDays) + ' дн.' };
    }
    return { key: 'news', reason: i.socialCat ? 'Соцсети' : 'Массовая рассылка' };
  }

  // 7. Похоже на личное письмо от незнакомца — лучше глянуть
  return { key: 'useful', reason: 'Личное письмо, стоит посмотреть' };
}

// ======================= ПАНЕЛЬ (веб-приложение) ===========

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Dashboard')
    .setTitle('📮 Почтовый Сортировщик')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** Данные для панели: персонажи, счётчики, последние письма. */
function getDashboardData() {
  const email = Session.getEffectiveUser().getEmail();
  const labels = ensureLabels_();
  const totals = labelTotals_();
  const props = PropertiesService.getUserProperties();
  const cats = CATEGORY_KEYS.map(key => {
    const c = CATEGORIES[key];
    const label = labels[key];
    const threads = label.getThreads(0, 8);
    return {
      key: key, hero: c.hero, anim: c.anim, name: c.name, phrase: c.phrase, label: c.label,
      total: totals[c.label] != null ? totals[c.label] : threads.length,
      unread: label.getUnreadCount(),
      link: 'https://mail.google.com/mail/?authuser=' + encodeURIComponent(email) +
        '#label/' + encodeURIComponent(c.label).replace(/%20/g, '+'),
      items: threads.map(t => {
        const from = t.getMessages()[0].getFrom();
        return {
          id: t.getId(),
          subject: t.getFirstMessageSubject() || '(без темы)',
          from: from.replace(/<.*>/, '').replace(/"/g, '').trim() || extractEmail_(from),
          email: extractEmail_(from),
          date: t.getLastMessageDate().getTime(),
          unread: t.isUnread(),
          inInbox: t.isInInbox(),
          link: 'https://mail.google.com/mail/?authuser=' + encodeURIComponent(email) + '#all/' + t.getId(),
        };
      }),
    };
  });
  return {
    email: email,
    inboxUnsorted: GmailApp.search(CONFIG.QUERY, 0, 101).length,
    lastRun: Number(props.getProperty('lastRun') || 0),
    lastRunCount: Number(props.getProperty('lastRunCount') || 0),
    telegram: !!props.getProperty('tgChat'),
    autoSort: ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'sortInbox'),
    categories: cats,
    log: JSON.parse(props.getProperty('log') || '[]'),
  };
}

/** Кнопка «Разложить сейчас». */
function runSortNow() {
  return sortInbox();
}

/** Переложить письмо к другому персонажу (и при желании запомнить отправителя). */
function moveThread(threadId, key, rememberSender) {
  if (!CATEGORIES[key]) throw new Error('Неизвестная категория');
  const labels = ensureLabels_();
  const thread = GmailApp.getThreadById(threadId);
  CATEGORY_KEYS.forEach(k => { if (k !== key) labels[k].removeFromThread(thread); });
  labels[key].addToThread(thread);
  if (key === 'important' || key === 'useful') thread.moveToInbox();
  if (rememberSender) {
    const email = extractEmail_(thread.getMessages()[0].getFrom());
    const rules = getRules_();
    rules[email] = key;
    PropertiesService.getUserProperties().setProperty('rules', JSON.stringify(rules));
  }
  return true;
}

/** Убрать письма персонажа из «Входящих» в архив. НЕ удаляет — письма останутся под ярлыком. */
function archiveCategory(key) {
  if (key === 'important') throw new Error('Важное архивировать не будем 🙂');
  const label = ensureLabels_()[key];
  const start = Date.now();
  let moved = 0;
  for (let offset = 0; Date.now() - start < CONFIG.MAX_RUNTIME_MS; offset += 100) {
    const threads = label.getThreads(offset, 100);
    if (!threads.length) break;
    const inInbox = threads.filter(t => t.isInInbox());
    if (inInbox.length) GmailApp.moveThreadsToArchive(inInbox);
    moved += inInbox.length;
  }
  return moved;
}

/** Список запомненных правил: { email: категория } */
function getRules() { return getRules_(); }

function deleteRule(email) {
  const rules = getRules_();
  delete rules[email];
  PropertiesService.getUserProperties().setProperty('rules', JSON.stringify(rules));
  return rules;
}

// ======================= 🐥 TELEGRAM ======================

/** Подключить Telegram: сначала напишите своему боту /start, потом запустите эту функцию. */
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

/** Отключить уведомления в Telegram для этой почты. */
function disconnectTelegram() {
  PropertiesService.getUserProperties().deleteProperty('tgChat');
  Logger.log('Уведомления в Telegram выключены.');
}

/** Шлёт в Telegram новые непрочитанные письма от выбранных персонажей. Вызывается после каждой сортировки. */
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

/** Находит отправителей, которые присылают больше всего рекламы и рассылок. */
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

/**
 * «Отписаться и убрать»: отписывается (если сервис это позволяет одним нажатием),
 * запоминает отправителя как «🤡 Можно удалить» и убирает его письма из «Входящих» в архив.
 * НИЧЕГО НЕ УДАЛЯЕТ.
 */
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

/** Последний найденный список спамеров (без нового поиска). */
function getCachedSpammers() {
  try { return JSON.parse(CacheService.getUserCache().get('spammers') || 'null'); } catch (e) { return null; }
}

// ======================= ПОМОЩНИКИ =========================

function ensureLabels_() {
  const out = {};
  CATEGORY_KEYS.forEach(k => {
    const name = CATEGORIES[k].label;
    let label = GmailApp.getUserLabelByName(name);
    if (!label) label = renameLegacyLabel_(k) || GmailApp.createLabel(name);
    out[k] = label;
  });
  return out;
}

/** Если остались ярлыки от прошлой версии (с другими персонажами) — переименовываем их, письма остаются на месте. */
function renameLegacyLabel_(key) {
  const c = CATEGORIES[key];
  for (const oldName of (c.legacy || [])) {
    if (!GmailApp.getUserLabelByName(oldName)) continue;
    try {
      const l = (Gmail.Users.Labels.list('me').labels || []).find(x => x.name === oldName);
      if (l) {
        Gmail.Users.Labels.patch({ name: c.label, color: c.color }, 'me', l.id);
        return GmailApp.getUserLabelByName(c.label);
      }
    } catch (e) {}
  }
  return null;
}

/** Раскрашивает ярлыки в Gmail (нужна служба Gmail API — она уже подключена в appsscript.json). */
function colorLabels_() {
  try {
    const all = Gmail.Users.Labels.list('me').labels || [];
    CATEGORY_KEYS.forEach(k => {
      const l = all.find(x => x.name === CATEGORIES[k].label);
      if (l) Gmail.Users.Labels.patch({ color: CATEGORIES[k].color }, 'me', l.id);
    });
  } catch (e) {
    Logger.log('Цвета ярлыков не установлены (это не страшно): ' + e);
  }
}

/** Точное число цепочек под каждым ярлыком (через Gmail API, если доступно). */
function labelTotals_() {
  const out = {};
  try {
    const all = Gmail.Users.Labels.list('me').labels || [];
    CATEGORY_KEYS.forEach(k => {
      const l = all.find(x => x.name === CATEGORIES[k].label);
      if (l) out[l.name] = Gmail.Users.Labels.get('me', l.id).threadsTotal || 0;
    });
  } catch (e) {}
  return out;
}

/** Адреса людей, которым вы сами писали (кэш на 6 часов). */
function getKnownCorrespondents_(me) {
  const cache = CacheService.getUserCache();
  const cached = cache.get('known');
  if (cached) return new Set(JSON.parse(cached));
  const set = new Set();
  GmailApp.search('in:sent', 0, 150).forEach(t => {
    t.getMessages().forEach(m => {
      if (!me.has(extractEmail_(m.getFrom()))) return;
      const found = ((m.getTo() || '') + ' ' + (m.getCc() || '')).toLowerCase()
        .match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) || [];
      found.forEach(e => { if (!me.has(e)) set.add(e); });
    });
  });
  const arr = Array.from(set).slice(0, 2000);
  try { cache.put('known', JSON.stringify(arr), 21600); } catch (e) {}
  return new Set(arr);
}

function getRules_() {
  try { return JSON.parse(PropertiesService.getUserProperties().getProperty('rules') || '{}'); }
  catch (e) { return {}; }
}

function saveLog_(entries) {
  if (!entries.length) return;
  const props = PropertiesService.getUserProperties();
  let old = [];
  try { old = JSON.parse(props.getProperty('log') || '[]'); } catch (e) {}
  let log = entries.slice(-40).reverse().concat(old).slice(0, 40);
  let json = JSON.stringify(log);
  while (json.length > 8500 && log.length) { log = log.slice(0, -5); json = JSON.stringify(log); }
  props.setProperty('log', json);
}

function extractEmail_(s) {
  if (!s) return '';
  const m = String(s).match(/<([^>]+)>/);
  return (m ? m[1] : String(s)).trim().toLowerCase();
}

function matchSender_(email, list) {
  return list.some(x => {
    x = String(x).toLowerCase().trim();
    return x.charAt(0) === '@' ? email.endsWith(x) : email === x;
  });
}

function safeHeader_(msg, name) {
  try { return msg.getHeader(name) || ''; } catch (e) { return ''; }
}
