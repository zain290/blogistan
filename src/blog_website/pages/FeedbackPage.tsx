import React, { useContext, useState } from 'react';
import { motion } from 'framer-motion';
import { ThemeContext } from '../App';
import { useSeoHead } from '../hooks/useSeoHead';

export interface FeedbackPageProps {
  onSubmitted?: () => void;
}

export default function FeedbackPage({ onSubmitted }: FeedbackPageProps) {
  const { theme } = useContext(ThemeContext);
  useSeoHead({ type: 'static', title: 'Feedback — Blogistan', description: 'Share your feedback, suggestions, or bug reports with the Blogistan team. We review every message.', url: '/feedback' });
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const containerVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, staggerChildren: 0.1 },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, x: -10 },
    visible: { opacity: 1, x: 0 },
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');
    setSuccess(false);

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      message: form.message.trim(),
    };

    if (!payload.message) {
      setError('Please write your feedback.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || 'Failed to send feedback');
      }
      setSuccess(true);
      setForm({ name: '', email: '', message: '' });
      if (onSubmitted) {
        window.requestAnimationFrame(() => onSubmitted());
      }
    } catch (err: any) {
      setError(err?.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={containerVariants}
      style={{ maxWidth: 900, margin: '0 auto', padding: '60px 20px 100px', fontFamily: "'Inter', sans-serif" }}
    >
      <motion.h1
        variants={itemVariants}
        style={{ fontSize: 'clamp(32px, 5vw, 48px)', fontWeight: 700, marginBottom: 18, color: theme.text, letterSpacing: '-0.02em' }}
      >
        Feedback
      </motion.h1>

      <motion.p
        variants={itemVariants}
        style={{ fontSize: 18, color: theme.muted, marginBottom: 36, lineHeight: 1.8 }}
      >
        We use your feedback to improve ForMe Ai. Share bugs, ideas, or suggestions and we’ll review every message.
      </motion.p>

      <motion.form
        variants={itemVariants}
        onSubmit={handleSubmit}
        style={{
          background: theme.whiteAlt,
          borderRadius: 28,
          padding: '28px',
          border: `1px solid ${theme.grayBorderSoft}`,
          display: 'grid',
          gap: 16,
        }}
      >
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
          <input
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="Your name (optional)"
            style={{
              width: '100%',
              padding: '14px 16px',
              borderRadius: 14,
              border: `1px solid ${theme.grayBorder}`,
              background: theme.white,
              color: theme.text,
              fontSize: 15,
              outline: 'none',
            }}
          />
          <input
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            placeholder="Email (optional)"
            style={{
              width: '100%',
              padding: '14px 16px',
              borderRadius: 14,
              border: `1px solid ${theme.grayBorder}`,
              background: theme.white,
              color: theme.text,
              fontSize: 15,
              outline: 'none',
            }}
          />
        </div>

        <textarea
          name="message"
          value={form.message}
          onChange={handleChange}
          placeholder="Your feedback..."
          rows={6}
          style={{
            width: '100%',
            padding: '14px 16px',
            borderRadius: 16,
            border: `1px solid ${theme.grayBorder}`,
            background: theme.white,
            color: theme.text,
            fontSize: 15,
            outline: 'none',
            resize: 'vertical',
          }}
          required
        />

        {error ? (
          <p style={{ margin: 0, color: '#b91c1c', fontSize: 13 }}>{error}</p>
        ) : success ? (
          <p style={{ margin: 0, color: '#059669', fontSize: 13 }}>Thanks! Your feedback has been sent.</p>
        ) : null}

        <button
          type="submit"
          disabled={loading}
          style={{
            padding: '14px 18px',
            borderRadius: 16,
            border: 'none',
            background: theme.primary,
            color: '#fff',
            fontWeight: 700,
            cursor: loading ? 'not-allowed' : 'pointer',
            opacity: loading ? 0.7 : 1,
          }}
        >
          {loading ? 'Sending...' : 'Send Feedback'}
        </button>
      </motion.form>

      <motion.div variants={itemVariants} style={{ textAlign: 'center', marginTop: 32 }}>
        <p style={{ fontSize: 13, color: theme.muted }}>
          We never sell your data. Feedback is stored only to improve the product.
        </p>
      </motion.div>
    </motion.div>
  );
}

