// Public, documented Pollinations Classic API for free prompt-to-image generation.
// Fixed upstream destination; no arbitrary URL/proxy or user-supplied parameters.
const imageShapes = { square: [768, 768], portrait: [512, 768], landscape: [768, 512] };
const imageCooldowns = new Map();
function sniffImage(bytes, type) {
  if (type === 'image/png')
    return bytes.length >= 8 && [137, 80, 78, 71, 13, 10, 26, 10].every((v, i) => bytes[i] === v);
  if (type === 'image/jpeg')
    return bytes.length > 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  if (type === 'image/webp')
    return (
      bytes.length > 12 &&
      String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' &&
      String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP'
    );
  return false;
}
async function imageRequest(request, u, env = {}) {
  const user = request.headers.get('oai-authenticated-user-id');
  const release = () => imageCooldowns.delete(user);
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  if (
    request.headers.get('origin') &&
    request.headers.get('origin') !== u.origin &&
    request.headers.get('sec-fetch-site') !== 'same-origin'
  )
    return json({ error: 'Origin is not allowed' }, 403);
  if (!request.headers.get('content-type')?.includes('application/json'))
    return json({ error: 'Expected JSON' }, 415);
  if (Number(request.headers.get('content-length') || 0) > 4000)
    return json({ error: 'Request too large' }, 413);
  let body;
  try {
    const raw = await request.text();
    if (raw.length > 4000) return json({ error: 'Request too large' }, 413);
    body = JSON.parse(raw);
  } catch {
    return json({ error: 'Invalid JSON' }, 400);
  }
  if (typeof body?.prompt !== 'string' || !body.prompt.trim() || body.prompt.length > 600)
    return json({ error: 'Enter a description between 1 and 600 characters.' }, 400);
  const size = imageShapes[body.shape];
  if (!Array.isArray(size)) return json({ error: 'Select a supported aspect ratio.' }, 400);
  const now = Date.now();
  for (const [k, until] of imageCooldowns) if (until <= now) imageCooldowns.delete(k);
  const nextImageAt = imageCooldowns.get(user) || 0;
  if (now < nextImageAt)
    return new Response(
      JSON.stringify({ error: 'Free image generation has a cooldown. Please try again later.' }),
      {
        status: 429,
        headers: {
          'content-type': 'application/json',
          'cache-control': 'no-store',
          'retry-after': String(Math.ceil((nextImageAt - now) / 1000)),
        },
      },
    );
  imageCooldowns.set(user, now + 45000);
  // Use Cloudflare Workers AI binding when deployed on Cloudflare (free, fast, no IP blocks).
  if (env?.AI && typeof env.AI.run === 'function') {
    try {
      const cfOut = await env.AI.run('@cf/black-forest-labs/flux-1-schnell', {
        prompt: body.prompt.trim(),
        steps: 4,
      });
      if (cfOut?.image && typeof cfOut.image === 'string') {
        const bytes = Uint8Array.from(atob(cfOut.image), (c) => c.charCodeAt(0));
        return new Response(bytes, {
          headers: {
            'content-type': 'image/jpeg',
            'cache-control': 'no-store, private',
            'x-content-type-options': 'nosniff',
          },
        });
      }
      if (cfOut instanceof ReadableStream || cfOut instanceof Uint8Array || cfOut instanceof ArrayBuffer) {
        return new Response(cfOut, {
          headers: {
            'content-type': 'image/png',
            'cache-control': 'no-store, private',
            'x-content-type-options': 'nosniff',
          },
        });
      }
    } catch {
      release();
      return json({ error: 'Cloudflare Workers AI could not generate the image. Please try again.' }, 502);
    }
  }
  const allowedModels = ['flux', 'flux-realism', 'flux-anime', 'flux-3d', 'turbo'];
  const requestedModel = typeof body?.model === 'string' && allowedModels.includes(body.model) ? body.model : '';
  try {
    const prompt = encodeURIComponent(body.prompt.trim());
    const key = env.POLLINATIONS_API_KEY?.trim();
    const endpoint =
      (key ? 'https://gen.pollinations.ai/image/' : 'https://image.pollinations.ai/prompt/') +
      prompt +
      '?width=' +
      size[0] +
      '&height=' +
      size[1] +
      (requestedModel ? '&model=' + encodeURIComponent(requestedModel) : '');
    const upstream = await fetch(endpoint, {
      method: 'GET',
      headers: {
        Accept: 'image/png,image/jpeg,image/webp',
        ...(key ? { Authorization: 'Bearer ' + key } : {}),
      },
      signal: AbortSignal.timeout(65000),
    });
    if (upstream.status === 429) {
      const wait = Math.max(1, Math.min(Number(upstream.headers.get('retry-after')) || 45, 900));
      imageCooldowns.set(user, Date.now() + wait * 1000);
      return new Response(
        JSON.stringify({ error: 'The free image provider is busy. Please retry after the cooldown.' }),
        {
          status: 429,
          headers: {
            'content-type': 'application/json',
            'cache-control': 'no-store',
            'retry-after': String(wait),
          },
        },
      );
    }
    if (!upstream.ok)
      return (
        release(),
        json({ error: 'Free image provider returned an error. No image was created; try again later.' }, 502)
      );
    const type = upstream.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(type))
      return (release(), json({ error: 'Provider returned no supported image. Try again later.' }, 502));
    const cap = 4 * 1024 * 1024;
    if (Number(upstream.headers.get('content-length') || 0) > cap)
      return (release(), json({ error: 'Image exceeded the current size limit.' }, 502));
    if (!upstream.body) return (release(), json({ error: 'No image data returned.' }, 502));
    const reader = upstream.body.getReader(),
      chunks = [];
    let total = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.length;
      if (total > cap) {
        await reader.cancel();
        release();
        return json({ error: 'Image exceeded the current size limit.' }, 502);
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.length;
    }
    if (!sniffImage(bytes, type))
      return (release(), json({ error: 'Provider returned invalid image data.' }, 502));
    return new Response(bytes, {
      headers: {
        'content-type': type,
        'cache-control': 'no-store, private',
        'x-content-type-options': 'nosniff',
      },
    });
  } catch {
    release();
    return json({ error: 'The free image service is unavailable. Please try again later.' }, 502);
  }
}
