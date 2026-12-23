import { FormEvent, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Mail,
  MapPin,
  MessageCircle,
  Send,
} from 'lucide-react';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { isValidSafeHttpsUrl } from '../lib/defaults';
import type { WebsiteSettings } from '../types/portal';

interface ContactSectionProps {
  settings: WebsiteSettings;
}

export function ContactSection({ settings }: ContactSectionProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (honeypot.trim().length > 0) {
      setSuccess(true);
      return;
    }

    const cleanName = name.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();
    const cleanSubject = subject.trim();
    const cleanMessage = message.trim();

    if (cleanName.length < 2 || cleanName.length > 100) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (cleanSubject.length < 2 || cleanSubject.length > 140) {
      setError('Please enter a subject.');
      return;
    }
    if (cleanMessage.length < 10 || cleanMessage.length > 2500) {
      setError('Please enter a message between 10 and 2,500 characters.');
      return;
    }

    setSubmitting(true);
    try {
      await addDoc(collection(db, 'contact_messages'), {
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        subject: cleanSubject,
        message: cleanMessage,
        isRead: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setMessage('');
      setSuccess(true);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, 'contact_messages');
      } catch {
        setError('Unable to send your message right now. Please try again later.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const socialItems = [
    { label: 'Instagram', url: settings.instagramUrl },
    { label: 'YouTube', url: settings.youtubeUrl },
    { label: 'LinkedIn', url: settings.linkedinUrl },
    { label: 'X / Twitter', url: settings.xUrl },
  ].filter((s) => s.url.trim() && isValidSafeHttpsUrl(s.url));

  const cleanedWhatsapp = settings.whatsappNumber.replace(/[^\d+]/g, '');

  return (
    <section id="contact" className="bg-[#F6F6F7] py-12 sm:py-16 lg:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-12">
          {/* Left: Official Contact Information (Configurable via Admin) */}
          <div className="lg:col-span-5 flex flex-col justify-between min-w-0">
            <div>
              <p className="text-sm font-semibold text-[#FF6B00] mb-2">Get In Touch</p>
              <h2 className="font-display font-bold text-[clamp(1.625rem,3.5vw,2.25rem)] leading-[1.15] tracking-tight text-[#0D0D0D] mb-4">
                Contact the InfoVault Team
              </h2>
              <p className="text-sm sm:text-base text-[#52525B] leading-relaxed mb-8">
                Have questions about the Android APK, business listings, portfolio profiles, or upcoming updates? Send a direct inquiry stored securely for our administrators.
              </p>

              <div className="space-y-4 sm:space-y-5">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-white border border-[#E5E5E7] flex items-center justify-center shrink-0 mt-0.5">
                    <Mail className="w-4 h-4 text-[#FF6B00]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#52525B]">Official Email</p>
                    {settings.contactEmail ? (
                      <a
                        href={`mailto:${settings.contactEmail}`}
                        className="inline-flex items-center min-h-[36px] text-sm font-semibold text-[#0D0D0D] hover:text-[#FF6B00] transition-colors break-all"
                      >
                        {settings.contactEmail}
                      </a>
                    ) : (
                      <p className="text-sm text-[#52525B] mt-0.5">Configurable in Admin Settings</p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-white border border-[#E5E5E7] flex items-center justify-center shrink-0 mt-0.5">
                    <MessageCircle className="w-4 h-4 text-[#FF6B00]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#52525B]">WhatsApp Support</p>
                    {cleanedWhatsapp ? (
                      <a
                        href={`https://wa.me/${cleanedWhatsapp.replace(/^\+/, '')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center min-h-[36px] text-sm font-semibold text-[#0D0D0D] hover:text-[#FF6B00] transition-colors break-all"
                      >
                        {settings.whatsappNumber}
                      </a>
                    ) : (
                      <p className="text-sm text-[#52525B] mt-0.5">Configurable in Admin Settings</p>
                    )}
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-10 h-10 rounded-xl bg-white border border-[#E5E5E7] flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4 text-[#FF6B00]" />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-[#52525B]">Company</p>
                    <p className="text-sm font-semibold text-[#0D0D0D]">
                      {settings.companyName || 'InfoVault'}
                    </p>
                    {settings.companyLocation && (
                      <p className="text-xs text-[#52525B] mt-0.5">{settings.companyLocation}</p>
                    )}
                  </div>
                </div>

                {settings.supportHours && (
                  <div className="flex items-start gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-white border border-[#E5E5E7] flex items-center justify-center shrink-0">
                      <Clock className="w-4 h-4 text-[#FF6B00]" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-[#52525B]">Support Hours</p>
                      <p className="text-sm text-[#0D0D0D]">{settings.supportHours}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {socialItems.length > 0 && (
              <div className="mt-8 pt-6 border-t border-[#E5E5E7]">
                <p className="text-xs font-semibold text-[#52525B] mb-3">Official Social Channels</p>
                <div className="flex flex-wrap gap-2.5">
                  {socialItems.map((s) => (
                    <a
                      key={s.label}
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 py-2 rounded-xl bg-white border border-[#E5E5E7] text-sm font-semibold text-[#0D0D0D] hover:text-[#FF6B00] hover:border-[#FF6B00]/40 transition-colors"
                    >
                      {s.label}
                      <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right: Contact Form */}
          <div className="lg:col-span-7 rounded-2xl bg-white border border-[#E5E5E7] p-5 sm:p-8 lg:p-10 min-w-0">
            <h3 className="font-display font-bold text-xl text-[#0D0D0D] mb-6">
              Send Us a Message
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="hidden" aria-hidden="true">
                <label htmlFor="contact-hp">Leave blank</label>
                <input
                  id="contact-hp"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-xs font-semibold text-[#0D0D0D] mb-1.5"
                  >
                    Full Name *
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={100}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your name"
                    className="w-full min-h-[44px] rounded-xl border border-[#E5E5E7] px-3.5 py-2.5 text-sm text-[#0D0D0D] placeholder:text-[#A1A1AA] focus:border-[#FF6B00] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="contact-email"
                    className="block text-xs font-semibold text-[#0D0D0D] mb-1.5"
                  >
                    Email Address *
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    required
                    maxLength={160}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full min-h-[44px] rounded-xl border border-[#E5E5E7] px-3.5 py-2.5 text-sm text-[#0D0D0D] placeholder:text-[#A1A1AA] focus:border-[#FF6B00] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="contact-phone"
                    className="block text-xs font-semibold text-[#0D0D0D] mb-1.5"
                  >
                    Mobile Number
                  </label>
                  <input
                    id="contact-phone"
                    type="tel"
                    maxLength={30}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="Optional"
                    className="w-full min-h-[44px] rounded-xl border border-[#E5E5E7] px-3.5 py-2.5 text-sm text-[#0D0D0D] placeholder:text-[#A1A1AA] focus:border-[#FF6B00] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="contact-subject"
                    className="block text-xs font-semibold text-[#0D0D0D] mb-1.5"
                  >
                    Subject *
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    required
                    minLength={2}
                    maxLength={140}
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="How can we help?"
                    className="w-full min-h-[44px] rounded-xl border border-[#E5E5E7] px-3.5 py-2.5 text-sm text-[#0D0D0D] placeholder:text-[#A1A1AA] focus:border-[#FF6B00] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="contact-message"
                  className="block text-xs font-semibold text-[#0D0D0D] mb-1.5"
                >
                  Message *
                </label>
                <textarea
                  id="contact-message"
                  required
                  rows={4}
                  minLength={10}
                  maxLength={2500}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write your inquiry..."
                  className="w-full rounded-xl border border-[#E5E5E7] px-3.5 py-2.5 text-sm text-[#0D0D0D] placeholder:text-[#A1A1AA] focus:border-[#FF6B00] focus:outline-none resize-none"
                />
              </div>

              {error && (
                <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-4 py-2.5" role="alert">
                  {error}
                </p>
              )}

              {success && (
                <p className="text-sm text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2.5 flex items-center gap-2" aria-live="polite">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  Your message has been sent securely to the InfoVault team.
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 min-h-[48px] py-3.5 rounded-xl bg-[#FF6B00] hover:bg-[#E65D00] disabled:opacity-60 text-white text-sm font-bold transition-colors cursor-pointer"
              >
                <Send className="w-4 h-4 shrink-0" />
                {submitting ? 'Sending Message...' : 'Send Message'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
