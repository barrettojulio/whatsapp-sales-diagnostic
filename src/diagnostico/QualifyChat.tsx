import { useEffect, useRef, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Bot, Loader2, Send, ThumbsDown, ThumbsUp } from 'lucide-react';
import { qualifyChat, type QualifyChatOutputType } from '@/lib/diagnostico/qualifyChat.functions';
import { createSession } from '@/lib/diagnostico/createSession.functions';
import { getSession } from '@/lib/diagnostico/getSession.functions';
import { saveLeadDetails } from '@/lib/diagnostico/saveLeadDetails.functions';
import { submitDiagnostico } from '@/lib/diagnostico/submitDiagnostico.functions';
import { getCountryCallingCode, isValidPhoneNumber, parsePhoneNumberFromString, type CountryCode } from 'libphonenumber-js';
import CountryCodePicker from './CountryCodePicker';
import { QUESTIONS } from './questions';

export type QualificationProfile = {
  sector: string;
  nivelesActuales: string[];
  nivelRecomendado?: string;
  plataforma?: string;
  crm?: string;
  presupuestoMejoras?: string;
  inversionPublicidad?: string;
  conoceCostoPorCompra?: string;
  costoPorCompra?: string;
  metaMuestraCompras?: string;
  problemaComercial?: boolean;
  disposicionAInvertir?: boolean;
  autoridad?: boolean;
  urgencia?: boolean;
  serviciosComplementarios?: string[];
  motivoCalificacion?: string;
};
export type SystemLevel = 'whatsapp_business' | 'crm_whatsapp' | 'tienda_online';
export const SYSTEM_LEVEL_LABELS: Record<string, string> = {
  whatsapp_business: 'WhatsApp Business bien organizado',
  crm_whatsapp: 'CRM conectado a WhatsApp',
  tienda_online: 'Tienda online',
};
export const SECTOR_LABELS: Record<QualificationProfile['sector'], string> = {
  productos_online: 'Vende productos físicos online',
  productos_local_quiere_online: 'Vende productos en local y quiere empezar online',
  productos_local_sin_interes: 'Vende productos en local sin interés online',
  servicios: 'Servicios',
  bienes_raices: 'Bienes raíces',
  software_digital: 'Software o productos digitales',
  otro: 'Otro sector no elegible',
  no_claro: 'Sector no claro',
};
export const SUPPLEMENTAL_SERVICE_LABELS: Record<string, string> = {
  asesoria_conversion: 'Asesoría de conversión',
  capacitacion: 'Capacitación del equipo',
  publicidad_medicion: 'Revisión de publicidad y medición',
  automatizacion: 'Automatización de seguimiento',
};
export const formatQualificationProfile = (profile: QualificationProfile) => [
  `Sector: ${SECTOR_LABELS[profile.sector]}`,
  `Niveles actuales: ${profile.nivelesActuales.map((level) => SYSTEM_LEVEL_LABELS[level]).join(', ') || 'No confirmados'}`,
  `Nivel recomendado: ${profile.nivelRecomendado ? SYSTEM_LEVEL_LABELS[profile.nivelRecomendado] : 'No aplica'}`,
  `Plataforma: ${profile.plataforma || 'No informada'}; CRM: ${profile.crm || 'No informado'}`,
  `Publicidad: ${profile.inversionPublicidad || 'No informada'}; presupuesto para mejoras: ${profile.presupuestoMejoras || 'No informado'}; conoce costo por compra: ${profile.conoceCostoPorCompra}; costo reportado: ${profile.costoPorCompra || 'No informado'}; Meta muestra compras atribuidas: ${profile.metaMuestraCompras}`,
  `Calificación: problema ${profile.problemaComercial ? 'sí' : 'no'}, disposición a invertir ${profile.disposicionAInvertir ? 'sí' : 'no'}, autoridad ${profile.autoridad ? 'sí' : 'no'}, urgencia ${profile.urgencia ? 'sí' : 'no'}`,
  `Motivo: ${profile.motivoCalificacion}`,
  `Complementos: ${(profile.serviciosComplementarios ?? []).map((service) => SUPPLEMENTAL_SERVICE_LABELS[service]).join(', ') || 'Ninguno'}`,
].join('\n');

export type ChatResult = {
  etapaDeCompra: number;
  califica: boolean;
  conversacionDelChat: string;
  diagnostico: string[];
  recomendaciones: { servicio: string; prioridad: number; problema: string; evidencia: string; objetivo: string }[];
  resumenDelLead?: string;
  perfil: QualificationProfile;
  sessionId: string;
  token: string;
  nombresCompletos: string;
  whatsApp: string;
  nombreNegocio: string;
  recordId: string;
};

type PendingChatResult = Omit<ChatResult, 'nombresCompletos' | 'whatsApp' | 'nombreNegocio' | 'recordId'>
  & Partial<Pick<ChatResult, 'nombresCompletos' | 'whatsApp' | 'nombreNegocio' | 'recordId'>>;

export type ChatMessage = { role: 'user' | 'assistant'; content: string };
type Msg = ChatMessage;
type ResponseFeedback = 'like' | 'dislike';
const isYesNoQuestion = (content: string) => {
  const question = content.match(/¿([^?]+)\?/u)?.[1]?.trim();
  if (!question || /\s+o\s+/iu.test(question)) return false;
  return /^(?:sabes|conoces|tienes|usas|utilizas|vendes|inviertes|puedes|quieres|planeas|estás|has|hay|existe|cuentas con|te interesa|te gustaría)\b/iu.test(question);
};

export default function QualifyChat({ initialContext, onDone, formAnswers, initialMessages = [], initialStep, initialComplete, onInitialSelect }: { initialContext: string; onDone: (r: ChatResult) => void; formAnswers: Record<string, string>; initialMessages?: ChatMessage[]; initialStep: number; initialComplete: boolean; onInitialSelect: (value: string) => void }) {
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [typing, setTyping] = useState(true);
  const [finished, setFinished] = useState(false);
  const [completionStatus, setCompletionStatus] = useState<'pending' | 'qualified' | 'discarded' | null>(null);
  const [finishingDiscard, setFinishingDiscard] = useState(false);
  const [text, setText] = useState('');
  const [requestError, setRequestError] = useState(false);
  const [responseFeedback, setResponseFeedback] = useState<Record<number, ResponseFeedback>>({});
  const [pendingResult, setPendingResult] = useState<PendingChatResult | null>(null);
  const [contactStep, setContactStep] = useState<number | null>(null);
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactCountry, setContactCountry] = useState('EC');
  const [contactBusiness, setContactBusiness] = useState('');
  const [contactSaving, setContactSaving] = useState(false);
  const [contactError, setContactError] = useState('');
  const endRef = useRef<HTMLDivElement>(null);
  const responseFeedbackRef = useRef<Record<number, ResponseFeedback>>({});
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [sessionReady, setSessionReady] = useState(false);
  const [sessionStartAttempt, setSessionStartAttempt] = useState(0);
  const [initialQuestionReady, setInitialQuestionReady] = useState(false);
  useEffect(() => {
    setInitialQuestionReady(false);
    if (initialComplete) return;
    const timeout = window.setTimeout(() => setInitialQuestionReady(true), 1100);
    return () => window.clearTimeout(timeout);
  }, [initialStep, initialComplete]);
  const initialQuestion = !initialComplete && initialQuestionReady ? QUESTIONS[initialStep] : null;
  const visibleMessages = msgs.length > 0 ? msgs : initialMessages;

  const ask = async (
    userResponse: string,
    sid: string | undefined,
    tkn: string | undefined,
    historyBeforeReply: Msg[],
  ) => {
    const effectiveSessionId = sid ?? sessionId;
    const effectiveToken = tkn ?? token;
    if (!effectiveSessionId || !effectiveToken) {
      setRequestError(true);
      return;
    }
    setTyping(true);
    setRequestError(false);
    try {
      const r = await qualifyChat({ data: {
        sessionId: effectiveSessionId,
        token: effectiveToken,
        userResponse,
      } });
      // Pausa breve para evitar una respuesta instantánea sin prolongar la espera.
      const responseDelay = Math.min(1500, 500 + Math.min(1000, r.reply.length * 5));
      await new Promise((resolve) => window.setTimeout(resolve, responseDelay));
      let perfil: QualificationProfile | undefined;
      if (r.done) {
        if (!r.perfil) throw new Error('El chat no devolvió el perfil de calificación.');
        perfil = r.perfil;
      }
      const all: Msg[] = [...historyBeforeReply, { role: 'assistant', content: r.reply }];
      setMsgs(all);
      if (r.estadoComercial === 'pendiente') setCompletionStatus('pending');
      if (r.done && perfil) {
        const etapa = r.etapa ?? 1;
        const transcript = all.map((message, index) => {
          const speaker = message.role === 'assistant' ? 'Fernanda' : 'Cliente';
          const feedback = responseFeedbackRef.current[index];
          const feedbackNote = feedback
            ? `\n[Feedback del cliente: ${feedback === 'like' ? 'útil' : 'no útil'}]`
            : '';
          return `${speaker}: ${message.content}${feedbackNote}`;
        }).join('\n');
        const result: PendingChatResult = {
          etapaDeCompra: etapa,
          califica: r.califica ?? false,
          conversacionDelChat: `${initialContext}\n\n${transcript}`,
          diagnostico: r.diagnostico ?? [],
          recomendaciones: r.recomendaciones ?? [],
          resumenDelLead: r.resumen,
          perfil,
          sessionId: r.sessionId ?? effectiveSessionId,
          token: r.token ?? effectiveToken,
        };
        if ('estadoComercial' in r && r.estadoComercial === 'pendiente') {
          // La evaluación terminó, pero faltan criterios por confirmar.
          // No es un descarte y tampoco debe iniciar la captura de contacto.
          setCompletionStatus('pending');
          setFinished(true);
          return;
        }
        if (r.estadoComercial === 'descartado' || !result.califica) {
          setMsgs([...all, { role: 'assistant', content: 'Gracias por compartir esta información. Por ahora no se cumplen las condiciones para continuar con el diagnóstico. Te recomiendo revisar primero los puntos que hemos conversado y volver cuando tu proceso esté más preparado.' }]);
          setCompletionStatus('discarded');
          setFinished(true);
          return;
        }
        setPendingResult(result);
        setContactStep(0);
        setMsgs([...all, { role: 'assistant', content: 'Antes de entregarte el diagnóstico, necesito confirmar tres datos. Te los pediré uno por uno. ¿Cuáles son tus nombres completos?' }]);
      }
    } catch (error) {
      // Conserva el historial y la respuesta del usuario para que pueda reintentar.
      console.error('Error al consultar el diagnóstico de Fernanda:', error);
      setMsgs(historyBeforeReply);
      setText(userResponse);
      setRequestError(true);
    } finally {
      setTyping(false);
    }
  };

  useEffect(() => {
    if (!initialComplete) {
      setTyping(false);
      return;
    }
    let mounted = true;
    const startSession = async () => {
      setTyping(true);
      setRequestError(false);
      const sessionAnswers = {
        vendePorWhatsApp: formAnswers['vendePorWhatsApp'] ?? '',
        tipoDeWhatsApp: formAnswers['tipoDeWhatsApp'] ?? '',
        comoMuestraProductos: formAnswers['comoMuestraProductos'] ?? '',
        gestionDeConversaciones: formAnswers['gestionDeConversaciones'] ?? '',
        inversionEnPublicidad: formAnswers['inversionEnPublicidad'] ?? '',
        disposicionAInvertir: formAnswers['disposicionAInvertir'] ?? '',
      };
      const formFingerprint = JSON.stringify(sessionAnswers);
      const sessionIdKey = 'diag-wa-session-id';
      const sessionTokenKey = 'diag-wa-session-token';
      const sessionFormKey = 'diag-wa-session-form';

      try {
        const savedSessionId = window.sessionStorage.getItem(sessionIdKey);
        const savedToken = window.sessionStorage.getItem(sessionTokenKey);
        const savedFingerprint = window.sessionStorage.getItem(sessionFormKey);

        if (savedSessionId && savedToken && savedFingerprint === formFingerprint) {
          try {
            const recovered = (await getSession({ data: { sessionId: savedSessionId, token: savedToken } })) as any;
            if (!mounted) return;
            setSessionId(recovered.sessionId);
            setToken(recovered.token);
            setSessionReady(true);
            const restoredMessages = [...initialMessages, ...(recovered.messages as Msg[])];
            setMsgs(restoredMessages);

            if (recovered.estado === 'En proceso') {
              if (restoredMessages.length === 0) {
                void ask('', recovered.sessionId, recovered.token, []);
              } else {
                setTyping(false);
              }
              return;
            }

            const responses = recovered.responses as Record<string, unknown>;
            const commercialState = String(responses.estadoComercial ?? '');
            if (commercialState === 'pendiente' || (!recovered.calificada && commercialState !== 'descartado')) {
              setCompletionStatus('pending');
              setFinished(true);
              setTyping(false);
              return;
            }
            if (commercialState === 'descartado' || !recovered.calificada) {
              setMsgs([...restoredMessages, { role: 'assistant', content: 'Gracias por compartir esta información. Por ahora no se cumplen las condiciones para continuar con el diagnóstico. Puedes volver cuando tu proceso esté más preparado.' }]);
              setCompletionStatus('discarded');
              setFinished(true);
              setTyping(false);
              return;
            }

            const savedName = String(responses.nombreProspecto ?? '');
            const savedPhone = String(responses.whatsappProspecto ?? '');
            const savedBusiness = String(responses.nombreNegocio ?? '');
            const restoredProfile = responses.perfil as QualificationProfile | undefined;
            if (!restoredProfile) throw new Error('No se pudo recuperar el perfil del diagnóstico.');
            const savedConversation = String(responses.conversacionDelChat ?? '');
            const savedConversationMessages = savedConversation
              .split(/\r?\n/)
              .filter((line) => /^(?:Fernanda|Cliente): /.test(line))
              .map((line) => ({
                role: line.startsWith('Fernanda: ') ? 'assistant' as const : 'user' as const,
                content: line.replace(/^(?:Fernanda|Cliente): /, ''),
              }));
            const messagesForRecovery = savedConversationMessages.length ? [...initialMessages, ...savedConversationMessages] : restoredMessages;
            const restoredTranscript = messagesForRecovery
              .map((message) => `${message.role === 'assistant' ? 'Fernanda' : 'Cliente'}: ${message.content}`)
              .join('\n');
            const restoredResult: PendingChatResult = {
              etapaDeCompra: Number(responses.etapa ?? 1),
              califica: true,
              conversacionDelChat: savedConversation || `${initialContext}\n\n${restoredTranscript}`,
              diagnostico: Array.isArray(responses.diagnostico) ? responses.diagnostico as string[] : [],
              recomendaciones: Array.isArray(responses.recomendaciones)
                ? responses.recomendaciones as ChatResult['recomendaciones']
                : [],
              resumenDelLead: String(responses.resumen ?? ''),
              perfil: restoredProfile,
              sessionId: recovered.sessionId,
              token: recovered.token,
              nombresCompletos: savedName,
              whatsApp: savedPhone,
              nombreNegocio: savedBusiness,
              recordId: recovered.leadId ?? '',
            };

            if (recovered.leadId) {
              if (!savedName || !savedPhone || !savedBusiness) {
                throw new Error('El lead existe, pero no se pudieron recuperar sus datos de contacto.');
              }
              onDone({
                ...restoredResult,
                nombresCompletos: savedName,
                whatsApp: savedPhone,
                nombreNegocio: savedBusiness,
                recordId: recovered.leadId,
              });
              setTyping(false);
              return;
            }

            setPendingResult(restoredResult);
            setContactName(savedName);
            setContactPhone(savedPhone);
            setContactBusiness(savedBusiness);
            const parsedSavedPhone = savedPhone ? parsePhoneNumberFromString(savedPhone) : undefined;
            if (parsedSavedPhone?.country) setContactCountry(parsedSavedPhone.country);
            setContactStep(savedName && savedPhone && savedBusiness ? 2 : 0);
            setMsgs([
              ...messagesForRecovery,
              {
                role: 'assistant',
                content: savedName && savedPhone && savedBusiness
                  ? 'Tus datos ya están guardados. Confirma el nombre de tu negocio para completar el registro.'
                  : 'Antes de entregarte el diagnóstico, necesito confirmar tres datos. Te los pediré uno por uno. ¿Cuáles son tus nombres completos?',
              },
            ]);
            setTyping(false);
            return;
          } catch (recoveryError) {
            const recoveryMessage = recoveryError instanceof Error ? recoveryError.message : String(recoveryError);
            if (!/expirad|sesión no encontrada|sesion no encontrada|token de sesión inválido|token de sesion invalido/i.test(recoveryMessage)) {
              throw recoveryError;
            }
            console.warn('La sesión guardada ya no es válida; iniciaré una nueva.', recoveryError);
            window.sessionStorage.removeItem(sessionIdKey);
            window.sessionStorage.removeItem(sessionTokenKey);
            window.sessionStorage.removeItem(sessionFormKey);
          }
        } else if (savedSessionId || savedToken) {
          window.sessionStorage.removeItem(sessionIdKey);
          window.sessionStorage.removeItem(sessionTokenKey);
          window.sessionStorage.removeItem(sessionFormKey);
        }

        const res = await createSession({ data: { respuestas: sessionAnswers } });
        if (mounted) {
          window.sessionStorage.setItem(sessionIdKey, res.sessionId);
          window.sessionStorage.setItem(sessionTokenKey, res.token);
          window.sessionStorage.setItem(sessionFormKey, formFingerprint);
          setSessionId(res.sessionId);
          setToken(res.token);
          setSessionReady(true);
          setMsgs(initialMessages);
          void ask('', res.sessionId, res.token, initialMessages);
        }
      } catch (error) {
        console.error('Error al iniciar o recuperar la sesión del diagnóstico:', error);
        if (mounted) {
          setRequestError(true);
          setTyping(false);
        }
      }
    };
    void startSession();
    return () => { mounted = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formAnswers, sessionStartAttempt, initialComplete]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [msgs, typing, finishingDiscard]);

  const send = (message = text) => {
    const t = message.trim();
    if (!t || typing || finished || !sessionReady) return;
    const next: Msg[] = [...msgs, { role: 'user', content: t.slice(0, 1000) }];
    setMsgs(next);
    setText('');
    ask(t, sessionId ?? undefined, token ?? undefined, next);
  };

  const retry = () => {
    if (typing) return;
    if (!sessionReady) {
      // Si falló createSession, vuelve a intentar crear la sesión desde cero.
      setRequestError(false);
      setTyping(true);
      setSessionStartAttempt((attempt) => attempt + 1);
      return;
    }
    const lastUserMessage = [...msgs].reverse().find((message) => message.role === 'user');
    void ask(
      lastUserMessage?.content ?? '',
      sessionId ?? undefined,
      token ?? undefined,
      msgs,
    );
  };

  const lastAssistantMessage = [...msgs].reverse().find((message) => message.role === 'assistant');
  const showQuickReplies = contactStep === null && !finished && !typing && lastAssistantMessage && isYesNoQuestion(lastAssistantMessage.content);
  const rateResponse = (index: number, feedback: ResponseFeedback) => {
    const updatedFeedback = { ...responseFeedbackRef.current, [index]: feedback };
    responseFeedbackRef.current = updatedFeedback;
    setResponseFeedback(updatedFeedback);
  };

  const submitContactAnswer = async (event: FormEvent) => {
    event.preventDefault();
    if (contactStep === null || contactSaving) return;
    setContactError('');

    if (contactStep === 0) {
      const value = contactName.trim();
      if (value.length < 3) return setContactError('Escribe tus nombres y apellidos completos.');
      setMsgs((current) => [...current,
        { role: 'user', content: value },
        { role: 'assistant', content: 'Ahora comparte tu número de WhatsApp. El código de país ya está seleccionado; puedes cambiarlo si corresponde.' },
      ]);
      setContactStep(1);
      return;
    }

    if (contactStep === 1) {
      const parsedPhone = parsePhoneNumberFromString(contactPhone, contactCountry as CountryCode);
      if (!isValidPhoneNumber(contactPhone, contactCountry as CountryCode) || !parsedPhone) {
        return setContactError('Revisa el país y escribe un número de WhatsApp válido.');
      }
      const e164 = parsedPhone.number;
      setContactPhone(e164);
      setMsgs((current) => [...current,
        { role: 'user', content: `WhatsApp (+${getCountryCallingCode(contactCountry as CountryCode)}): ${parsedPhone.nationalNumber}` },
        { role: 'assistant', content: 'Perfecto. ¿Cómo se llama tu negocio?' },
      ]);
      setContactStep(2);
      return;
    }

    const business = contactBusiness.trim();
    if (business.length < 2) return setContactError('Escribe el nombre de tu negocio.');
    if (!pendingResult) return setContactError('No encuentro la sesión del diagnóstico. Recarga la página e inténtalo nuevamente.');

    setContactSaving(true);
    try {
      const finalPhone = contactPhone.startsWith('+')
        ? contactPhone
        : parsePhoneNumberFromString(contactPhone, contactCountry as CountryCode)?.number ?? contactPhone;
      const businessAlreadyInTranscript = msgs.some((message) =>
        message.role === 'user' && message.content.trim() === business,
      );
      const finalMessages: Msg[] = [
        ...msgs,
        ...(!businessAlreadyInTranscript ? [{ role: 'user' as const, content: business }] : []),
        { role: 'assistant', content: 'Gracias. Ya confirmé y guardé tus tres datos. Ahora sí, te presento tu diagnóstico inicial.' },
      ];
      const transcript = finalMessages.map((message) => `${message.role === 'assistant' ? 'Fernanda' : 'Cliente'}: ${message.content}`).join('\n');
      await saveLeadDetails({ data: {
        sessionId: pendingResult.sessionId,
        token: pendingResult.token,
        nombresCompletos: contactName.trim(),
        whatsApp: finalPhone,
        nombreNegocio: business,
        conversacionDelChat: `${initialContext}\n\n${transcript}`,
      } });
      const lead = await submitDiagnostico({ data: {
        sessionId: pendingResult.sessionId,
        token: pendingResult.token,
        nombresCompletos: contactName.trim(),
        whatsApp: finalPhone,
        nombreNegocio: business,
        origen: typeof window !== 'undefined' ? window.localStorage.getItem('diag-wa-origen') ?? undefined : undefined,
      } });
      setMsgs(finalMessages);
      setContactStep(null);
      setCompletionStatus('qualified');
      setFinished(true);
      window.sessionStorage.removeItem('diag-wa-session-id');
      window.sessionStorage.removeItem('diag-wa-session-token');
      window.sessionStorage.removeItem('diag-wa-session-form');
      onDone({
        ...pendingResult,
        nombresCompletos: contactName.trim(),
        whatsApp: finalPhone,
        nombreNegocio: business,
        recordId: lead.id,
        conversacionDelChat: `${initialContext}\n\n${transcript}`,
      });
    } catch (error) {
      console.error('Error al guardar los datos del prospecto:', error);
      setContactError(error instanceof Error ? error.message : 'No pude guardar tus datos. Inténtalo nuevamente.');
    } finally {
      setContactSaving(false);
    }
  };

  return (
    <div className="zite-chat-shell flex h-[100dvh] min-h-0 w-full flex-col">
        <div className="zite-chat-header flex shrink-0 items-center gap-3 border-b bg-background px-4 py-3 text-foreground sm:px-6">
          <motion.span
            className="zite-chat-avatar relative flex h-9 w-9 items-center justify-center rounded-full"
            animate={{ y: [0, -2, 0], rotate: typing ? [0, -3, 3, 0] : 0 }}
            transition={{ duration: typing ? 0.8 : 2, repeat: Infinity, ease: 'easeInOut' }}
            aria-hidden="true"
          >
            <Bot className="h-5 w-5" />
          </motion.span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold leading-tight text-foreground">Fernanda</p>
            <p className="flex items-center gap-1.5 text-[15px] leading-relaxed text-muted-foreground" role="status" aria-live="polite">
              {finishingDiscard
                ? <><Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />Finalizando conversación…</>
                : typing || (!initialComplete && !initialQuestionReady)
                  ? <><Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />Escribiendo…</>
                  : finished
                    ? completionStatus === 'discarded' ? 'Chat finalizado' : 'Diagnóstico finalizado'
                    : completionStatus === 'pending'
                      ? 'Falta confirmar información'
                      : <><span className="inline-block h-2 w-2 shrink-0 rounded-full bg-emerald-500" aria-hidden="true" />En línea · Esperando respuesta</>}
            </p>
          </div>
        </div>
        <div
          className="zite-chat-scroll flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto px-4 py-6 sm:px-8"
          role="log"
          aria-label="Conversación con Fernanda"
          aria-live="polite"
          aria-relevant="additions"
        >
          <AnimatePresence initial={false}>
            {visibleMessages.map((m, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                className={`flex max-w-[92%] flex-col sm:max-w-[85%] ${m.role === 'assistant' ? 'self-start' : 'self-end'}`}>
                {m.role === 'assistant' ? (
                  <div className="whitespace-pre-wrap pt-1 text-[15px] leading-relaxed text-foreground">{m.content}</div>
                ) : (
                  <div className="zite-user-bubble ml-auto w-fit max-w-full whitespace-pre-wrap rounded-2xl rounded-tr-sm px-3.5 py-2.5 text-[15px] leading-relaxed text-foreground">{m.content}</div>
                )}
                {m.role === 'assistant' && (
                  <div className="mt-1 flex items-center gap-1 self-start">
                    <span className="sr-only">Valora esta respuesta:</span>
                    <button
                      type="button"
                      onClick={() => rateResponse(i, 'like')}
                      aria-label="Me gustó esta respuesta"
                      aria-pressed={responseFeedback[i] === 'like'}
                      className={`flex h-[38px] w-[38px] items-center justify-center rounded-md p-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${responseFeedback[i] === 'like' ? 'text-primary' : 'text-muted-foreground hover:text-primary'}`}
                    >
                      <ThumbsUp className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => rateResponse(i, 'dislike')}
                      aria-label="No me gustó esta respuesta"
                      aria-pressed={responseFeedback[i] === 'dislike'}
                      className={`flex h-[38px] w-[38px] items-center justify-center rounded-md p-1.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${responseFeedback[i] === 'dislike' ? 'text-destructive' : 'text-muted-foreground hover:text-destructive'}`}
                    >
                      <ThumbsDown className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </motion.div>
            ))}
          </AnimatePresence>
          {initialQuestion && (
            <div className="flex w-full flex-col gap-3 pt-2">
              <p className="max-w-[88%] text-[15px] leading-relaxed text-foreground">{initialQuestion.title}</p>
              <div className="ml-auto flex w-full flex-wrap items-center justify-end gap-2" role="group" aria-label="Opciones de respuesta">
                {initialQuestion.options.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => onInitialSelect(option)}
                    className="zite-option-chip inline-flex min-h-[44px] min-w-[88px] max-w-full shrink-0 items-center justify-center whitespace-nowrap rounded-full border px-4 py-2.5 text-center text-[15px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2"
                  >
                    {option}
                  </button>
                ))}
              </div>
              <p className="text-right text-xs text-muted-foreground">Selecciona una opción para continuar.</p>
            </div>
          )}
          {finished && completionStatus === 'discarded' && (
            <div className="self-start pt-2">
              <a href="https://www.youtube.com/@barrettojulio" target="_blank" rel="noopener noreferrer"
                className="inline-flex min-h-[44px] w-fit items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground shadow-sm transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                Ver más ideas en YouTube
              </a>
            </div>
          )}
          {finishingDiscard && (
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-2 self-start py-2 text-[15px] text-muted-foreground" role="status" aria-live="polite">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />Finalizando conversación…
            </motion.div>
          )}
          {(typing || (!initialComplete && !initialQuestionReady)) && (
            <div className="flex gap-1 self-start py-3" aria-label="El asistente está preparando una respuesta">
              {[0, 1, 2].map((d) => (
                <motion.span key={d} className="h-1.5 w-1.5 rounded-full bg-muted-foreground" aria-hidden="true"
                  animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 0.9, repeat: Infinity, delay: d * 0.15 }} />
              ))}
            </div>
          )}
          <div ref={endRef} />
        </div>
        {requestError && (
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 border-t px-4 py-2 text-xs text-muted-foreground" role="status">
            <span>Fernanda no puede responder en este momento. Puedes intentar nuevamente.</span>
            <button type="button" onClick={retry} disabled={typing} className="font-medium text-primary underline underline-offset-2 disabled:opacity-50">
              Intentar de nuevo
            </button>
          </div>
        )}
        {contactStep !== null && !finished && (
          <form onSubmit={submitContactAnswer} className="zite-contact-panel border-t p-3">
            <div className="flex items-end gap-2">
              {contactStep === 1 && <CountryCodePicker value={contactCountry} onChange={setContactCountry} />}
              <label className="sr-only" htmlFor="contact-chat-input">
                {contactStep === 0 ? 'Nombres completos' : contactStep === 1 ? 'Número de WhatsApp' : 'Nombre del negocio'}
              </label>
              <input
                id="contact-chat-input"
                autoFocus
                value={contactStep === 0 ? contactName : contactStep === 1 ? contactPhone : contactBusiness}
                onChange={(event) => {
                  if (contactStep === 0) setContactName(event.target.value);
                  else if (contactStep === 1) setContactPhone(event.target.value);
                  else setContactBusiness(event.target.value);
                }}
                maxLength={contactStep === 1 ? 25 : 150}
                type={contactStep === 1 ? 'tel' : 'text'}
                inputMode={contactStep === 1 ? 'tel' : 'text'}
                placeholder={contactStep === 0 ? 'Escribe tus nombres completos…' : contactStep === 1 ? 'Escribe tu WhatsApp…' : '¿Cómo se llama tu negocio?'}
                disabled={contactSaving}
                className="zite-chat-input min-h-11 min-w-0 flex-1 rounded-2xl border px-4 py-3 text-[15px] leading-relaxed outline-none focus-visible:ring-2 disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={contactSaving || (contactStep === 0 ? !contactName.trim() : contactStep === 1 ? !contactPhone.trim() : !contactBusiness.trim())}
                aria-label="Enviar respuesta"
                className="zite-primary-button flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-full disabled:opacity-40"
              >
                {contactSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" aria-hidden="true" />}
              </button>
            </div>
            {contactError && <p role="alert" className="px-2 pt-2 text-[15px] text-destructive">{contactError}</p>}
          </form>
        )}
        {showQuickReplies && (
          <div className="flex flex-wrap items-start justify-start gap-2 border-t px-3 py-3" role="group" aria-label="Respuestas rápidas">
            {['Sí', 'No', 'No lo sé'].map((reply) => (
              <button key={reply} type="button" onClick={() => send(reply)} className="zite-option-chip min-h-[38px] max-w-full touch-manipulation rounded-full border px-4 py-1.5 text-[15px] font-medium leading-snug transition-colors focus-visible:outline-none focus-visible:ring-2">
                {reply}
              </button>
            ))}
          </div>
        )}
        {initialComplete && !finished && contactStep === null && (
          <form onSubmit={(e) => { e.preventDefault(); send(); }} className="border-t p-3">
            <div className="flex items-end gap-1 rounded-full border bg-background p-1.5 shadow-sm">
              <label className="sr-only" htmlFor="diagnostic-chat-input">Tu respuesta</label>
              <textarea
                id="diagnostic-chat-input"
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={1000}
                rows={1}
                placeholder="Escribe tu respuesta…"
                disabled={typing}
                className="zite-chat-input max-h-28 min-h-[42px] min-w-0 flex-1 resize-none rounded-full border-0 bg-transparent px-4 py-2.5 text-[15px] leading-relaxed text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-0 disabled:opacity-60"
              />
              <button type="submit" disabled={typing || !text.trim()} aria-label="Enviar respuesta"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-orange-500 text-white transition-colors hover:bg-orange-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 disabled:bg-orange-300 disabled:text-white">
                <Send className="h-[22px] w-[22px]" aria-hidden="true" />
              </button>
            </div>
          </form>
        )}
    </div>
  );
}
