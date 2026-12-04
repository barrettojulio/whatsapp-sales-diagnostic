import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Bot, Lightbulb, MessageCircle, Package, RefreshCw, Send } from 'lucide-react';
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
    <main className="relative flex min-h-[100dvh] w-full items-center justify-center overflow-hidden bg-[#f4f5f7] px-5 py-12">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,_rgba(186,225,245,0.48)_0%,_rgba(244,245,247,0)_58%)]" />
      <div className="relative z-10 mx-auto flex w-full max-w-4xl -translate-y-5 flex-col items-center text-center">
        <div className="mb-5 flex h-28 w-28 items-center justify-center rounded-full border border-white/80 bg-white/90 shadow-[0_8px_30px_rgba(35,70,100,0.08)]">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-sky-100 to-blue-200 text-slate-700">
            <Bot className="h-12 w-12" strokeWidth={1.5} aria-hidden="true" />
          </div>
        </div>
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">ECOSS LEAD</p>
        <h1 className="text-3xl font-semibold tracking-tight text-slate-950 sm:text-4xl">Diagnóstico comercial</h1>
        <p className="mt-3 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
          👋 Descubre cómo está funcionando tu proceso de ventas por WhatsApp y dónde puedes mejorar.
        </p>

        <button
          type="button"
          onClick={onStart}
          className="mt-16 flex min-h-[126px] w-full max-w-3xl flex-col justify-between rounded-[22px] border border-white bg-white px-5 py-5 text-left shadow-[0_12px_36px_rgba(20,35,50,0.07)] transition-shadow hover:shadow-[0_16px_42px_rgba(20,35,50,0.11)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-4 sm:px-7"
        >
          <span className="text-sm text-slate-400 sm:text-base">Inicia tu diagnóstico comercial...</span>
          <span className="flex items-center justify-between">
            <span className="text-xs text-slate-400">Te tomará unos minutos</span>
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-800 transition-colors group-hover:bg-slate-200">
              <Send className="h-5 w-5" aria-hidden="true" />
            </span>
          </span>
        </button>
        <p className="mt-5 text-xs text-slate-400">Conversación guiada con Fernanda, asistente de Ecoss Lead</p>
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
  const progress = step >= 0 ? Math.round(((step + 1) / QUESTIONS.length) * 100) : 0;

  return (
    <section className="flex h-[100dvh] min-h-0 w-full flex-col bg-background">
      <header className="flex shrink-0 items-center gap-3 border-b bg-card px-4 py-3 sm:px-6">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <MessageCircle className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-semibold leading-tight">Fernanda</p>
          <p className="text-xs text-muted-foreground">Asistente de Ecoss Lead</p>
        </div>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span className="h-2 w-2 rounded-full bg-emerald-500" /> En línea
        </span>
      </header>

      {step >= 0 && (
        <div className="h-1 shrink-0 bg-muted">
          <div className="h-full bg-primary transition-all duration-300" style={{ width: `${progress}%` }} />
        </div>
      )}

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto bg-muted/20 px-4 py-6 sm:px-8">
        <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4">
          <p className="py-2 text-center text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            Diagnóstico comercial inicial
          </p>
          <div className="flex max-w-[88%] items-end gap-2 self-start">
            <span className="mb-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <MessageCircle className="h-3.5 w-3.5" />
            </span>
            <div className="rounded-2xl rounded-bl-sm border bg-card px-4 py-3 text-sm leading-relaxed shadow-sm">
              Hola. Soy Fernanda, asistente de Ecoss Lead. Te acompañaré con unas preguntas para conocer cómo funciona actualmente tu proceso de ventas y detectar oportunidades de mejora.
              <p className="mt-2 font-medium">Vamos a iniciar con tu diagnóstico comercial inicial. ¿Comenzamos?</p>
            </div>
          </div>

          {step === -1 && (
            <div className="pl-9">
              <button
                type="button"
                onClick={onStart}
                className="rounded-full bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
              >
                Sí, comencemos
              </button>
            </div>
          )}

          {step >= 0 && (
            <div className="max-w-[82%] self-end rounded-2xl rounded-br-sm bg-primary px-4 py-3 text-sm text-primary-foreground shadow-sm">
              Sí, comencemos.
            </div>
          )}

          {QUESTIONS.slice(0, Math.max(0, step)).map((question, index) => (
            <div key={question.key} className="space-y-2">
              <div className="max-w-[88%] rounded-2xl rounded-bl-sm border bg-card px-4 py-3 text-sm leading-relaxed shadow-sm">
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
                    className="rounded-full border border-primary/25 bg-card px-4 py-2.5 text-left text-sm font-medium transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-auto pt-5 text-center text-xs text-muted-foreground">
            Tus respuestas nos ayudarán a preparar un diagnóstico más preciso.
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
