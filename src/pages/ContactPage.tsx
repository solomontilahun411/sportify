import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Mail, MapPin, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export const ContactPage: React.FC = () => {
  const { addToast } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState('Order Support');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setSubmitted(true);
    addToast('Message received. Our support team will reply shortly.');
  };

  return (
    <main className="mx-auto max-w-[1200px] px-4 py-14 sm:px-6 lg:px-10">
      <div className="border-b border-[#E5E5E5] pb-6">
        <p className="text-xs font-medium text-[#666666]">Customer Support</p>
        <h1 className="mt-1 font-display text-4xl sm:text-5xl font-extrabold uppercase tracking-tight text-black">
          Contact Us
        </h1>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-12 lg:grid-cols-[1fr_1.3fr]">
        <div className="space-y-6">
          <p className="text-[15px] leading-relaxed text-[#333333]">
            Questions about sizing, shipping timelines, bulk team orders, or returns? Reach our
            support team directly.
          </p>
          <div className="space-y-4 border-t border-[#EFEFEF] pt-6 text-sm text-[#222222]">
            <div className="flex items-start gap-3">
              <Mail className="h-5 w-5 text-black shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Email</p>
                <p className="text-[#666666]">support@sportify.store</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="h-5 w-5 text-black shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Phone</p>
                <p className="text-[#666666] tabular-nums">+1 (503) 555-0199</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="h-5 w-5 text-black shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Headquarters</p>
                <p className="text-[#666666]">410 NW Athletic Way, Portland, OR</p>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-[#F5F5F5] p-6 sm:p-8">
          {submitted ? (
            <div className="py-12 text-center space-y-3">
              <CheckCircle2 className="mx-auto h-10 w-10 text-[#467867]" />
              <h2 className="font-display text-3xl font-bold uppercase text-black">
                Message Sent
              </h2>
              <p className="text-sm text-[#555555]">
                Thank you, {name}. We logged your inquiry about {topic} and will respond to {email}.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmitted(false);
                  setMessage('');
                }}
                className="mt-4 h-10 border border-black bg-white px-5 text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                    Full Name *
                  </label>
                  <input
                    required
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="h-11 w-full border border-[#D4D4D4] bg-white px-3 text-sm outline-none focus:border-black"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                    Email *
                  </label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="h-11 w-full border border-[#D4D4D4] bg-white px-3 text-sm outline-none focus:border-black"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                  Topic
                </label>
                <select
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  className="h-11 w-full border border-[#D4D4D4] bg-white px-3 text-sm outline-none focus:border-black"
                >
                  <option>Order Support</option>
                  <option>Returns &amp; Exchanges</option>
                  <option>Sizing Advice</option>
                  <option>Team / Wholesale Orders</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider mb-1">
                  Message *
                </label>
                <textarea
                  required
                  rows={5}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full border border-[#D4D4D4] bg-white p-3 text-sm outline-none focus:border-black resize-none"
                />
              </div>
              <button
                type="submit"
                className="flex h-12 w-full items-center justify-between bg-black px-5 text-xs font-bold uppercase tracking-[0.14em] text-white hover:bg-neutral-800 cursor-pointer"
              >
                <span>Send Message</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
};
