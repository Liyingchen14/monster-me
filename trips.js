// 出遊規則與備用內容。地名固定在這裡，避免 AI 編出不存在的地方
(function (root) {
  // 類別: [圖示, 地點[名稱, 插畫編號], 途中情境, 回憶邀請]
  const CATEGORIES = {
    老街: ['🏮', [['九份老街', 4], ['大溪老街', 4], ['鹿港老街', 4], ['旗山老街', 4]],
      '街上好熱鬧，到處都是香味，我的鼻子一直動！', '跟我說說，你以前逛街最喜歡買什麼來吃吧。'],
    湖邊田園: ['🌾', [['日月潭', 1], ['池上稻田', 7], ['武陵農場', 3], ['清境農場', 7]],
      '風吹過來好舒服，我們慢慢走，不用趕。', '看到這樣的風景，想跟我說說你想起了誰嗎？'],
    溫泉: ['♨️', [['北投溫泉', 2], ['礁溪溫泉', 2], ['瑞穗溫泉', 2], ['知本溫泉', 2]],
      '腳泡進水裡暖呼呼的，我整隻都要融化了～', '累的時候，你以前都怎麼放鬆？說給我聽聽吧。'],
    海邊: ['🌊', [['七星潭', 5], ['墾丁', 5], ['淡水海邊', 5], ['三仙台', 5]],
      '聽，海浪一下一下的，好像在跟我們打招呼。', '想跟我說說，你第一次看到海是什麼時候嗎？'],
    森林: ['🌲', [['阿里山', 0], ['溪頭', 0], ['太平山', 0], ['八仙山', 6]],
      '樹好高喔！深呼吸一口，空氣涼涼的。', '想講講你小時候常在哪裡玩嗎？我想聽。'],
  };
  const MOOD_CATEGORY = { 開心: '老街', 普通: '湖邊田園', 疲累: '溫泉', 難過: '海邊' };

  // 抽一個最近沒去過的地點
  function pickPlace(category, visited = [], random = Math.random) {
    const places = CATEGORIES[category][1];
    const fresh = places.filter(([name]) => !visited.slice(-3).includes(name));
    const pool = fresh.length ? fresh : places;
    const [name, scene] = pool[Math.floor(random() * pool.length)];
    return { name, scene, category };
  }

  function fallbackTrip(place, nickname) {
    const [, , moment, question] = CATEGORIES[place.category];
    return {
      intro: `${nickname}，今天我們去${place.name}！我已經把小包包背好了。`,
      moment,
      question,
      postcard: `今天跟${nickname}一起去${place.name}，我很開心。下次還要一起出門喔！`,
    };
  }

  const api = { CATEGORIES, MOOD_CATEGORY, pickPlace, fallbackTrip };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Trips = api;
})(this);
