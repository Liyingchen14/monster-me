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
    const pick = (list, shift) => list[(seed >>> shift) % list.length];
    const name = pick(['波', '咕', '米', '嘟', '毛', '啾', '胖', '露'], 0) + pick(['波', '嚕', '米', '丸', '球', '比', '吉', '塔'], 5);
    const dreamy = percent.O >= 50;
    const home = dreamy ? pick(['雲朵上的小島', '會發光的蘑菇森林', '月亮背面的湖邊'], 9) : pick(['老榕樹下', '菜市場後面的小花園', '海邊的漁港'], 9);
    const nature = percent.E >= 50 ? '天生愛熱鬧，一看到人就蹦蹦跳跳' : '個性文靜，喜歡窩在角落看著大家';
    return {
      name,
      type,
      percent,
      color: COLORS[traits.color] || COLORS['暖橘'],
      body: percent.E >= 50 ? 'round' : 'tall',
      eyes: dreamy ? 3 : 2,
      top: pick(['antenna', 'horn', 'ear'], 13),
      title: (percent.A >= 50 ? '暖心' : '機靈') + (percent.C >= 50 ? '小管家' : '冒險家'),
      story: `${name}來自${home}，${nature}。有一天牠聽見風裡傳來消息，說${traits.nickname}也喜歡${traits.hobby}，就背著小包袱出發了。走了很遠的路，牠終於找到你，決定住下來。`,
      skill: percent.A >= 50 ? '暖心擁抱：靠近牠，煩惱會變小一點' : '靈光一閃：幫你把打結的事情理清楚',
      weakness: percent.N >= 50 ? '聽到打雷會躲進被子裡，需要你拍拍' : '太過悠哉，常常叫三次才起床',
      habit: percent.C >= 50 ? '睡前一定把小石頭排成一排' : '寶物到處亂藏，然後自己忘記',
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

  const api = { QUESTIONS, SCALE, TRAITS, COLORS, HOBBIES, COMFORTS, MOODS, STAGES, score, createMonster, stageOf, dailyTasks, extractMemory, cannedReply, isDanger: (text) => DANGER.test(text) };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Game = api;
})(this);
