import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bot, Send, ThumbsDown, ThumbsUp } from 'lucide-react';
import QualifyChat, { type ChatResult } from './QualifyChat';
import { QUESTIONS, type FieldKey } from './questions';
import { Booking, DiagnosisResult, TIPS } from './Steps';

type Answers = Partial<Record<FieldKey, string>>;

// Google Tag Manager
const GTM_ID = 'GTM-NVJ2FLNP';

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
    <main className="zite-landing flex min-h-[100dvh] w-full items-center justify-center px-5 py-10">
      <div className="mx-auto flex w-full max-w-2xl flex-col items-start space-y-7 text-left">
        <span className="zite-eyebrow">Diagnóstico · Ventas por WhatsApp</span>
        <h1 className="zite-display text-[2.5rem] leading-[1.02] tracking-[-0.045em] sm:text-5xl">
          Te mostraré qué puede estar frenando tus ventas <span className="zite-accent">online</span>.
        </h1>
        <p className="max-w-md text-base leading-relaxed text-muted-foreground">
          En Ecoss Lead ayudamos a negocios que venden productos físicos por internet, ya sea por WhatsApp o chat,
          redes sociales o una tienda online: ropa, calzado, tecnología, ferretería, repuestos, cosmética y artículos para el hogar.
        </p>
        <p className="max-w-md text-base leading-relaxed text-muted-foreground">
          Fernanda, asistente virtual de Ecoss Lead, te hará algunas preguntas para comprender tu proceso comercial y preparar un diagnóstico inicial.
        </p>
        <div className="grid w-full grid-cols-3 gap-px overflow-hidden rounded-xl border bg-border">
          <div className="flex min-h-[7.5rem] min-w-0 flex-col justify-center bg-card p-3 sm:min-h-[8rem] sm:p-4">
            <p className="text-2xl font-semibold leading-tight tracking-[-0.04em] sm:text-3xl">20+</p>
            <p className="zite-mono-label mt-1 text-muted-foreground">Negocios diagnosticados</p>
          </div>
          <div className="flex min-h-[7.5rem] min-w-0 flex-col justify-center bg-card p-3 sm:min-h-[8rem] sm:p-4">
            <p className="text-2xl font-semibold leading-tight tracking-[-0.04em] sm:text-3xl">Sin costo</p>
            <p className="zite-mono-label mt-1 text-muted-foreground">Diagnóstico inicial</p>
          </div>
          <div className="flex min-h-[7.5rem] min-w-0 flex-col justify-center bg-card p-3 sm:min-h-[8rem] sm:p-4">
            <p className="text-2xl font-semibold leading-tight tracking-[-0.04em] sm:text-3xl">USD 25</p>
            <p className="zite-mono-label mt-1 text-muted-foreground">Asesoría + Diagnóstico</p>
          </div>
        </div>
        <button
          type="button"
          data-btn
          onClick={onStart}
          className="zite-primary-button inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full px-7 py-4 text-base font-semibold shadow-md transition-all hover:shadow-lg sm:w-auto"
        >
          Empezar mi diagnóstico <Send className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </main>
  );
}


function FernandaPresentation({ onStart }: { onStart: () => void }) {
  return (
    <main className="zite-landing flex min-h-[100dvh] w-full items-center justify-center px-5 py-10">
      <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-6 text-center">
        <span className="zite-chat-avatar flex h-18 w-18 items-center justify-center rounded-2xl p-5">
          <Bot className="h-10 w-10" aria-hidden="true" />
        </span>
        <div className="space-y-3">
          <h1 className="zite-display text-3xl leading-tight tracking-[-0.04em] sm:text-4xl">
            Fernanda, tu aliada digital
          </h1>
          <p className="mx-auto max-w-lg text-base leading-relaxed text-muted-foreground">
            Asistente virtual de Ecoss Lead que te ayudará a descubrir oportunidades de crecimiento y mejorar tu proceso de ventas por WhatsApp.
          </p>
        </div>
        <button
          type="button"
          data-btn
          onClick={onStart}
          className="zite-primary-button inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full px-7 py-4 text-base font-semibold shadow-md transition-all hover:shadow-lg sm:w-auto"
        >
          Conversar con Fernanda <Send className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </main>
  );
}

function InitialDiagnosticChat({ step, answers, onSelect, discarded = false }: {
  step: number;
  answers: Answers;
  onSelect: (value: string) => void;
  discarded?: boolean;
}) {
  const [feedback, setFeedback] = useState<Record<string, 'like' | 'dislike'>>({});
  const [isTyping, setIsTyping] = useState(true);
  useEffect(() => {
    setIsTyping(true);
    const timeout = window.setTimeout(() => setIsTyping(false), 850);
    return () => window.clearTimeout(timeout);
  }, [step, discarded]);
  const rate = (key: string, value: 'like' | 'dislike') => setFeedback((current) => ({ ...current, [key]: value }));
  const activeQuestion = !discarded && step >= 0 && step < QUESTIONS.length ? QUESTIONS[step] : null;
  const Feedback = ({ id }: { id: string }) => (
    <div className="mt-1 flex items-center gap-1">
      <button type="button" aria-label="Me gustó esta respuesta" aria-pressed={feedback[id] === 'like'} onClick={() => rate(id, 'like')} className={`flex h-[38px] w-[38px] items-center justify-center rounded-md p-1.5 ${feedback[id] === 'like' ? 'text-primary' : 'text-muted-foreground'}`}><ThumbsUp className="h-4 w-4" /></button>
      <button type="button" aria-label="No me gustó esta respuesta" aria-pressed={feedback[id] === 'dislike'} onClick={() => rate(id, 'dislike')} className={`flex h-[38px] w-[38px] items-center justify-center rounded-md p-1.5 ${feedback[id] === 'dislike' ? 'text-primary' : 'text-muted-foreground'}`}><ThumbsDown className="h-4 w-4" /></button>
    </div>
  );

  return (
    <section className="zite-chat-shell flex h-[100dvh] min-h-0 w-full flex-col">
      <header className="zite-chat-header flex shrink-0 items-center gap-3 border-b bg-background px-4 py-3 text-foreground sm:px-6">
        <span className="zite-chat-avatar flex h-9 w-9 items-center justify-center rounded-full">
          <Bot className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold leading-tight text-foreground">Fernanda</p>
          <p className="text-[15px] leading-relaxed text-muted-foreground" role="status" aria-live="polite">{discarded ? 'Diagnóstico finalizado' : isTyping ? 'Escribiendo…' : 'En línea'}</p>
        </div>
      </header>

      <div className="zite-chat-scroll flex min-h-0 flex-1 flex-col overflow-y-auto px-4 py-6 sm:px-8">
        <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6">
          <div className="max-w-[88%] self-start">
            <div className="text-[15px] leading-relaxed text-foreground">
              ¡Hola! Soy Fernanda, asistente de Ecoss Lead. Voy a hacerte unas preguntas para conocer cómo funciona tu proceso de ventas por WhatsApp.
            </div>
            <Feedback id="welcome" />
          </div>

          {QUESTIONS.filter((question, index) => answers[question.key] !== undefined && (discarded || index < step)).map((question) => (
            <div key={question.key} className="space-y-1">
              <p className="max-w-[88%] text-[15px] leading-relaxed text-foreground">{question.title}</p>
              <Feedback id={`question-${question.key}`} />
              <div className="zite-user-bubble ml-auto flex min-h-[48px] w-fit max-w-[82%] items-center justify-end rounded-2xl rounded-br-sm px-4 py-2.5 text-[15px] font-medium leading-relaxed shadow-sm">
                {answers[question.key]}
              </div>
            </div>
          ))}

          {isTyping && !discarded && (
            <div className="flex items-end gap-2 self-start" aria-live="polite">
              <div className="flex items-center gap-1 rounded-2xl bg-muted px-4 py-3" aria-label="Fernanda está escribiendo">
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.2s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.1s]" />
                <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-muted-foreground" />
              </div>
            </div>
          )}

          {activeQuestion && !isTyping && (
            <div className="space-y-3">
              <div className="max-w-[88%] self-start">
                <p className="text-[15px] leading-relaxed text-foreground">{activeQuestion.title}</p>
              </div>
              <Feedback id={`question-${activeQuestion.key}`} />
              <div className="ml-auto flex w-full flex-wrap items-center justify-end gap-2" role="group" aria-label="Opciones de respuesta">
                {activeQuestion.options.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => onSelect(option)}
                    className="zite-option-chip inline-flex min-h-[44px] min-w-[88px] max-w-full shrink-0 items-center justify-center whitespace-nowrap rounded-full border px-4 py-2.5 text-center text-[15px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2"
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>
          )}

          {discarded && (
            <div className="space-y-3 pt-2">
              <p className="text-[15px] leading-relaxed text-foreground">Gracias por responder. Por ahora, tu negocio no cumple las condiciones para continuar con este diagnóstico. Esto no significa que no puedas mejorar tu proceso comercial; puedes empezar por estas acciones:</p>
              <ul className="list-disc space-y-2 pl-5 text-[15px] leading-relaxed text-foreground">{TIPS.map((tip) => <li key={tip}>{tip}</li>)}</ul>
              <p className="text-[15px] text-foreground">Cuando tu proceso esté más preparado, puedes volver a realizar el diagnóstico.</p>
              <a
                href="https://www.youtube.com/@barrettojulio"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:w-fit"
              >
                Ver más ideas en YouTube
              </a>
              <Feedback id="discard" />
            </div>
          )}
          {!discarded && <div className="zite-chat-hint mt-auto pt-5 text-center text-[15px]">Puedes responder seleccionando una opción.</div>}
        </div>
      </div>
    </section>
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
  // Cada visita comienza en la portada solicitada. No se restaura un paso anterior
  // porque eso podía saltarse la portada y la presentación de Fernanda.
  const [step, setStep] = useState<number>(-1); // -1 antes de iniciar, QUESTIONS.length = done
  const [chatStarted, setChatStarted] = useState(false);
  const [answers, setAnswers] = useState<Answers>({});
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
  const initialMessages = [
    { role: 'assistant' as const, content: '¡Hola! Soy Fernanda, asistente de Ecoss Lead. Voy a hacerte unas preguntas para conocer cómo funciona tu proceso de ventas por WhatsApp.' },
    ...QUESTIONS.slice(0, QUESTIONS.findIndex((question) => !answers[question.key]) < 0 ? QUESTIONS.length : QUESTIONS.findIndex((question) => !answers[question.key])).flatMap((question) => [
      { role: 'assistant' as const, content: question.title },
      { role: 'user' as const, content: answers[question.key] ?? '' },
    ]),
  ];
  const chatContext = [
    'CONTEXTO PREVIO DEL FORMULARIO:',
    ...QUESTIONS.map((q) => `${q.title} Respuesta: ${answers[q.key] ?? 'No respondida'}`),
  ].join('\n');

  return (
    <div className="min-h-[100dvh] w-full bg-background">
      {step === -1 && !chatStarted ? (
        <DiagnosticLanding onStart={() => { pushGtmEvent('form_start'); setChatStarted(true); }} />
      ) : step === -1 && chatStarted ? (
        <FernandaPresentation onStart={() => setStep(0)} />
      ) : inQuestions || step === CHAT_STEP ? (
        <QualifyChat
          initialContext={chatContext}
          formAnswers={answers}
          initialMessages={initialMessages}
          initialStep={inQuestions ? step : QUESTIONS.length}
          initialComplete={step === CHAT_STEP}
          onInitialSelect={select}
          onDone={(result) => { setChat(result); setRecordId(result.recordId); storeGtmUserData(result); pushGtmEvent('qualified_lead'); setStep(RESULT_STEP); }}
        />
      ) : step === DISCARD_STEP ? (
        <InitialDiagnosticChat step={step} answers={answers} onSelect={select} discarded />
      ) : (
        <main className="mx-auto flex min-h-[100dvh] w-full max-w-5xl flex-col justify-center px-3 py-4 sm:px-6 sm:py-8">
          <AnimatePresence mode="wait">
            <motion.div key={step} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.25 }} className="w-full">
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
