import { Agent, Pool, ProxyAgent, setGlobalDispatcher } from 'undici';

function isGoogleApisHost(origin: string | URL): boolean {
  const host = new URL(origin).hostname.toLowerCase();
  return host === 'googleapis.com' || host.endsWith('.googleapis.com');
}

/**
 * Routes *.googleapis.com through the forward proxy in GEMINI_PROXY_URL
 * (Gemini rejects the server's IP region); every other host connects directly.
 * No-op when the variable is unset. Call once at process start.
 */
export function installGeminiProxy(
  proxyUrl: string | undefined = process.env.GEMINI_PROXY_URL,
): boolean {
  if (!proxyUrl) return false;

  let target: URL;
  try {
    target = new URL(proxyUrl);
  } catch {
    throw new Error('GEMINI_PROXY_URL is not a valid URL');
  }

  const proxy = new ProxyAgent(proxyUrl);
  setGlobalDispatcher(
    new Agent({
      factory: (origin, opts) =>
        isGoogleApisHost(origin) ? proxy : new Pool(origin, opts),
    }),
  );
  console.log(
    `Gemini egress proxy enabled: *.googleapis.com via ${target.protocol}//${target.host}`,
  );
  return true;
}
