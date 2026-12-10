// 畫面與存檔
(function () {
  const G = window.Game;
  const KEY = 'monsterme-v2';
  const app = document.getElementById('app');
  const TABS = [['home', '🏠', '小窩'], ['chat', '💬', '聊天'], ['trip', '🚌', '出遊'], ['diary', '📔', '日記'], ['profile', '📇', '檔案']];
  const T = window.Trips;
  let state = load();
  if (state) state.trips ||= [];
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
          monster, traits, memories: [], love: 0, turn: 0, diary: {}, trips: [],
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
  function view(trip) {
    const art = () => Scene.spot(trip.scene, state.monster, G.stageOf(state.love));
    const photo = window.PHOTOS[trip.place];
    if (!photo) return art();
    const [url, author, license, page] = photo;
    const figure = el('figure', { className: 'photo' });
    const img = el('img', { alt: `${trip.place}實景`, crossOrigin: 'anonymous', src: url });
    img.onerror = () => figure.replaceWith(art());
    figure.append(
      el('div', { className: 'shot' }, img, monsterSvg(state.monster, G.stageOf(state.love))),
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

  const pages = {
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
        const history = state.chat.filter((c) => c.text !== '…').slice(-20);
        const turn = state.turn++;
        say(true, text);
        remember(text);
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
        say(false, reply || G.cannedReply(text, state, turn), !reply && AI.enabled() && !G.isDanger(text));
        save();
        if (app.querySelector('.log')) go('chat');
      };
      const input = el('input', { type: 'text', maxLength: 200, placeholder: `跟${m.name}說說話` });
      input.setAttribute('aria-label', '輸入訊息');
      const form = el('form', {}, input, el('button', { className: 'primary', textContent: '送出' }));
      form.onsubmit = (event) => {
        event.preventDefault();
        if (input.value.trim()) send(input.value.trim());
      };
      return [
        el('h1', { textContent: `跟${m.name}聊天` }),
        AI.enabled() && el('p', { className: 'note center', textContent: '對話會傳給 AI 服務產生回覆，請不要輸入身分證、帳號等個人資料。' }),
        log,
        el('div', { className: 'row' }, ...['你記得我什麼？', '我今天很累', `我喜歡${state.traits.hobby}`].map((t) => button(t, () => send(t), 'chip'))),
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
    const behind = { home: room, chat: 'living', trip: 'park', diary: 'bedroom', profile: 'kitchen' }[tab];
    if (behind) {
      document.body.classList.add('indoors');
      document.body.append(el('div', { className: 'backdrop', ariaHidden: 'true' }, Rooms.backdrop(behind)));
    }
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

  state ? go('home') : welcome();
})();
