import { NextResponse } from 'next/server';
import { env } from '~/env';

export const dynamic = 'force-dynamic';

export async function GET() {
  const statusInfo = {
    languagetool: 'unreachable',
    ollama: 'unreachable',
  };

  // 1. Check LanguageTool
  try {
    const ltUrl = env.LANGUAGETOOL_BASE_URL ?? 'http://localhost:8081';
    const res = await fetch(ltUrl, {
      method: 'GET',
      signal: AbortSignal.timeout(1500),
    });
    // LT root endpoint usually returns 200/400 and welcome HTML or text
    if (res.status < 500) {
      statusInfo.languagetool = 'healthy';
    }
  } catch {
    // Ignore unreachable errors
  }

  // 2. Check Ollama
  try {
    const ollamaUrl = env.OLLAMA_BASE_URL ?? 'http://localhost:11434';
    const res = await fetch(ollamaUrl, {
      method: 'GET',
      signal: AbortSignal.timeout(1500),
    });
    if (res.status === 200) {
      statusInfo.ollama = 'healthy';
    }
  } catch {
    // Ignore unreachable errors
  }

  const overallHealthy =
    statusInfo.languagetool === 'healthy' && statusInfo.ollama === 'healthy';

  return NextResponse.json({
    status: overallHealthy ? 'healthy' : 'degraded',
    details: statusInfo,
  });
}
