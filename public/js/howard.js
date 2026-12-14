// Howard, the HowBoutHoward voice agent.
// One button starts a voice call, the same button hangs up, and a status line always says what is happening.
// Typing works too, with or without a call. The ElevenLabs browser SDK loads only on the first tap.
(() => {
  const SDK_URL = 'https://unpkg.com/@elevenlabs/client@1.42.1/dist/lib.iife.js';
  let sdk;
  const loadSdk = () => sdk || (sdk = new Promise((resolve, reject) => {
    if (window.ElevenLabsClient) return resolve(window.ElevenLabsClient);
    const s = document.createElement('script');
    s.src = SDK_URL; s.async = true; s.crossOrigin = 'anonymous';
    s.onload = () => window.ElevenLabsClient ? resolve(window.ElevenLabsClient) : reject(new Error('sdk'));
    s.onerror = () => { sdk = null; reject(new Error('sdk')); };
    document.head.appendChild(s);
  }));

  const TEXT = {
    idle: 'Tap the button, allow your microphone, and start talking.',
    connecting: 'Getting Howard on the line...',
    listening: 'Your turn. Howard is listening.',
    speaking: 'Howard is talking. Jump in anytime.',
    typing: 'Type away. Howard answers in writing.',
    thinking: 'Howard is thinking...',
    ended: 'Call ended. Tap Talk to Howard to go again.',
    blocked: 'Your microphone is blocked. Allow it for this site in your browser, or type to Howard below.',
    nomic: 'No microphone found. Type to Howard below.',
    failed: 'Howard could not get on the line. Try again in a minute, or type below.',
  };
  // Which face Howard shows for each state, and the faces he moves between while he talks.
  const FACE_FOR = { idle: 'neutral', connecting: 'hello', listening: 'listening', typing: 'listening', thinking: 'thinking', ended: 'goodbye', error: 'confused' };
  const TALKING = ['talking', 'talking-2', 'storytelling', 'pointing'];
  // A word in Howard's own line can bring up a matching reaction for a few seconds.
  const REACT = [
    [/touchdown|\btd\b|in the end zone/i, 'touchdown'],
    [/\bha(ha)+\b|\blaugh/i, 'laughing'],
    [/unbelievable|incredible|can you believe|my goodness|stunning/i, 'shocked'],
    [/super bowl|champion|dynasty|hall of fame|legend/i, 'proud'],
    [/how ?bout (them|those) cowboys|let'?s go|what a (win|play|game)/i, 'cheering'],
    [/\bwin\b|victory|huge|massive|big play/i, 'excited'],
    [/interception|fumble|heartbreak|tough loss|lost to|ugly/i, 'disappointed'],
    [/injur|torn|surgery|out for the season/i, 'serious'],
    [/between you and me|just kidding|off the record/i, 'wink'],
    [/come on now|i doubt|not so fast|really\?/i, 'skeptical'],
  ];
  function faceController(box) {
    if (!box) return { state() {}, react() {} };
    let files = {};
    try { files = JSON.parse(box.dataset.faces || '{}'); } catch (e) { /* no art yet */ }
    const ph = box.querySelector('.hp-face-ph'), phName = box.querySelector('.hp-face-name');
    const made = {};
    let current = null, cycle = null, reactUntil = 0, talkIdx = 0;
    const show = name => {
      const file = files[name] || files.neutral;
      box.dataset.face = name;
      if (phName) phName.textContent = name.replace('-', ' ');
      if (!file) { Object.values(made).forEach(el => el.hidden = true); ph.hidden = false; return; }
      if (current === file) return;
      current = file;
      if (!made[file]) {
        const vid = /\.(mp4|webm)$/.test(file);
        const el = document.createElement(vid ? 'video' : 'img');
        el.src = file; el.alt = ''; el.className = 'hp-face-art';
        if (vid) { el.muted = true; el.loop = true; el.autoplay = true; el.playsInline = true; }
        box.append(el); made[file] = el;
      }
      Object.entries(made).forEach(([f, el]) => { el.hidden = f !== file; if (f === file && el.play) el.play().catch(() => {}); });
      ph.hidden = true;
    };
    const stopCycle = () => { clearInterval(cycle); cycle = null; };
    return {
      state(st) {
        if (st === 'speaking') {
          if (!cycle) {
            if (Date.now() > reactUntil) show(TALKING[talkIdx++ % TALKING.length]);
            cycle = setInterval(() => { if (Date.now() > reactUntil) show(TALKING[talkIdx++ % TALKING.length]); }, 2600);
          }
          return;
        }
        stopCycle();
        if (Date.now() > reactUntil) show(FACE_FOR[st] || 'neutral');
      },
      react(text) {
        const hit = REACT.find(([re]) => re.test(text));
        if (!hit) return;
        reactUntil = Date.now() + 3500;
        show(hit[1]);
        setTimeout(() => {
          if (cycle || Date.now() < reactUntil) return;
          show(FACE_FOR[box.closest('[data-state]').dataset.state] || 'neutral');
        }, 3600);
      },
    };
  }

  const BUTTON = { idle: 'Talk to Howard', connecting: 'Connecting...', voice: 'Hang up', text: 'End chat' };

  function setup(panel) {
    const agentId = panel.dataset.agent;
    const talk = panel.querySelector('.hp-talk');
    const label = talk.querySelector('.hp-talk-label');
    const status = panel.querySelector('.hp-status');
    const log = panel.querySelector('.hp-log');
    const form = panel.querySelector('.hp-type');
    const input = form.querySelector('input');
    const face = faceController(panel.querySelector('.hp-face'));
    let session = null, kind = null, starting = false, seen = new Set(), typed = new Set(), pending = [], mode = 'listening';

    const show = (state, msg) => {
      panel.dataset.state = state;
      face.state(state);
      status.textContent = msg || TEXT[state] || '';
      label.textContent = state === 'connecting' ? BUTTON.connecting : session ? BUTTON[kind] : BUTTON.idle;
      talk.setAttribute('aria-pressed', session ? 'true' : 'false');
      talk.disabled = state === 'connecting';
    };
    const add = (who, text) => {
      if (!text) return;
      const li = document.createElement('li');
      li.className = who === 'you' ? 'hp-you' : 'hp-howard';
      const b = document.createElement('b'); b.textContent = who === 'you' ? 'You' : 'Howard';
      li.append(b, ' ', text);
      log.append(li); log.hidden = false;
      log.scrollTop = log.scrollHeight;
    };

    async function start(asText) {
      if (session || starting) return;
      starting = true; show('connecting');
      if (!asText) {
        try {
          const mic = await navigator.mediaDevices.getUserMedia({ audio: true });
          mic.getTracks().forEach(t => t.stop());
        } catch (e) {
          starting = false;
          show('error', e && e.name === 'NotAllowedError' ? TEXT.blocked : TEXT.nomic);
          input.focus();
          return;
        }
      }
      try {
        const client = await loadSdk();
        kind = asText ? 'text' : 'voice'; mode = 'listening';
        session = await client.Conversation.startSession({
          agentId,
          connectionType: asText ? 'websocket' : 'webrtc',
          textOnly: asText,
          stripAudioTags: true,
          onModeChange: m => {
            mode = (m && m.mode) || m;
            if (kind === 'voice' && session) show(mode === 'speaking' ? 'speaking' : 'listening');
          },
          onMessage: m => {
            if (!m || !m.message) return;
            const key = (m.role || m.source) + ':' + (m.event_id ?? m.message);
            if (seen.has(key)) return;
            seen.add(key);
            const fromYou = m.source === 'user' || m.role === 'user';
            if (fromYou && typed.delete(m.message.trim())) return; // typed lines are already shown
            add(fromYou ? 'you' : 'howard', m.message);
            if (!fromYou && kind === 'text') show('typing');
            if (!fromYou) face.react(m.message);
          },
          onDisconnect: () => { session = null; kind = null; show('ended'); },
          onError: () => { if (!session) show('error', TEXT.failed); },
        });
        if (!session) throw new Error('no session');
        const queued = pending.splice(0);
        show(queued.length ? 'thinking' : asText ? 'typing' : mode === 'speaking' ? 'speaking' : 'listening');
        queued.forEach(t => session.sendUserMessage(t));
      } catch (e) {
        session = null; kind = null;
        show('error', TEXT.failed);
      } finally {
        starting = false;
      }
    }

    async function stop() {
      const s = session;
      session = null; kind = null; pending = [];
      if (s) { try { await s.endSession(); } catch (e) { /* already gone */ } }
      show('ended');
    }

    talk.addEventListener('click', () => (session ? stop() : start(false)));
    form.addEventListener('submit', e => {
      e.preventDefault();
      const text = input.value.trim();
      if (!text) return;
      input.value = '';
      add('you', text);
      typed.add(text);
      if (session) {
        session.sendUserMessage(text);
        if (kind === 'text') show('thinking');
      } else {
        pending.push(text);
        start(true);
      }
    });
    panel.howard = { start: () => start(false), stop };
    show('idle');
  }

  document.querySelectorAll('[data-howard]').forEach(setup);

  // Home page: the corner pill opens the small window and starts the call in one tap.
  const dock = document.querySelector('.howard-dock');
  if (dock) {
    const open = dock.querySelector('.hp-open');
    const win = dock.querySelector('.hp-window');
    const panel = win.querySelector('[data-howard]');
    open.addEventListener('click', () => {
      win.hidden = false; open.hidden = true;
      panel.howard.start();
    });
    dock.querySelector('.hp-close').addEventListener('click', () => {
      panel.howard.stop();
      win.hidden = true; open.hidden = false; open.focus();
    });
  }
})();
