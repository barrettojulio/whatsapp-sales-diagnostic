import { z } from 'zod/v3';
import { createServerFn } from '@tanstack/react-start';
import { zite } from '@/lib/zite-db.server';

const TOKEN_LENGTH = 32;
const SESSION_TTL_MS = 30 * 60 * 1000; // 30 minutos

function generateToken() {
  return Array.from(crypto.getRandomValues(new Uint8Array(TOKEN_LENGTH)), (b) => b.toString(16).padStart(2, '0')).join('');
}

function expiresAt() {
  return new Date(Date.now() + SESSION_TTL_MS).toISOString();
}

export const createSession = createServerFn({ method: 'POST' })
  .inputValidator((d: unknown) => (z.object({
    respuestas: z.object({
      vendePorWhatsApp: z.enum(['Sí', 'No']),
      tipoDeWhatsApp: z.enum(['WhatsApp personal', 'WhatsApp Business', 'WhatsApp API', 'No estoy seguro']),
      comoMuestraProductos: z.enum(['Envío fotos y precios.', 'Catálogo de WhatsApp.', 'Catálogo PDF.', 'Enlace a mi tienda online.', 'Utilizo varias opciones.']),
      gestionDeConversaciones: z.enum(['Yo atiendo todo.', 'Tengo un equipo.', 'Utilizo un CRM.', 'No tengo un proceso organizado.']),
      inversionEnPublicidad: z.enum(['No invierto actualmente.', 'Menos de $150', 'Entre $150 y $500', 'Entre $501 y $1000', 'Más de $1000.']),
      disposicionAInvertir: z.enum(['Sí, estoy dispuesto a invertir.', 'Primero quisiera conocer la propuesta.', 'No tengo previsto invertir por el momento.']),
    }),
  })).parse(d))
  .handler(async ({ data: input }) => {
    const token = generateToken();
    const expires = expiresAt();

    const rec = await zite.sesionesDeDiagnostico.create({
      record: {
        tokenDeSesion: token,
        estado: 'En proceso',
        fechaDeExpiracion: expires,
        historialDeConversacion: '',
        respuestasDelUsuario: JSON.stringify({ ...input.respuestas, estadoComercial: 'en_proceso' }),
        calificada: false,
        criterioSectorElegible: false,
        criterioProblemaComercial: false,
        criterioDisposicionAInvertir: false,
        criterioAutoridadDeDecision: false,
        criterioUrgencia: false,
        leadAsociado: null,
      },
    });

    return {
      sessionId: rec.id,
      token,
      expiresAt: expires,
    };
  });

export type CreateSessionOutputType = Awaited<ReturnType<typeof createSession>>;
