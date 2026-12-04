import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Lightbulb, MessageCircle, Package, RefreshCw, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import QualifyChat, { type ChatResult } from './QualifyChat';
import { QUESTIONS, type FieldKey } from './questions';
import { Booking, DiagnosisResult, TIPS } from './Steps';

type Answers = Partial<Record<FieldKey, string>>;

// Google Tag Manager
const GTM_ID = 'GTM-NVJ2FLNP';
const DISCARD_TIP_ICONS = [MessageCircle, Package, RefreshCw];

function installGtm() {
  if (typeof window === 'undefined' || document.getElementById('gtm-script')) return;
  const w = window as unknown as { dataLayer: unknown[] };
  w.dataLayer = w.dataLayer || [];
  w.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
  const s = document.createElement('script');
  s.id = 'gtm-script';
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
  document.head.appendChild(s);
}

function pushGtmEvent(event: string) {
  const w = window as unknown as { dataLayer: unknown[] };
  w.dataLayer = w.dataLayer || [];
  w.dataLayer.push({ event });
}

function storeGtmUserData(contact: { nombresCompletos?: string; whatsApp?: string }) {
  const fullName = contact.nombresCompletos?.trim();
  const phone = contact.whatsApp?.replace(/[^\d+]/g, '');
  if (!fullName || !phone) return;

  const [firstName, ...lastNameParts] = fullName.split(/\s+/);
  const userData: Record<string, string> = { first_name: firstName, phone };
  if (lastNameParts.length) userData.last_name = lastNameParts.join(' ');

  try {
    window.sessionStorage.setItem('gtm_user_data', JSON.stringify(userData));
  } catch (error) {
    console.error('No se pudieron guardar los datos de contacto para GTM.', error);
  }
}

if (typeof window !== 'undefined') installGtm();

// Pide a los buscadores que no indexen la app
if (typeof document !== 'undefined' && !document.querySelector('meta[name="robots"]')) {
  const meta = document.createElement('meta');
  meta.name = 'robots';
  meta.content = 'noindex, nofollow';
  document.head.appendChild(meta);
}

function DiagnosticLanding({ onStart }: { onStart: () => void }) {
  return (
    <main className="flex min-h-[100dvh] w-full items-center justify-center bg-[#08090d] px-5 py-10 text-white">
      <div className="mx-auto flex w-full max-w-2xl flex-col items-center text-center">
        <p className="mb-5 text-xs font-medium uppercase tracking-[0.24em] text-white/45">ECOSS LEAD</p>
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Conversemos sobre tus ventas</h1>
        <p className="mt-4 max-w-lg text-sm leading-7 text-white/60 sm:text-base">
          Soy Fernanda. Te haré unas preguntas para conocer cómo vendes por WhatsApp y detectar oportunidades de mejora.
        </p>
        <button
          type="button"
          onClick={onStart}
          className="mt-10 inline-flex min-h-12 items-center gap-3 rounded-full bg-[#1717a8] px-7 py-3 text-sm font-medium text-white transition-colors hover:bg-[#2424c5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 focus-visible:ring-offset-2 focus-visible:ring-offset-[#08090d]"
        >
          Iniciar mi diagnóstico
          <Send className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </main>
  );
}

function InitialDiagnosticChat({ step, answers, onStart, onSelect }: {
  step: number;
  answers: Answers;
  onStart: () => void;
  onSelect: (value: string) => void;
}) {
  const activeQuestion = step >= 0 && step < QUESTIONS.length ? QUESTIONS[step] : null;

  return (
    <section className="flex h-[100dvh] min-h-0 w-full flex-col bg-[#08090d] text-white">
      <header className="flex shrink-0 items-center gap-3 border-b border-white/10 px-4 py-3 sm:px-6">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1717a8] text-white">
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium leading-tight">Fernanda</p>
          <p className="text-xs text-white/45">Ecoss Lead</p>
        </div>
        <span className="flex items-center gap-1.5 text-xs text-white/45">
          <span className="h-2 w-2 rounded-full bg-emerald-500" /> En línea
        </span>
      </header>

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-6 sm:px-8">
        <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6">
          <div className="flex max-w-[88%] items-end gap-2 self-start">
            <span className="mb-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <MessageCircle className="h-3.5 w-3.5" />
            </span>
            <div className="rounded-2xl rounded-bl-sm border border-white/10 bg-[#17181f] px-4 py-3 text-sm leading-relaxed text-white/90">
              ¡Hola! Soy Fernanda, asistente de Ecoss Lead. Voy a hacerte unas preguntas para conocer cómo funciona tu proceso de ventas por WhatsApp.
              <p className="mt-2 font-medium text-white">¿Comenzamos?</p>
            </div>
          </div>

          {step === -1 && (
            <div className="pl-9">
              <button
                type="button"
                onClick={onStart}
                className="rounded-full bg-[#1717a8] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[#2424c5] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
              >
                Sí, comencemos
              </button>
            </div>
          )}

          {step >= 0 && (
            <div className="max-w-[82%] self-end rounded-2xl rounded-br-sm bg-[#1717a8] px-4 py-3 text-sm text-white">
              Sí, comencemos.
            </div>
          )}

          {QUESTIONS.slice(0, Math.max(0, step)).map((question, index) => (
            <div key={question.key} className="space-y-2">
              <div className="max-w-[88%] rounded-2xl rounded-bl-sm border border-white/10 bg-[#17181f] px-4 py-3 text-sm leading-relaxed text-white/90">
                {question.title}
              </div>
              <div className="max-w-[82%] self-end rounded-2xl rounded-br-sm bg-primary px-4 py-3 text-sm text-primary-foreground shadow-sm">
                {answers[question.key]}
              </div>
            </div>
          ))}

          {activeQuestion && (
            <div className="space-y-3">
              <div className="flex max-w-[88%] items-end gap-2 self-start">
                <span className="mb-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <MessageCircle className="h-3.5 w-3.5" />
                </span>
                <div className="rounded-2xl rounded-bl-sm border bg-card px-4 py-3 text-sm leading-relaxed shadow-sm">
                  <span className="mb-1 block text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                    Pregunta {step + 1} de {QUESTIONS.length}
                  </span>
                  {activeQuestion.title}
                </div>
              </div>
              <div className="flex flex-wrap gap-2 pl-9">
                {activeQuestion.options.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => onSelect(option)}
                    className="rounded-full border border-white/15 bg-[#111219] px-4 py-2.5 text-left text-sm font-medium text-white/85 transition-colors hover:border-blue-500 hover:bg-[#1717a8] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-auto pt-5 text-center text-xs text-white/35">
            Puedes responder seleccionando una opción.
          </div>
        </div>
      </div>
    </section>
  );
}

function Discard() {
  return (
    <div className="mx-auto w-full max-w-lg space-y-6 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-accent text-primary">
        <Lightbulb className="h-7 w-7" aria-hidden="true" />
      </div>
      <div className="space-y-2">
        <p className="mono-label text-muted-foreground">POR AHORA, NO CONTINUARÉ CON TU DIAGNÓSTICO</p>
        <h2 className="text-2xl font-semibold">Gracias por responder</h2>
        <p className="text-muted-foreground">
          Por tus respuestas, por ahora no se cumplen las condiciones necesarias para realizar el diagnóstico comercial inicial. Estas ideas pueden ayudarte a preparar tu proceso de ventas para dar ese siguiente paso:
        </p>
      </div>
      <section className="space-y-3 text-left">
        <h3 className="font-semibold">Si estuviera en tu lugar, empezaría por aquí</h3>
        <div className="space-y-3">
          {TIPS.map((tip, index) => {
            const TipIcon = DISCARD_TIP_ICONS[index] ?? Lightbulb;
            return (
              <article key={tip} className="flex items-start gap-3 rounded-xl border bg-card p-4 shadow-sm">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
                  <TipIcon className="h-4 w-4" aria-hidden="true" />
                </span>
                <p className="pt-1 text-sm leading-relaxed text-muted-foreground">{tip}</p>
              </article>
            );
          })}
        </div>
      </section>
      <div className="space-y-3">
        <p className="text-sm text-muted-foreground">También comparto ideas y estrategias prácticas en YouTube.</p>
        <Button data-btn asChild size="lg">
          <a href="https://www.youtube.com/@barrettojulio" target="_blank" rel="noopener noreferrer">
            Ver más ideas <ArrowUpRight className="ml-2 h-4 w-4" />
          </a>
        </Button>
      </div>
    </div>
  );
}

const DISCARD_STEP = QUESTIONS.length + 1;
const CHAT_STEP = QUESTIONS.length + 5;
const RESULT_STEP = QUESTIONS.length + 6;
const BOOKING_STEP = QUESTIONS.length + 7;
const SAVE_KEY = 'diag-wa-progress';
const ORIGIN_KEY = 'diag-wa-origen';

// Registra de dónde llega el lead (utm_source / ref / sitio de referencia)
if (typeof window !== 'undefined' && !localStorage.getItem(ORIGIN_KEY)) {
  const q = new URLSearchParams(window.location.search);
  const o = [q.get('utm_source'), q.get('utm_medium'), q.get('utm_campaign')].filter(Boolean).join(' / ') || q.get('ref')
    || (document.referrer ? new URL(document.referrer).hostname : 'directo');
  localStorage.setItem(ORIGIN_KEY, o);
}


export default function App() {
  const saved = (() => { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch { return null; } })();
  const resumable = saved && saved.step >= 0 && saved.step < QUESTIONS.length;
  const [step, setStep] = useState<number>(resumable ? saved.step : -1); // -1 intro, QUESTIONS.length = done
  const [chatStarted, setChatStarted] = useState<boolean>(Boolean(resumable));
  const [answers, setAnswers] = useState<Answers>(resumable ? saved.answers ?? {} : {});
  const [chat, setChat] = useState<ChatResult | null>(null);
  const [recordId, setRecordId] = useState('');
  useEffect(() => {
    if (step >= 0 && step < QUESTIONS.length) localStorage.setItem(SAVE_KEY, JSON.stringify({ step, answers }));
    else if (step !== -1) localStorage.removeItem(SAVE_KEY);
  }, [step, answers]);

  useEffect(() => {
    if (step === DISCARD_STEP) pushGtmEvent('lead_disqualified');
  }, [step]);

  const advanceQuestion = (questionIndex: number, value: string) => {
    const question = QUESTIONS[questionIndex];
    const isWhatsAppNo = question.key === 'vendePorWhatsApp' && value === 'No';
    if (isWhatsAppNo) {
      setStep(DISCARD_STEP);
    } else if (questionIndex < QUESTIONS.length - 1) {
      setStep(questionIndex + 1);
    } else {
      setStep(CHAT_STEP);
    }
  };

  const select = (v: string) => {
    const question = QUESTIONS[step];
    if (!question) return;
    setAnswers((current) => ({ ...current, [question.key]: v }));
    advanceQuestion(step, v);
  };

  const inQuestions = step >= 0 && step < QUESTIONS.length;
  const chatContext = [
    'CONTEXTO PREVIO DEL FORMULARIO:',
    ...QUESTIONS.map((q) => `${q.title} Respuesta: ${answers[q.key] ?? 'No respondida'}`),
  ].join('\n');

  return (
    <div className="min-h-[100dvh] w-full bg-background">
      {step === -1 && !chatStarted ? (
        <DiagnosticLanding onStart={() => setChatStarted(true)} />
      ) : step === -1 || inQuestions ? (
        <InitialDiagnosticChat
          step={step}
          answers={answers}
          onStart={() => { pushGtmEvent('form_start'); setStep(0); }}
          onSelect={select}
        />
      ) : (
        <main className="mx-auto flex min-h-[100dvh] w-full max-w-5xl flex-col justify-center px-3 py-4 sm:px-6 sm:py-8">
          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.25 }} className="w-full">
              {step === DISCARD_STEP && <Discard />}
              {step === CHAT_STEP && (
                <QualifyChat
                  initialContext={chatContext}
                  formAnswers={answers}
                  onDone={(result) => { setChat(result); setRecordId(result.recordId); storeGtmUserData(result); pushGtmEvent('qualified_lead'); setStep(RESULT_STEP); }}
                  onDiscard={() => setStep(DISCARD_STEP)}
                />
              )}
              {step === RESULT_STEP && chat && (
                <DiagnosisResult
                  items={chat.diagnostico}
                  profile={chat.perfil}
                  recomendaciones={chat.recomendaciones}
                  onNext={() => setStep(BOOKING_STEP)}
                />
              )}
              {step === BOOKING_STEP && chat && <Booking recordId={recordId} sessionId={chat.sessionId} token={chat.token} />}
            </motion.div>
          </AnimatePresence>
        </main>
      )}
    </div>
  );
}
