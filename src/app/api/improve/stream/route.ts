import { type NextRequest, NextResponse } from 'next/server';
import { createClient } from '~/lib/supabase/server';
import { env } from '~/env';

function buildImprovePrompt(text: string, instruction?: string) {
  const systemInstructions =
    'You are an expert writing assistant. Your task is to rewrite the input text to improve its quality, ' +
    'clarity, grammar, and tone.\n' +
    'You MUST respond ONLY with a valid JSON object. Do not include any explanation outside the JSON object.\n' +
    'The JSON object must have exactly the following structure:\n' +
    '{\n' +
    '  "rewritten": "Your rewritten version of the text here.",\n' +
    '  "reason": "A brief explanation of why the changes were made."\n' +
    '}\n' +
    'Ensure all keys and string values are enclosed in double quotes. Do not include markdown code fences.';

  let userPrompt = `Input Text: ${text}\n`;
  if (instruction) {
    userPrompt += `Instruction: Please ${instruction}.\n`;
  }
  userPrompt += 'Response (JSON):';

  return `<|im_start|>system\n${systemInstructions}<|im_end|>\n<|im_start|>user\n${userPrompt}<|im_end|>\n<|im_start|>assistant\n`;
}

export async function POST(request: NextRequest) {
  // 1. Authenticate user
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  // 2. Parse request body
  let body: { text: string; instruction?: string };
  try {
    body = (await request.json()) as { text: string; instruction?: string };
  } catch {
    return new NextResponse('Invalid JSON body', { status: 400 });
  }

  const { text, instruction } = body;
  if (!text?.trim()) {
    return new NextResponse('Input text cannot be empty', { status: 400 });
  }

  // 3. Build prompt and prepare payload
  const prompt = buildImprovePrompt(text, instruction);
  const payload = {
    model: env.OLLAMA_MODEL,
    prompt,
    stream: true,
    format: 'json',
    options: {
      temperature: 0.2,
    },
  };

  // 4. Fetch stream from Ollama
  const ollamaUrl = `${env.OLLAMA_BASE_URL}/api/generate`;
  
  try {
    const ollamaResponse = await fetch(ollamaUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!ollamaResponse.ok) {
      const errText = await ollamaResponse.text();
      return new NextResponse(`Ollama error: ${errText}`, { status: 502 });
    }

    if (!ollamaResponse.body) {
      return new NextResponse('No body returned from Ollama', { status: 502 });
    }

    const reader = ollamaResponse.body.getReader();
    const decoder = new TextDecoder();
    
    // Create response ReadableStream in SSE format
    const customStream = new ReadableStream({
      async start(controller) {
        let buffer = '';

        try {
          while (true) {
            const { value, done } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() ?? '';

            for (const line of lines) {
              const trimmed = line.trim();
              if (!trimmed) continue;

              try {
                const parsed = JSON.parse(trimmed) as { response?: string; done?: boolean };
                const chunk = parsed.response ?? '';
                
                // Write SSE formatted line
                const sseLine = `data: ${JSON.stringify({ chunk })}\n\n`;
                controller.enqueue(new TextEncoder().encode(sseLine));

                if (parsed.done) {
                  break;
                }
              } catch (err) {
                console.warn('Failed to parse Ollama chunk line:', trimmed, err);
              }
            }
          }
          controller.close();
        } catch (err: unknown) {
          console.error('Error during streaming:', err);
          const message = err instanceof Error ? err.message : 'Stream error';
          const errSseLine = `event: error\ndata: ${JSON.stringify({ message })}\n\n`;
          controller.enqueue(new TextEncoder().encode(errSseLine));
          controller.close();
        }
      },
    });

    return new NextResponse(customStream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });

  } catch (error: unknown) {
    console.error('Ollama connection error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new NextResponse(`Failed to connect to Ollama at ${env.OLLAMA_BASE_URL}: ${message}`, { status: 503 });
  }
}
