import React, { useEffect, useRef, useState } from 'react';
import api from '../api';

const welcome = { role: 'assistant', text: 'Hi! I’m Xiao Yue. Ask me how to use the forum, or describe an item you lost or found.' };

export default function XiaoYue() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([welcome]);
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const end = useRef(null);
  useEffect(() => {
    end.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, busy]);
  const send = async (text = value) => {
    const message = text.trim();
    if (!message || busy) return;
    setValue(''); setError(''); setMessages(old => [...old, { role: 'user', text: message }]); setBusy(true);
    try {
      const response = await api.post('/ai/chat', { message });
      setMessages(old => [...old, { role: 'assistant', text: response.data.reply || 'Sorry, I could not prepare a response.' }]);
    } catch (e) {
      const status = e.response?.status;
      setError(status === 401 ? 'Please log in to chat with Xiao Yue.' : (e.response?.data?.message || 'Xiao Yue is unavailable right now. Please try again.'));
    } finally { setBusy(false); }
  };
  return <aside className="xy-assistant" aria-label="Xiao Yue assistant">
    {open && <section className="xy-window" aria-label="Chat with Xiao Yue">
      <header><div><strong>小月 · Xiao Yue</strong><small>JSNU Lost &amp; Found assistant</small></div><button onClick={() => setOpen(false)} aria-label="Close chat">×</button></header>
      <div className="xy-messages">{messages.map((m, i) => <div key={i} className={`xy-message ${m.role}`}>{m.text}</div>)}{busy && <div className="xy-message assistant xy-typing">Xiao Yue is thinking…</div>}<div ref={end}/></div>
      {messages.length === 1 && <div className="xy-suggestions">{['How do I report a lost item?', 'I lost my wallet', '我丢了东西'].map(q => <button key={q} onClick={() => send(q)}>{q}</button>)}</div>}
      {error && <p className="xy-error" role="alert">{error}</p>}
      <form className="xy-input" onSubmit={e => { e.preventDefault(); send(); }}><input value={value} onChange={e => setValue(e.target.value)} maxLength={2000} placeholder="Describe an item or ask a question…" aria-label="Message Xiao Yue"/><button disabled={busy || !value.trim()}>Send</button></form>
    </section>}
    <button className="xy-launch" onClick={() => setOpen(v => !v)} aria-expanded={open}>☾ <span>Xiao Yue</span></button>
  </aside>;
}
