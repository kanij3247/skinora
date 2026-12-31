import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { MessageCircle, Send, Sparkles, X } from 'lucide-react';
import { api } from '../api/backendApi.js';
import { formatTaka } from '../context/ShoppingCartContext.jsx';

/**
 * "Ask Skinora": the round button at the bottom right and the AI chat that opens from it.
 * The questions go to our own server (POST /api/ai/chat), which asks Google Gemini.
 * The rules for the AI are in server/src/services/aiChatService.js.
 * The conversation lives only in this page: a refresh clears it, and nothing is saved.
 */
const GREETING =
  "Hello! Tell me about your skin and I'll suggest products from our shop. আপনি বাংলাতেও লিখতে পারেন।";
const EXAMPLES = ['আমার ত্বক তৈলাক্ত, ব্রণ হয়। কী ব্যবহার করব?', 'Which moisturizer is good for dry skin?', 'How much is delivery?'];

function ProductSuggestion({ product, onOpen }) {
  return (
    <Link to={`/product/${product.slug}`} className="aichat-product" onClick={onOpen}>
      {product.image && <img src={product.image} alt="" onError={(e) => (e.target.style.visibility = 'hidden')} />}
      <span>
        <small>{product.brand}</small>
        <strong>{product.name}</strong>
        <span className="aichat-product-price">
          {product.manySizes ? 'From ' : ''}
          {formatTaka(product.price)}
          {product.discountPercent > 0 && ` · ${product.discountPercent}% off`}
        </span>
      </span>
    </Link>
  );
}

export default function AiChatBox() {
  const { pathname } = useLocation();
  const [config, setConfig] = useState({ enabled: false, maxLength: 500 });
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]); // { role: 'user' | 'assistant', text, products?, error? }
  const [question, setQuestion] = useState('');
  const [waiting, setWaiting] = useState(false);
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const buttonRef = useRef(null);

  useEffect(() => {
    api.getAiChatConfig().then(setConfig).catch(() => {});
  }, []);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    // Show the last question at the top, with its answer below it
    const list = listRef.current;
    const questions = list?.querySelectorAll('.is-user');
    if (questions?.length) list.scrollTop = questions[questions.length - 1].offsetTop - list.offsetTop - 12;
  }, [messages, waiting, open]);

  // Not shown when no Gemini key is set, nor in the Admin Dashboard
  if (!config.enabled || pathname.startsWith('/admin')) return null;

  const close = () => {
    setOpen(false);
    buttonRef.current?.focus();
  };

  const ask = async (text) => {
    const clean = text.trim();
    if (!clean || waiting) return;
    const asked = [...messages, { role: 'user', text: clean }];
    setMessages(asked);
    setQuestion('');
    setWaiting(true);
    try {
      const answer = await api.askAi(asked.filter((m) => !m.error).map(({ role, text: t }) => ({ role, text: t })));
      setMessages([...asked, { role: 'assistant', text: answer.reply, products: answer.products }]);
    } catch (err) {
      const message = err.status ? err.message : 'No connection. Please check your internet and try again.';
      setMessages([...asked, { role: 'assistant', text: message, error: true }]);
    } finally {
      setWaiting(false);
    }
  };

  // On a phone the chat covers the page, so it closes when a product is opened
  const openProduct = () => {
    if (window.matchMedia('(max-width: 640px)').matches) setOpen(false);
  };

  return (
    <div className="aichat">
      {open && (
        <section
          className="aichat-panel"
          role="dialog"
          aria-label="Ask Skinora, AI assistant"
          onKeyDown={(e) => e.key === 'Escape' && close()}
        >
          <header className="aichat-head">
            <span>
              <strong>
                <Sparkles size={15} aria-hidden="true" /> Ask Skinora
              </strong>
              <small>AI skincare assistant</small>
            </span>
            <button type="button" onClick={close} aria-label="Close chat">
              <X size={19} />
            </button>
          </header>

          <div className="aichat-list" ref={listRef} role="log" aria-live="polite">
            <p className="aichat-msg is-assistant">{GREETING}</p>
            {messages.map((m, i) => (
              <React.Fragment key={i}>
                <p className={`aichat-msg is-${m.role}${m.error ? ' is-error' : ''}`}>{m.text}</p>
                {m.products?.length > 0 && (
                  <div className="aichat-products">
                    {m.products.map((p) => (
                      <ProductSuggestion key={p.slug} product={p} onOpen={openProduct} />
                    ))}
                  </div>
                )}
              </React.Fragment>
            ))}
            {waiting && (
              <p className="aichat-msg is-assistant aichat-typing" aria-label="Writing an answer">
                <i /> <i /> <i />
              </p>
            )}
            {messages.length === 0 && (
              <div className="aichat-examples">
                {EXAMPLES.map((e) => (
                  <button type="button" key={e} onClick={() => ask(e)}>
                    {e}
                  </button>
                ))}
              </div>
            )}
          </div>

          <form
            className="aichat-form"
            onSubmit={(e) => {
              e.preventDefault();
              ask(question);
            }}
          >
            <input
              ref={inputRef}
              type="text"
              value={question}
              maxLength={config.maxLength}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Type your question…"
              aria-label="Your question"
              autoComplete="off"
            />
            <button type="submit" disabled={waiting || !question.trim()} aria-label="Send">
              <Send size={17} />
            </button>
          </form>
          <p className="aichat-note">
            Answers come from AI (Google Gemini) and can be wrong. Not medical advice. For ages 18+. Please don't share
            personal details.
          </p>
        </section>
      )}

      <button
        type="button"
        ref={buttonRef}
        className="aichat-button"
        onClick={() => (open ? close() : setOpen(true))}
        aria-expanded={open}
        aria-label={open ? 'Close AI assistant' : 'Ask Skinora, AI assistant'}
      >
        {open ? <X size={22} /> : <MessageCircle size={22} />}
        {!open && <span>Ask AI</span>}
      </button>
    </div>
  );
}
