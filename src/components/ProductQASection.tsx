import React, { useEffect, useState } from 'react';
import { MessageCircleQuestion, Send } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { isApiEnabled } from '../services/api';
import { questionsSyncService } from '../services/syncServices';
import {
  createProductQuestion,
  loadProductQuestions,
  type ProductQuestion,
  saveProductQuestions,
} from '../utils/productQaAndPayments';

interface ProductQASectionProps {
  productId: string;
  productName: string;
  defaultName?: string;
  defaultEmail?: string;
}

export const ProductQASection: React.FC<ProductQASectionProps> = ({
  productId,
  productName,
  defaultName = '',
  defaultEmail = '',
}) => {
  const { t } = useLanguage();
  const [questions, setQuestions] = useState<ProductQuestion[]>(() => loadProductQuestions());
  const [formOpen, setFormOpen] = useState(false);
  const [authorName, setAuthorName] = useState(defaultName);
  const [authorEmail, setAuthorEmail] = useState(defaultEmail);
  const [questionText, setQuestionText] = useState('');
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setAuthorName((prev) => prev || defaultName);
    setAuthorEmail((prev) => prev || defaultEmail);
  }, [defaultName, defaultEmail]);

  useEffect(() => {
    if (!isApiEnabled()) return;
    let active = true;
    questionsSyncService
      .list(productId)
      .then((remote) => {
        if (!active || !remote) return;
        setQuestions((prev) => {
          const otherProducts = prev.filter((q) => q.productId !== productId);
          const merged = [...remote, ...otherProducts];
          saveProductQuestions(merged);
          return merged;
        });
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [productId]);

  const productQuestions = questions.filter(
    (q) => q.productId === productId && q.isPublished
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const res = createProductQuestion(questions, {
      productId,
      authorName,
      authorEmail,
      question: questionText,
    });
    if (!res.ok) {
      setFeedback({ ok: false, text: res.error });
      return;
    }

    setSubmitting(true);
    try {
      let saved = res.added;
      if (isApiEnabled()) {
        try {
          const remote = await questionsSyncService.create({
            productId,
            authorName: authorName.trim(),
            authorEmail: authorEmail.trim() || undefined,
            question: questionText.trim(),
          });
          if (remote) saved = remote;
        } catch {
          // Keep local entry when backend is offline or unavailable.
        }
      }

      const next = [saved, ...questions.filter((q) => q.id !== saved.id)];
      setQuestions(next);
      saveProductQuestions(next);
      setQuestionText('');
      setFormOpen(false);
      setFeedback({ ok: true, text: t('qa.submitted') });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="product-qa"
      className="mt-20 border-t border-[#E5E5E5] pt-14"
      aria-label={t('qa.heading')}
    >
      <div className="flex flex-wrap items-end justify-between gap-4 mb-7">
        <div>
          <h2 className="font-display text-3xl sm:text-4xl font-extrabold uppercase tracking-tight text-black">
            {t('qa.heading')} ({productQuestions.length})
          </h2>
          <p className="mt-1 text-sm text-[#666666]">
            {t('qa.subtitle')} — {productName}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setFormOpen((prev) => !prev);
            setFeedback(null);
          }}
          className="inline-flex h-10 items-center gap-2 border border-black bg-white px-5 text-xs font-bold uppercase tracking-wider text-black hover:bg-black hover:text-white transition-colors cursor-pointer"
        >
          <MessageCircleQuestion className="h-4 w-4" />
          {t('qa.askButton')}
        </button>
      </div>

      {feedback && (
        <p
          role="status"
          className={`mb-5 text-xs font-medium ${feedback.ok ? 'text-[#467867]' : 'text-red-600'}`}
        >
          {feedback.text}
        </p>
      )}

      {formOpen && (
        <form
          onSubmit={handleSubmit}
          className="mb-8 border border-[#E5E5E5] bg-[#FAFAFA] p-5 sm:p-6 space-y-4"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="qa-author-name"
                className="block text-xs font-semibold uppercase tracking-wider mb-1"
              >
                {t('qa.yourName')}
              </label>
              <input
                id="qa-author-name"
                type="text"
                required
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="e.g. Dawit Bekele"
                className="h-10 w-full border border-[#D4D4D4] bg-white px-3 text-sm outline-none focus:border-black"
              />
            </div>
            <div>
              <label
                htmlFor="qa-author-email"
                className="block text-xs font-semibold uppercase tracking-wider mb-1"
              >
                {t('qa.yourEmail')}
              </label>
              <input
                id="qa-author-email"
                type="email"
                value={authorEmail}
                onChange={(e) => setAuthorEmail(e.target.value)}
                placeholder="Optional (kept private)"
                className="h-10 w-full border border-[#D4D4D4] bg-white px-3 text-sm outline-none focus:border-black"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor="qa-question-input"
                className="text-xs font-semibold uppercase tracking-wider"
              >
                {t('qa.questionLabel')}
              </label>
              <span className="text-[11px] text-[#767677] tabular-nums">
                {questionText.length}/500
              </span>
            </div>
            <textarea
              id="qa-question-input"
              rows={3}
              required
              maxLength={500}
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder={t('qa.placeholder')}
              className="w-full border border-[#D4D4D4] bg-white p-3 text-sm outline-none focus:border-black resize-none"
            />
          </div>

          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="h-10 border border-[#D4D4D4] px-4 text-xs font-bold uppercase cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex h-10 items-center gap-2 bg-black px-5 text-xs font-bold uppercase tracking-wider text-white hover:bg-neutral-800 disabled:opacity-60 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              {t('qa.submit')}
            </button>
          </div>
        </form>
      )}

      {productQuestions.length === 0 ? (
        <div className="border border-[#E5E5E5] bg-[#FAFAFA] py-10 px-6 text-center text-sm text-[#666666]">
          {t('qa.empty')}
        </div>
      ) : (
        <div className="divide-y divide-[#E5E5E5] border-t border-b border-[#E5E5E5]">
          {productQuestions.map((q) => (
            <article key={q.id} className="py-5 space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm font-bold text-black">
                  <span className="mr-2 text-[#467867]">Q.</span>
                  {q.question}
                </p>
                <span className="text-[11px] text-[#767677] tabular-nums">
                  {q.authorName} · {q.createdAt}
                </span>
              </div>
              {q.answer ? (
                <div className="border-l-2 border-[#467867] bg-[#F5F9F7] px-4 py-2.5 text-sm text-[#222222]">
                  <p>
                    <strong className="text-[#467867] mr-1.5">A.</strong>
                    {q.answer}
                  </p>
                  <p className="mt-1 text-[11px] text-[#5B7068] tabular-nums">
                    {q.answeredBy || 'SPORTIFY Team'}
                    {q.answeredAt ? ` · ${q.answeredAt}` : ''}
                  </p>
                </div>
              ) : (
                <p className="text-xs italic text-[#767677] pl-5">{t('qa.awaitingAnswer')}</p>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
};
