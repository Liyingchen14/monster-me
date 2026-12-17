// 遊戲規則：不碰畫面，方便測試
(function (root) {
  // Mini-IPIP（Donnellan 等人, 2006），題目取自公有領域的 IPIP。中文為本專案自譯，未經信效度檢驗。
  // [向度, 正反向(1 或 -1), 中文, 英文原文]
  const QUESTIONS = [
    ['E', 1, '聚會時，我常是帶動氣氛的人', 'Am the life of the party.'],
    ['A', 1, '我能體諒別人的心情', "Sympathize with others' feelings."],
    ['C', 1, '該做的家事，我會馬上做完', 'Get chores done right away.'],
    ['N', 1, '我的心情常常起起伏伏', 'Have frequent mood swings.'],
    ['O', 1, '我的想像力很豐富', 'Have a vivid imagination.'],
    ['E', -1, '我話不多', "Don't talk a lot."],
    ['A', -1, '我對別人的煩惱不太感興趣', "Am not interested in other people's problems."],
    ['C', -1, '我常忘記把東西放回原位', 'Often forget to put things back in their proper place.'],
    ['N', -1, '我大部分時間都很放鬆', 'Am relaxed most of the time.'],
    ['O', -1, '我對抽象的想法沒什麼興趣', 'Am not interested in abstract ideas.'],
    ['E', 1, '聚會時，我會跟很多不同的人聊天', 'Talk to a lot of different people at parties.'],
    ['A', 1, '我能感受到別人的情緒', "Feel others' emotions."],
    ['C', 1, '我喜歡事情有條有理', 'Like order.'],
    ['N', 1, '我很容易心煩', 'Get upset easily.'],
    ['O', -1, '抽象的概念我不太容易懂', 'Have difficulty understanding abstract ideas.'],
    ['E', -1, '在人群中，我習慣待在後面', 'Keep in the background.'],
    ['A', -1, '我對別人不太關心', 'Am not really interested in others.'],
    ['C', -1, '我常把事情弄得一團亂', 'Make a mess of things.'],
    ['N', -1, '我很少覺得憂鬱', 'Seldom feel blue.'],
    ['O', -1, '我的想像力不太好', 'Do not have a good imagination.'],
  ];
  const SCALE = ['非常不像我', '不太像我', '普通', '有點像我', '非常像我'];

  const TRAITS = {
    E: ['外向性', '喜歡熱鬧、從人群中得到活力', '喜歡安靜、從獨處中得到活力'],
    A: ['親和性', '重視他人感受、樂於體諒', '就事論事、判斷直接'],
    C: ['盡責性', '做事有計畫、喜歡秩序', '隨興彈性、走一步看一步'],
    N: ['情緒敏感', '感受細膩、情緒起伏較明顯', '情緒平穩、不容易緊張'],
    O: ['想像開放', '愛想像、喜歡新點子', '務實、重視眼前具體的事'],
  };

  const COLORS = { '暖橘': '#ff9147', '天空藍': '#7cc8ee', '草地綠': '#6fae45', '葡萄紫': '#9b7ede', '櫻花粉': '#f48fb1' };
  const HOBBIES = ['散步', '泡茶', '種花', '聽歌', '做菜', '看電視'];
  const COMFORTS = ['有人陪著說話', '安靜休息一下', '吃點好吃的'];
  const MOODS = [
    ['開心', '😊', '看到你開心，我的觸角都翹起來了！'],
    ['普通', '🙂', '平平穩穩的一天也很好。'],
    ['疲累', '😪', '辛苦了，坐下來歇一會兒吧。'],
    ['難過', '😢', '我在這裡。想說的時候，我慢慢聽。'],
  ];
  const TASKS = [
    '喝一杯溫開水', '到窗邊看看天空一分鐘', '打電話或傳訊息給一位家人朋友', '起身伸展手腳',
    '跟我說一件今天的小事', '整理桌上一個小角落', '聽一首喜歡的老歌', '想一件值得感謝的事',
    '照顧一下植物', '說一個年輕時的故事給我聽',
  ];
  const STAGES = [[0, '幼獸期'], [40, '成長期'], [100, '完全體']];

  // answers: 每題 0~4。回傳五向度百分比與四字類型
  function score(answers) {
    const sum = { E: 0, A: 0, C: 0, N: 0, O: 0 };
    QUESTIONS.forEach(([factor, key], i) => { sum[factor] += key === 1 ? answers[i] : 4 - answers[i]; });
    const percent = {};
    for (const f in sum) percent[f] = Math.round((sum[f] / 16) * 100);
    // 四字母是由五大性格推估的對照，不是正式 MBTI 施測
    const type = (percent.E >= 50 ? 'E' : 'I') + (percent.O >= 50 ? 'N' : 'S') +
      (percent.A >= 50 ? 'F' : 'T') + (percent.C >= 50 ? 'J' : 'P');
    return { percent, type };
  }

  function hash(text) {
    let h = 2166136261;
    for (const c of text) h = Math.imul(h ^ c.codePointAt(0), 16777619);
    return h >>> 0;
  }

  function createMonster(answers, traits) {
    const { percent, type } = score(answers);
    const seed = hash(JSON.stringify([answers, traits]));
    // 每個欄位用自己的種子抽，同樣的性格也會有不同的組合
    const choose = (list, salt) => list[hash(`${seed}:${salt}`) % list.length];
    const pick = (list, shift) => list[(seed >>> shift) % list.length];
    const name = pick(['波', '咕', '米', '嘟', '毛', '啾', '胖', '露'], 0) + pick(['波', '嚕', '米', '丸', '球', '比', '吉', '塔'], 5);
    const dreamy = percent.O >= 50;
    const home = dreamy
      ? choose(['雲朵上的小島', '會發光的蘑菇森林', '月亮背面的湖邊', '彩虹盡頭的小山坡', '星星掉落的草原', '會唱歌的泡泡谷'], 'home')
      : choose(['老榕樹下', '菜市場後面的小花園', '海邊的漁港', '山腳下的小村莊', '古早味的巷子口', '開滿油菜花的田埂'], 'home');
    const nature = percent.E >= 50
      ? choose(['天生愛熱鬧，一看到人就蹦蹦跳跳', '笑聲特別大，走到哪裡都有人回頭', '最愛交朋友，連路過的小狗都要打招呼'], 'nature')
      : choose(['個性文靜，喜歡窩在角落看著大家', '說話輕輕的，卻總是記得每個人的小事', '喜歡慢慢來，一個人也能玩得很開心'], 'nature');
    const journey = choose([
      `有一天牠聽見風裡傳來消息，說${traits.nickname}也喜歡${traits.hobby}，就背著小包袱出發了。`,
      `牠聽路過的小鳥說，有一位${traits.nickname}很會${traits.hobby}，好奇得睡不著，天一亮就上路了。`,
      `牠在夢裡看見${traits.nickname}正在${traits.hobby}，笑得好溫柔，醒來就決定去找這個人。`,
      `牠撿到一張寫著「${traits.nickname}喜歡${traits.hobby}」的小紙條，順著味道一路找過來。`,
    ], 'journey');
    const arrive = {
      有人陪著說話: '牠最想做的事，就是坐在你旁邊，聽你慢慢說。',
      安靜休息一下: '牠知道有時候不用說話，靜靜陪著就很好。',
      吃點好吃的: '牠把路上留的一小塊點心帶來了，想跟你一起分。',
    }[traits.comfort] || '牠決定住下來陪你。';
    const skill = percent.A >= 50
      ? choose(['暖心擁抱：靠近牠，煩惱會變小一點', '貼心小耳朵：你說什麼牠都認真聽', '笑容傳染：牠一笑，旁邊的人也跟著笑', '溫柔拍拍：被牠拍幾下，心就慢慢安定', '分享小點心：總能變出剛好的零食給你'], 'skill')
      : choose(['靈光一閃：幫你把打結的事情理清楚', '直覺導航：不管去哪都不會迷路', '快問快答：很快就能幫你找到重點', '冷靜分析：遇到難題先深呼吸再想辦法', '機靈鼻子：能聞出哪裡有好東西'], 'skill');
    const weakness = percent.N >= 50
      ? choose(['聽到打雷會躲進被子裡，需要你拍拍', '看到你不開心，自己也會跟著難過', '一個人在家會有點緊張，要開著小燈', '被誇獎會害羞到臉紅，躲在你身後', '走夜路會東張西望，需要牽著手'], 'weakness')
      : choose(['太過悠哉，常常叫三次才起床', '看到好吃的就走不動，怎麼拉都拉不走', '有點健忘，剛說完的事轉頭就忘', '太愛午睡，常常睡到太陽下山', '很怕麻煩，連扣扣子都想偷懶'], 'weakness');
    const habit = percent.C >= 50
      ? choose(['睡前一定把小石頭排成一排', '每天早上先把小窩掃乾淨才出門', '喜歡把寶物按大小排好，少一個就睡不著', '出門前一定檢查三次小包包', '用小本子記下每天的天氣'], 'habit')
      : choose(['寶物到處亂藏，然後自己忘記', '走路常常繞遠路，說是在欣賞風景', '一下想做這個、一下想做那個，從來不無聊', '喜歡在地上畫畫，畫到一半又去追蝴蝶', '常常把鞋子穿反，還覺得這樣比較特別'], 'habit');
    return {
      name,
      type,
      percent,
      color: COLORS[traits.color] || COLORS['暖橘'],
      body: percent.E >= 50 ? 'round' : 'tall',
      eyes: dreamy ? 3 : 2,
      top: pick(['antenna', 'horn', 'ear'], 13),
      title: (percent.A >= 50 ? '暖心' : '機靈') + (percent.C >= 50 ? '小管家' : '冒險家'),
      story: `${name}來自${home}，${nature}。${journey}走了很遠的路，牠終於找到你。${arrive}`,
      skill,
      weakness,
      habit,
      stats: { 活力: percent.E, 想像力: percent.O, 溫柔: percent.A, 條理: percent.C, 沉穩: 100 - percent.N },
    };
  }

  const stageOf = (love) => STAGES.filter(([need]) => love >= need).length - 1;

  // 同一天固定三個任務
  function dailyTasks(date) {
    const start = hash(date) % TASKS.length;
    return [0, 3, 7].map((offset) => TASKS[(start + offset) % TASKS.length]);
  }

  // 從使用者的話裡記下事實
  function extractMemory(text) {
    const m = text.match(/我(?:很|最|也)?(喜歡|養了|養|有一|有個|愛|討厭|住在)([^，。！？,.!?\s]{1,15})/);
    return m ? m[1] + m[2] : null;
  }

  const DANGER = /不想活|想死|自殺|活不下去|跌倒|摔倒|胸口痛|胸痛|喘不過氣|昏倒/;

  // 預設回覆。之後接 LLM 時只需要換掉呼叫它的地方
  function cannedReply(text, state, turn) {
    const { monster, traits, memories } = state;
    const who = traits.nickname;
    if (DANGER.test(text)) {
      return `${who}，這件事很重要。請馬上告訴身邊的人。身體不舒服請打 119；心裡很難受，可以打 1925 安心專線。`;
    }
    const fact = extractMemory(text);
    if (fact) return `原來你${fact}！我記起來了。`;
    if (/記得|知道我/.test(text)) {
      return memories.length ? `當然記得，你說過你${memories.join('、')}。` : '你還沒跟我說過呢，多告訴我一點嘛。';
    }
    const lines = [
      '嗯嗯，我在聽。然後呢？',
      `${who}，今天有${traits.hobby}嗎？`,
      monster.percent.E >= 50 ? '哇！再多說一點，我最愛聽你講話了！' : '慢慢說沒關係，我陪著你。',
      traits.comfort === '吃點好吃的' ? '今天有沒有吃點好吃的？' : traits.comfort === '安靜休息一下' ? '累了就休息，我安靜陪你。' : '我喜歡跟你說話。',
    ];
    if (memories.length) lines.push(`對了，你說過你${memories[memories.length - 1]}，最近怎麼樣？`);
    return lines[turn % lines.length];
  }

  // 出遊時長輩說完話，AI 不可用時怪獸的回應
  function tripReply(note, nickname, place) {
    const options = [
      `${nickname}說的我都聽到了，我會把這段記在${place}的明信片上。`,
      `原來是這樣啊，謝謝${nickname}告訴我，我好喜歡聽。`,
      `哇，聽起來好有意思！下次我們再來${place}，你再多說一點給我聽。`,
    ];
    return options[hash(note) % options.length];
  }

  // 關鍵字直接回答：時間、日期、星期是裝置上就知道的事，不必問 AI
  const NEWS = /新聞|頭條|時事|選舉|股票|股價|匯率|樂透|彩券|開獎/;
  const WEEK = '日一二三四五六';
  function factReply(text, now = new Date()) {
    const t = String(text);
    const time = `${now.getHours()}點${String(now.getMinutes()).padStart(2, '0')}分`;
    const date = `${now.getMonth() + 1}月${now.getDate()}日，星期${WEEK[now.getDay()]}`;
    if (/幾點|現在.*時間|什麼時間/.test(t)) return `現在是${time}喔。`;
    if (/星期幾|禮拜幾|週幾/.test(t)) return `今天是星期${WEEK[now.getDay()]}喔。`;
    if (/幾號|幾月|今天.*日期|日期/.test(t)) return `今天是${date}喔。`;
    if (NEWS.test(t)) return `新聞我查不準，怕說錯讓你擔心。想知道最新消息，可以看看電視新聞，或問問家人喔。`;
    return null;
  }
  // 只有「在問天氣」才直接查；反駁、抱怨（明明、可是、不是…）交給 AI 接話
  const WEATHER_TEXT = /天氣|下雨|氣溫|幾度|冷不冷|熱不熱|會不會冷|帶傘/;
  const ASKING = /[嗎？?]|怎麼樣|如何|幾度|會不會|要不要|冷不冷|熱不熱/;
  const DISPUTE = /明明|可是|但是|不是|才不|騙|錯/;
  const WEATHER = { test: (t) => WEATHER_TEXT.test(t) && ASKING.test(t) && !DISPUTE.test(t) };
  // ---------- 家人關懷：把每天的互動整理成摘要 ----------
  // 只看字面的簡單訊號，不是情緒診斷
  const LOW = /累|難過|傷心|孤單|寂寞|不舒服|痛|睡不著|想哭|煩|悶|沒人陪|頭暈/;
  const GOOD = /開心|高興|快樂|好玩|很棒|謝謝|幸福|好吃/;
  function moodSignal(text) {
    if (LOW.test(text)) return 'low';
    if (GOOD.test(text)) return 'good';
    return null;
  }
  const dateKey = (d) => d.toLocaleDateString('zh-TW');
  const LOW_MOODS = ['疲累', '難過'];

  // 最近 n 天（舊到新）每天的互動次數與心情
  function collectDays(state, now = new Date(), n = 7) {
    const days = [];
    for (let i = n - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const key = dateKey(d);
      const log = state.log?.[key] || {};
      days.push({
        label: `${d.getMonth() + 1}/${d.getDate()}`,
        week: WEEK[d.getDay()],
        chat: log.chat || 0,
        care: log.care || 0,
        trip: (state.trips || []).filter((t) => t.date === key).length,
        mood: state.diary?.[key]?.mood || '',
        low: log.low || 0,
      });
    }
    return days;
  }

  // 摘要：數字、提醒、建議。days 可以來自本機或分享連結
  function summarize(days) {
    const total = (d) => d.chat + d.care + d.trip + (d.mood ? 1 : 0);
    const active = days.filter((d) => total(d) > 0).length;
    const quiet = days.length - active;
    let streak = 0;
    for (let i = days.length - 1; i >= 0 && total(days[i]) === 0; i--) streak++;
    const lowDays = days.filter((d) => LOW_MOODS.includes(d.mood) || d.low > 0).length;
    const trips = days.reduce((s, d) => s + d.trip, 0);
    const chats = days.reduce((s, d) => s + d.chat, 0);
    const alerts = [];
    const advice = [];
    if (streak >= 2) alerts.push(['warn', `已經連續 ${streak} 天沒有跟怪獸互動`]);
    else if (quiet >= 3) alerts.push(['warn', `這 ${days.length} 天有 ${quiet} 天沒跟怪獸互動`]);
    if (lowDays >= 2) alerts.push(['warn', `有 ${lowDays} 天心情偏低（選了疲累、難過，或聊天提到累、不舒服）`]);
    if (trips === 0) alerts.push(['info', '這週還沒有出遊']);
    if (active >= 5 && lowDays < 2) alerts.push(['good', '這週很常陪伴怪獸，狀態穩定']);
    if (streak >= 2 || quiet >= 3) advice.push('打通電話問候，或找時間回家看看');
    if (lowDays >= 2) advice.push('問問最近睡得好不好、身體有沒有不舒服');
    if (trips === 0) advice.push('陪長輩一起玩一次出遊，用明信片開啟話題');
    if (!advice.length) advice.push('保持下去，週末可以一起看看這週的明信片');
    return { days, total: days.map(total), active, quiet, streak, lowDays, trips, chats, alerts, advice };
  }

  // ---------- 分享連結：資料壓縮後放在網址 # 後面，不經過伺服器 ----------
  const b64 = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const unb64 = (text) => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  async function pipe(bytes, stream) {
    return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer());
  }
  async function encodeShare(data) {
    const bytes = new TextEncoder().encode(JSON.stringify(data));
    if (typeof CompressionStream === 'undefined') return `j${b64(bytes)}`;
    return `z${b64(await pipe(bytes, new CompressionStream('deflate-raw')))}`;
  }
  async function decodeShare(code) {
    try {
      const raw = unb64(code.slice(1));
      const bytes = code[0] === 'z' ? await pipe(raw, new DecompressionStream('deflate-raw')) : raw;
      const data = JSON.parse(new TextDecoder().decode(bytes));
      return data && data.v === 1 && data.m && data.m.name ? data : null;
    } catch {
      return null;
    }
  }

  const api = { moodSignal, collectDays, summarize, encodeShare, decodeShare, factReply, WEATHER, tripReply, QUESTIONS, SCALE, TRAITS, COLORS, HOBBIES, COMFORTS, MOODS, STAGES, score, createMonster, stageOf, dailyTasks, extractMemory, cannedReply, isDanger: (text) => DANGER.test(text) };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Game = api;
})(this);
