// 小窩的居家場景。主要內容在 400x400 內，牆面地板往外延伸鋪滿畫面
(function () {
  const rect = (x, y, w, h, fill, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
  const dot = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
  const oval = (x, y, rx, ry, fill) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
  const shape = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
  const line = (d, color, width = 4) => `<path d="${d}" stroke="${color}" stroke-width="${width}" fill="none" stroke-linecap="round"/>`;
  const emoji = (x, y, value, size, delay = 0, anim = '') => `<g transform="translate(${x} ${y})"><g class="${anim}" style="animation-delay:${delay}s"><text text-anchor="middle" font-size="${size}">${value}</text></g></g>`;
  const cloud = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})">${oval(0, 0, 30, 14, '#fff')}${dot(-8, -8, 14, '#fff')}${dot(12, -6, 11, '#fff')}</g>`;

  // 窗戶：night 時換成星空
  const sky = (x, y, w, h, night) => rect(x - 8, y - 8, w + 16, h + 16, '#a9713f', 14) + rect(x, y, w, h, night ? '#34416e' : '#bfe6f7', 8) +
    (night
      ? dot(x + w - 28, y + 28, 15, '#ffe9a0') + dot(x + w - 20, y + 22, 13, '#34416e') + [[18, 20], [40, 52], [22, 70], [68, 34], [84, 74]].map(([a, b]) => dot(x + a, y + b, 2.5, '#fff')).join('')
      : dot(x + w - 24, y + 24, 14, '#ffd45c') + cloud(x + 36, y + 42, .8) + oval(x + w / 2, y + h, w / 2, 18, '#9fcf7a')) +
    line(`M${x + w / 2} ${y}V${y + h}M${x} ${y + h / 2}H${x + w}`, '#fff', 5);
  const curtain = (x, y, w, h, c) => rect(x - 22, y - 20, w + 44, 8, '#7a4f2b', 4) + shape(`M${x - 18} ${y - 14}h30q-4 ${h / 2} -22 ${h * .7}q14 20 8 ${h * .45}h-16Z`, c) + shape(`M${x + w + 18} ${y - 14}h-30q4 ${h / 2} 22 ${h * .7}q-14 20 -8 ${h * .45}h16Z`, c);
  const floorBoards = (fill, gap) => rect(-1500, 285, 3400, 900, fill) + [315, 350, 385, 420, 455, 490, 525, 560].map((y) => line(`M-1500 ${y}H1900`, gap, 2)).join('') + [-720, -480, -240, 0, 240, 480, 720, 960].map((x) => line(`M${x + 90} 285v30M${x + 20} 315v35M${x + 150} 350v35M${x + 60} 385v35M${x + 200} 420v35`, gap, 2)).join('');
  const pattern = (id, size, inner) => `<pattern id="${id}" width="${size}" height="${size}" patternUnits="userSpaceOnUse">${inner}</pattern>`;
  const tiles = (id, y, h, size, a, b) => pattern(id, size * 2, rect(0, 0, size * 2, size * 2, a) + rect(0, 0, size, size, b) + rect(size, size, size, size, b)) + rect(-1500, y, 3400, h, `url(#${id})`);
  const wall = (id, color, spot) => rect(-1500, -900, 3400, 1185, color) + pattern(id, 62, dot(16, 16, 4, spot) + dot(47, 47, 4, spot)) + rect(-1500, -900, 3400, 1160, `url(#${id})`);
  // 天花板垂下來的燈
  const lamp = (x, color) => line(`M${x} -900V-52`, '#7a4f2b', 3) + shape(`M${x - 34} -20q4-34 34-34t34 34Z`, color) + oval(x, -18, 12, 8, '#fff3b0');
  const plant = (x, y) => [[-16, -34, -35], [16, -34, 35], [0, -46, 0], [-8, -22, -60], [9, -22, 60]].map(([a, b, r]) => `<ellipse cx="${x + a}" cy="${y + b}" rx="9" ry="20" fill="#6aa45e" transform="rotate(${r} ${x + a} ${y + b})"/>`).join('') + shape(`M${x - 18} ${y - 12}h36l-6 34h-24Z`, '#d9764a') + rect(x - 21, y - 16, 42, 9, '#c4633a', 4);

  // key: [圖示, 名稱, 動作, 親密度任務代號, 回應, 背景, 前景, 特效]
  const ROOMS = {
    living: {
      icon: '🛋️', name: '客廳', action: '🤚 摸摸頭', id: 'pet', reply: '嘿嘿，好舒服喔～',
      back: () => wall('w-living', '#ffe7c2', '#ffd9a0') + lamp(200, '#e8836b') + rect(-190, 120, 130, 176, '#a9713f', 10) + [136, 188, 240].map((y) => rect(-180, y, 110, 40, '#7a4f2b', 4) + [['#e8836b', 0], ['#6f9e8c', 18], ['#ffd45c', 36], ['#9fc6f0', 60], ['#f29bb5', 80]].map(([c, dx]) => rect(-174 + dx, y + 6, 14, 34, c, 2)).join('')).join('') + sky(470, 62, 110, 100) + curtain(470, 62, 110, 100, '#e8836b') + plant(455, 292) + sky(46, 62, 110, 100) + curtain(46, 62, 110, 100, '#e8836b') +
        rect(238, 70, 92, 70, '#a9713f', 8) + rect(246, 78, 76, 54, '#fff7e6') + shape('M246 132l26-34 18 22 12-14 20 26Z', '#7fb28a') + dot(306, 94, 7, '#ffb347') +
        dot(364, 70, 24, '#a9713f') + dot(364, 70, 19, '#fff') + line('M364 70V57M364 70l9 6', '#43301f', 3) +
        floorBoards('#d9a066', '#c48a50') +
        rect(190, 196, 200, 80, '#6f9e8c', 28) + rect(176, 234, 36, 60, '#5c8a79', 16) + rect(364, 234, 36, 60, '#5c8a79', 16) + rect(200, 248, 180, 40, '#7fb09d', 14) + rect(222, 214, 46, 40, '#ffd45c', 14) + rect(318, 214, 46, 40, '#f29b8a', 14) +
        plant(42, 292) + oval(200, 352, 130, 34, '#e8836b') + oval(200, 352, 100, 25, '#ffd9a0'),
      front: () => '',
      fx: () => [[130, 250, 0], [200, 200, .25], [270, 245, .5], [165, 215, .75]].map(([x, y, d]) => emoji(x, y, '💗', 30, d, 'rise')).join('') + emoji(200, 232, '🤚', 48, 0, 'stroke'),
    },
    kitchen: {
      icon: '🍳', name: '廚房', action: '🍪 餵點心', id: 'feed', reply: '好好吃！謝謝你。',
      back: () => tiles('w-kitchen', -900, 1185, 40, '#fdf3dc', '#f8e7c0') + lamp(200, '#8cb369') + rect(-300, 200, 300, 100, '#7fa7b8') + rect(-308, 192, 310, 14, '#f6efe2', 5) + [-286, -216, -146, -76].map((x) => rect(x, 220, 58, 66, '#93bccd', 6)).join('') + rect(-240, 40, 160, 90, '#c98f55', 10) + line('M-160 46V124', '#a9713f', 4) + rect(430, 200, 300, 100, '#7fa7b8') + rect(426, 192, 310, 14, '#f6efe2', 5) + [444, 514, 584, 654].map((x) => rect(x, 220, 58, 66, '#93bccd', 6)).join('') + emoji(480, 190, '🫖', 44) + emoji(-110, 190, '🧺', 44) + sky(150, 54, 100, 86) + curtain(150, 54, 100, 86, '#8cb369') +
        rect(14, 40, 100, 90, '#c98f55', 10) + line('M64 46V124', '#a9713f', 4) + dot(55, 85, 4, '#fff') + dot(73, 85, 4, '#fff') +
        rect(282, 110, 104, 10, '#a9713f', 4) + [[296, '#e8836b'], [330, '#6f9e8c'], [362, '#ffd45c']].map(([x, c]) => rect(x - 12, 78, 24, 32, c, 7) + rect(x - 9, 70, 18, 10, '#7a4f2b', 3)).join('') +
        floorBoards('#cfa073', '#b8875a') +
        rect(0, 200, 128, 100, '#7fa7b8', 6) + rect(0, 192, 136, 14, '#f6efe2', 5) + rect(14, 220, 48, 66, '#93bccd', 6) + rect(70, 220, 48, 66, '#93bccd', 6) +
        rect(34, 154, 66, 40, '#d9532f', 12) + rect(28, 148, 78, 10, '#b83f22', 5) + dot(67, 144, 6, '#43301f') + `<g class="steam">${line('M52 136q-10-14 0-26M82 136q-10-14 0-26', '#c9b9a5', 5)}</g>` +
        rect(300, 62 + 84, 92, 150, '#e9f1f4', 16) + line('M306 210H386', '#c3d3da', 4) + rect(312, 164, 7, 30, '#9fb3bc', 3) + rect(312, 224, 7, 40, '#9fb3bc', 3) + emoji(358, 190, '🍎', 22),
      front: () => rect(56, 348, 288, 20, '#a9713f', 9) + rect(80, 366, 16, 34, '#8a5a30') + rect(304, 366, 16, 34, '#8a5a30') + oval(200, 347, 54, 9, '#fff') + emoji(182, 346, '🍪', 30) + emoji(214, 346, '🍓', 26) + emoji(100, 348, '🥛', 34) + emoji(300, 348, '🍞', 34),
      fx: () => emoji(196, 340, '🍪', 42, 0, 'eat') + emoji(196, 340, '🍪', 42, 1, 'eat') + emoji(270, 220, '😋', 36, 1.6, 'rise'),
    },
    bath: {
      icon: '🛁', name: '浴室', action: '🧼 洗澡澡', id: 'bath', reply: '香噴噴的！好清爽～',
      back: () => tiles('w-bath', -900, 1185, 36, '#dff3f5', '#c9e9ee') + tiles('f-bath', 285, 900, 44, '#a8cfd4', '#97c3c9') + lamp(200, '#6fb7c9') + rect(-200, 200, 130, 96, '#c98f55', 8) + rect(-206, 190, 142, 16, '#fff', 6) + oval(-135, 190, 40, 10, '#d6f1fb') + line('M-135 188v-30h18', '#9fb3bc', 6) + dot(-135, 100, 44, '#a9713f') + dot(-135, 100, 36, '#eefaff') + plant(480, 292) + sky(490, 60, 90, 80) +
        rect(140, 40, 90, 108, '#a9713f', 44) + rect(148, 48, 74, 92, '#eefaff', 36) + line('M162 90l22-24M172 108l34-36', '#fff', 6) +
        rect(26, 96, 76, 8, '#7a4f2b', 4) + rect(36, 104, 26, 54, '#f29b8a', 5) + rect(66, 104, 26, 40, '#ffd45c', 5) +
        // 馬桶
        rect(312, 172, 66, 72, '#fff', 12) + rect(306, 164, 78, 14, '#eef2f4', 6) + dot(366, 190, 5, '#9fb3bc') + shape('M296 246h86q-4 46-34 52h-18q-30-6-34-52Z', '#fff') + oval(339, 246, 46, 12, '#e3eaee') + rect(320, 294, 38, 24, '#eef2f4', 6) +
        rect(270, 196, 16, 20, '#fff', 4) + dot(278, 196, 11, '#f6efe2') + dot(278, 196, 4, '#cbb99a'),
      front: () => shape('M62 300h276q0 72-60 78H122q-60-6-60-78Z', '#fff') + rect(52, 290, 296, 18, '#eef2f4', 9) + oval(104, 382, 16, 11, '#c9a15a') + oval(296, 382, 16, 11, '#c9a15a') +
        [[96, 292, 20], [124, 286, 15], [150, 294, 18], [250, 292, 17], [278, 285, 21], [308, 294, 15]].map(([x, y, r]) => dot(x, y, r, '#fff') + dot(x - r / 3, y - r / 3, r / 4, '#d6f1fb')).join('') + emoji(226, 294, '🦆', 34, 0, 'bob'),
      fx: () => [[100, 270], [140, 220], [255, 215], [300, 265], [200, 170], [125, 300], [285, 180], [215, 290]].map(([x, y], i) => `<g transform="translate(${x} ${y})"><g class="rise" style="animation-delay:${i * .18}s"><circle r="${10 + (i % 3) * 5}" fill="#fff" fill-opacity=".6" stroke="#7cc6e0" stroke-width="2"/></g></g>`).join(''),
    },
    bedroom: {
      icon: '🛏️', name: '臥室', action: '🌙 睡覺覺', id: 'sleep', reply: '呼嚕嚕……晚安，做個好夢。',
      back: () => wall('w-bed', '#d9d3f0', '#c8c0e8') + lamp(160, '#8f7bc4') + rect(-210, 90, 140, 206, '#a9713f', 10) + line('M-140 100V286', '#8a5a30', 4) + dot(-152, 195, 5, '#ffd45c') + dot(-128, 195, 5, '#ffd45c') + rect(450, 220, 150, 12, '#8a5a30', 4) + rect(462, 232, 10, 62, '#8a5a30') + rect(578, 232, 10, 62, '#8a5a30') + emoji(494, 218, '📚', 40) + emoji(560, 218, '🪴', 40) + sky(250, 54, 104, 100, true) + curtain(250, 54, 104, 100, '#8f7bc4') +
        line('M20 40q90 40 190 0', '#7a4f2b', 3) + [[40, 52], [80, 62], [120, 62], [160, 54]].map(([x, y], i) => dot(x, y + 6, 8, ['#ffd45c', '#f29b8a', '#8cd0b0', '#9fc6f0'][i])).join('') +
        floorBoards('#c69a73', '#b0825c') +
        rect(10, 160, 30, 150, '#8a5a30', 12) + rect(24, 232, 220, 66, '#fff', 20) + rect(40, 206, 74, 42, '#fdf6ff', 20) +
        rect(334, 232, 58, 62, '#a9713f', 8) + dot(363, 262, 4, '#ffd45c') + rect(359, 200, 8, 32, '#7a4f2b') + shape('M340 204l10-34h26l10 34Z', '#ffd45c') + oval(200, 360, 140, 28, '#a99bd6'),
      front: () => shape('M70 330q60-22 130-6t130 0v50q0 18-20 18H90q-20 0-20-18Z', '#f29bb5') + line('M84 346q56-14 116 0t116 0', '#ffd0de', 8) + emoji(112, 332, '🧸', 38),
      fx: () => rect(-1500, -900, 3400, 2100, 'rgba(30,30,80,.38)') + [[262, 220, 0, 26], [288, 190, .5, 34], [318, 156, 1, 44]].map(([x, y, d, s]) => `<g transform="translate(${x} ${y})"><g class="rise" style="animation-delay:${d}s"><text font-size="${s}" font-weight="700" fill="#fff">Z</text></g></g>`).join(''),
    },
    park: {
      icon: '🌳', name: '公園', action: '⚽ 玩球球', id: 'play', reply: '好好玩！再丟一次嘛～',
      back: () => rect(-1500, -900, 3400, 1185, '#bfe6f7') + cloud(-140, 90, 1.5) + cloud(520, 40, 1.7) + cloud(60, -90, 1.2) + cloud(330, -150, 1) + dot(334, 62, 30, '#ffd45c') + cloud(92, 66, 1.4) + cloud(228, 112, 1) +
        oval(70, 296, 190, 92, '#a9d487') + oval(330, 300, 190, 76, '#94c776') + oval(-260, 300, 260, 100, '#94c776') + oval(690, 300, 280, 110, '#a9d487') + rect(-1500, 280, 3400, 900, '#86bd66') + [-170, 500].map((x) => rect(x - 9, 210, 18, 90, '#8a5a30', 6) + dot(x, 180, 46, '#5f9e55') + dot(x - 30, 206, 28, '#6fae61') + dot(x + 30, 206, 28, '#6fae61')).join('') + shape('M150 400q10-70 60-116h22q-20 50 20 116Z', '#ead9ac') +
        rect(40, 190, 20, 108, '#8a5a30', 8) + dot(50, 158, 50, '#5f9e55') + dot(20, 190, 32, '#6fae61') + dot(84, 188, 34, '#6fae61') + [[34, 150], [66, 176], [58, 130]].map(([x, y]) => dot(x, y, 7, '#e8583f')).join('') +
        // 鞦韆
        line('M286 296l30-130h58l24 130', '#d9532f', 8) + `<g class="swinging">${line('M330 168v78M360 168v78', '#7a4f2b', 3)}${rect(322, 244, 46, 9, '#a9713f', 4)}</g>` +
        [[110, 318, '#fff'], [296, 352, '#ffd45c'], [54, 366, '#f29bb5'], [356, 326, '#fff'], [92, 384, '#ffd45c']].map(([x, y, c]) => [0, 72, 144, 216, 288].map((a) => `<ellipse cx="${x}" cy="${y - 6}" rx="4" ry="6" fill="${c}" transform="rotate(${a} ${x} ${y})"/>`).join('') + dot(x, y, 3.5, '#f0a030')).join('') +
        emoji(150, 150, '🦋', 28, 0, 'bob'),
      front: () => emoji(300, 386, '⚽', 40, 0, 'ball'),
      fx: () => [[120, 230, 0], [280, 220, .4], [200, 170, .8]].map(([x, y, d]) => emoji(x, y, '✨', 30, d, 'rise')).join(''),
    },
  };

  function room(key, m, stage) {
    const r = ROOMS[key];
    const pal = Scene.portrait(m, stage);
    pal.removeAttribute('class');
    // 浴缸和棉被會擋住下半身，怪獸站高一點
    const y = { bath: 142, bedroom: 166 }[key] || 188;
    for (const [k, v] of Object.entries({ x: 108, y, width: 184, height: 184, overflow: 'visible' })) pal.setAttribute(k, v);
    const box = document.createElement('div');
    box.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" class="room room-${key}" viewBox="${matchMedia('(min-width: 900px)').matches ? '0 -50 400 460' : '0 -120 400 660'}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${r.name}裡的${m.name}">${r.back()}${key === 'bath' || key === 'bedroom' ? '' : oval(200, 362, 66, 11, 'rgba(60,40,20,.18)')}<g class="buddy">${pal.outerHTML}</g>${r.front()}<g class="fx">${r.fx()}</g></svg>`;
    return box.firstChild;
  }

  // 只有房間、沒有怪獸，給其他分頁當背景
  function backdrop(key) {
    const box = document.createElement('div');
    box.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" class="room" viewBox="${matchMedia('(min-width: 900px)').matches ? '0 -50 400 460' : '0 -120 400 660'}" preserveAspectRatio="xMidYMid meet">${ROOMS[key].back()}</svg>`;
    return box.firstChild;
  }

  window.Rooms = { ROOMS, room, backdrop };
})();
