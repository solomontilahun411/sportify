import React, { useEffect, useState } from 'react';
import { Check, Eye, EyeOff, MessageCircleQuestion, Trash2 } from 'lucide-react';
import { isApiEnabled } from '../../services/api';
import { questionsSyncService } from '../../services/syncServices';
import {
  answerProductQuestion,
  deleteProductQuestion,
  loadProductQuestions,
  type ProductQuestion,
  saveProductQuestions,
  toggleProductQuestionVisibility,
} from '../../utils/productQaAndPayments';

export const QuestionsTab: React.FC = () => {
  const [questions, setQuestions] = useState<ProductQuestion[]>(() => loadProductQuestions());
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [savedId, setSavedId] = useState<string | null>(null);

  useEffect(() => {
    if (!isApiEnabled()) return;
    let active = true;
    questionsSyncService
      .list()
      .then((remote) => {
        if (!active || !remote) return;
        setQuestions((prev) => {
          const seen = new Set(remote.map((q) => q.id));
          const merged = [...remote, ...prev.filter((q) => !seen.has(q.id))];
          saveProductQuestions(merged);
          return merged;
        });
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const handleSaveAnswer = (q: ProductQuestion) => {
    const answerText = (drafts[q.id] ?? q.answer ?? '').trim();
    const updated = answerProductQuestion(questions, q.id, answerText);
    setQuestions(updated);
    saveProductQuestions(updated);
    setSavedId(q.id);
    window.setTimeout(() => setSavedId((curr) => (curr === q.id ? null : curr)), 1800);
    if (isApiEnabled() && /^\d+$/.test(q.id)) {
      void questionsSyncService.update(q.id, { answer: answerText }).catch(() => undefined);
    }
  };

  const handleToggle = (q: ProductQuestion) => {
    const updated = toggleProductQuestionVisibility(questions, q.id);
    setQuestions(updated);
    saveProductQuestions(updated);
    if (isApiEnabled() && /^\d+$/.test(q.id)) {
      void questionsSyncService
        .update(q.id, { isPublished: !q.isPublished })
        .catch(() => undefined);
    }
  };

  const handleDelete = (q: ProductQuestion) => {
    const updated = deleteProductQuestion(questions, q.id);
    setQuestions(updated);
    saveProductQuestions(updated);
    if (isApiEnabled() && /^\d+$/.test(q.id)) {
      void questionsSyncService.remove(q.id).catch(() => undefined);
    }
  };

  const unansweredCount = questions.filter((q) => !q.answer).length;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E5E5] pb-4">
        <div>
          <h2 className="font-display text-2xl font-bold uppercase text-black">
            Product Q&amp;A ({questions.length})
          </h2>
          <p className="text-xs text-[#666666] tabular-nums">
            {unansweredCount} awaiting reply · Answers appear immediately on product pages.
          </p>
        </div>
      </div>

      {questions.length === 0 ? (
        <div className="border border-[#E5E5E5] bg-white py-14 text-center">
          <MessageCircleQuestion className="mx-auto h-9 w-9 text-[#BDBDBD] mb-2" />
          <p className="text-sm text-[#666666]">No customer questions yet.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {questions.map((q) => (
            <div key={q.id} className="border border-[#E5E5E5] bg-white p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#666666] tabular-nums">
                    {q.productId} · {q.authorName} · {q.createdAt}
                    {!q.isPublished && (
                      <span className="ml-2 text-red-600">Hidden</span>
                    )}
                  </p>
                  <p className="text-sm font-semibold text-black">{q.question}</p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleToggle(q)}
                    aria-label={q.isPublished ? 'Hide question' : 'Publish question'}
                    className="inline-flex h-8 w-8 items-center justify-center border border-[#D4D4D4] text-[#444444] hover:border-black cursor-pointer"
                  >
                    {q.isPublished ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(q)}
                    aria-label="Delete question"
                    className="inline-flex h-8 w-8 items-center justify-center border border-[#D4D4D4] text-[#767677] hover:border-red-600 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={drafts[q.id] ?? q.answer ?? ''}
                  onChange={(e) =>
                    setDrafts((prev) => ({ ...prev, [q.id]: e.target.value }))
                  }
                  placeholder="Write official SPORTIFY Team reply..."
                  aria-label="Reply to question"
                  className="h-10 flex-1 border border-[#D4D4D4] px-3 text-xs outline-none focus:border-black"
                />
                <button
                  type="button"
                  onClick={() => handleSaveAnswer(q)}
                  className="inline-flex h-10 items-center justify-center gap-1.5 bg-black px-5 text-xs font-bold uppercase tracking-wider text-white hover:bg-neutral-800 cursor-pointer whitespace-nowrap"
                >
                  {savedId === q.id ? (
                    <>
                      <Check className="h-3.5 w-3.5" /> Saved
                    </>
                  ) : (
                    'Save Answer'
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
