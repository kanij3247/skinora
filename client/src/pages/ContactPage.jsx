import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { api } from '../api/backendApi.js';

export default function ContactPage() {
  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    subject: 'Routine Guidance',
    message: ''
  });
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSending(true);
    setFeedback('');
    setError('');
    try {
      const res = await api.sendContact(form);
      setFeedback(res.message);
      setForm({ name: '', phone: '', email: '', subject: 'Routine Guidance', message: '' });
    } catch (err) {
      setError(err.message || 'Could not send message.');
    } finally {
      setSending(false);
    }
  };

  const whatsappUrl = `https://wa.me/8801900000000?text=${encodeURIComponent(
    `Hi Skinora (${form.subject}): ${form.message || 'I would like skincare routine advice.'}`
  )}`;

  return (
    <div className="wrap" style={{ paddingBottom: 72 }}>
      <nav className="breadcrumb">
        <Link to="/">Home</Link>
        <span>/</span>
        <span>Contact</span>
      </nav>

      <div className="page-head">
        <div className="eyebrow">Personal Skincare Desk</div>
        <h1>Contact Us</h1>
        <p style={{ margin: 0, color: 'var(--muted)', maxWidth: 580 }}>
          Ask about ingredients, routine pairing, or an existing Cash on Delivery parcel.
        </p>
      </div>

      <div style={{ maxWidth: 760, margin: '0 auto', paddingTop: 34 }}>
        <form
          onSubmit={handleSubmit}
          style={{
            background: 'var(--cream)',
            border: '1px solid var(--line)',
            padding: 28
          }}
        >
          <h2 style={{ fontFamily: 'var(--font-heading)', color: 'var(--wine)', margin: '0 0 18px', fontWeight: 500 }}>
            Send a message
          </h2>

          {feedback && (
            <div style={{ background: '#e7f3eb', border: '1px solid #9ec8ab', padding: 12, marginBottom: 14, fontSize: 13.5 }}>
              {feedback}
            </div>
          )}
          {error && (
            <div style={{ background: '#f8e3e5', border: '1px solid #dca7ad', padding: 12, marginBottom: 14, fontSize: 13.5 }}>
              {error}
            </div>
          )}

          <div className="field">
            <label htmlFor="c-name">Full name *</label>
            <input
              id="c-name"
              className="input"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div className="field">
              <label htmlFor="c-phone">Mobile number</label>
              <input
                id="c-phone"
                className="input"
                placeholder="01XXXXXXXXX"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </div>
            <div className="field">
              <label htmlFor="c-email">Email</label>
              <input
                id="c-email"
                type="email"
                className="input"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>
          </div>

          <div className="field">
            <label htmlFor="c-subj">Topic</label>
            <select
              id="c-subj"
              className="select"
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
            >
              <option>Routine Guidance</option>
              <option>Order Status</option>
              <option>Product Authenticity</option>
              <option>General Inquiry</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="c-msg">Message *</label>
            <textarea
              id="c-msg"
              className="textarea"
              rows={4}
              required
              placeholder="Tell us your skin type, current routine, or order number..."
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            <button type="submit" className="btn btn-wine" disabled={sending}>
              {sending ? 'Sending...' : 'Send message'}
            </button>
            <a href={whatsappUrl} target="_blank" rel="noreferrer" className="btn btn-outline">
              <MessageCircle size={15} /> Send via WhatsApp
            </a>
          </div>
        </form>
      </div>
    </div>
  );
}
