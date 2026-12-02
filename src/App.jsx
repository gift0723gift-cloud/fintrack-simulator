import { useState, useEffect, useRef } from 'react';
import {
  Send,
  Paperclip,
  FileSpreadsheet,
  CheckCheck,
  Sparkles,
  Receipt,
  FolderCheck,
  BarChart3,
  Hash,
  Users,
  X,
  RotateCcw
} from 'lucide-react';

const INITIAL_EXPENSES = {
  alpha: [
    {
      id: 1,
      date: '2026-12-01 11:20',
      user: 'Alex',
      description: 'AWS Cloud Hosting (Dec)',
      amount: 140,
      tag: '#infra',
      receipt: true
    },
    {
      id: 2,
      date: '2026-12-01 15:45',
      user: 'Andrey',
      description: 'Figma Pro Team Seat',
      amount: 45,
      tag: '#design',
      receipt: false
    },
    {
      id: 3,
      date: '2026-12-02 09:10',
      user: 'Alex',
      description: 'Domain & SSL Renewal',
      amount: 32,
      tag: '#infra',
      receipt: true
    }
  ],
  beta: [
    {
      id: 4,
      date: '2026-12-01 14:05',
      user: 'Andrey',
      description: '3D Icon Pack License',
      amount: 68,
      tag: '#assets',
      receipt: true
    },
    {
      id: 5,
      date: '2026-12-02 12:30',
      user: 'Alex',
      description: 'Test Device Stand',
      amount: 55,
      tag: '#hardware',
      receipt: false
    }
  ]
};

const INITIAL_MESSAGES = {
  alpha: [
    {
      id: 'm1',
      sender: 'user',
      author: 'Alex',
      text: 'AWS Cloud Hosting (Dec) 140 #infra',
      hasReceipt: true,
      time: '11:20'
    },
    {
      id: 'm2',
      sender: 'bot',
      text: 'Logged to: Project Alpha\nAmount: $140\nItem: AWS Cloud Hosting (Dec)\nCategory: #infra\nReceipt: Saved to Google Drive',
      time: '11:20'
    },
    {
      id: 'm3',
      sender: 'user',
      author: 'Andrey',
      text: 'Figma Pro Team Seat 45 #design',
      hasReceipt: false,
      time: '15:45'
    },
    {
      id: 'm4',
      sender: 'bot',
      text: 'Logged to: Project Alpha\nAmount: $45\nItem: Figma Pro Team Seat\nCategory: #design',
      time: '15:45'
    }
  ],
  beta: [
    {
      id: 'b1',
      sender: 'user',
      author: 'Andrey',
      text: '3D Icon Pack License 68 #assets',
      hasReceipt: true,
      time: '14:05'
    },
    {
      id: 'b2',
      sender: 'bot',
      text: 'Logged to: Project Beta\nAmount: $68\nItem: 3D Icon Pack License\nCategory: #assets\nReceipt: Saved to Google Drive',
      time: '14:05'
    }
  ]
};

const QUICK_PROMPTS = [
  { label: 'Vercel Pro 20 #infra', text: 'Vercel Pro 20 #infra', receipt: false },
  { label: 'UI Kit 65 #design', text: 'UI Kit 65 #design', receipt: false },
  { label: '📸 Receipt: Hardware 210 #ops', text: 'Hardware 210 #ops', receipt: true },
  { label: '/menu', text: '/menu', receipt: false }
];

export default function App() {
  const [activeTopic, setActiveTopic] = useState('alpha');
  const [expenses, setExpenses] = useState(INITIAL_EXPENSES);
  const [messages, setMessages] = useState(INITIAL_MESSAGES);
  const [inputValue, setInputValue] = useState('');
  const [attachReceipt, setAttachReceipt] = useState(false);
  const [highlightedRowId, setHighlightedRowId] = useState(null);
  const [receiptModalItem, setReceiptModalItem] = useState(null);

  const chatEndRef = useRef(null);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, activeTopic]);

  const currentTopicName = activeTopic === 'alpha' ? 'Project Alpha' : 'Project Beta';
  const currentThreadId = activeTopic === 'alpha' ? 7 : 5;
  const currentRows = expenses[activeTopic];
  const currentMessages = messages[activeTopic];

  const totalSpent = currentRows.reduce((sum, item) => sum + item.amount, 0);
  const receiptsCount = currentRows.filter((item) => item.receipt).length;

  const categoryTotals = currentRows.reduce((acc, item) => {
    acc[item.tag] = (acc[item.tag] || 0) + item.amount;
    return acc;
  }, {});

  const getCurrentTime = () => {
    const now = new Date();
    return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  };

  const getFullTimestamp = () => {
    const now = new Date();
    const date = now.toISOString().split('T')[0];
    return `${date} ${getCurrentTime()}`;
  };

  const parseExpenseText = (rawText) => {
    const hashtagMatch = rawText.match(/#\S+/);
    let tag = '#general';
    let cleanText = rawText;

    if (hashtagMatch) {
      tag = hashtagMatch[0].toLowerCase();
      cleanText = rawText.replace(hashtagMatch[0], '').trim();
    }

    const numbers = cleanText.match(/\d+(\.\d+)?/);
    if (!numbers) return { amount: 0, description: cleanText, tag };

    const amount = Math.round(parseFloat(numbers[0]) * 100) / 100;
    let description = cleanText.replace(numbers[0], '').trim();
    description = description.replace(/^(\$|usd|eur)\.?\s*/i, '').trim();
    if (!description) description = 'General expense';

    return { amount, description, tag };
  };

  const handleSendMessage = (overrideText = null, overrideReceipt = null) => {
    const textToProcess = (overrideText !== null ? overrideText : inputValue).trim();
    const withReceipt = overrideReceipt !== null ? overrideReceipt : attachReceipt;

    if (!textToProcess) return;

    const timeNow = getCurrentTime();
    const userMsg = {
      id: `u-${Date.now()}`,
      sender: 'user',
      author: 'Andrey',
      text: textToProcess,
      hasReceipt: withReceipt,
      time: timeNow
    };

    setMessages((prev) => ({
      ...prev,
      [activeTopic]: [...prev[activeTopic], userMsg]
    }));

    if (overrideText === null) {
      setInputValue('');
      setAttachReceipt(false);
    }

    // Simulate webhook processing delay
    setTimeout(() => {
      if (textToProcess === '/menu' || textToProcess.toLowerCase() === 'menu') {
        const menuMsg = {
          id: `b-${Date.now()}`,
          sender: 'bot',
          text: `${currentTopicName} — Expense Dashboard\nSelect a reporting period:`,
          isMenu: true,
          time: getCurrentTime()
        };
        setMessages((prev) => ({
          ...prev,
          [activeTopic]: [...prev[activeTopic], menuMsg]
        }));
        return;
      }

      if (textToProcess.startsWith('/debug')) {
        const debugMsg = {
          id: `b-${Date.now()}`,
          sender: 'bot',
          text: `SETUP DIAGNOSTICS:\nUser ID: 5789223990\nTopic: ${currentTopicName} (Thread ID: ${currentThreadId})`,
          time: getCurrentTime()
        };
        setMessages((prev) => ({
          ...prev,
          [activeTopic]: [...prev[activeTopic], debugMsg]
        }));
        return;
      }

      const parsed = parseExpenseText(textToProcess);

      if (parsed.amount > 0) {
        const newRowId = Date.now();
        const newRow = {
          id: newRowId,
          date: getFullTimestamp(),
          user: 'Andrey',
          description: parsed.description,
          amount: parsed.amount,
          tag: parsed.tag,
          receipt: withReceipt
        };

        setExpenses((prev) => ({
          ...prev,
          [activeTopic]: [newRow, ...prev[activeTopic]]
        }));

        setHighlightedRowId(newRowId);
        setTimeout(() => setHighlightedRowId(null), 1800);

        let replyText = `Logged to: ${currentTopicName}\nAmount: $${parsed.amount}\nItem: ${parsed.description}\nCategory: ${parsed.tag}`;
        if (withReceipt) {
          replyText += '\nReceipt: Uploaded to Google Drive';
        }

        const botMsg = {
          id: `b-${Date.now() + 1}`,
          sender: 'bot',
          text: replyText,
          time: getCurrentTime()
        };

        setMessages((prev) => ({
          ...prev,
          [activeTopic]: [...prev[activeTopic], botMsg]
        }));
      } else {
        const errMsg = {
          id: `b-${Date.now() + 1}`,
          sender: 'bot',
          text: 'Could not detect an amount. Try format: Server hosting 45 #infra',
          isError: true,
          time: getCurrentTime()
        };
        setMessages((prev) => ({
          ...prev,
          [activeTopic]: [...prev[activeTopic], errMsg]
        }));
      }
    }, 320);
  };

  const handleGenerateReport = (days) => {
    const byUser = currentRows.reduce((acc, row) => {
      acc[row.user] = (acc[row.user] || 0) + row.amount;
      return acc;
    }, {});

    let reportLines = [`${currentTopicName} — ${days}-Day Summary\n`];
    reportLines.push('By Team Member:');
    Object.entries(byUser).forEach(([user, sum]) => {
      reportLines.push(`  • ${user}: $${sum}`);
    });

    reportLines.push('\nBy Category:');
    Object.entries(categoryTotals).forEach(([tag, sum]) => {
      reportLines.push(`  • ${tag}: $${sum}`);
    });

    reportLines.push(`\nTotal Spent: $${totalSpent}`);

    const reportMsg = {
      id: `rep-${Date.now()}`,
      sender: 'bot',
      text: reportLines.join('\n'),
      time: getCurrentTime()
    };

    setMessages((prev) => ({
      ...prev,
      [activeTopic]: [...prev[activeTopic], reportMsg]
    }));
  };

  const handleResetDemo = () => {
    setExpenses(INITIAL_EXPENSES);
    setMessages(INITIAL_MESSAGES);
    setInputValue('');
    setAttachReceipt(false);
  };

  return (
    <div className="min-h-screen bg-[#09090d] text-stone-100 relative overflow-x-hidden selection:bg-indigo-500 selection:text-white">
      {/* Ambient Background Glows */}
      <div className="fixed -top-32 -left-24 w-96 h-96 rounded-full bg-indigo-600/20 blur-[130px] pointer-events-none" />
      <div className="fixed bottom-0 right-0 w-[28rem] h-[28rem] rounded-full bg-emerald-500/10 blur-[140px] pointer-events-none" />

      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0c0c12]/80 backdrop-blur-xl px-4 py-3">
        <div className="mx-auto max-w-7xl flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400">
              <Sparkles size={18} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-bold tracking-tight text-white">
                  FinTrack Bot Simulator
                </h1>
                <span className="rounded-md bg-emerald-500/15 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                  Interactive Sandbox
                </span>
              </div>
              <p className="text-xs text-stone-400">
                Telegram Forum Topics → Google Apps Script Webhook → Google Sheets &amp; Drive
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleResetDemo}
            className="flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] hover:bg-white/[0.08] px-3 py-1.5 text-xs font-medium text-stone-300 transition-colors"
          >
            <RotateCcw size={13} />
            <span>Reset Sandbox</span>
          </button>
        </div>
      </header>

      {/* Main Split Workspace */}
      <main className="relative z-10 mx-auto max-w-7xl px-4 py-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* LEFT PANEL: Simulated Telegram Forum Client (5 cols) */}
          <section className="lg:col-span-5 rounded-3xl border border-white/10 bg-white/[0.03] backdrop-blur-xl shadow-2xl overflow-hidden flex flex-col h-[680px]">
            {/* Telegram Header */}
            <div className="border-b border-white/10 bg-[#12131c]/90 px-4 py-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-sm font-bold text-white flex items-center gap-2">
                    FinTrack Workspace
                    <span className="text-[11px] font-normal text-stone-400">2 members</span>
                  </h2>
                  <p className="text-[11px] text-indigo-400">
                    Topic #{currentThreadId}: {currentTopicName}
                  </p>
                </div>
                <span className="text-[11px] rounded-lg bg-white/5 border border-white/10 px-2 py-1 text-stone-400 font-mono">
                  thread_id: {currentThreadId}
                </span>
              </div>

              {/* Forum Topic Switcher Tabs */}
              <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-xl bg-black/40 p-1 border border-white/5">
                <button
                  type="button"
                  onClick={() => setActiveTopic('alpha')}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition-all ${
                    activeTopic === 'alpha'
                      ? 'bg-indigo-500 text-white shadow'
                      : 'text-stone-400 hover:text-stone-200'
                  }`}
                >
                  <Hash size={13} />
                  <span>Project Alpha</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTopic('beta')}
                  className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold transition-all ${
                    activeTopic === 'beta'
                      ? 'bg-indigo-500 text-white shadow'
                      : 'text-stone-400 hover:text-stone-200'
                  }`}
                >
                  <Hash size={13} />
                  <span>Project Beta</span>
                </button>
              </div>
            </div>

            {/* Chat Messages Stream */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 scrollbar-none">
              {currentMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.sender === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed border ${
                      msg.sender === 'user'
                        ? 'bg-indigo-600/90 border-indigo-400/30 text-white rounded-br-sm'
                        : msg.isError
                        ? 'bg-rose-950/70 border-rose-500/30 text-rose-200 rounded-bl-sm'
                        : 'bg-[#181924] border-white/10 text-stone-200 rounded-bl-sm'
                    }`}
                  >
                    {msg.sender === 'user' && (
                      <div className="text-[10px] font-semibold text-indigo-200 mb-1">
                        {msg.author}
                      </div>
                    )}
                    {msg.sender === 'bot' && (
                      <div className="text-[10px] font-bold text-emerald-400 mb-1">
                        FinTrack Bot
                      </div>
                    )}

                    {msg.hasReceipt && (
                      <div className="mb-2 flex items-center gap-2 rounded-xl bg-black/30 border border-white/10 px-2.5 py-2 text-[11px] text-indigo-100">
                        <Receipt size={15} className="text-amber-300 shrink-0" />
                        <span>receipt_photo.jpg (Attached)</span>
                      </div>
                    )}

                    <p className="whitespace-pre-line">{msg.text}</p>

                    {msg.isMenu && (
                      <div className="mt-2.5 space-y-1.5 pt-2 border-t border-white/10">
                        <button
                          type="button"
                          onClick={() => handleGenerateReport(7)}
                          className="w-full rounded-xl bg-white/10 hover:bg-white/15 py-1.5 px-3 text-center text-[11px] font-semibold text-white transition-colors"
                        >
                          📅 Last 7 Days Report
                        </button>
                        <button
                          type="button"
                          onClick={() => handleGenerateReport(30)}
                          className="w-full rounded-xl bg-white/10 hover:bg-white/15 py-1.5 px-3 text-center text-[11px] font-semibold text-white transition-colors"
                        >
                          📊 Last 30 Days Report
                        </button>
                      </div>
                    )}

                    <div className="mt-1 flex items-center justify-end gap-1 text-[10px] opacity-60">
                      <span>{msg.time}</span>
                      {msg.sender === 'user' && <CheckCheck size={12} />}
                    </div>
                  </div>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>

            {/* Quick Test Chips */}
            <div className="border-t border-white/10 bg-[#101118] px-3 py-2">
              <div className="text-[10px] uppercase tracking-wider text-stone-500 mb-1.5 font-semibold">
                One-Click Test Commands:
              </div>
              <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                {QUICK_PROMPTS.map((chip) => (
                  <button
                    key={chip.label}
                    type="button"
                    onClick={() => handleSendMessage(chip.text, chip.receipt)}
                    className="shrink-0 rounded-lg border border-white/10 bg-white/[0.04] hover:bg-indigo-500/20 hover:border-indigo-500/40 px-2.5 py-1 text-[11px] text-stone-300 transition-colors"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Message Input Bar */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
              className="border-t border-white/10 bg-[#12131c] p-3 flex items-center gap-2"
            >
              <button
                type="button"
                onClick={() => setAttachReceipt((prev) => !prev)}
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                  attachReceipt
                    ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                    : 'bg-white/5 border-white/10 text-stone-400 hover:text-white'
                }`}
                title="Toggle receipt photo attachment"
              >
                <Paperclip size={16} />
              </button>

              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="Type expense (e.g. Server 85 #infra) or /menu..."
                className="flex-1 rounded-xl border border-white/10 bg-black/40 px-3 py-2 text-xs text-white placeholder-stone-500 focus:border-indigo-400 focus:outline-none"
              />

              <button
                type="submit"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500 hover:bg-indigo-400 text-white shadow-lg shadow-indigo-500/25 transition-all active:scale-95"
                title="Send message"
              >
                <Send size={15} />
              </button>
            </form>
          </section>

          {/* RIGHT PANEL: Live Google Sheets & Drive Output (7 cols) */}
          <section className="lg:col-span-7 space-y-5">
            {/* KPI Summary Cards */}
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur-xl p-4">
                <div className="flex items-center justify-between text-xs text-stone-400">
                  <span>Sheet Total</span>
                  <FileSpreadsheet size={15} className="text-emerald-400" />
                </div>
                <p className="mt-2 text-2xl font-extrabold text-white">${totalSpent}</p>
                <p className="mt-1 text-[11px] text-emerald-400">Tab: {currentTopicName}</p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur-xl p-4">
                <div className="flex items-center justify-between text-xs text-stone-400">
                  <span>Logged Rows</span>
                  <Users size={15} className="text-indigo-400" />
                </div>
                <p className="mt-2 text-2xl font-extrabold text-white">{currentRows.length}</p>
                <p className="mt-1 text-[11px] text-stone-400">Auto-synced via webhook</p>
              </div>

              <div className="rounded-2xl border border-white/10 bg-white/[0.03] backdrop-blur-xl p-4">
                <div className="flex items-center justify-between text-xs text-stone-400">
                  <span>Drive Receipts</span>
                  <FolderCheck size={15} className="text-amber-400" />
                </div>
                <p className="mt-2 text-2xl font-extrabold text-white">{receiptsCount}</p>
                <p className="mt-1 text-[11px] text-stone-400">Archived JPG links</p>
              </div>
            </div>

            {/* Category Breakdown Bar */}
            <div className="rounded-3xl border border-white/10 bg-white/[0.03] backdrop-blur-xl p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-stone-300 flex items-center gap-2">
                  <BarChart3 size={15} className="text-indigo-400" />
                  Category Breakdown ({currentTopicName})
                </h3>
                <span className="text-xs text-stone-400">Live formula aggregation</span>
              </div>

              <div className="flex flex-wrap gap-2">
                {Object.entries(categoryTotals).map(([tag, amount]) => {
                  const pct = totalSpent > 0 ? Math.round((amount / totalSpent) * 100) : 0;
                  return (
                    <div
                      key={tag}
                      className="flex-1 min-w-[130px] rounded-2xl border border-white/10 bg-black/30 p-3"
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-indigo-300">{tag}</span>
                        <span className="font-bold text-white">${amount}</span>
                      </div>
                      <div className="mt-2 h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-indigo-500 transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="mt-1 block text-[10px] text-stone-500">{pct}% of total</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Live Google Sheets Ledger Table */}
            <div className="rounded-3xl border border-white/10 bg-white/[0.03] backdrop-blur-xl overflow-hidden shadow-2xl">
              <div className="border-b border-white/10 bg-[#12131c]/90 px-5 py-3.5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
                  <h3 className="text-xs font-bold text-white">
                    Google Sheets Ledger — Tab &ldquo;{currentTopicName}&rdquo;
                  </h3>
                </div>
                <span className="text-[11px] text-stone-400 font-mono">Columns A → H</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/10 bg-black/30 text-[11px] uppercase text-stone-400">
                    <tr>
                      <th className="py-2.5 px-4">Timestamp</th>
                      <th className="py-2.5 px-3">User</th>
                      <th className="py-2.5 px-3">Description</th>
                      <th className="py-2.5 px-3">Amount</th>
                      <th className="py-2.5 px-3">Tag</th>
                      <th className="py-2.5 px-4 text-right">Drive Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {currentRows.map((row) => (
                      <tr
                        key={row.id}
                        className={`transition-colors duration-700 ${
                          highlightedRowId === row.id
                            ? 'bg-emerald-500/20'
                            : 'hover:bg-white/[0.02]'
                        }`}
                      >
                        <td className="py-3 px-4 font-mono text-[11px] text-stone-400 whitespace-nowrap">
                          {row.date}
                        </td>
                        <td className="py-3 px-3 font-medium text-stone-200">{row.user}</td>
                        <td className="py-3 px-3 text-stone-200">{row.description}</td>
                        <td className="py-3 px-3 font-bold text-emerald-400">${row.amount}</td>
                        <td className="py-3 px-3">
                          <span className="rounded-md bg-indigo-500/15 border border-indigo-500/30 px-2 py-0.5 text-[11px] text-indigo-300">
                            {row.tag}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          {row.receipt ? (
                            <button
                              type="button"
                              onClick={() => setReceiptModalItem(row)}
                              className="inline-flex items-center gap-1 rounded-lg bg-amber-500/15 border border-amber-500/30 px-2 py-1 text-[11px] font-medium text-amber-300 hover:bg-amber-500/25 transition-colors"
                            >
                              <Receipt size={12} />
                              <span>View JPG</span>
                            </button>
                          ) : (
                            <span className="text-stone-600">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </div>
      </main>

      {/* Receipt Preview Modal */}
      {receiptModalItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-md p-4">
          <div className="w-full max-w-sm rounded-3xl border border-white/15 bg-[#151621] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h4 className="text-sm font-bold text-white flex items-center gap-2">
                <FolderCheck size={16} className="text-amber-400" />
                Google Drive Archived Receipt
              </h4>
              <button
                type="button"
                onClick={() => setReceiptModalItem(null)}
                className="rounded-lg p-1 text-stone-400 hover:bg-white/10 hover:text-white"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mt-4 rounded-2xl border border-dashed border-white/20 bg-black/40 p-5 text-center space-y-2">
              <Receipt size={32} className="mx-auto text-amber-400" />
              <p className="text-xs font-mono text-stone-300">
                Receipt_{receiptModalItem.date.replace(/[: ]/g, '-')}.jpg
              </p>
              <p className="text-xs text-stone-400">
                Item: <span className="text-white font-semibold">{receiptModalItem.description}</span>
              </p>
              <p className="text-sm font-bold text-emerald-400">
                Total: ${receiptModalItem.amount} ({receiptModalItem.tag})
              </p>
              <p className="text-[11px] text-stone-500 pt-2">
                Automatically downloaded via Telegram Bot API and shared with link permissions.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setReceiptModalItem(null)}
              className="mt-4 w-full rounded-xl bg-indigo-500 hover:bg-indigo-400 py-2.5 text-xs font-bold text-white transition-colors"
            >
              Close Preview
            </button>
          </div>
        </div>
      )}
    </div>
  );
}