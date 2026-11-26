// 📮 Почтовый Сортировщик для Gmail
// ------------------------------------------------------------
// ГЛАВНОЕ ПРАВИЛО: скрипт НИКОГДА не удаляет письма.
// Он только ставит ярлыки-«персонажи» и (по вашему желанию)
// убирает неважное из «Входящих» в архив — откуда всё можно вернуть.
// Как установить — см. README.md (раздел «Установка»).
// Первый запуск: выберите функцию setup и нажмите «Выполнить».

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

// Запустите ОДИН раз: создаёт ярлыки, раскрашивает их, ставит автозапуск и сортирует почту.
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

// Выключить автосортировку (ярлыки и письма остаются).
function stopAutoSort() {
  ScriptApp.getProjectTriggers()
    .filter(t => t.getHandlerFunction() === 'sortInbox')
    .forEach(t => ScriptApp.deleteTrigger(t));
  Logger.log('Автосортировка выключена.');
}

// Снять ярлыки сортировщика со всех писем (сами письма не трогаются), чтобы разложить заново.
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

// Основная функция: раскладывает неразобранные письма из «Входящих». Возвращает число цепочек.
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

// Какие письма Gmail сам отнёс к «Промоакциям», «Соцсетям», «Оповещениям», «Форумам».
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

// Мозг сортировщика. Возвращает { key, reason }.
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
