/**
 * AI Mentor side panel with remote/offline mode badge, Socratic Q&A chat,
 * quick-prompt chips, and collapsible endpoint configuration drawer.
 */
export function createTutorPanel(container, callbacks = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'trn-tutor-panel';
  wrap.innerHTML = `
    <div class="trn-panel-head">
      <div>
        <div class="trn-kicker">AI MENTOR ADAPTER</div>
        <div class="trn-panel-title">数字导师引导</div>
      </div>
      <div class="trn-tutor-head-right">
        <span class="trn-mode-badge is-offline" id="trn-tutor-badge">离线规则导师</span>
        <button type="button" class="trn-icon-btn" id="trn-tutor-cfg-toggle" title="配置远程 AI / Ollama 接口">⚙</button>
      </div>
    </div>

    <div class="trn-tutor-cfg" id="trn-tutor-cfg" hidden>
      <label class="trn-cfg-label" for="trn-api-url">远程导师 HTTP Endpoint（留空或超时自动回退离线引擎）</label>
      <div class="trn-cfg-row">
        <input id="trn-api-url" class="trn-input" type="url" placeholder="https://your-host/api/tutor" />
        <button type="button" class="trn-btn trn-btn-sm" id="trn-api-save">保存</button>
      </div>
    </div>

    <div class="trn-tutor-messages" id="trn-tutor-messages" aria-live="polite"></div>

    <div class="trn-quick-prompts">
      <button type="button" class="trn-chip-btn" data-q="下一步我应该先看什么？">下一步引导</button>
      <button type="button" class="trn-chip-btn" data-q="怎么区分 T6 和 T7 失表？">区分 T6 与 T7</button>
      <button type="button" class="trn-chip-btn" data-q="缺口标准是多少？怎么测？">缺口测量标准</button>
    </div>

    <form class="trn-tutor-form" id="trn-tutor-form">
      <input id="trn-tutor-input" class="trn-input" type="text" placeholder="向导师提问（启发引导，不直接剧透答案）..." />
      <button type="submit" class="trn-btn trn-btn-primary">提问</button>
    </form>
  `;
  container.appendChild(wrap);

  const badge = wrap.querySelector('#trn-tutor-badge');
  const cfgToggle = wrap.querySelector('#trn-tutor-cfg-toggle');
  const cfgBox = wrap.querySelector('#trn-tutor-cfg');
  const apiInput = wrap.querySelector('#trn-api-url');
  const apiSave = wrap.querySelector('#trn-api-save');
  const messagesEl = wrap.querySelector('#trn-tutor-messages');
  const form = wrap.querySelector('#trn-tutor-form');
  const input = wrap.querySelector('#trn-tutor-input');

  cfgToggle.addEventListener('click', () => {
    cfgBox.hidden = !cfgBox.hidden;
  });

  apiSave.addEventListener('click', () => {
    callbacks.onSaveApiUrl?.(apiInput.value.trim());
    cfgBox.hidden = true;
    appendMessage('system', apiInput.value.trim() ? '已更新远程导师接口（请求失败或 4s 超时将自动回退离线规则引擎）。' : '已切换回纯离线规则导师模式。');
  });

  const setModeBadge = (modeUsed) => {
    if (modeUsed === 'remote') {
      badge.textContent = '联机 AI 导师';
      badge.className = 'trn-mode-badge is-remote';
    } else {
      badge.textContent = '离线规则导师';
      badge.className = 'trn-mode-badge is-offline';
    }
  };

  const appendMessage = (role, text) => {
    const div = document.createElement('div');
    div.className = `trn-msg trn-msg-${role}`;
    div.textContent = text;
    messagesEl.appendChild(div);
    messagesEl.scrollTop = messagesEl.scrollHeight;
  };

  const submitQuestion = async (text) => {
    const q = String(text || '').trim();
    if (!q) return;
    appendMessage('user', q);
    const res = await callbacks.onAsk?.(q);
    if (res) {
      setModeBadge(res.modeUsed);
      appendMessage('tutor', res.reply);
    }
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (!q) return;
    input.value = '';
    await submitQuestion(q);
  });

  wrap.querySelectorAll('.trn-chip-btn').forEach((btn) => {
    btn.addEventListener('click', () => submitQuestion(btn.dataset.q));
  });

  return {
    reset: (welcomeText) => {
      messagesEl.innerHTML = '';
      setModeBadge('offline');
      if (welcomeText) appendMessage('tutor', welcomeText);
    },
    setApiUrlValue: (url) => { apiInput.value = url || ''; },
    appendSystem: (text) => appendMessage('system', text),
    appendTutor: (text, modeUsed = 'offline') => {
      setModeBadge(modeUsed);
      appendMessage('tutor', text);
    },
    askProgrammatic: submitQuestion
  };
}
