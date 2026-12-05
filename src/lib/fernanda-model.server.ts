// Calls Claude through the Lovable AI Gateway and returns an Anthropic-style message,
// so the diagnostic chat keeps its original parsing and token accounting.
import { streamMessage } from '@lovable.dev/ai-gateway';

export type FernandaMessage = {
  content: { type: 'text'; text: string }[];
  stop_reason: string | null;
  usage: { input_tokens: number; output_tokens: number; cache_read_input_tokens: number; cache_creation_input_tokens: number };
};

export async function callFernandaModel(params: {
  model?: string;
  max_tokens: number;
  system: string;
  messages: { role: 'user' | 'assistant'; content: string }[];
}): Promise<FernandaMessage> {
  const stream = await streamMessage({
    model: 'anthropic/claude-haiku-5-5',
    max_tokens: params.max_tokens,
    system: params.system,
    messages: params.messages,
  });
  let text = '';
  let stop: string | null = null;
  const usage = { input_tokens: 0, output_tokens: 0, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 };
  for await (const event of stream as AsyncIterable<any>) {
    const e = (event && typeof event === 'object' && 'data' in event && event.type === undefined ? event.data : event) as any;
    if (e?.type === 'message_start' && e.message?.usage) {
      usage.input_tokens = Number(e.message.usage.input_tokens ?? 0);
      usage.cache_read_input_tokens = Number(e.message.usage.cache_read_input_tokens ?? 0);
      usage.cache_creation_input_tokens = Number(e.message.usage.cache_creation_input_tokens ?? 0);
    } else if (e?.type === 'content_block_delta' && e.delta?.type === 'text_delta') {
      text += String(e.delta.text ?? '');
    } else if (e?.type === 'message_delta') {
      stop = e.delta?.stop_reason ?? stop;
      if (e.usage?.output_tokens != null) usage.output_tokens = Number(e.usage.output_tokens);
    }
  }
  return { content: [{ type: 'text', text }], stop_reason: stop, usage };
}
