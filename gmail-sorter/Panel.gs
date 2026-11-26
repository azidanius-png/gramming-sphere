// 📮 Почтовый Сортировщик — файл Panel.gs (часть программы: нужны все 3 файла — Code, Telegram, Panel)

// ======================= ПАНЕЛЬ (веб-приложение) ===========

function doGet() {
  return HtmlService.createHtmlOutputFromFile('Dashboard')
    .setTitle('📮 Почтовый Сортировщик')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

// Данные для панели: персонажи, счётчики, последние письма.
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

// Кнопка «Разложить сейчас».
function runSortNow() {
  return sortInbox();
}

// Переложить письмо к другому персонажу (и при желании запомнить отправителя).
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

// Убрать письма персонажа из «Входящих» в архив. НЕ удаляет — письма останутся под ярлыком.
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

// Список запомненных правил: { email: категория }
function getRules() { return getRules_(); }

function deleteRule(email) {
  const rules = getRules_();
  delete rules[email];
  PropertiesService.getUserProperties().setProperty('rules', JSON.stringify(rules));
  return rules;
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

// Если остались ярлыки от прошлой версии (с другими персонажами) — переименовываем их, письма остаются на месте.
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

// Раскрашивает ярлыки в Gmail (нужна служба Gmail API — она уже подключена в appsscript.json).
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

// Точное число цепочек под каждым ярлыком (через Gmail API, если доступно).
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

// Адреса людей, которым вы сами писали (кэш на 6 часов).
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
