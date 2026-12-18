// 畫面與存檔
(function () {
  const G = window.Game;
  const KEY = 'monsterme-v2';
  const app = document.getElementById('app');
  const TABS = [['home', '🏠', '小窩'], ['chat', '💬', '聊天'], ['trip', '🚌', '出遊'], ['diary', '📔', '日記'], ['profile', '📇', '檔案']];
  const T = window.Trips;
  let state = load();
  if (state) { state.trips ||= []; state.log ||= {}; }
  let plan = null; // 進行中的出遊
  let waiting = false; // 等 AI 回覆中
  let replay = false; // 展示用：同一天再出遊

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; }
  }
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* 無法存檔時仍可遊玩 */ }
  }
  const todayKey = () => new Date().toLocaleDateString('zh-TW');
  function today() {
    if (state.daily.date !== todayKey()) state.daily = { date: todayKey(), done: [] };
    return state.daily;
  }

  // 所有文字都走 textContent，避免使用者輸入被當成 HTML
  function el(tag, props = {}, ...children) {
    const node = Object.assign(document.createElement(tag), props);
    node.append(...children.filter(Boolean));
    return node;
  }
  const button = (text, onclick, className = '') => el('button', { type: 'button', textContent: text, onclick, className });
  const card = (title, ...children) => el('section', { className: 'card' }, title && el('h2', { textContent: title }), ...children);
  const bar = (value) => el('div', { className: 'bar' }, el('i', { style: `width:${value}%` }));
  const say = (me, text, backup = false) => { state.chat = [...state.chat, { me, text, backup }].slice(-60); };

  // 測驗與問答頁：背景是怪獸搭車的動畫，換題時不重播
  let rideOn = false;
  function show(...nodes) {
    document.body.classList.remove('landing', 'indoors');
    const keep = rideOn && document.querySelector('.ride-bg');
    if (!keep) document.querySelector('.backdrop')?.remove();
    if (rideOn && !keep) document.body.append(Scene.rideBackdrop());
    rideOn = false;
    app.replaceChildren(...nodes.filter(Boolean));
    window.scrollTo(0, 0);
  }

  // 天氣：經使用者同意取得位置，向 Open-Meteo（免金鑰）查目前天氣；失敗就老實說
  const SKY = [[0, '晴朗'], [3, '多雲'], [48, '起霧'], [57, '毛毛雨'], [67, '下雨'], [77, '下雪'], [82, '陣雨'], [99, '雷雨']];
  async function weatherNow() {
    try {
      const pos = await new Promise((ok, no) => navigator.geolocation.getCurrentPosition(ok, no, { timeout: 8000, maximumAge: 600000 }));
      const { latitude, longitude } = pos.coords;
      const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${latitude.toFixed(1)}&longitude=${longitude.toFixed(1)}&current=temperature_2m,weather_code,precipitation&timezone=auto`, { signal: AbortSignal.timeout(8000) });
      const c = (await r.json()).current;
      const sky = c.precipitation > 0 && c.weather_code < 51 ? '正在下雨' : SKY.find(([max]) => c.weather_code <= max)[1];
      const t = Math.round(c.temperature_2m);
      return `你那邊現在${sky}，大約 ${t} 度${t <= 16 ? '，有點冷，記得多穿一件喔' : t >= 30 ? '，很熱，記得多喝水喔' : '，蠻舒服的'}。${/雨|雷/.test(sky) ? '出門要帶傘喔。' : ''}`;
    } catch {
      return '我查不到你那邊的天氣耶。你可以允許網站取得位置，或看看窗外再告訴我。';
    }
  }
  const monsterSvg = (m, stage) => Scene.portrait(m, stage);
  let room = 'living'; // 小窩目前所在的房間

  // ---------- 開場與測驗 ----------
  function welcome() {
    show(Scene.park(el('div', { className: 'gate' },
      el('div', { className: 'sign' },
      el('p', { className: 'tag', textContent: 'MONSTER.ME' }),
      el('h1', { textContent: '怪獸出遊趣' }),
      state
        ? button('🚌 找我的怪獸', () => go('home'), 'primary launch')
        : button('🚌 出發', () => quiz([], 0), 'primary launch'),
      el('p', { className: 'fine', textContent: '20 題性格量表（Mini-IPIP）· 不是心理診斷' })))));
    document.body.classList.add('landing');
  }

  function quiz(answers, i) {
    if (i === G.QUESTIONS.length) return about(answers);
    rideOn = true;
    show(
      el('p', { textContent: `第 ${i + 1} 題，共 ${G.QUESTIONS.length} 題` }),
      bar((i / G.QUESTIONS.length) * 100),
      el('h2', { className: 'question', textContent: G.QUESTIONS[i][2] }),
      ...G.SCALE.map((label, value) => button(label, () => {
        const next = [...answers];
        next[i] = value;
        quiz(next, i + 1);
      }, answers[i] === value ? 'wide selected' : 'wide')),
      button(i ? '上一題' : '回首頁', () => (i ? quiz(answers, i - 1) : welcome()), 'link')
    );
  }

  function about(answers) {
    const traits = { color: '暖橘', hobby: G.HOBBIES[0], comfort: G.COMFORTS[0] };
    const name = el('input', { type: 'text', maxLength: 8, placeholder: '例如：阿明、王奶奶' });
    const choices = (title, key, options) => {
      const row = el('div', { className: 'row' });
      for (const option of options) {
        const b = button(option, () => {
          traits[key] = option;
          for (const other of row.children) other.classList.toggle('selected', other === b);
        }, option === traits[key] ? 'selected' : '');
        row.append(b);
      }
      return card(title, row);
    };
    rideOn = true;
    show(
      el('h1', { textContent: '再多認識你一點' }),
      card('怪獸要怎麼叫你？', name),
      choices('喜歡的顏色', 'color', Object.keys(G.COLORS)),
      choices('平常喜歡做什麼', 'hobby', G.HOBBIES),
      choices('累的時候希望', 'comfort', G.COMFORTS),
      button('召喚我的怪獸', () => {
        traits.nickname = name.value.trim() || '朋友';
        const monster = G.createMonster(answers, traits);
        state = {
          monster, traits, memories: [], love: 0, turn: 0, diary: {}, trips: [], log: {},
          daily: { date: todayKey(), done: [] },
          chat: [{ me: false, text: `${traits.nickname}你好，我是${monster.name}！以後請多指教。` }],
        };
        save();
        go('profile');
      }, 'primary wide')
    );
  }

  // ---------- 主要頁面 ----------
  // 獎勵每天每項只給一次，回傳是否真的給了
  function reward(id, points) {
    const daily = today();
    if (daily.done.includes(id)) return false;
    daily.done.push(id);
    state.love = Math.min(100, state.love + points);
    return true;
  }

  // 家人關懷用：記下每天的互動次數（只存次數與心情訊號，不存聊天內容）
  function track(kind, text = '') {
    state.log ||= {};
    const day = (state.log[todayKey()] ||= { chat: 0, care: 0, low: 0, good: 0 });
    day[kind] = (day[kind] || 0) + 1;
    const signal = text && G.moodSignal(text);
    if (signal) day[signal] = (day[signal] || 0) + 1;
    const keys = Object.keys(state.log);
    if (keys.length > 40) for (const k of keys.slice(0, keys.length - 40)) delete state.log[k];
  }

  // 給 AI 的怪獸設定
  const context = () => {
    const m = state.monster;
    const nature = Object.entries(G.TRAITS).map(([f, [, high, low]]) => (m.percent[f] >= 50 ? high : low)).join('；');
    return { name: m.name, nature, nickname: state.traits.nickname, memories: state.memories };
  };
  const remember = (text) => {
    const fact = G.extractMemory(text);
    if (fact && !state.memories.includes(fact)) state.memories = [...state.memories, fact].slice(-12);
  };

  // 今日任務放在小窩
  function taskCard() {
    const daily = today();
    return card('今日小任務', ...G.dailyTasks(daily.date).map((text, i) => {
      const done = daily.done.includes(`task${i}`);
      return button(`${done ? '✅' : '⬜'} ${text}`, () => {
        if (reward(`task${i}`, 10)) say(false, `你完成了「${text}」，好棒！`);
        save();
        go('home');
      }, done ? 'wide task selected' : 'wide task');
    }));
  }

  async function startTrip(category) {
    const place = T.pickPlace(category, state.trips.map((t) => t.place));
    let skip;
    const onTheWay = new Promise((resolve) => { skip = resolve; setTimeout(resolve, 6000); });
    const current = { step: 'ride', place, mood: plan.mood, skip };
    plan = current;
    go('trip');
    const [made] = await Promise.all([AI.ask({ kind: 'trip', place: place.name, mood: current.mood, context: context() }, 15000), onTheWay]);
    if (plan !== current) return;
    plan = { ...current, step: 'arrive', fresh: true, story: made?.intro ? made : T.fallbackTrip(place, state.traits.nickname) };
    if (app.querySelector('.trip')) go('trip');
  }

  // 長輩寫完想說的話，怪獸先回應一句，再收下明信片
  async function finishTrip(note) {
    if (!note || G.isDanger(note)) return completeTrip(note, '');
    const current = { ...plan, step: 'reply', note, reply: '' };
    plan = current;
    go('trip');
    const made = await AI.ask({ kind: 'chat', text: note, history: [], context: context() }, 15000);
    if (plan !== current) return;
    current.reply = made?.text || G.tripReply(note, state.traits.nickname, current.place.name);
    if (app.querySelector('.trip')) go('trip');
  }

  function completeTrip(note, reply) {
    const { place, mood, story } = plan;
    const trip = { date: todayKey(), place: place.name, scene: place.scene, mood, note, reply, message: story.postcard };
    state.trips = [...state.trips, trip].slice(-60);
    if (note) remember(note);
    say(false, G.isDanger(note) ? G.cannedReply(note, state, 0) : reply || `我把${place.name}的明信片收好了！`);
    reward('trip', 15);
    save();
    plan = null;
    replay = false;
    go('trip');
    if (G.isDanger(note)) alert(G.cannedReply(note, state, 0));
  }

  // 有實景照片就用照片（怪獸站在前面），沒有或載入失敗就用插畫
  function view(trip, monster = state.monster, stage = G.stageOf(state.love)) {
    const art = () => Scene.spot(trip.scene, monster, stage);
    const photo = window.PHOTOS[trip.place];
    if (!photo) return art();
    const [url, author, license, page] = photo;
    const figure = el('figure', { className: 'photo' });
    const img = el('img', { alt: `${trip.place}實景`, crossOrigin: 'anonymous', src: url });
    img.onerror = () => figure.replaceWith(art());
    figure.append(
      el('div', { className: 'shot' }, img, monsterSvg(monster, stage)),
      el('figcaption', {}, el('a', { href: page, target: '_blank', rel: 'noopener', textContent: `攝影：${author}／${license}／Wikimedia Commons` })));
    return figure;
  }

  // 先播下車動畫，播完換成實景
  function arrivalView(place) {
    const art = Scene.spot(place.scene, state.monster, G.stageOf(state.love), true);
    if (window.PHOTOS[place.name]) {
      setTimeout(() => art.isConnected && art.replaceWith(view({ place: place.name, scene: place.scene })), 3400);
    }
    return art;
  }

  function postcard(trip) {
    return el('div', { className: 'postcard' },
      view(trip),
      el('h2', { textContent: `${trip.place}　${G.MOODS.find((x) => x[0] === trip.mood)?.[1] || ''}` }),
      el('p', { textContent: trip.message }),
      el('p', { className: 'note', textContent: `${state.monster.name} · ${trip.date}` }),
      trip.note && el('p', { className: 'mine', textContent: `我說：${trip.note}` }),
      trip.reply && el('p', { className: 'mine', textContent: `${state.monster.name}說：${trip.reply}` }),
      button('📥 下載明信片', () => downloadPostcard(trip), 'wide'));
  }

  function tripPage() {
    const done = state.trips.findLast((t) => t.date === todayKey());
    if (!plan && done && !replay) {
      return [
        el('h1', { textContent: '今天的明信片' }),
        postcard(done),
        el('p', { className: 'center', textContent: '明天再一起出門喔！' }),
        button('展示用：再出遊一次', () => { replay = true; go('trip'); }, 'link'),
      ];
    }
    if (!plan) {
      return [
        el('h1', { textContent: '今天心情如何？' }),
        monsterSvg(state.monster, G.stageOf(state.love)),
        ...G.MOODS.map(([label, icon]) => button(`${icon} ${label}`, () => {
          state.diary[todayKey()] = { ...state.diary[todayKey()], mood: label };
          reward('mood', 10);
          save();
          plan = { step: 'where', mood: label };
          go('trip');
        }, 'wide')),
      ];
    }
    if (plan.step === 'where') {
      const suggested = T.MOOD_CATEGORY[plan.mood];
      return [
        el('h1', { textContent: '去哪裡好呢？' }),
        el('div', { className: 'bubble', textContent: `我覺得今天很適合去「${suggested}」！` }),
        ...Object.entries(T.CATEGORIES).map(([name, [icon]]) =>
          button(`${icon} ${name}${name === suggested ? '（怪獸推薦）' : ''}`, () => startTrip(name), name === suggested ? 'wide primary' : 'wide')),
        button('回上一步', () => { plan = null; go('trip'); }, 'link'),
      ];
    }
    const me = [state.monster, G.stageOf(state.love)];
    if (plan.step === 'ride') {
      return [
        el('h1', { textContent: `往${plan.place.name}出發！` }),
        Scene.ride(...me, plan.place.name),
        el('p', { className: 'center', textContent: `${state.monster.name}：坐好喔，快要到了～` }),
        button('快轉到目的地', plan.skip, 'link'),
      ];
    }
    const { place, story, step } = plan;
    if (step === 'arrive') {
      // 下車動畫只播一次
      const arriving = plan.fresh;
      plan.fresh = false;
      return [
        el('h1', { textContent: `${place.name}到了！` }),
        arriving ? arrivalView(place) : view({ place: place.name, scene: place.scene }),
        el('section', { className: arriving ? 'card later' : 'card' }, el('p', { textContent: story.intro }), el('p', { textContent: story.moment })),
        button('聊聊天', () => { plan = { ...plan, step: 'talk' }; go('trip'); }, arriving ? 'primary wide later' : 'primary wide'),
      ];
    }
    if (step === 'reply') {
      return [
        el('h1', { textContent: place.name }),
        view({ place: place.name, scene: place.scene }),
        el('section', { className: 'card' }, el('p', { textContent: `我說：${plan.note}` })),
        el('div', { className: 'bubble', role: 'status', textContent: plan.reply || `${state.monster.name}正在想…` }),
        plan.reply && button('📮 收下明信片', () => completeTrip(plan.note, plan.reply), 'primary wide'),
      ];
    }
    const input = el('input', { type: 'text', maxLength: 100, placeholder: '寫下想說的話，說幾個字都可以' });
    input.setAttribute('aria-label', '我的回憶');
    const form = el('form', {}, input, el('button', { className: 'primary', textContent: '告訴牠' }));
    form.onsubmit = (event) => { event.preventDefault(); finishTrip(input.value.trim()); };
    return [
      el('h1', { textContent: place.name }),
      view({ place: place.name, scene: place.scene }),
      el('div', { className: 'bubble', textContent: story.question }),
      form,
      button('先不說，直接帶明信片回家', () => finishTrip(''), 'link'),
    ];
  }

  // ---------- 家人關懷儀表板 ----------
  const ICON = { warn: '⚠️', info: 'ℹ️', good: '✅' };
  function chart(sum) {
    const max = Math.max(4, ...sum.total);
    const slot = 320 / sum.days.length;
    const bars = sum.days.map((d, i) => {
      const x = 34 + i * slot + slot / 2;
      const h = (sum.total[i] / max) * 110;
      const mood = G.MOODS.find((m) => m[0] === d.mood)?.[1] || '';
      const tip = `${d.label}（${d.week}）聊天 ${d.chat} 次、照顧 ${d.care} 次、出遊 ${d.trip} 次${d.mood ? `、心情${d.mood}` : ''}`;
      const mark = sum.total[i]
        ? `<path d="M${x - 12} 150V${150 - h + 4}a4 4 0 0 1 4-4h16a4 4 0 0 1 4 4V150Z" fill="#6a9a4f"/>`
        : `<text x="${x}" y="144" text-anchor="middle" font-size="11" fill="#9a8b7a">沒互動</text>`;
      return `<g><title>${tip}</title><rect x="${x - slot / 2}" y="20" width="${slot}" height="175" fill="transparent"/>${mark}
        <text x="${x}" y="168" text-anchor="middle" font-size="12" fill="#43301f">${d.label}</text>
        <text x="${x}" y="188" text-anchor="middle" font-size="12" fill="#6b5a48">${d.week}${mood}</text></g>`;
    }).join('');
    const box = el('figure', { className: 'chart' });
    box.innerHTML = `<svg viewBox="0 0 360 196" role="img" aria-label="最近 ${sum.days.length} 天每天的互動次數">
      <line x1="34" y1="${150 - 110}" x2="354" y2="${150 - 110}" stroke="#e6dccb" stroke-dasharray="3 4"/>
      <text x="28" y="${154 - 110}" text-anchor="end" font-size="11" fill="#9a8b7a">${max}</text>
      <line x1="34" y1="150" x2="354" y2="150" stroke="#cbbca6" stroke-width="1.5"/>
      <text x="28" y="154" text-anchor="end" font-size="11" fill="#9a8b7a">0</text>${bars}</svg>`;
    box.append(el('figcaption', { className: 'note center', textContent: '每天跟怪獸互動的次數（聊天、照顧、出遊、記心情）。滑過或點長條看明細。' }));
    return box;
  }

  function dashboard(sum) {
    const tile = (value, label) => el('div', { className: 'tile' }, el('b', { textContent: value }), el('span', { textContent: label }));
    const table = el('table', {},
      el('tr', {}, ...['日期', '聊天', '照顧', '出遊', '心情'].map((h) => el('th', { textContent: h }))),
      ...sum.days.map((d) => el('tr', {}, ...[`${d.label}（${d.week}）`, d.chat, d.care, d.trip, d.mood || '—'].map((v) => el('td', { textContent: v })))));
    return [
      el('div', { className: 'tiles' },
        tile(`${sum.active}/${sum.days.length}`, '有互動的天數'),
        tile(sum.trips, '出遊次數'),
        tile(sum.lowDays, '心情偏低天數'),
        tile(sum.streak, '連續沒互動天數')),
      chart(sum),
      el('ul', { className: 'alerts' }, ...sum.alerts.map(([level, text]) => el('li', { className: level, textContent: `${ICON[level]} ${text}` }))),
      el('div', { className: 'advice' }, el('strong', { textContent: '💡 給家人的建議' }), ...sum.advice.map((t) => el('p', { textContent: `・${t}` }))),
      el('details', {}, el('summary', { textContent: '每日明細' }), table),
    ];
  }

  // 展示用的一週資料（只在畫面上顯示，不會存檔）
  function sampleDays() {
    const plan = [[3, 2, 1, '開心', 0], [2, 1, 0, '普通', 0], [0, 0, 0, '', 0], [1, 0, 0, '疲累', 1], [2, 1, 0, '難過', 2], [0, 0, 0, '', 0], [0, 0, 0, '', 0]];
    return G.collectDays({}).map((d, i) => ({ ...d, chat: plan[i][0], care: plan[i][1], trip: plan[i][2], mood: plan[i][3], low: plan[i][4] }));
  }
  let familyDemo = false;

  // ---------- 分享連結與怪獸村 ----------
  async function shareLink() {
    const m = state.monster;
    const data = {
      v: 1, nick: state.traits.nickname, at: todayKey(), love: state.love,
      m: { name: m.name, title: m.title, type: m.type, color: m.color, body: m.body, eyes: m.eyes, top: m.top, skill: m.skill },
      days: G.collectDays(state),
      trips: state.trips.slice(-6).map((t) => ({ place: t.place, scene: t.scene, mood: t.mood, date: t.date, message: t.message })),
    };
    return `${location.origin}${location.pathname}#m=${await G.encodeShare(data)}`;
  }
  const VILLAGE = 'monsterme-village';
  function village() {
    try { return JSON.parse(localStorage.getItem(VILLAGE)) || []; } catch { return []; }
  }
  function saveVillage(list) {
    try { localStorage.setItem(VILLAGE, JSON.stringify(list.slice(-12))); } catch { /* 忽略 */ }
  }
  const villageId = (data) => `${data.nick}|${data.m.name}`;
  function behind(key) {
    document.body.classList.add('indoors');
    document.body.append(el('div', { className: 'backdrop', ariaHidden: 'true' }, Rooms.backdrop(key)));
  }
  function leaveVisit() {
    history.replaceState(null, '', location.pathname + location.search);
    state ? go('home') : welcome();
  }

  // 家人點開分享連結看到的頁面（唯讀，不會動到自己的存檔）
  function visit(data) {
    const stage = G.stageOf(data.love || 0);
    const joined = village().some((v) => villageId(v) === villageId(data));
    // 分享資料來自網址，先整理成安全的格式，壞掉的欄位不讓頁面整個掛掉
    const trips = (Array.isArray(data.trips) ? data.trips : []).map((t) => ({ ...t, scene: Number.isInteger(t.scene) && t.scene >= 0 && t.scene < 8 ? t.scene : 0 }));
    show(
      el('p', { className: 'tag center', textContent: 'MONSTER.ME 怪獸村' }),
      el('h1', { textContent: `${data.nick}的怪獸 ${data.m.name}` }),
      el('p', { className: 'center', textContent: `${data.m.title}｜${G.STAGES[stage][1]}｜${data.at} 分享` }),
      monsterSvg(data.m, stage),
      card(`${data.nick}最近 7 天`, ...dashboard(G.summarize(data.days || []))),
      card(`明信片（${trips.length} 張）`, ...(trips.length
        ? [...trips].reverse().map((t) => el('details', {}, el('summary', { textContent: `📮 ${t.date}　${t.place}` }),
          el('div', { className: 'postcard' }, view(t, data.m, stage), el('h2', { textContent: t.place }), el('p', { textContent: t.message }))))
        : [el('p', { textContent: '還沒有明信片。' })])),
      button(joined ? '✅ 已在我的怪獸村（更新資料）' : '🏘️ 加入我的怪獸村', () => {
        saveVillage([...village().filter((v) => villageId(v) !== villageId(data)), data]);
        visit(data);
      }, 'primary wide'),
      button(state ? '回到我的怪獸' : '我也要召喚怪獸', leaveVisit, 'wide'),
      el('p', { className: 'note center', textContent: '這是分享當下的快照，不會自動更新；不含聊天內容與日記文字。' }));
    behind('living');
  }

  // ---------- 語音：瀏覽器內建，免費 ----------
  const Listen = window.SpeechRecognition || window.webkitSpeechRecognition;
  const canSpeak = 'speechSynthesis' in window;
  function speak(text) {
    if (!canSpeak || state?.voice === false) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/（[^）]*）/g, ''));
    u.lang = 'zh-TW';
    u.rate = 0.9;
    u.voice = speechSynthesis.getVoices().find((v) => /zh[-_]TW/i.test(v.lang)) || null;
    speechSynthesis.speak(u);
  }

  const pages = {
    family() {
      const sum = G.summarize(familyDemo ? sampleDays() : G.collectDays(state));
      const result = el('div');
      const shareBtn = button('🔗 產生分享連結', async () => {
        const url = await shareLink();
        const box = el('input', { type: 'text', readOnly: true, value: url });
        box.setAttribute('aria-label', '分享連結');
        box.onfocus = () => box.select();
        result.replaceChildren(box, el('p', { className: 'note', textContent: '已複製連結，可以貼到 LINE 傳給家人。' }));
        try {
          if (navigator.share) await navigator.share({ title: `${state.monster.name}的近況`, url });
          else await navigator.clipboard.writeText(url);
        } catch {
          result.lastChild.textContent = '請長按上面的連結複製，再傳給家人。';
        }
      }, 'primary wide');
      return [
        el('h1', { textContent: '家人關懷報告' }),
        el('p', { className: 'note center', textContent: familyDemo
          ? '（示範資料）這是展示用的一週，不是真實紀錄。'
          : '依小窩照顧、聊天、出遊與心情紀錄自動整理，給家人參考，不是健康診斷。' }),
        card(`${state.traits.nickname}最近 7 天`, ...dashboard(sum)),
        card('分享給家人',
          el('p', { textContent: '連結裡有怪獸、最近 6 張明信片和這 7 天的互動統計；不含聊天內容和日記文字。家人點開就能看，還能加入他的怪獸村。' }),
          shareBtn, result),
        button(familyDemo ? '看真實資料' : '看示範資料（報告展示用）', () => { familyDemo = !familyDemo; go('family'); }, 'wide'),
        button('🏘️ 去怪獸村', () => go('village'), 'wide'),
      ];
    },

    village() {
      const list = village();
      const tile = (m, love, title, sub, actions) => el('div', { className: 'neighbor' },
        monsterSvg(m, G.stageOf(love || 0)), el('h2', { textContent: title }), el('p', { className: 'note', textContent: sub }), ...actions);
      return [
        el('h1', { textContent: '怪獸村' }),
        el('p', { className: 'note center', textContent: '家人朋友分享的怪獸會住在這裡。請他們在「家人關懷」按「分享給家人」，把連結傳給你，點開就能加入。' }),
        el('div', { className: 'village' },
          tile(state.monster, state.love, state.monster.name, `${state.traits.nickname}的怪獸（你）`, [button('分享我的怪獸', () => go('family'), 'small')]),
          ...list.map((data) => tile(data.m, data.love, data.m.name, `${data.nick}的怪獸・${data.at}`, [
            button('看看', () => visit(data), 'small'),
            button('移除', () => { saveVillage(village().filter((v) => villageId(v) !== villageId(data))); go('village'); }, 'small'),
          ]))),
      ];
    },

    trip() {
      const box = el('div', { className: 'trip' }, ...tripPage().filter(Boolean));
      return [box];
    },

    home() {
      const m = state.monster;
      const bubble = el('div', { className: 'bubble', textContent: `${state.traits.nickname}，歡迎回來！` });
      bubble.setAttribute('role', 'status');
      const stageBox = el('div', { className: 'stage' });
      const status = el('p', { className: 'center' });
      const growth = el('div');
      const meter = bar(state.love);
      const refresh = () => {
        const stage = G.stageOf(state.love);
        const next = G.STAGES[stage + 1];
        status.textContent = `${m.title}｜${G.STAGES[stage][1]}`;
        growth.textContent = next ? `親密度 ${state.love}，到 ${next[0]} 進入${next[1]}` : '親密度 100，已是完全體！';
        meter.firstChild.style.width = `${state.love}%`;
      };
      const tabs = el('div', { className: 'rooms' });
      const action = button('', () => {}, 'primary wide');
      let timer;
      const enter = (key) => {
        room = key;
        const r = Rooms.ROOMS[key];
        clearTimeout(timer);
        stageBox.replaceChildren(Rooms.room(key, m, G.stageOf(state.love)));
        document.querySelector('.backdrop')?.replaceChildren(Rooms.backdrop(key));
        bubble.textContent = `我們在${r.name}！`;
        for (const tab of tabs.children) {
          tab.classList.toggle('selected', tab.dataset.room === key);
          tab.setAttribute('aria-pressed', tab.dataset.room === key);
        }
        action.textContent = r.action;
        action.onclick = () => {
          const got = reward(r.id, 5);
          track('care');
          save();
          refresh();
          bubble.textContent = got ? `${r.reply}（親密度 +5）` : r.reply;
          // 重新掛上場景讓動畫從頭播
          const scene = Rooms.room(key, m, G.stageOf(state.love));
          scene.classList.add('doing');
          stageBox.replaceChildren(scene);
          clearTimeout(timer);
          timer = setTimeout(() => scene.classList.remove('doing'), 3200);
        };
      };
      for (const [key, r] of Object.entries(Rooms.ROOMS)) {
        const tab = button('', () => enter(key));
        tab.dataset.room = key;
        tab.append(el('span', { textContent: r.icon }), r.name);
        tabs.append(tab);
      }
      refresh();
      enter(room);
      bubble.textContent = `${state.traits.nickname}，歡迎回來！`;
      return [
        el('section', { className: 'scene' },
          stageBox,
          el('header', {}, el('h1', { textContent: m.name }), status, bubble),
          el('div', { className: 'controls' }, tabs, action)),
        growth,
        meter,
        button('💬 找牠聊天', () => go('chat'), 'wide'),
        card('今天心情如何？', el('div', { className: 'row' }, ...G.MOODS.map(([label, icon, reply]) =>
          button(`${icon} ${label}`, () => {
            state.diary[todayKey()] = { ...state.diary[todayKey()], mood: label };
            reward('mood', 10);
            save();
            go('home');
            app.querySelector('.bubble').textContent = reply;
          }, state.diary[todayKey()]?.mood === label ? 'selected' : '')))),
        taskCard(),
        button('🗺️ 回出遊地圖', welcome, 'wide'),
      ];
    },

    chat() {
      const m = state.monster;
      const log = el('div', { className: 'log' },
        ...state.chat.map((c) => el('div', { className: `msg ${c.me ? 'me' : 'it'}`, textContent: c.text }, c.backup && el('small', { className: 'backup', textContent: '（AI 剛剛太忙，這是備用的話）' }))));
      const send = async (text) => {
        if (waiting) return;
        if (canSpeak && state.voice !== false) speechSynthesis.speak(new SpeechSynthesisUtterance(''));
        const history = state.chat.filter((c) => c.text !== '…').slice(-20);
        const turn = state.turn++;
        say(true, text);
        remember(text);
        track('chat', text);
        reward('chat', 10);
        save();
        let reply = null;
        // 問時間、日期、天氣：直接給答案，不繞圈子
        if (!G.isDanger(text)) {
          reply = G.factReply(text);
          if (!reply && G.WEATHER.test(text)) {
            say(false, '…'); go('chat');
            reply = await weatherNow();
            state.chat = state.chat.filter((c) => c.text !== '…' || c.me);
          }
        }
        // 危急訊息一律走固定回應，不交給 AI
        if (!reply && !G.isDanger(text) && AI.enabled()) {
          waiting = true;
          say(false, '…');
          go('chat');
          reply = (await AI.ask({ kind: 'chat', text, history, context: context() }))?.text;
          waiting = false;
          if (!state) return;
          state.chat = state.chat.filter((c) => c.text !== '…' || c.me);
        }
        const answer = reply || G.cannedReply(text, state, turn);
        say(false, answer, !reply && AI.enabled() && !G.isDanger(text));
        save();
        speak(answer);
        if (app.querySelector('.log')) go('chat');
      };
      const input = el('input', { type: 'text', maxLength: 200, placeholder: `跟${m.name}說說話` });
      input.setAttribute('aria-label', '輸入訊息');
      const form = el('form', {}, input, el('button', { className: 'primary', textContent: '送出' }));
      form.onsubmit = (event) => {
        event.preventDefault();
        if (input.value.trim()) send(input.value.trim());
      };
      // 按一下開始聽，說完自動送出
      const hint = el('p', { className: 'note center' });
      let ear = null;
      const mic = Listen && button('🎤 按我用說的', () => {
        if (ear) return ear.stop();
        if (waiting) return;
        let heard = '';
        ear = new Listen();
        ear.lang = 'zh-TW';
        ear.interimResults = true;
        ear.onresult = (event) => { heard = [...event.results].map((r) => r[0].transcript).join(''); input.value = heard; };
        ear.onerror = (event) => {
          hint.textContent = event.error === 'not-allowed' || event.error === 'service-not-allowed'
            ? '需要允許使用麥克風，才能用說的喔。' : '沒聽清楚，再說一次好嗎？';
        };
        ear.onend = () => {
          ear = null;
          mic.textContent = '🎤 按我用說的';
          mic.classList.remove('listening');
          if (heard.trim()) send(heard.trim());
        };
        mic.textContent = '👂 我在聽…說完會自動送出（再按一下停止）';
        mic.classList.add('listening');
        hint.textContent = '';
        try { ear.start(); } catch { ear = null; }
      }, 'wide mic');
      const voice = canSpeak && button(`🔊 唸出回覆：${state.voice === false ? '關' : '開'}`, () => {
        state.voice = state.voice === false;
        if (!state.voice) speechSynthesis.cancel();
        save();
        go('chat');
      }, 'chip');
      return [
        el('h1', { textContent: `跟${m.name}聊天` }),
        AI.enabled() && el('p', { className: 'note center', textContent: '對話會傳給 AI 服務產生回覆，請不要輸入身分證、帳號等個人資料。' }),
        log,
        el('div', { className: 'row' }, ...['你記得我什麼？', '我今天很累', `我喜歡${state.traits.hobby}`].map((t) => button(t, () => send(t), 'chip')), voice),
        mic || el('p', { className: 'note center', textContent: '這個瀏覽器不支援語音輸入，可以用鍵盤上的麥克風聽寫。' }),
        hint,
        form,
      ];
    },

    diary() {
      const note = el('input', { type: 'text', maxLength: 60, placeholder: '今天發生什麼事？', value: state.diary[todayKey()]?.note || '' });
      note.setAttribute('aria-label', '今天的一句話');
      const form = el('form', {}, note, el('button', { className: 'primary', textContent: '記下' }));
      form.onsubmit = (event) => {
        event.preventDefault();
        state.diary[todayKey()] = { ...state.diary[todayKey()], note: note.value.trim() };
        if (note.value.trim()) reward('note', 5);
        save();
        go('diary');
      };
      const icon = (label) => G.MOODS.find((x) => x[0] === label)?.[1] || '📝';
      const entries = Object.entries(state.diary).reverse().slice(0, 14);
      return [
        el('h1', { textContent: '心情日記' }),
        card('今天的一句話', form),
        card(`明信片冊（${state.trips.length} 張）`, ...(state.trips.length
          ? [...state.trips].reverse().map((t) => el('details', {}, el('summary', { textContent: `📮 ${t.date}　${t.place}` }), postcard(t)))
          : [el('p', { textContent: '還沒有明信片，去出遊一趟吧！' })])),
        card('最近紀錄', ...(entries.length
          ? entries.map(([date, d]) => el('div', { className: 'entry', textContent: `${date}　${icon(d.mood)} ${d.mood || ''} ${d.note || ''}` }))
          : [el('p', { textContent: '還沒有紀錄。到小窩選今天的心情吧。' })])),
        card(`${state.monster.name}記得的事`, ...(state.memories.length
          ? state.memories.map((fact) => el('div', { className: 'memory' },
            el('span', { textContent: `你${fact}` }),
            button('忘記', () => { state.memories = state.memories.filter((x) => x !== fact); save(); go('diary'); }, 'small')))
          : [el('p', { textContent: '聊天時說「我喜歡…」「我養了…」，牠會記下來。' })])),
      ];
    },

    profile() {
      const m = state.monster;
      return [
        el('h1', { textContent: m.name }),
        el('p', { className: 'center', textContent: `${m.title}｜${m.type}` }),
        monsterSvg(m, G.stageOf(state.love)),
        card('家人與朋友',
          button('👨‍👩‍👧 家人關懷報告', () => go('family'), 'primary wide'),
          button('🏘️ 怪獸村', () => go('village'), 'wide')),
        card('牠的故事', el('p', { textContent: m.story })),
        card('特性',
          el('p', { textContent: `✨ 技能｜${m.skill}` }),
          el('p', { textContent: `💧 弱點｜${m.weakness}` }),
          el('p', { textContent: `🔁 習慣｜${m.habit}` })),
        card('你的性格分析', ...Object.entries(G.TRAITS).flatMap(([f, [label, high, low]]) => [
          el('div', { className: 'trait', textContent: `${label} ${m.percent[f]}` }),
          bar(m.percent[f]),
          el('div', { className: 'note', textContent: m.percent[f] >= 50 ? high : low }),
        ])),
        card('關於這份測驗',
          el('p', { className: 'note', textContent: '採用 Mini-IPIP 20 題五大性格量表（Donnellan, Oswald, Baird, & Lucas, 2006, Psychological Assessment, 18, 192–203），題目來自公有領域的 International Personality Item Pool（ipip.ori.org）。' }),
          el('p', { className: 'note', textContent: '中文題目為本專案自譯，未經信效度檢驗。四個英文字母是由五大性格推估的對照，並非正式的 MBTI® 測驗。結果僅供自我探索，不是心理診斷。' })),
        button('📥 下載我的怪獸卡', downloadCard, 'primary wide'),
        button('重新召喚（會清除目前的怪獸）', () => {
          if (!confirm(`確定要跟${m.name}說再見嗎？`)) return;
          state = null;
          plan = null;
          try { localStorage.removeItem(KEY); } catch { /* 忽略 */ }
          welcome();
        }, 'link'),
      ];
    },
  };

  function go(tab) {
    const nav = el('nav', {}, ...TABS.map(([id, icon, label]) => {
      const b = button('', () => go(id), id === tab ? 'selected' : '');
      b.append(el('span', { textContent: icon }), label);
      return b;
    }));
    show(...pages[tab](), nav);
    // 每個分頁後面都是房間，往下捲也看得到
    const key = { home: room, chat: 'living', trip: 'park', diary: 'bedroom', profile: 'kitchen', family: 'living', village: 'park' }[tab];
    if (key) behind(key);
    const log = app.querySelector('.log');
    if (log) log.scrollTop = log.scrollHeight;
  }

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.crossOrigin = 'anonymous';
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = src;
    });
  }

  function svgImage(node, width, height) {
    node.setAttribute('width', width);
    node.setAttribute('height', height);
    return loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(node))}`);
  }

  async function downloadPostcard(trip) {
    const stage = G.stageOf(state.love);
    const photo = window.PHOTOS[trip.place];
    const canvas = el('canvas', { width: 800, height: 900 });
    const c = canvas.getContext('2d');
    c.fillStyle = '#fffaf0';
    c.fillRect(0, 0, 800, 900);

    const shot = photo && await loadImage(photo[0]).catch(() => null);
    if (shot) {
      // 裁切成 4:3 填滿
      const w = Math.min(shot.width, shot.height * 4 / 3);
      const h = w * 3 / 4;
      c.drawImage(shot, (shot.width - w) / 2, (shot.height - h) / 2, w, h, 40, 30, 720, 540);
      const node = monsterSvg(state.monster, stage);
      const box = node.viewBox.baseVal;
      const ratio = box && box.width ? box.height / box.width : 1;
      const monster = await svgImage(node, 260, 260 * ratio);
      c.drawImage(monster, 50, 570 - 260 * ratio, 260, 260 * ratio);
    } else {
      c.drawImage(await svgImage(Scene.spot(trip.scene, state.monster, stage), 720, 540), 40, 30, 720, 540);
    }

    c.fillStyle = '#43301f';
    c.font = 'bold 56px sans-serif';
    c.fillText(trip.place, 40, 640);
    c.font = '34px sans-serif';
    let y = 700;
    for (let i = 0; i < trip.message.length && y < 830; i += 21, y += 46) c.fillText(trip.message.slice(i, i + 21), 40, y);
    c.font = '26px sans-serif';
    c.fillText(`${state.monster.name} · ${trip.date}`, 40, 850);
    if (shot) {
      c.font = '18px sans-serif';
      c.fillText(`攝影：${photo[1]}／${photo[2]}／Wikimedia Commons`, 40, 882, 720);
    }
    el('a', { href: canvas.toDataURL('image/png'), download: `${trip.place}明信片.png` }).click();
  }

  // 把怪獸畫成圖片卡下載
  function downloadCard() {
    const m = state.monster;
    const svg = new XMLSerializer().serializeToString(monsterSvg(m, G.stageOf(state.love)));
    const image = new Image();
    image.onload = () => {
      const canvas = el('canvas', { width: 800, height: 1000 });
      const c = canvas.getContext('2d');
      const sky = c.createLinearGradient(0, 0, 800, 1000);
      sky.addColorStop(0, '#bfe2f2');
      sky.addColorStop(1, '#f6edcf');
      c.fillStyle = sky;
      c.fillRect(0, 0, 800, 1000);
      c.drawImage(image, 150, 150, 500, 500);
      c.fillStyle = '#4a3320';
      c.textAlign = 'center';
      const line = (text, y, size) => { c.font = `${size}px sans-serif`; c.fillText(text, 400, y); };
      line('MONSTER.ME', 90, 44);
      line(m.name, 740, 72);
      line(`${m.title}｜${m.type}`, 810, 38);
      line(m.skill.split('：')[0], 880, 34);
      line(`${state.traits.nickname}的靈魂怪獸`, 950, 28);
      el('a', { href: canvas.toDataURL('image/png'), download: `${m.name}.png` }).click();
    };
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  // 網址帶著分享資料時，先開家人看的頁面
  // 連結後面若被聊天軟體多黏了字（例如句號），只取有效的部分
  async function start() {
    const shared = location.hash.match(/^#m=([\w-]+)/);
    if (!shared) return state ? go('home') : welcome();
    const data = await G.decodeShare(shared[1]);
    if (data) {
      try { return visit(data); } catch { /* 資料有問題就顯示下面的說明 */ }
    }
    const old = shared[1][0] === 'z' && typeof DecompressionStream === 'undefined';
    show(
      el('h1', { textContent: '打不開這個分享連結' }),
      el('p', { className: 'center', textContent: old
        ? '這支手機的瀏覽器版本太舊，請更新系統，或改用 Chrome、Safari 開啟連結。'
        : '連結可能沒有複製完整，請對方重新傳一次。' }),
      button(state ? '回到我的怪獸' : '我也要召喚怪獸', leaveVisit, 'primary wide'));
  }
  // 網站已經開著時貼上分享連結，只有 # 後面會變，頁面不會重新載入
  addEventListener('hashchange', () => { if (location.hash.startsWith('#m=')) start(); });
  start();
})();
