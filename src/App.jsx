import { useState, useEffect, useRef } from 'react';
import {
  Send,
  Paperclip,
  FileSpreadsheet,
  CheckCheck,
  Receipt,
  FolderCheck,
  BarChart3,
  Hash,
  Users,
  X,
  RotateCcw,
  Calendar,
  Trash2,
  MessageSquare
} from 'lucide-react';

// ============================================================================
// ХУКИ И УТИЛИТЫ: ЯЗЫК, ДАТЫ, ФОРМАТИРОВАНИЕ, REDUCED MOTION
// ============================================================================
const RUB_PER_USD = 90;

function detectInitialLang() {
  if (typeof window === 'undefined') return 'en';
  const params = new URLSearchParams(window.location.search);
  const queryLang = params.get('lang');
  if (queryLang === 'ru' || queryLang === 'en') return queryLang;
  if (window.location.hostname.includes('-ru')) return 'ru';
  return 'en';
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e) => setReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

function roundMoney(num) {
  return Math.round(num * 100) / 100;
}

function formatMoney(val, lang) {
  const clean = roundMoney(val);
  if (lang === 'ru') {
    const formatted = Number.isInteger(clean)
      ? clean.toLocaleString('ru-RU')
      : clean.toLocaleString('ru-RU', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2
        });
    return `${formatted} ₽`;
  }
  const formatted = Number.isInteger(clean)
    ? clean.toLocaleString('en-US')
    : clean.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      });
  return `$${formatted}`;
}

function makeRelativeRecord(daysAgo, timeStr) {
  const d = new Date(Date.now() - daysAgo * 86400000);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return {
    date: `${yyyy}-${mm}-${dd} ${timeStr}`,
    createdAt: d.getTime()
  };
}

function getCurrentTime() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;
}

function getFullTimestamp() {
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd} ${getCurrentTime()}`;
}

function resolveText(val, lang) {
  if (val && typeof val === 'object') return val[lang] ?? val.en ?? '';
  return String(val ?? '');
}

function resolveAmount(amount, lang) {
  if (amount && typeof amount === 'object') return amount[lang] ?? 0;
  return Number(amount) || 0;
}

// Умный парсер: не ломается на "3D Icon Pack 68" и "2 монитора 400",
// поддерживает пробелы в тысячах ("12 400"), запятую ("45,50") и кириллические теги.
function parseExpenseText(rawText, lang) {
  let tag = lang === 'ru' ? '#общее' : '#general';
  let cleanText = rawText.trim();

  const hashtagMatch = cleanText.match(/(?:^|\s)(#[\p{L}\p{N}_-]+)/u);
  if (hashtagMatch) {
    tag = hashtagMatch[1].toLowerCase();
    cleanText = cleanText.replace(hashtagMatch[0], ' ').replace(/\s+/g, ' ').trim();
  }

  const priceRegex =
    /(?:^|\s)[$€₽]?(\d{1,3}(?:\s\d{3})+|\d+(?:[.,]\d{1,2})?)[$€₽]?(?=\s|$)/g;
  const matches = [...cleanText.matchAll(priceRegex)];

  if (matches.length === 0) {
    return { amount: 0, description: cleanText, tag };
  }

  const lastMatch = matches[matches.length - 1];
  const rawNumber = lastMatch[1].replace(/\s+/g, '').replace(',', '.');
  const parsed = roundMoney(parseFloat(rawNumber));

  if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 100000000) {
    return { amount: 0, description: cleanText, tag };
  }

  const startIdx = lastMatch.index ?? 0;
  const before = cleanText.slice(0, startIdx);
  const after = cleanText.slice(startIdx + lastMatch[0].length);
  let description = `${before} ${after}`
    .replace(/\b(usd|eur|rub|руб\.?)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();

  if (!description) {
    description = lang === 'ru' ? 'Прочий расход' : 'General expense';
  }

  return { amount: parsed, description, tag };
}

// ============================================================================
// СТАРТОВЫЕ ДАННЫЕ (С ОТНОСИТЕЛЬНЫМИ ДАТАМИ ДЛЯ РЕАЛЬНЫХ ОТЧЁТОВ 7 И 30 ДНЕЙ)
// ============================================================================
function createInitialExpenses() {
  const d1 = makeRelativeRecord(1, '11:20');
  const d2 = makeRelativeRecord(2, '15:45');
  const d14 = makeRelativeRecord(14, '09:10');
  const d1b = makeRelativeRecord(1, '14:05');
  const d16b = makeRelativeRecord(16, '12:30');

  return {
    alpha: [
      {
        id: 1,
        ...d1,
        user: { en: 'Alex', ru: 'Алексей' },
        description: {
          en: 'AWS Cloud Hosting (Monthly)',
          ru: 'Облачный хостинг (мес.)'
        },
        amount: { en: 140, ru: 12400 },
        tag: { en: '#infra', ru: '#инфра' },
        receipt: true
      },
      {
        id: 2,
        ...d2,
        user: { en: 'Andrey', ru: 'Андрей' },
        description: { en: 'Figma Pro Team Seat', ru: 'Подписка Figma Team' },
        amount: { en: 45, ru: 4200 },
        tag: { en: '#design', ru: '#дизайн' },
        receipt: false
      },
      {
        id: 3,
        ...d14,
        user: { en: 'Alex', ru: 'Алексей' },
        description: { en: 'Domain & SSL Renewal', ru: 'Продление домена и SSL' },
        amount: { en: 32, ru: 2900 },
        tag: { en: '#infra', ru: '#инфра' },
        receipt: true
      }
    ],
    beta: [
      {
        id: 4,
        ...d1b,
        user: { en: 'Andrey', ru: 'Андрей' },
        description: { en: '3D Icon Pack License', ru: 'Лицензия 3D-иконок' },
        amount: { en: 68, ru: 6100 },
        tag: { en: '#assets', ru: '#ассеты' },
        receipt: true
      },
      {
        id: 5,
        ...d16b,
        user: { en: 'Alex', ru: 'Алексей' },
        description: { en: 'Test Device Stand', ru: 'Подставка для тестовых устройств' },
        amount: { en: 55, ru: 4900 },
        tag: { en: '#hardware', ru: '#техника' },
        receipt: false
      }
    ]
  };
}

function createInitialMessages() {
  return {
    alpha: [
      {
        id: 'm1',
        sender: 'user',
        author: { en: 'Alex', ru: 'Алексей' },
        text: {
          en: 'AWS Cloud Hosting (Monthly) 140 #infra',
          ru: 'Облачный хостинг (мес.) 12 400 #инфра'
        },
        hasReceipt: true,
        time: '11:20'
      },
      {
        id: 'm2',
        sender: 'bot',
        text: {
          en: 'Logged to: Project Alpha\nAmount: $140\nItem: AWS Cloud Hosting (Monthly)\nCategory: #infra\nReceipt: Saved to Google Drive',
          ru: 'Записано в: Проект Альфа\nСумма: 12 400 ₽\nСтатья: Облачный хостинг (мес.)\nКатегория: #инфра\nЧек: сохранён на Google Диск'
        },
        time: '11:20'
      },
      {
        id: 'm3',
        sender: 'user',
        author: { en: 'Andrey', ru: 'Андрей' },
        text: {
          en: 'Figma Pro Team Seat 45 #design',
          ru: 'Подписка Figma Team 4200 #дизайн'
        },
        hasReceipt: false,
        time: '15:45'
      },
      {
        id: 'm4',
        sender: 'bot',
        text: {
          en: 'Logged to: Project Alpha\nAmount: $45\nItem: Figma Pro Team Seat\nCategory: #design',
          ru: 'Записано в: Проект Альфа\nСумма: 4 200 ₽\nСтатья: Подписка Figma Team\nКатегория: #дизайн'
        },
        time: '15:45'
      }
    ],
    beta: [
      {
        id: 'b1',
        sender: 'user',
        author: { en: 'Andrey', ru: 'Андрей' },
        text: {
          en: '3D Icon Pack License 68 #assets',
          ru: 'Лицензия 3D-иконок 6100 #ассеты'
        },
        hasReceipt: true,
        time: '14:05'
      },
      {
        id: 'b2',
        sender: 'bot',
        text: {
          en: 'Logged to: Project Beta\nAmount: $68\nItem: 3D Icon Pack License\nCategory: #assets\nReceipt: Saved to Google Drive',
          ru: 'Записано в: Проект Бета\nСумма: 6 100 ₽\nСтатья: Лицензия 3D-иконок\nКатегория: #ассеты\nЧек: сохранён на Google Диск'
        },
        time: '14:05'
      }
    ]
  };
}

// ============================================================================
// ЛОКАЛИЗАЦИЯ ИНТЕРФЕЙСА (EN / RU)
// ============================================================================
const COPY = {
  en: {
    pageTitle: 'FinTrack — Telegram Expense Bot & Live Ledger',
    brand: 'FinTrack',
    demoTag: 'Sandbox',
    resetBtn: 'Reset',
    langAria: 'Language switcher',
    mobileTabsAria: 'Switch between chat and ledger',
    tabChat: 'Chat',
    tabLedger: 'Ledger',
    newRowsAria: (n) => `${n} new ${n === 1 ? 'row' : 'rows'}`,
    workspaceTitle: 'FinTrack Workspace',
    members: '2 members',
    topicLabel: (id, name) => `Topic #${id} · ${name}`,
    topics: { alpha: 'Project Alpha', beta: 'Project Beta' },
    botName: 'FinTrack Bot',
    youName: 'Andrey',
    receiptAttachedFile: 'receipt_photo.jpg (attached)',
    quickTitle: 'One-click test commands',
    quickPrompts: [
      { id: 'q1', label: 'Vercel Pro 20 #infra', text: 'Vercel Pro 20 #infra', receipt: false },
      { id: 'q2', label: '3D Assets 65 #design', text: '3D Assets 65 #design', receipt: false },
      { id: 'q3', label: 'Receipt: Hardware 210 #ops', text: 'Hardware 210 #ops', receipt: true },
      { id: 'q4', label: '/menu', text: '/menu', receipt: false }
    ],
    inputLabel: 'Type an expense or bot command',
    inputPlaceholder: 'Expense (e.g. Server 85 #infra) or /menu...',
    attachAria: 'Attach receipt photo',
    attachBadge: 'Receipt JPG attached to next message',
    removeAttachAria: 'Remove receipt attachment',
    sendAria: 'Send message',
    report7Btn: 'Last 7 days report',
    report30Btn: 'Last 30 days report',
    kpiTotal: 'Sheet Total',
    kpiTab: (name) => `Tab: ${name}`,
    kpiRows: 'Logged Rows',
    kpiSync: 'Synced live',
    kpiReceipts: 'Drive Receipts',
    kpiArchive: 'Archived JPGs',
    catTitle: (name) => `Categories · ${name}`,
    catHint: 'Click a tag to filter ledger',
    catClear: 'Show all',
    catShare: (pct) => `${pct}% of total`,
    tableTitle: (name) => `Google Sheets Ledger · "${name}"`,
    tableCols: 'Columns A → F',
    colDate: 'Timestamp',
    colUser: 'Author',
    colDesc: 'Description',
    colAmount: 'Amount',
    colTag: 'Tag',
    colReceipt: 'Receipt',
    viewJpg: 'View JPG',
    deleteRowAria: 'Delete row',
    emptyFilter: 'No entries in this category yet.',
    modalTitle: 'Google Drive Archived Receipt',
    modalItem: 'Item',
    modalTotal: 'Amount',
    modalNote: 'Downloaded via Telegram Bot API and stored with link permissions in the project Drive folder.',
    modalClose: 'Close Preview',
    modalCloseAria: 'Close receipt preview',
    botMenuText: (name) => `${name} — Expense Dashboard\nChoose a reporting window:`,
    botLogged: (topic, amountStr, desc, tag, withReceipt) =>
      `Logged to: ${topic}\nAmount: ${amountStr}\nItem: ${desc}\nCategory: ${tag}${
        withReceipt ? '\nReceipt: Uploaded to Google Drive' : ''
      }`,
    botParseError: 'Could not detect an amount. Example: Server hosting 45 #infra',
    botReportHeader: (topic, days, count) =>
      `${topic} — Last ${days} days (${count} ${count === 1 ? 'entry' : 'entries'})`,
    botReportByUser: 'By member:',
    botReportByCat: 'By category:',
    botReportTotal: (sum) => `Period total: ${sum}`,
    botReportEmpty: (topic, days) => `${topic} — No expenses logged in the last ${days} days.`
  },
  ru: {
    pageTitle: 'FinTrack — Telegram-бот учёта расходов и таблица',
    brand: 'FinTrack',
    demoTag: 'Демо',
    resetBtn: 'Сбросить',
    langAria: 'Выбор языка',
    mobileTabsAria: 'Переключение между чатом и таблицей',
    tabChat: 'Чат',
    tabLedger: 'Таблица',
    newRowsAria: (n) => `Новых строк: ${n}`,
    workspaceTitle: 'FinTrack · Рабочий чат',
    members: '2 участника',
    topicLabel: (id, name) => `Топик #${id} · ${name}`,
    topics: { alpha: 'Проект Альфа', beta: 'Проект Бета' },
    botName: 'FinTrack Бот',
    youName: 'Андрей',
    receiptAttachedFile: 'receipt_photo.jpg (прикреплён)',
    quickTitle: 'Быстрый тест в один клик',
    quickPrompts: [
      { id: 'q1', label: 'Сервер Timeweb 2500 #инфра', text: 'Сервер Timeweb 2500 #инфра', receipt: false },
      { id: 'q2', label: '3D-набор 4900 #дизайн', text: '3D-набор 4900 #дизайн', receipt: false },
      { id: 'q3', label: 'Чек: Техника 18 500 #техника', text: 'Техника 18 500 #техника', receipt: true },
      { id: 'q4', label: '/menu', text: '/menu', receipt: false }
    ],
    inputLabel: 'Введите расход или команду бота',
    inputPlaceholder: 'Расход (напр. Сервер 3500 #инфра) или /menu...',
    attachAria: 'Прикрепить фото чека',
    attachBadge: 'К следующему сообщению прикреплён чек JPG',
    removeAttachAria: 'Убрать чек',
    sendAria: 'Отправить сообщение',
    report7Btn: 'Отчёт за 7 дней',
    report30Btn: 'Отчёт за 30 дней',
    kpiTotal: 'Итого по листу',
    kpiTab: (name) => `Лист: ${name}`,
    kpiRows: 'Строк в журнале',
    kpiSync: 'Автозапись',
    kpiReceipts: 'Чеков на Диске',
    kpiArchive: 'JPG-архив',
    catTitle: (name) => `Категории · ${name}`,
    catHint: 'Нажмите на тег для фильтра',
    catClear: 'Показать все',
    catShare: (pct) => `${pct}% от суммы`,
    tableTitle: (name) => `Журнал Google Таблицы · «${name}»`,
    tableCols: 'Колонки A → F',
    colDate: 'Дата и время',
    colUser: 'Автор',
    colDesc: 'Описание',
    colAmount: 'Сумма',
    colTag: 'Тег',
    colReceipt: 'Чек',
    viewJpg: 'Открыть JPG',
    deleteRowAria: 'Удалить строку',
    emptyFilter: 'В этой категории пока нет записей.',
    modalTitle: 'Архив чека на Google Диске',
    modalItem: 'Статья',
    modalTotal: 'Сумма',
    modalNote: 'Чек загружен через Telegram Bot API и сохранён в папку проекта на Google Диске со ссылкой в таблице.',
    modalClose: 'Закрыть просмотр',
    modalCloseAria: 'Закрыть окно просмотра чека',
    botMenuText: (name) => `${name} — Сводка расходов\nВыберите период для отчёта:`,
    botLogged: (topic, amountStr, desc, tag, withReceipt) =>
      `Записано в: ${topic}\nСумма: ${amountStr}\nСтатья: ${desc}\nКатегория: ${tag}${
        withReceipt ? '\nЧек: сохранён на Google Диск' : ''
      }`,
    botParseError: 'Не удалось распознать сумму. Пример: Облачный сервер 3500 #инфра',
    botReportHeader: (topic, days, count) =>
      `${topic} — Отчёт за ${days} дн. (записей: ${count})`,
    botReportByUser: 'По участникам:',
    botReportByCat: 'По категориям:',
    botReportTotal: (sum) => `Итого за период: ${sum}`,
    botReportEmpty: (topic, days) => `${topic} — За последние ${days} дн. расходов не найдено.`
  }
};

// Геометрический логотип FinTrack
function FinTrackMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <rect x="3" y="13" width="4" height="8" rx="1.2" fill="#34d399" opacity="0.55" />
      <rect x="10" y="8" width="4" height="13" rx="1.2" fill="#34d399" opacity="0.8" />
      <rect x="17" y="3" width="4" height="18" rx="1.2" fill="#34d399" />
    </svg>
  );
}

export default function App() {
  const [lang, setLang] = useState(detectInitialLang);
  const [activeTopic, setActiveTopic] = useState('alpha');
  const [mobileTab, setMobileTab] = useState('chat');
  const [unreadRowsByTopic, setUnreadRowsByTopic] = useState({ alpha: 0, beta: 0 });
  const [lastAddedRowId, setLastAddedRowId] = useState(null);
  const [ledgerFlash, setLedgerFlash] = useState(false);

  const [expenses, setExpenses] = useState(createInitialExpenses);
  const [messages, setMessages] = useState(createInitialMessages);
  const [inputValue, setInputValue] = useState('');
  const [attachReceipt, setAttachReceipt] = useState(false);
  const [highlightedRowId, setHighlightedRowId] = useState(null);
  const [activeTagFilter, setActiveTagFilter] = useState(null);
  const [receiptModalItem, setReceiptModalItem] = useState(null);

  const reducedMotion = usePrefersReducedMotion();
  const chatScrollRef = useRef(null);
  const prevMsgCountRef = useRef(0);
  const mobileTabRef = useRef(mobileTab);
  const timersRef = useRef([]);

  mobileTabRef.current = mobileTab;

  const t = COPY[lang];
  const currentTopicName = t.topics[activeTopic];
  const currentThreadId = activeTopic === 'alpha' ? 7 : 5;
  const currentRows = expenses[activeTopic];
  const currentMessages = messages[activeTopic];
  const unreadRows = unreadRowsByTopic[activeTopic] || 0;

  // Синхронизация <html lang> и <title>
  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = COPY[lang].pageTitle;
  }, [lang]);

  // Очистка всех таймеров при размонтировании
  const clearAllTimers = () => {
    timersRef.current.forEach((id) => clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => clearAllTimers, []);

  // Прокручиваем ТОЛЬКО внутренний контейнер чата (без дёргания окна браузера)
  useEffect(() => {
    if (mobileTab !== 'chat') return;
    const el = chatScrollRef.current;
    if (!el) return;

    const count = currentMessages.length;
    if (prevMsgCountRef.current > 0 && count > prevMsgCountRef.current) {
      el.scrollTo({
        top: el.scrollHeight,
        behavior: reducedMotion ? 'auto' : 'smooth'
      });
    } else {
      el.scrollTop = el.scrollHeight;
    }
    prevMsgCountRef.current = count;
  }, [currentMessages.length, activeTopic, mobileTab, reducedMotion]);

  // Сброс фильтра при смене топика или языка
  useEffect(() => {
    setActiveTagFilter(null);
  }, [activeTopic, lang]);

  // Закрытие модалки чека по Escape
  useEffect(() => {
    if (!receiptModalItem) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setReceiptModalItem(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [receiptModalItem]);

  // Агрегации
  const totalSpent = roundMoney(
    currentRows.reduce((sum, item) => sum + resolveAmount(item.amount, lang), 0)
  );
  const receiptsCount = currentRows.filter((item) => item.receipt).length;

  const categoryTotals = currentRows.reduce((acc, item) => {
    const tagStr = resolveText(item.tag, lang);
    acc[tagStr] = roundMoney((acc[tagStr] || 0) + resolveAmount(item.amount, lang));
    return acc;
  }, {});

  const visibleRows = activeTagFilter
    ? currentRows.filter((row) => resolveText(row.tag, lang) === activeTagFilter)
    : currentRows;

  const schedule = (fn, delay) => {
    const id = setTimeout(() => {
      timersRef.current = timersRef.current.filter((item) => item !== id);
      fn();
    }, delay);
    timersRef.current.push(id);
  };

  const handleOpenLedgerTab = () => {
    const hadUnread = unreadRows > 0;
    setMobileTab('ledger');
    setUnreadRowsByTopic((prev) => ({ ...prev, [activeTopic]: 0 }));
    if (hadUnread && lastAddedRowId) {
      setHighlightedRowId(lastAddedRowId);
      schedule(() => setHighlightedRowId(null), 1600);
    }
  };

  const handleSendMessage = (overrideText = null, overrideReceipt = null) => {
    const textToProcess = (overrideText !== null ? overrideText : inputValue).trim();
    const withReceipt = overrideReceipt !== null ? overrideReceipt : attachReceipt;

    if (!textToProcess) return;

    const topicSnapshot = activeTopic;
    const langSnapshot = lang;
    const copySnapshot = COPY[langSnapshot];
    const topicNameSnapshot = copySnapshot.topics[topicSnapshot];
    const threadSnapshot = topicSnapshot === 'alpha' ? 7 : 5;

    const userMsg = {
      id: `u-${Date.now()}`,
      sender: 'user',
      author: { en: 'Andrey', ru: 'Андрей' },
      text: textToProcess,
      hasReceipt: withReceipt,
      time: getCurrentTime()
    };

    setMessages((prev) => ({
      ...prev,
      [topicSnapshot]: [...prev[topicSnapshot], userMsg]
    }));

    if (overrideText === null) {
      setInputValue('');
      setAttachReceipt(false);
    }

    schedule(() => {
      if (textToProcess === '/menu' || textToProcess.toLowerCase() === 'menu') {
        const menuMsg = {
          id: `b-${Date.now()}`,
          sender: 'bot',
          text: copySnapshot.botMenuText(topicNameSnapshot),
          isMenu: true,
          time: getCurrentTime()
        };
        setMessages((prev) => ({
          ...prev,
          [topicSnapshot]: [...prev[topicSnapshot], menuMsg]
        }));
        return;
      }

      if (textToProcess.startsWith('/debug')) {
        const debugMsg = {
          id: `b-${Date.now()}`,
          sender: 'bot',
          text: `Topic: ${topicNameSnapshot} (thread_id: ${threadSnapshot})`,
          time: getCurrentTime()
        };
        setMessages((prev) => ({
          ...prev,
          [topicSnapshot]: [...prev[topicSnapshot], debugMsg]
        }));
        return;
      }

      const parsed = parseExpenseText(textToProcess, langSnapshot);

      if (parsed.amount > 0) {
        const newRowId = Date.now();
        const dualAmount =
          langSnapshot === 'ru'
            ? { ru: parsed.amount, en: roundMoney(parsed.amount / RUB_PER_USD) }
            : { en: parsed.amount, ru: Math.round(parsed.amount * RUB_PER_USD) };

        const newRow = {
          id: newRowId,
          date: getFullTimestamp(),
          createdAt: Date.now(),
          user: { en: 'Andrey', ru: 'Андрей' },
          description: parsed.description,
          amount: dualAmount,
          tag: parsed.tag,
          receipt: withReceipt
        };

        setExpenses((prev) => ({
          ...prev,
          [topicSnapshot]: [newRow, ...prev[topicSnapshot]]
        }));

        setActiveTagFilter(null);
        setLastAddedRowId(newRowId);
        setHighlightedRowId(newRowId);
        schedule(() => setHighlightedRowId(null), 1600);

        if (mobileTabRef.current !== 'ledger') {
          setUnreadRowsByTopic((prev) => ({
            ...prev,
            [topicSnapshot]: (prev[topicSnapshot] || 0) + 1
          }));
          setLedgerFlash(true);
          schedule(() => setLedgerFlash(false), 1200);
        }

        const botMsg = {
          id: `b-${Date.now() + 1}`,
          sender: 'bot',
          text: copySnapshot.botLogged(
            topicNameSnapshot,
            formatMoney(parsed.amount, langSnapshot),
            parsed.description,
            parsed.tag,
            withReceipt
          ),
          time: getCurrentTime()
        };

        setMessages((prev) => ({
          ...prev,
          [topicSnapshot]: [...prev[topicSnapshot], botMsg]
        }));
      } else {
        const errMsg = {
          id: `b-${Date.now() + 1}`,
          sender: 'bot',
          text: copySnapshot.botParseError,
          isError: true,
          time: getCurrentTime()
        };
        setMessages((prev) => ({
          ...prev,
          [topicSnapshot]: [...prev[topicSnapshot], errMsg]
        }));
      }
    }, reducedMotion ? 80 : 280);
  };

  const handleGenerateReport = (days) => {
    const cutoff = Date.now() - days * 86400000;
    const filtered = currentRows.filter((row) => row.createdAt >= cutoff);

    if (filtered.length === 0) {
      setMessages((prev) => ({
        ...prev,
        [activeTopic]: [
          ...prev[activeTopic],
          {
            id: `rep-${Date.now()}`,
            sender: 'bot',
            text: t.botReportEmpty(currentTopicName, days),
            time: getCurrentTime()
          }
        ]
      }));
      return;
    }

    const byUser = {};
    const byCat = {};
    let periodSum = 0;

    filtered.forEach((row) => {
      const val = resolveAmount(row.amount, lang);
      const u = resolveText(row.user, lang);
      const tagStr = resolveText(row.tag, lang);
      byUser[u] = roundMoney((byUser[u] || 0) + val);
      byCat[tagStr] = roundMoney((byCat[tagStr] || 0) + val);
      periodSum = roundMoney(periodSum + val);
    });

    const lines = [t.botReportHeader(currentTopicName, days, filtered.length), ''];
    lines.push(t.botReportByUser);
    Object.entries(byUser).forEach(([user, sum]) => {
      lines.push(`  • ${user}: ${formatMoney(sum, lang)}`);
    });
    lines.push('', t.botReportByCat);
    Object.entries(byCat).forEach(([tag, sum]) => {
      lines.push(`  • ${tag}: ${formatMoney(sum, lang)}`);
    });
    lines.push('', t.botReportTotal(formatMoney(periodSum, lang)));

    setMessages((prev) => ({
      ...prev,
      [activeTopic]: [
        ...prev[activeTopic],
        {
          id: `rep-${Date.now()}`,
          sender: 'bot',
          text: lines.join('\n'),
          time: getCurrentTime()
        }
      ]
    }));
  };

  const handleDeleteRow = (rowId) => {
    setExpenses((prev) => ({
      ...prev,
      [activeTopic]: prev[activeTopic].filter((r) => r.id !== rowId)
    }));
    if (receiptModalItem?.id === rowId) setReceiptModalItem(null);
  };

  const handleResetDemo = () => {
    clearAllTimers();
    setExpenses(createInitialExpenses());
    setMessages(createInitialMessages());
    setInputValue('');
    setAttachReceipt(false);
    setActiveTagFilter(null);
    setHighlightedRowId(null);
    setLastAddedRowId(null);
    setUnreadRowsByTopic({ alpha: 0, beta: 0 });
    setLedgerFlash(false);
    setReceiptModalItem(null);
    prevMsgCountRef.current = 0;
  };

  return (
    <div className="min-h-screen bg-[#090b0c] text-zinc-100 relative overflow-x-clip">
      {/* Компактная однострочная липкая шапка */}
      <header className="sticky top-0 z-30 border-b border-white/[0.08] bg-[#090b0c]/95 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/10 border border-emerald-500/25">
              <FinTrackMark />
            </span>
            <h1 className="text-sm sm:text-base font-extrabold tracking-tight text-white whitespace-nowrap">
              {t.brand}
            </h1>
            <span className="hidden sm:inline-flex rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
              {t.demoTag}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div
              role="group"
              aria-label={t.langAria}
              className="flex items-center rounded-xl border border-white/10 bg-white/[0.03] p-0.5 text-[11px] font-mono font-semibold"
            >
              {['en', 'ru'].map((code) => (
                <button
                  key={code}
                  type="button"
                  aria-pressed={lang === code}
                  onClick={() => setLang(code)}
                  className={`min-h-[34px] min-w-[32px] rounded-lg px-2 uppercase transition-colors cursor-pointer ${
                    lang === code
                      ? 'bg-zinc-100 text-[#090b0c]'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={handleResetDemo}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] px-3 min-h-[38px] text-xs font-semibold text-zinc-200 transition-colors cursor-pointer"
            >
              <RotateCcw size={13} />
              <span>{t.resetBtn}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Мобильный переключатель вкладок: Чат / Таблица с живой суммой и бейджем +N */}
      <div className="sticky top-16 z-20 lg:hidden border-b border-white/[0.08] bg-[#090b0c]/95 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 py-2.5">
          <div
            role="tablist"
            aria-label={t.mobileTabsAria}
            className="grid grid-cols-2 gap-1.5 rounded-xl border border-white/[0.08] bg-[#111417] p-1"
          >
            <button
              type="button"
              role="tab"
              id="mobile-tab-chat"
              aria-selected={mobileTab === 'chat'}
              aria-controls="panel-chat"
              onClick={() => setMobileTab('chat')}
              className={`min-h-[42px] inline-flex items-center justify-center gap-2 rounded-lg px-3 text-xs font-bold transition-colors cursor-pointer ${
                mobileTab === 'chat'
                  ? 'bg-emerald-500 text-[#04130d]'
                  : 'text-zinc-300 hover:text-white'
              }`}
            >
              <MessageSquare size={14} className="shrink-0" />
              <span>{t.tabChat}</span>
            </button>

            <button
              type="button"
              role="tab"
              id="mobile-tab-ledger"
              aria-selected={mobileTab === 'ledger'}
              aria-controls="panel-ledger"
              onClick={handleOpenLedgerTab}
              className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-bold transition-all cursor-pointer ${
                mobileTab === 'ledger'
                  ? 'bg-emerald-500 text-[#04130d]'
                  : ledgerFlash
                    ? 'bg-emerald-500/20 text-emerald-200 ring-1 ring-emerald-400/60'
                    : 'text-zinc-300 hover:text-white'
              }`}
            >
              <FileSpreadsheet size={14} className="shrink-0" />
              <span>{t.tabLedger}</span>
              <span
                className={`font-mono text-[11px] tabular-nums whitespace-nowrap ${
                  mobileTab === 'ledger' ? 'text-[#04130d]/85' : 'text-emerald-300'
                }`}
              >
                {formatMoney(totalSpent, lang)}
              </span>
              {unreadRows > 0 && (
                <span
                  aria-label={t.newRowsAria(unreadRows)}
                  className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-emerald-400 text-[#04130d] font-mono text-[10px] font-extrabold tabular-nums"
                >
                  +{unreadRows}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Рабочая область: Чат слева + Аналитика и таблица справа */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-4 lg:py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* ЛЕВАЯ ПАНЕЛЬ: Telegram-чат */}
          <section
            id="panel-chat"
            aria-label={t.workspaceTitle}
            className={`${
              mobileTab === 'chat' ? 'flex' : 'hidden lg:flex'
            } lg:col-span-5 rounded-2xl border border-white/[0.08] bg-[#111417] overflow-hidden flex-col h-[calc(100dvh-152px)] min-h-[460px] max-h-[660px] lg:h-[660px]`}
          >
            {/* Шапка чата и переключатель топиков */}
            <div className="border-b border-white/[0.08] bg-[#14181c] px-4 py-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="text-sm font-bold text-white truncate">
                      {t.workspaceTitle}
                    </h2>
                    <span className="text-[11px] text-zinc-400 whitespace-nowrap">
                      {t.members}
                    </span>
                  </div>
                  <p className="text-xs font-mono text-emerald-400 mt-0.5 tabular-nums">
                    {t.topicLabel(currentThreadId, currentTopicName)}
                  </p>
                </div>
              </div>

              <div
                role="tablist"
                aria-label={t.workspaceTitle}
                className="grid grid-cols-2 gap-1 rounded-xl bg-[#090b0c] p-1 border border-white/[0.07]"
              >
                {['alpha', 'beta'].map((topicId) => {
                  const active = activeTopic === topicId;
                  return (
                    <button
                      key={topicId}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        prevMsgCountRef.current = 0;
                        setActiveTopic(topicId);
                      }}
                      className={`min-h-[36px] flex items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-emerald-500 text-[#04130d]'
                          : 'text-zinc-400 hover:text-zinc-100'
                      }`}
                    >
                      <Hash size={13} />
                      <span>{t.topics[topicId]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Лента сообщений (скроллится только этот блок) */}
            <div
              ref={chatScrollRef}
              aria-live="polite"
              className="flex-1 overflow-y-auto p-4 space-y-3"
            >
              {currentMessages.map((msg) => {
                const isUser = msg.sender === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed border ${
                        isUser
                          ? 'bg-[#104e3b] border-emerald-400/30 text-white rounded-br-sm'
                          : msg.isError
                            ? 'bg-rose-950/60 border-rose-500/35 text-rose-200 rounded-bl-sm'
                            : 'bg-[#171c20] border-white/[0.08] text-zinc-200 rounded-bl-sm'
                      }`}
                    >
                      <div
                        className={`text-[11px] font-semibold mb-1 ${
                          isUser ? 'text-emerald-200' : 'text-emerald-400'
                        }`}
                      >
                        {isUser ? resolveText(msg.author, lang) : t.botName}
                      </div>

                      {msg.hasReceipt && (
                        <div className="mb-2 flex items-center gap-2 rounded-lg bg-black/30 border border-white/10 px-2.5 py-1.5 text-[11px] text-emerald-100">
                          <Receipt size={13} className="text-emerald-300 shrink-0" />
                          <span className="font-mono truncate">{t.receiptAttachedFile}</span>
                        </div>
                      )}

                      <p className="whitespace-pre-line tabular-nums">
                        {resolveText(msg.text, lang)}
                      </p>

                      {msg.isMenu && (
                        <div className="mt-2.5 space-y-1.5 pt-2.5 border-t border-white/10">
                          <button
                            type="button"
                            onClick={() => handleGenerateReport(7)}
                            className="w-full min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-white/[0.07] hover:bg-emerald-500/20 border border-white/10 px-3 text-xs font-semibold text-white transition-colors cursor-pointer"
                          >
                            <Calendar size={13} className="text-emerald-300" />
                            <span>{t.report7Btn}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleGenerateReport(30)}
                            className="w-full min-h-[36px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-white/[0.07] hover:bg-emerald-500/20 border border-white/10 px-3 text-xs font-semibold text-white transition-colors cursor-pointer"
                          >
                            <BarChart3 size={13} className="text-emerald-300" />
                            <span>{t.report30Btn}</span>
                          </button>
                        </div>
                      )}

                      <div className="mt-1 flex items-center justify-end gap-1 text-[10px] font-mono text-zinc-400 tabular-nums">
                        <span>{msg.time}</span>
                        {isUser && <CheckCheck size={12} className="text-emerald-300" />}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Быстрые тестовые команды */}
            <div className="border-t border-white/[0.08] bg-[#0e1114] px-3.5 py-2.5">
              <div className="text-[11px] text-zinc-400 mb-2 font-medium">
                {t.quickTitle}
              </div>
              <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                {t.quickPrompts.map((chip) => (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => handleSendMessage(chip.text, chip.receipt)}
                    className="shrink-0 min-h-[34px] inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#171c20] hover:border-emerald-400/50 hover:text-white px-2.5 text-[11px] font-medium text-zinc-300 transition-colors cursor-pointer"
                  >
                    {chip.receipt && (
                      <Receipt size={12} className="text-emerald-400 shrink-0" />
                    )}
                    <span>{chip.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Индикатор прикреплённого чека */}
            {attachReceipt && (
              <div className="border-t border-emerald-500/20 bg-emerald-500/10 px-3.5 py-1.5 flex items-center justify-between gap-2 text-[11px] text-emerald-200">
                <span className="inline-flex items-center gap-1.5">
                  <Receipt size={13} />
                  <span>{t.attachBadge}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setAttachReceipt(false)}
                  aria-label={t.removeAttachAria}
                  className="p-1 rounded hover:bg-white/10 text-emerald-200 cursor-pointer"
                >
                  <X size={13} />
                </button>
              </div>
            )}

            {/* Поле ввода */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="border-t border-white/[0.08] bg-[#14181c] p-3 flex items-center gap-2"
            >
              <button
                type="button"
                aria-label={t.attachAria}
                aria-pressed={attachReceipt}
                onClick={() => setAttachReceipt((prev) => !prev)}
                className={`h-11 w-11 shrink-0 flex items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                  attachReceipt
                    ? 'bg-emerald-500/20 border-emerald-400/60 text-emerald-300'
                    : 'bg-[#090b0c] border-white/10 text-zinc-400 hover:text-white'
                }`}
              >
                <Paperclip size={16} />
              </button>

              <label htmlFor="expense-input" className="sr-only">
                {t.inputLabel}
              </label>
              <input
                id="expense-input"
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder={t.inputPlaceholder}
                className="flex-1 min-w-0 h-11 rounded-xl border border-white/10 bg-[#090b0c] px-3.5 text-xs sm:text-sm text-white placeholder-zinc-400 focus:border-emerald-400 transition-colors"
              />

              <button
                type="submit"
                aria-label={t.sendAria}
                className="h-11 w-11 shrink-0 flex items-center justify-center rounded-xl bg-emerald-500 hover:bg-emerald-400 text-[#04130d] transition-colors cursor-pointer"
              >
                <Send size={16} />
              </button>
            </form>
          </section>

          {/* ПРАВАЯ ПАНЕЛЬ: KPI, Категории и Журнал Google Таблицы */}
          <section
            id="panel-ledger"
            className={`${
              mobileTab === 'ledger' ? 'block' : 'hidden lg:block'
            } lg:col-span-7 space-y-5`}
          >
            {/* Переключатель проектов прямо во вкладке Таблицы на мобильном */}
            <div
              role="tablist"
              aria-label={t.workspaceTitle}
              className="lg:hidden grid grid-cols-2 gap-1 rounded-xl bg-[#111417] p-1 border border-white/[0.08]"
            >
              {['alpha', 'beta'].map((topicId) => {
                const active = activeTopic === topicId;
                return (
                  <button
                    key={topicId}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      prevMsgCountRef.current = 0;
                      setActiveTopic(topicId);
                      setUnreadRowsByTopic((prev) => ({ ...prev, [topicId]: 0 }));
                    }}
                    className={`min-h-[38px] flex items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-emerald-500 text-[#04130d]'
                        : 'text-zinc-400 hover:text-zinc-100'
                    }`}
                  >
                    <Hash size={13} />
                    <span>{t.topics[topicId]}</span>
                  </button>
                );
              })}
            </div>

            {/* Компактная полоса KPI */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-2xl border border-white/[0.08] bg-[#111417] p-4 flex sm:block items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs text-zinc-400">
                    <FileSpreadsheet size={14} className="text-emerald-400" />
                    <span>{t.kpiTotal}</span>
                  </div>
                  <p className="mt-1 sm:mt-2 text-2xl font-extrabold text-white font-mono tabular-nums">
                    {formatMoney(totalSpent, lang)}
                  </p>
                </div>
                <p className="text-[11px] text-emerald-400 sm:mt-1 font-medium">
                  {t.kpiTab(currentTopicName)}
                </p>
              </div>

              <div className="rounded-2xl border border-white/[0.08] bg-[#111417] p-4 flex sm:block items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs text-zinc-400">
                    <Users size={14} className="text-zinc-300" />
                    <span>{t.kpiRows}</span>
                  </div>
                  <p className="mt-1 sm:mt-2 text-2xl font-extrabold text-white font-mono tabular-nums">
                    {currentRows.length}
                  </p>
                </div>
                <p className="text-[11px] text-zinc-400 sm:mt-1">{t.kpiSync}</p>
              </div>

              <div className="rounded-2xl border border-white/[0.08] bg-[#111417] p-4 flex sm:block items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs text-zinc-400">
                    <FolderCheck size={14} className="text-zinc-300" />
                    <span>{t.kpiReceipts}</span>
                  </div>
                  <p className="mt-1 sm:mt-2 text-2xl font-extrabold text-white font-mono tabular-nums">
                    {receiptsCount}
                  </p>
                </div>
                <p className="text-[11px] text-zinc-400 sm:mt-1">{t.kpiArchive}</p>
              </div>
            </div>

            {/* Расходы по категориям (кликабельный фильтр без вложенных карточек) */}
            <div className="rounded-2xl border border-white/[0.08] bg-[#111417] p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-white/[0.07]">
                <h2 className="text-xs font-bold uppercase tracking-wider text-zinc-200 flex items-center gap-2">
                  <BarChart3 size={15} className="text-emerald-400" />
                  <span>{t.catTitle(currentTopicName)}</span>
                </h2>

                {activeTagFilter ? (
                  <button
                    type="button"
                    onClick={() => setActiveTagFilter(null)}
                    className="text-xs font-semibold text-emerald-400 hover:text-emerald-300 underline underline-offset-4 cursor-pointer"
                  >
                    {t.catClear}
                  </button>
                ) : (
                  <span className="text-xs text-zinc-400">{t.catHint}</span>
                )}
              </div>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {Object.entries(categoryTotals).map(([tag, amount]) => {
                  const pct = totalSpent > 0 ? Math.round((amount / totalSpent) * 100) : 0;
                  const isFiltered = activeTagFilter === tag;
                  return (
                    <button
                      key={tag}
                      type="button"
                      aria-pressed={isFiltered}
                      onClick={() =>
                        setActiveTagFilter((prev) => (prev === tag ? null : tag))
                      }
                      className={`text-left rounded-xl p-3 border transition-colors cursor-pointer ${
                        isFiltered
                          ? 'border-emerald-400/60 bg-emerald-500/12'
                          : 'border-white/[0.07] bg-[#0c0e10] hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-mono font-semibold text-emerald-300">
                          {tag}
                        </span>
                        <span className="font-mono font-bold text-white tabular-nums">
                          {formatMoney(amount, lang)}
                        </span>
                      </div>
                      <div className="mt-2 h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-emerald-400 transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="mt-1.5 block text-[11px] text-zinc-400 tabular-nums">
                        {t.catShare(pct)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Журнал Google Таблицы */}
            <div className="rounded-2xl border border-white/[0.08] bg-[#111417] overflow-hidden">
              <div className="border-b border-white/[0.08] bg-[#14181c] px-4 sm:px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 shrink-0" />
                  <h2 className="text-xs sm:text-sm font-bold text-white truncate">
                    {t.tableTitle(currentTopicName)}
                  </h2>
                </div>
                <span className="text-[11px] text-zinc-400 font-mono">
                  {t.tableCols}
                </span>
              </div>

              {visibleRows.length === 0 ? (
                <div className="p-8 text-center text-sm text-zinc-400">
                  {t.emptyFilter}
                </div>
              ) : (
                <>
                  {/* Десктопная таблица (md+) */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-white/[0.08] bg-[#0e1114] text-[11px] uppercase tracking-wider text-zinc-400">
                        <tr>
                          <th className="py-2.5 px-4 font-semibold">{t.colDate}</th>
                          <th className="py-2.5 px-3 font-semibold">{t.colUser}</th>
                          <th className="py-2.5 px-3 font-semibold">{t.colDesc}</th>
                          <th className="py-2.5 px-3 font-semibold text-right">
                            {t.colAmount}
                          </th>
                          <th className="py-2.5 px-3 font-semibold">{t.colTag}</th>
                          <th className="py-2.5 px-4 font-semibold text-right">
                            {t.colReceipt}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.06]">
                        {visibleRows.map((row) => {
                          const rowTag = resolveText(row.tag, lang);
                          const rowAmount = resolveAmount(row.amount, lang);
                          return (
                            <tr
                              key={row.id}
                              className={`group transition-colors duration-500 ${
                                highlightedRowId === row.id
                                  ? 'bg-emerald-500/18'
                                  : 'hover:bg-white/[0.025]'
                              }`}
                            >
                              <td className="py-3 px-4 font-mono text-[11px] text-zinc-400 whitespace-nowrap tabular-nums">
                                {row.date}
                              </td>
                              <td className="py-3 px-3 font-medium text-zinc-200 whitespace-nowrap">
                                {resolveText(row.user, lang)}
                              </td>
                              <td className="py-3 px-3 text-zinc-100">
                                {resolveText(row.description, lang)}
                              </td>
                              <td className="py-3 px-3 text-right font-mono font-bold text-emerald-300 whitespace-nowrap tabular-nums">
                                {formatMoney(rowAmount, lang)}
                              </td>
                              <td className="py-3 px-3 whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setActiveTagFilter((prev) =>
                                      prev === rowTag ? null : rowTag
                                    )
                                  }
                                  className="rounded-md bg-white/[0.05] border border-white/10 hover:border-emerald-400/45 px-2 py-0.5 font-mono text-[11px] text-zinc-300 transition-colors cursor-pointer"
                                >
                                  {rowTag}
                                </button>
                              </td>
                              <td className="py-3 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center justify-end gap-1.5">
                                  {row.receipt ? (
                                    <button
                                      type="button"
                                      onClick={() => setReceiptModalItem(row)}
                                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/12 border border-emerald-400/35 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 hover:bg-emerald-500/20 transition-colors cursor-pointer"
                                    >
                                      <Receipt size={12} />
                                      <span>{t.viewJpg}</span>
                                    </button>
                                  ) : (
                                    <span className="text-zinc-500 px-2">—</span>
                                  )}

                                  <button
                                    type="button"
                                    aria-label={t.deleteRowAria}
                                    onClick={() => handleDeleteRow(row.id)}
                                    className="p-1.5 rounded-lg text-zinc-500 hover:text-rose-300 hover:bg-rose-500/10 transition-colors cursor-pointer"
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Мобильный список записей (<md): все поля и кнопка JPG всегда на виду */}
                  <div className="md:hidden divide-y divide-white/[0.07]">
                    {visibleRows.map((row) => {
                      const rowTag = resolveText(row.tag, lang);
                      const rowAmount = resolveAmount(row.amount, lang);
                      return (
                        <div
                          key={row.id}
                          className={`p-4 space-y-2.5 transition-colors duration-500 ${
                            highlightedRowId === row.id ? 'bg-emerald-500/18' : ''
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-white leading-snug">
                                {resolveText(row.description, lang)}
                              </div>
                              <div className="mt-0.5 text-[11px] font-mono text-zinc-400 tabular-nums">
                                {resolveText(row.user, lang)} · {row.date}
                              </div>
                            </div>
                            <div className="font-mono text-sm font-bold text-emerald-300 whitespace-nowrap tabular-nums">
                              {formatMoney(rowAmount, lang)}
                            </div>
                          </div>

                          <div className="flex items-center justify-between gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() =>
                                setActiveTagFilter((prev) =>
                                  prev === rowTag ? null : rowTag
                                )
                              }
                              className="rounded-md bg-white/[0.05] border border-white/10 px-2.5 py-1 font-mono text-[11px] text-zinc-300 cursor-pointer"
                            >
                              {rowTag}
                            </button>

                            <div className="flex items-center gap-2">
                              {row.receipt && (
                                <button
                                  type="button"
                                  onClick={() => setReceiptModalItem(row)}
                                  className="min-h-[36px] inline-flex items-center gap-1.5 rounded-lg bg-emerald-500/12 border border-emerald-400/35 px-3 text-xs font-semibold text-emerald-200 cursor-pointer"
                                >
                                  <Receipt size={13} />
                                  <span>{t.viewJpg}</span>
                                </button>
                              )}

                              <button
                                type="button"
                                aria-label={t.deleteRowAria}
                                onClick={() => handleDeleteRow(row.id)}
                                className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-white/10 text-zinc-400 hover:text-rose-300 hover:border-rose-400/30 cursor-pointer"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          </section>
        </div>
      </main>

      {/* Доступная модалка просмотра чека (закрывается по Escape и клику по фону) */}
      {receiptModalItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="receipt-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setReceiptModalItem(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
        >
          <div className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#14181c] p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-white/[0.08] pb-3">
              <h3
                id="receipt-modal-title"
                className="text-sm font-bold text-white flex items-center gap-2"
              >
                <FolderCheck size={16} className="text-emerald-400" />
                <span>{t.modalTitle}</span>
              </h3>
              <button
                type="button"
                aria-label={t.modalCloseAria}
                onClick={() => setReceiptModalItem(null)}
                className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="rounded-xl border border-dashed border-white/20 bg-[#090b0c] p-5 text-center space-y-2">
              <Receipt size={30} className="mx-auto text-emerald-400" />
              <p className="text-xs font-mono text-zinc-300 tabular-nums">
                Receipt_{receiptModalItem.date.replace(/[: ]/g, '-')}.jpg
              </p>
              <p className="text-xs text-zinc-400">
                {t.modalItem}:{' '}
                <span className="text-white font-semibold">
                  {resolveText(receiptModalItem.description, lang)}
                </span>
              </p>
              <p className="text-base font-mono font-bold text-emerald-300 tabular-nums">
                {t.modalTotal}:{' '}
                {formatMoney(resolveAmount(receiptModalItem.amount, lang), lang)} (
                {resolveText(receiptModalItem.tag, lang)})
              </p>
              <p className="text-[11px] text-zinc-400 pt-2 leading-relaxed">
                {t.modalNote}
              </p>
            </div>

            <button
              type="button"
              onClick={() => setReceiptModalItem(null)}
              className="w-full min-h-[44px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-xs font-bold text-[#04130d] transition-colors cursor-pointer"
            >
              {t.modalClose}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}