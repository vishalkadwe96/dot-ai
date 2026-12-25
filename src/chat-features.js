// Safe Markdown + code highlighter + Vision image upload + Edit/Regenerate helpers.
(function initDotChatFeatures() {
  const esc = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
    );

  function highlightCode(code, lang) {
    let out = esc(code);
    const l = String(lang || '').toLowerCase();
    if (/^(js|javascript|ts|typescript|mjs|cjs|jsx|tsx|py|python|json|bash|sh|shell|css|html|sql|java|c|cpp|go|rust)$/.test(l)) {
      const tokens = [];
      const stash = (cls, text) => {
        const key = '\u0000' + tokens.length + '\u0000';
        tokens.push('<span class="tok-' + cls + '">' + text + '</span>');
        return key;
      };
      // Comments & strings first so keywords inside them are not re-colored.
      out = out.replace(/(\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*)/g, (m) => stash('comment', m));
      out = out.replace(/(&quot;(?:\\.|[^&]|&(?!quot;))*?&quot;|&#39;(?:\\.|[^&]|&(?!#39;))*?&#39;|`[^`]*`)/g, (m) =>
        stash('string', m),
      );
      out = out.replace(
        /\b(const|let|var|function|return|if|else|for|while|do|switch|case|break|continue|async|await|try|catch|finally|throw|new|class|extends|import|export|default|from|def|elif|None|True|False|true|false|null|undefined|SELECT|FROM|WHERE|INSERT|UPDATE|DELETE|JOIN|ORDER|BY|LIMIT)\b/g,
        '<span class="tok-kw">$1</span>',
      );
      out = out.replace(/\b(\d+(?:\.\d+)?)\b/g, '<span class="tok-num">$1</span>');
      out = out.replace(/\u0000(\d+)\u0000/g, (_, i) => tokens[Number(i)]);
    }
    return out;
  }

  function renderInline(text) {
    const codeParts = [];
    let s = String(text).replace(/`([^`\n]+)`/g, (_, c) => {
      const idx = codeParts.length;
      codeParts.push('<code class="md-inline">' + esc(c) + '</code>');
      return '\u0001' + idx + '\u0001';
    });
    s = esc(s);
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/\*([^*\n]+)\*/g, '<em>$1</em>');
    s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>');
    s = s.replace(/\u0001(\d+)\u0001/g, (_, i) => codeParts[Number(i)]);
    return s;
  }

  function parseTable(lines) {
    const row = (l) =>
      l
        .trim()
        .replace(/^\||\|$/g, '')
        .split('|')
        .map((c) => c.trim());
    const headers = row(lines[0]);
    const body = lines.slice(2).map(row);
    let html = '<div class="md-table-wrap"><table class="md-table"><thead><tr>';
    for (const h of headers) html += '<th>' + renderInline(h) + '</th>';
    html += '</tr></thead><tbody>';
    for (const r of body) {
      html += '<tr>';
      for (const c of r) html += '<td>' + renderInline(c) + '</td>';
      html += '</tr>';
    }
    return html + '</tbody></table></div>';
  }

  function renderMarkdown(container, rawText) {
    const text = String(rawText || '');
    container.classList.add('md-content');
    container.replaceChildren();
    const parts = text.split(/```([a-zA-Z0-9_+-]*)\n?([\s\S]*?)```/g);
    for (let i = 0; i < parts.length; i += 3) {
      const prose = parts[i];
      if (prose) {
        const lines = prose.split(/\r?\n/);
        let html = '';
        let idx = 0;
        while (idx < lines.length) {
          const line = lines[idx];
          if (!line.trim()) {
            idx++;
            continue;
          }
          // Table detection
          if (
            line.includes('|') &&
            idx + 1 < lines.length &&
            /^\s*\|?[\s:-]+\|[\s|:-]+\s*$/.test(lines[idx + 1])
          ) {
            const tbl = [line, lines[idx + 1]];
            idx += 2;
            while (idx < lines.length && lines[idx].includes('|') && lines[idx].trim()) {
              tbl.push(lines[idx++]);
            }
            html += parseTable(tbl);
            continue;
          }
          const h = line.match(/^(#{1,3})\s+(.+)$/);
          if (h) {
            const lvl = h[1].length + 1;
            html += '<h' + lvl + ' class="md-h">' + renderInline(h[2]) + '</h' + lvl + '>';
            idx++;
            continue;
          }
          if (/^>\s+/.test(line)) {
            html += '<blockquote class="md-quote">' + renderInline(line.replace(/^>\s+/, '')) + '</blockquote>';
            idx++;
            continue;
          }
          if (/^\s*[-*•]\s+/.test(line)) {
            html += '<ul class="md-list">';
            while (idx < lines.length && /^\s*[-*•]\s+/.test(lines[idx])) {
              html += '<li>' + renderInline(lines[idx].replace(/^\s*[-*•]\s+/, '')) + '</li>';
              idx++;
            }
            html += '</ul>';
            continue;
          }
          if (/^\s*\d+[.)]\s+/.test(line)) {
            html += '<ol class="md-list">';
            while (idx < lines.length && /^\s*\d+[.)]\s+/.test(lines[idx])) {
              html += '<li>' + renderInline(lines[idx].replace(/^\s*\d+[.)]\s+/, '')) + '</li>';
              idx++;
            }
            html += '</ol>';
            continue;
          }
          html += '<p class="md-p">' + renderInline(line) + '</p>';
          idx++;
        }
        if (html) {
          const wrap = document.createElement('div');
          wrap.innerHTML = html;
          container.append(wrap);
        }
      }
      if (i + 2 < parts.length) {
        const lang = (parts[i + 1] || '').trim();
        const code = parts[i + 2].replace(/\n$/, '');
        const block = document.createElement('div');
        block.className = 'md-code-block';
        const head = document.createElement('div');
        head.className = 'md-code-head';
        const label = document.createElement('span');
        label.textContent = lang || 'code';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'md-code-copy';
        btn.textContent = 'Copy';
        btn.onclick = async () => {
          try {
            await navigator.clipboard.writeText(code);
            btn.textContent = 'Copied!';
            setTimeout(() => (btn.textContent = 'Copy'), 1200);
          } catch {
            btn.textContent = 'Unavailable';
          }
        };
        head.append(label, btn);
        const pre = document.createElement('pre');
        const codeEl = document.createElement('code');
        codeEl.innerHTML = highlightCode(code, lang);
        pre.append(codeEl);
        block.append(head, pre);
        container.append(block);
      }
    }
  }

  // Vision image upload state (kept in memory, not persisted raw in localStorage).
  let currentVisionImage = null;
  let visionOwner = null;
  const visionPreviewEl = document.createElement('div');
  visionPreviewEl.id = 'visionPreview';
  visionPreviewEl.className = 'vision-preview hidden';
  const composer = document.querySelector('.composer');
  const form = document.getElementById('form');
  if (composer && form) composer.insertBefore(visionPreviewEl, form);

  // Merged document + image uploader (delegated from src/file-ui.js).
  const fileInput = document.getElementById('fileInput');
  if (fileInput) {
    fileInput.accept = '.pdf,.txt,.md,.csv,.json,.log,.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp';
  }
  const attachBtnEl = document.getElementById('attachFile');
  if (attachBtnEl) {
    attachBtnEl.title = 'Attach PDF, TXT, MD, CSV, JSON, LOG or Image (JPG, PNG, WebP)';
    attachBtnEl.setAttribute('aria-label', 'Attach file or image');
  }

  function handleVisionFile(file) {
    const ext = (file.name.toLowerCase().split('.').pop() || '');
    const mime = /^image\/(jpeg|png|webp)$/.test(file.type)
      ? file.type
      : ext === 'png'
        ? 'image/png'
        : ext === 'webp'
          ? 'image/webp'
          : 'image/jpeg';
    if (file.size > 3.5 * 1024 * 1024) {
      const err = document.getElementById('fileError');
      if (err) err.textContent = 'Image exceeds 3.5 MB. Choose a smaller image.';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const err = document.getElementById('fileError');
      if (err) err.textContent = '';
      currentVisionImage = {
        name: file.name.slice(0, 140),
        type: mime,
        dataUrl: String(reader.result || ''),
      };
      visionOwner = active;
      renderVisionPreview();
      if (typeof adjust === 'function') adjust();
      document.getElementById('input')?.focus();
    };
    reader.readAsDataURL(file);
  }

  function renderVisionPreview() {
    if (currentVisionImage && visionOwner !== active) {
      currentVisionImage = null;
      visionOwner = null;
    }
    visionPreviewEl.replaceChildren();
    visionPreviewEl.classList.toggle('hidden', !currentVisionImage);
    if (!currentVisionImage) return;
    const img = document.createElement('img');
    img.src = currentVisionImage.dataUrl;
    img.alt = currentVisionImage.name;
    const info = document.createElement('span');
    info.textContent = currentVisionImage.name + ' · Vision ready';
    const rm = document.createElement('button');
    rm.type = 'button';
    rm.className = 'file-remove';
    rm.textContent = '×';
    rm.setAttribute('aria-label', 'Remove uploaded image');
    rm.onclick = () => {
      currentVisionImage = null;
      visionOwner = null;
      if (fileInput) fileInput.value = '';
      renderVisionPreview();
      if (typeof adjust === 'function') adjust();
    };
    visionPreviewEl.append(img, info, rm);
  }

  // Model selector (choose active Groq model from header)
  const modelKey = (typeof key === 'string' ? key : 'dot-ai') + ':model';
  let currentModel = 'openai/gpt-oss-20b';
  try {
    const savedModel = localStorage.getItem(modelKey);
    if (['openai/gpt-oss-20b', 'openai/gpt-oss-120b', 'qwen/qwen3.8-27b', 'minimaxai/minimax-m2.7'].includes(savedModel)) currentModel = savedModel;
  } catch {}
  const modelSelect = document.createElement('select');
  modelSelect.id = 'modelSelect';
  modelSelect.className = 'persona-select';
  modelSelect.setAttribute('aria-label', 'Select AI model');
  modelSelect.title = 'Choose AI model';
  for (const [val, label] of [
    ['openai/gpt-oss-20b', 'GPT OSS 20B'],
    ['openai/gpt-oss-120b', 'GPT OSS 120B'],
    ['qwen/qwen3.8-27b', 'Qwen 3.8 27B'],
    ['minimaxai/minimax-m2.7', 'MiniMax M2.7'],
  ]) {
    const opt = document.createElement('option');
    opt.value = val;
    opt.textContent = label;
    modelSelect.append(opt);
  }
  modelSelect.value = currentModel;
  modelSelect.onchange = () => {
    currentModel = modelSelect.value;
    try { localStorage.setItem(modelKey, currentModel); } catch {}
  };

  // Persona selector (General, Coder, Tutor, Business Advisor, Translator)
  const personaKey = (typeof key === 'string' ? key : 'dot-ai') + ':persona';
  let currentPersona = 'general';
  try {
    const saved = localStorage.getItem(personaKey);
    if (['general', 'coder', 'tutor', 'business', 'translator'].includes(saved)) currentPersona = saved;
  } catch {}
  const personaSelect = document.createElement('select');
  personaSelect.id = 'personaSelect';
  personaSelect.className = 'persona-select';
  personaSelect.setAttribute('aria-label', 'Assistant persona');
  personaSelect.title = 'Choose assistant persona';
  for (const [val, label] of [
    ['general', 'General'],
    ['coder', 'Coder'],
    ['tutor', 'Tutor'],
    ['business', 'Business'],
    ['translator', 'Translator'],
  ]) {
    const opt = document.createElement('option');
    opt.value = val;
    opt.textContent = label;
    personaSelect.append(opt);
  }
  personaSelect.value = currentPersona;
  personaSelect.onchange = () => {
    currentPersona = personaSelect.value;
    try { localStorage.setItem(personaKey, currentPersona); } catch {}
  };
  // Place Model & Persona selectors neatly aligned next to the upload button inside the composer.
  const composerControls = document.createElement('div');
  composerControls.className = 'composer-controls';
  composerControls.append(modelSelect, personaSelect);
  if (composer && form) {
    composer.insertBefore(composerControls, form);
  } else {
    const topActions = document.querySelector('.top-actions');
    if (topActions) {
      topActions.insertBefore(personaSelect, topActions.firstChild);
      topActions.insertBefore(modelSelect, personaSelect);
    }
  }

  // Stop generating button
  let activeAbortController = null;
  const stopBtn = document.createElement('button');
  stopBtn.type = 'button';
  stopBtn.id = 'stopGenerating';
  stopBtn.className = 'stop-btn hidden';
  stopBtn.textContent = '■ Stop';
  stopBtn.setAttribute('aria-label', 'Stop generating reply');
  const sendBtn = document.getElementById('send');
  if (sendBtn && sendBtn.parentElement) sendBtn.parentElement.insertBefore(stopBtn, sendBtn);
  stopBtn.onclick = () => {
    if (activeAbortController) activeAbortController.abort();
  };

  // Usage dashboard helper (shown inside Workspace Overview modal)
  const overviewBtn = document.getElementById('overview');
  if (overviewBtn) {
    overviewBtn.addEventListener('click', async () => {
      let box = document.getElementById('usageDashboardBox');
      if (!box) {
        box = document.createElement('div');
        box.id = 'usageDashboardBox';
        box.className = 'usage-bar';
        const stats = document.querySelector('#overviewModal .stats-grid');
        if (stats) stats.after(box);
      }
      box.textContent = 'Loading daily usage…';
      try {
        const res = await fetch('/api/usage', { cache: 'no-store' });
        if (!res.ok) throw Error();
        const u = await res.json();
        const pct = u.dailyLimit > 0 ? Math.min(100, Math.round((u.requests / u.dailyLimit) * 100)) : 0;
        box.innerHTML =
          '<strong>Daily Usage (' +
          esc(u.day) +
          ')</strong> · ' +
          esc(u.requests) +
          ' / ' +
          esc(u.dailyLimit) +
          ' requests · ~' +
          esc(u.tokens) +
          ' tokens' +
          (u.durable ? ' · Durable KV' : ' · In-memory') +
          '<progress max="100" value="' +
          pct +
          '"></progress>';
      } catch {
        box.textContent = 'Usage stats unavailable.';
      }
    });
  }

  // Capture Supabase OAuth access_token from URL hash after Google Sign-In redirect.
  if (location.hash && location.hash.includes('access_token=')) {
    const params = new URLSearchParams(location.hash.slice(1));
    const token = params.get('access_token');
    if (token) {
      fetch('/auth/supabase-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ access_token: token }),
      })
        .then((r) => {
          if (r.ok) {
            history.replaceState(null, '', location.pathname);
            location.reload();
          }
        })
        .catch(() => {});
    }
  }

  // Header Dark/Light mode toggle button
  const headerThemeBtn = document.getElementById('headerThemeBtn');
  if (headerThemeBtn) {
    headerThemeBtn.onclick = () => {
      const root = document.documentElement;
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      root.dataset.theme = next;
      try { localStorage.setItem('dot-ai-pink-theme-v1', next); } catch {}
      const pt = document.getElementById('profileTheme');
      if (pt) pt.textContent = next === 'dark' ? 'Light mode' : 'Dark mode';
    };
  }

  window.dotFeatures = {
    renderMarkdown,
    getPersona() {
      return currentPersona;
    },
    getModel() {
      return currentModel;
    },
    async transcribeWithWhisper(audioBlob, language = 'en-IN') {
      const fd = new FormData();
      fd.append('file', audioBlob, 'audio.webm');
      if (language) fd.append('language', language);
      const res = await fetch('/api/stt', { method: 'POST', body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw Error(data.error || 'Whisper transcription failed.');
      return data.text || '';
    },
    async speakWithOrpheus(text, voice = 'autumn') {
      const res = await fetch('/api/tts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: String(text || '').slice(0, 800), voice }),
      });
      if (!res.ok) throw Error('Orpheus TTS unavailable.');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audio.onended = () => URL.revokeObjectURL(url);
      audio.onerror = () => URL.revokeObjectURL(url);
      await audio.play();
      return audio;
    },
    startAbort() {
      activeAbortController = new AbortController();
      stopBtn.classList.remove('hidden');
      return activeAbortController.signal;
    },
    endAbort() {
      activeAbortController = null;
      stopBtn.classList.add('hidden');
    },
    handleVisionFile,
    getVisionImage() {
      if (currentVisionImage && visionOwner !== active) {
        currentVisionImage = null;
        visionOwner = null;
      }
      return currentVisionImage;
    },
    clearVisionImage() {
      currentVisionImage = null;
      visionOwner = null;
      if (fileInput) fileInput.value = '';
      renderVisionPreview();
    },
    refreshVisionPreview: renderVisionPreview,
    editUserMessage(chat, msgIndex) {
      if (!chat || !chat.messages[msgIndex] || chat.messages.some((m) => m.pending)) return;
      const original = chat.messages[msgIndex];
      const next = prompt('Edit your message:', original.text);
      if (next === null) return;
      const trimmed = next.trim();
      if (!trimmed) return;
      chat.messages = chat.messages.slice(0, msgIndex);
      if (typeof save === 'function') save();
      if (typeof render === 'function') render();
      if (typeof submit === 'function') submit(trimmed);
    },
    regenerateReply(chat, msgIndex) {
      if (!chat || chat.messages.some((m) => m.pending)) return;
      let userIdx = msgIndex - 1;
      while (userIdx >= 0 && chat.messages[userIdx].role !== 'user') userIdx--;
      if (userIdx < 0) return;
      const promptText = chat.messages[userIdx].text;
      chat.messages = chat.messages.slice(0, userIdx);
      if (typeof save === 'function') save();
      if (typeof render === 'function') render();
      if (typeof submit === 'function') submit(promptText);
    },
  };
  window.dotFeaturesReady = true;
})();
