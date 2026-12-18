// 首頁的怪獸出遊地圖與怪獸繪圖
(function () {
  // [亮色, 暗色]
  const SKINS = [
    ['#ffb36b', '#e8590c'], ['#8be9ff', '#1c7ed6'], ['#b8f28a', '#2f9e44'], ['#ffa8d2', '#d6336c'],
    ['#c9b0ff', '#6741d9'], ['#ffe780', '#f08c00'], ['#80ffe0', '#0c8599'], ['#ff9d9d', '#e03131'],
  ];
  const BODIES = [
    'M100 48C150 48 176 85 176 125S145 188 100 188 24 165 24 125 50 48 100 48Z', // 圓滾滾
    'M100 40C136 40 152 66 152 105V165Q152 188 128 188H72Q48 188 48 165V105C48 66 64 40 100 40Z', // 高個子
    'M58 56H142Q170 56 170 84V160Q170 188 142 188H58Q30 188 30 160V84Q30 56 58 56Z', // 方塊機器
    'M100 46C145 46 165 80 165 125V188L143 172 122 188 100 172 78 188 57 172 35 188V125C35 80 55 46 100 46Z', // 小幽靈
    'M100 42C115 80 178 100 178 142S145 188 100 188 22 172 22 142 85 80 100 42Z', // 水滴
    'M100 45C125 45 130 66 150 70S185 100 170 125 182 175 150 184 120 175 100 188 55 190 45 168 15 140 30 115 30 75 55 72 75 45 100 45Z', // 毛球
  ];
  const TOPS = [
    (c) => `<path d="M80 60Q70 28 52 24M120 60Q130 28 148 24" stroke="${c}" stroke-width="7" fill="none" stroke-linecap="round"/><circle cx="52" cy="24" r="11" fill="#ffd45c"/><circle cx="148" cy="24" r="11" fill="#ffd45c"/>`,
    (c) => `<path d="M52 82L42 20 90 58ZM148 82L158 20 110 58Z" fill="${c}"/>`,
    (c) => `<circle cx="52" cy="62" r="26" fill="${c}"/><circle cx="148" cy="62" r="26" fill="${c}"/><circle cx="52" cy="62" r="13" fill="#fff" opacity=".35"/><circle cx="148" cy="62" r="13" fill="#fff" opacity=".35"/>`,
    () => '<path d="M100 60Q98 38 100 28" stroke="#4f8a34" stroke-width="7" fill="none"/><path d="M100 30Q72 4 56 24Q76 44 100 30ZM100 30Q128 4 144 24Q124 44 100 30Z" fill="#7cb84a"/>',
    () => '<path d="M100 62V28" stroke="#4f8a34" stroke-width="7"/>' + [0, 72, 144, 216, 288].map((a) => `<ellipse cx="100" cy="10" rx="10" ry="14" fill="#fff" transform="rotate(${a} 100 26)"/>`).join('') + '<circle cx="100" cy="26" r="10" fill="#ffb627"/>',
  ];
  // 草帽畫在身體之上
  const HAT = '<path d="M62 68Q64 22 100 22T138 68Z" fill="#f2c55c"/><ellipse cx="100" cy="68" rx="66" ry="13" fill="#e0a93b"/><path d="M65 56Q100 66 135 56" stroke="#c0492f" stroke-width="9" fill="none"/>';

  const eye = (x, y, r) => `<g class="blink"><circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/><circle cx="${x}" cy="${y + 2}" r="${r * 0.62}" fill="#3a2415"/><circle cx="${x + r * 0.28}" cy="${y - r * 0.22}" r="${r * 0.22}" fill="#fff"/></g>`;
  const FACES = [
    () => eye(100, 105, 30),
    () => eye(74, 108, 20) + eye(126, 108, 20),
    () => eye(62, 112, 15) + eye(100, 96, 18) + eye(138, 112, 15),
    // 瞇瞇笑眼
    () => '<path d="M58 110Q76 90 94 110M106 110Q124 90 142 110" stroke="#3a2415" stroke-width="8" fill="none" stroke-linecap="round"/>',
  ];
  const MOUTHS = [
    '<path d="M78 142Q100 166 122 142" stroke="#3a2415" stroke-width="6" fill="none" stroke-linecap="round"/>',
    '<path d="M76 140H124Q120 168 100 168T76 140Z" fill="#3a2415"/><path d="M84 140L90 150 96 140ZM104 140L110 150 116 140Z" fill="#fff"/>',
    '<ellipse cx="100" cy="150" rx="11" ry="13" fill="#3a2415"/>',
  ];

  function monster(i) {
    // 用互質的步距混搭部件，避免相鄰怪獸太像
    const [light, dark] = SKINS[(i * 3) % SKINS.length];
    const id = `skin${i}`;
    return `<svg viewBox="0 0 200 200" aria-hidden="true">
      <defs><radialGradient id="${id}" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></radialGradient></defs>
      ${TOPS[(i * 7) % TOPS.length](dark)}
      <path d="${BODIES[(i * 5) % BODIES.length]}" fill="url(#${id})"/>
      <ellipse cx="68" cy="78" rx="18" ry="10" fill="#fff" opacity=".35" transform="rotate(-35 68 78)"/>
      <circle cx="52" cy="140" r="9" fill="#ff6b9a" opacity=".55"/><circle cx="148" cy="140" r="9" fill="#ff6b9a" opacity=".55"/>
      ${FACES[(i * 3 + Math.floor(i / 4)) % FACES.length]()}
      ${MOUTHS[(i * 2 + Math.floor(i / 3)) % MOUTHS.length]}
      ${i % 4 === 1 ? HAT : ''}
    </svg>`;
  }

  // 一隻放在 400x300 園區裡的怪獸。anim 是外層的遊玩動作
  let serial = 100;
  const at = (x, y, size, anim = 'hop', delay = 0) => {
    const i = serial++;
    const inner = monster(i).replace('<svg ', `<svg x="${-size / 2}" y="${-size / 2}" width="${size}" height="${size}" overflow="visible" `);
    return `<g transform="translate(${x} ${y})"><g class="play ${anim}" style="--d:${delay}s"><g class="pal">${inner}</g></g></g>`;
  };
  const line = (d, color, width = 5) => `<path d="${d}" stroke="${color}" stroke-width="${width}" fill="none" stroke-linecap="round"/>`;

  const shape = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
  const rect = (x, y, w, h, fill, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
  const dot = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
  const ground = (fill) => `<ellipse cx="200" cy="240" rx="195" ry="42" fill="${fill}"/>`;

  // [景點名稱, 畫法]。畫布 400x300，下方留給路牌
  const SPOTS = [
    ['阿里山小火車', () => ground('#8fbc6a') + dot(300, 70, 34, '#ff9a4d') + shape('M10 235L120 70 230 235Z', '#5d8f6b') + shape('M130 235L260 100 390 235Z', '#78a87a') +
      line('M15 238H385', '#6b4a2f', 7) + `<g class="play chug">${at(112, 152, 54, 'still')}${at(180, 152, 54, 'still')}${at(262, 140, 58, 'still')}${rect(80, 170, 140, 50, '#d9432f', 10)}${rect(224, 156, 82, 64, '#b83222', 10)}${rect(286, 130, 16, 30, '#4a3426', 4)}${rect(92, 184, 116, 10, '#ffe1a3', 4)}${[105, 140, 190, 245, 285].map((x) => dot(x, 224, 13, '#3b2c22')).join('')}</g>`],
    ['日月潭遊船', () => shape('M5 200Q80 70 170 175Q250 80 395 200Z', '#79a86f') + `<ellipse cx="200" cy="225" rx="195" ry="52" fill="#6fc0d6"/>` +
      `<g class="play ride">${at(140, 158, 62, 'still')}${at(205, 150, 68, 'still')}${at(270, 158, 62, 'still')}${shape('M85 182H325L292 232H120Z', '#fff')}${rect(100, 194, 208, 12, '#d9432f', 4)}</g>` + line('M30 240q20-10 40 0t40 0M280 250q20-10 40 0t40 0', '#fff', 4)],
    ['泡溫泉', () => ground('#b5a58f') + `<ellipse cx="200" cy="205" rx="160" ry="55" fill="#8fd6d0"/>` + at(120, 178, 70, 'floaty') + at(205, 190, 78, 'floaty', -1.2) + at(288, 176, 68, 'floaty', -2.1) +
      `<ellipse cx="200" cy="222" rx="150" ry="30" fill="#8fd6d0" opacity=".85"/>` + [55, 100, 300, 345].map((x, i) => `<ellipse cx="${x}" cy="${232 - (i % 3) * 14}" rx="34" ry="22" fill="#a89883"/>`).join('') +
      [130, 200, 270].map((x, i) => `<g class="play steam" style="--d:${-i}s">${line(`M${x} 125q-18-22 0-42t0-42`, '#fff', 8)}</g>`).join('')],
    ['櫻花野餐', () => ground('#a9cf7a') + [[70, 105], [330, 95]].map(([x, y]) => rect(x - 9, y + 20, 18, 120, '#8a5a3c', 6) + dot(x, y, 48, '#ffb7cf') + dot(x - 34, y + 24, 32, '#ffc9da') + dot(x + 34, y + 22, 34, '#ffa6c3')).join('') +
      shape('M95 240L140 195H265L310 240Z', '#e8604c') + line('M130 205H275M112 224H292M175 195L160 240M230 195L245 240', '#ffd9c9', 4) + at(150, 182, 66, 'wiggle') + at(258, 182, 66, 'hop', -0.6) + dot(203, 222, 13, '#fff') +
      [[120, 60], [200, 100], [265, 55]].map(([x, y], i) => `<g class="play petal" style="--d:${-i * 1.3}s">${dot(x, y, 7, '#ff9cbc')}</g>`).join('')],
    ['熱鬧老街', () => ground('#c9b79a') + [[45, '#e9a15b'], [150, '#d9755b'], [255, '#c9a24b']].map(([x, c]) => rect(x, 95, 100, 140, c, 6) + shape(`M${x - 10} 100L${x + 50} 58 ${x + 110} 100Z`, '#7a4a35') + rect(x + 18, 115, 64, 34, '#fff3d6', 4) + rect(x + 25, 170, 50, 65, '#6b3f2a', 4)).join('') +
      line('M40 92Q200 135 360 92', '#6b3f2a', 3) + [80, 140, 200, 260, 320].map((x, i) => `<g class="play floaty" style="--d:${-i * 0.5}s"><ellipse cx="${x}" cy="${118 + (2 - Math.abs(i - 2)) * 6}" rx="14" ry="17" fill="#e23b2e"/></g>`).join('') + at(105, 222, 58) + at(205, 230, 62, 'hop', -0.4) + at(305, 222, 58, 'wiggle')],
    ['海邊燈塔', () => `<ellipse cx="200" cy="225" rx="195" ry="52" fill="#58b4d1"/>` + `<ellipse cx="170" cy="248" rx="165" ry="30" fill="#f2d79b"/>` + shape('M285 225L298 70H340L353 225Z', '#fff') + shape('M295 115H343L346 145H292Z M290 175H348L351 205H287Z', '#d9432f') + rect(296, 48, 46, 24, '#ffd45c', 4) + shape('M290 50L319 22 348 50Z', '#d9432f') +
      line('M95 150V245', '#8a5a3c', 6) + shape('M35 160Q95 80 155 160Z', '#ff8f4d') + at(95, 215, 64, 'wiggle') + at(200, 220, 60, 'bounce')],
    ['太魯閣峽谷', () => shape('M0 245L25 55 80 90 125 40 150 245Z', '#9aa89a') + shape('M250 245L285 45 325 85 375 50 400 245Z', '#87978a') + shape('M110 255Q200 150 200 120Q215 190 300 255Z', '#6fc0d6') +
      line('M90 165Q200 115 310 165', '#c9362a', 12) + line('M110 178V158M155 160V142M200 154V136M245 160V142M290 178V158', '#c9362a', 6) + at(150, 118, 52, 'wiggle') + at(240, 118, 52, 'hop') + at(60, 232, 56) + at(345, 232, 56, 'hop', -0.5)],
    ['池上稻田', () => shape('M0 170Q100 90 210 160Q300 100 400 170Z', '#86ac78') + shape('M5 165H395L385 250H15Z', '#ecc04a') + line('M30 190H370M40 215H360M55 238H345', '#c99a28', 4) + rect(292, 105, 18, 90, '#8a5a3c', 6) + dot(301, 92, 48, '#4f8a4a') +
      `<g class="play chug">${dot(115, 232, 26, 'none')}${line('M89 232a26 26 0 1 0 52 0a26 26 0 1 0-52 0M179 232a26 26 0 1 0 52 0a26 26 0 1 0-52 0M115 232L148 196H195L205 232M148 196L162 232H115', '#3b2c22', 6)}${at(160, 168, 66, 'still')}</g>` + at(320, 225, 58)],
  ];

  const sign = (name) => `${rect(188, 268, 24, 30, '#8a5a2b', 4)}${rect(200 - name.length * 19 - 14, 248, name.length * 38 + 28, 48, '#fff3d6', 14)}<text x="200" y="283" text-anchor="middle" font-size="34" font-weight="700" fill="#5a3a1c">${name}</text>`;

  // 天空與遠山
  function backdrop() {
    const cloud = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><g class="drift"><path d="M-60 20a26 26 0 0 1 8-50a34 34 0 0 1 62-10a28 28 0 0 1 44 22a21 21 0 0 1-4 38Z" fill="#fff"/></g></g>`;
    return `<svg class="backdrop" viewBox="0 0 1000 600" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <path d="M0 230L110 90 210 190 330 60 470 200 600 80 740 195 860 70 1000 200V600H0Z" fill="#a9c8cf"/>
      <path d="M0 250Q150 150 320 235T660 220T1000 230V600H0Z" fill="#b9d6a0"/><path d="M0 370Q260 300 520 380T1000 360V600H0Z" fill="#cfe0a4"/>
      <path d="M500 330C300 320 120 250 170 175S420 120 500 140S870 110 850 190S900 330 830 350S900 520 820 530S560 500 500 545S200 560 170 515S90 370 170 345S400 390 500 330" stroke="#f3e2bd" stroke-width="26" fill="none" stroke-linecap="round"/>
      <path d="M500 330C300 320 120 250 170 175S420 120 500 140S870 110 850 190S900 330 830 350S900 520 820 530S560 500 500 545S200 560 170 515S90 370 170 345S400 390 500 330" stroke="#b28a55" stroke-width="3" stroke-dasharray="10 14" fill="none"/>
      ${cloud(250, 55, 0.9)}${cloud(720, 45, 0.75)}${cloud(960, 120, 0.6)}</svg>`;
  }

  // 中央入口：遊覽車
  function bus() {
    serial = 200;
    return `<svg viewBox="0 0 360 170" aria-hidden="true">${rect(30, 40, 300, 100, '#f08a3c', 26)}${rect(30, 108, 300, 16, '#fff3d6')}${[48, 108, 168, 228].map((x) => rect(x, 55, 52, 46, '#cdeeff', 10)).join('')}${[74, 134, 194, 254].map((x, i) => at(x, 84, 42, 'hop', -i * 0.3)).join('')}${rect(288, 55, 32, 70, '#cdeeff', 10)}${dot(95, 142, 22, '#3b2c22')}${dot(95, 142, 9, '#ddd')}${dot(265, 142, 22, '#3b2c22')}${dot(265, 142, 9, '#ddd')}${rect(120, 18, 120, 26, '#d9432f', 12)}<text x="180" y="37" text-anchor="middle" font-size="17" fill="#fff">怪獸旅行團</text></svg>`;
  }

  // 把所有設施放進同一片場地，gate 是正中央的入口
  function park(gate) {
    serial = 100;
    const field = document.createElement('div');
    field.className = 'park';
    field.innerHTML = backdrop();
    SPOTS.forEach(([name, draw], i) => {
      const ride = document.createElement('div');
      ride.className = `ride-spot r${i}`;
      ride.innerHTML = `<svg viewBox="0 0 400 300" overflow="visible" role="img" aria-label="${name}">${draw()}${sign(name)}</svg>`;
      field.append(ride);
    });
    gate.insertAdjacentHTML('afterbegin', bus());
    field.append(gate);
    field.onclick = (event) => {
      const pal = event.target.closest('.pal');
      if (!pal) return;
      pal.classList.remove('jump');
      void pal.getBBox();
      pal.classList.add('jump');
    };
    return field;
  }

  // 玩家自己的怪獸：沿用同一套部件，依存檔的特徵組合
  const OWN = { '#ff9147': 0, '#7cc8ee': 1, '#6fae45': 2, '#f48fb1': 3, '#9b7ede': 4 };
  let drawn = 0;
  function portrait(m, stage) {
    const [light, dark] = SKINS[OWN[m.color] ?? 0];
    const id = `own${drawn++}`;
    const top = TOPS[{ antenna: 0, horn: 1, ear: 2 }[m.top] ?? 0](dark);
    const body = BODIES[m.body === 'round' ? 0 : 1];
    const cheeks = stage >= 1 ? '<circle cx="54" cy="140" r="9" fill="#ff6b9a" opacity=".65"/><circle cx="146" cy="140" r="9" fill="#ff6b9a" opacity=".65"/>' : '';
    const wings = stage >= 2 ? `<path d="M45 120Q0 60 4 155Q22 142 45 160ZM155 120Q200 60 196 155Q178 142 155 160Z" fill="${light}" opacity=".75"/>` : '';
    const crown = stage >= 2 ? '<path d="M72 54L74 20 89 40 100 12 111 40 126 20 128 54Z" fill="#ffd23f" stroke="#fff" stroke-width="3"/>' : '';
    const box = document.createElement('div');
    box.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" class="monster" viewBox="0 0 200 200" width="200" height="200" role="img" aria-label="你的怪獸"><defs><radialGradient id="${id}" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="${light}"/><stop offset="1" stop-color="${dark}"/></radialGradient></defs>${wings}${top}<path d="${body}" fill="url(#${id})"/><ellipse cx="72" cy="78" rx="16" ry="9" fill="#fff" opacity=".35" transform="rotate(-35 72 78)"/>${cheeks}${FACES[m.eyes === 3 ? 2 : 1]()}${MOUTHS[0]}${crown}</svg>`;
    return box.firstChild;
  }

  // ---------- 出遊畫面 ----------
  // 玩家的怪獸放進場景裡
  function own(m, stage, x, y, size) {
    const svg = portrait(m, stage);
    svg.removeAttribute('class');
    for (const [k, v] of Object.entries({ x, y, width: size, height: size, overflow: 'visible' })) svg.setAttribute(k, v);
    return svg.outerHTML;
  }
  const text = (x, y, value, size, fill) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="700" fill="${fill}">${value}</text>`;
  const cloudAt = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><g class="drift"><path d="M-60 20a26 26 0 0 1 8-50a34 34 0 0 1 62-10a28 28 0 0 1 44 22a21 21 0 0 1-4 38Z" fill="#fff"/></g></g>`;
  const bird = (x, y, d) => `<g class="play floaty" style="--d:${d}s">${line(`M${x - 12} ${y}q6-8 12 0q6-8 12 0`, '#5a4a3a', 3)}</g>`;
  const bloom = (x, y, c) => [0, 72, 144, 216, 288].map((a) => `<ellipse cx="${x}" cy="${y - 5}" rx="3.5" ry="5.5" fill="${c}" transform="rotate(${a} ${x} ${y})"/>`).join('') + dot(x, y, 3, '#ffc93c');
  const flower = bloom;

  // 各景點的天空、地面、點綴與怪獸手上的東西
  const EXTRA = [
    { sky: ['#ffd9a8', '#cdeaf5'], land: '#8fbc6a', prop: () => line('M0 0V62', '#8a5a2b', 7) + dot(0, 0, 7, '#8a5a2b'),
      more: () => [25, 60, 345, 380].map((x, i) => shape(`M${x} ${150 + (i % 2) * 14}l-22 62h44Z`, '#3f7a52')).join('') },
    { sky: ['#a8d8f0', '#e8f6fb'], land: '#9ccb78', prop: () => rect(-20, 18, 40, 28, '#4a4a55', 6) + dot(0, 32, 9, '#cdeeff'), more: () => bird(120, 50, -1) + bird(290, 65, -2) },
    { sky: ['#f6d3c0', '#e6f1f4'], land: '#b5a58f', prop: () => rect(-24, 20, 48, 20, '#fff', 6) + line('M-14 22V38M14 22V38', '#ff8f8f', 5),
      more: () => [30, 52, 358, 380].map((x) => rect(x, 100, 11, 130, '#7fa65a', 5) + line(`M${x} 140h11M${x} 180h11`, '#5d823f', 3)).join('') },
    { sky: ['#bfe2f7', '#ffeef4'], land: '#a9cf7a', prop: () => line('M0 20V58', '#4f8a34', 5) + bloom(0, 14, '#ff9cbc'),
      more: () => Array.from({ length: 14 }, (_, i) => `<g class="play petal" style="--d:${-(i % 7) * 0.6}s">${dot(20 + i * 27, 30 + ((i * 41) % 90), 5, '#ff9cbc')}</g>`).join('') },
    { sky: ['#ffc58f', '#ffe9c4'], land: '#c9b79a', prop: () => line('M0 0V64', '#8a5a2b', 5) + [6, 22, 38].map((y) => dot(0, y, 11, '#d9362a')).join(''),
      more: () => [[95, '茶'], [200, '餅'], [305, '冰']].map(([x, v]) => rect(x - 18, 128, 36, 36, '#7a3b2a', 6) + text(x, 154, v, 24, '#ffe9b8')).join('') +
        [0, 1, 2, 3, 4, 5, 6, 7].map((i) => `<ellipse cx="${30 + i * 50}" cy="${262 + (i % 2) * 9}" rx="19" ry="6" fill="#b09a7c"/>`).join('') },
    { sky: ['#8fd0f0', '#fdf0d0'], land: '#f2d79b', prop: () => `<circle cx="0" cy="36" r="21" fill="none" stroke="#ff7d6b" stroke-width="13"/><circle cx="0" cy="36" r="21" fill="none" stroke="#fff" stroke-width="13" stroke-dasharray="17 16"/>`,
      more: () => bird(70, 55, 0) + bird(180, 38, -1.5) + dot(330, 255, 13, '#fff') + line('M318 255h24M330 242v26', '#ff7d6b', 4) },
    { sky: ['#b5dcee', '#eef6f1'], land: '#a8b89a', prop: () => line('M0 0V62', '#8a5a2b', 7) + dot(0, 0, 7, '#8a5a2b'), more: () => bird(140, 45, -0.5) + bird(250, 70, -2) },
    { sky: ['#a8d8f0', '#fff3cf'], land: '#d9c067', prop: () => line('M0 62Q-4 30 6 6', '#c48f26', 5) + [8, 18, 28].map((y) => `<ellipse cx="9" cy="${y}" rx="5" ry="9" fill="#ecc04a"/>`).join(''),
      more: () => bird(90, 60, -1) + bird(210, 40, -2.2) },
  ];

  let views = 0;
  // 一幅景點畫：背景、景點、點綴
  function landscape(index) {
    serial = 300 + 20 * views++;
    const { sky, land, more } = EXTRA[index];
    const id = `sky${views}`;
    return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sky[0]}"/><stop offset="1" stop-color="${sky[1]}"/></linearGradient></defs>
      <rect width="400" height="300" fill="url(#${id})"/>${dot(355, 38, 22, '#ffd45c')}${cloudAt(75, 45, 0.6)}${cloudAt(255, 32, 0.45)}
      ${shape('M0 190Q70 110 150 175T310 160T400 170V300H0Z', '#a9c8a8')}${shape('M0 228Q200 200 400 228V300H0Z', land)}
      <g transform="translate(0 -6)">${SPOTS[index][1]()}</g>${more()}
      ${[14, 150, 262, 388].map((x, i) => flower(x, 286 - (i % 2) * 8, ['#fff', '#ff9cbc', '#ffe07a', '#fff'][i])).join('')}`;
  }
  const traveller = (index, m, stage) => `${own(m, stage, 14, 198, 94)}<g transform="translate(122 226)">${EXTRA[index].prop()}</g>`;

  function frame(inner, label, className) {
    const box = document.createElement('div');
    box.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" class="${className}" viewBox="0 0 400 300" width="400" height="300" role="img" aria-label="${label}">${inner}</svg>`;
    return box.firstChild;
  }

  const wheel = (x, y) => `<g transform="translate(${x} ${y})"><g class="wheel">${dot(0, 0, 21, '#3b2c22')}${dot(0, 0, 10, '#ddd')}${line('M-9 0H9M0-9V9', '#777', 3)}</g></g>`;
  // 遊覽車，自己的怪獸坐第一個窗
  const coach = (m, stage) => `${rect(60, 150, 260, 92, '#f08a3c', 24)}${rect(60, 208, 260, 14, '#fff3d6')}${[76, 134, 192].map((x) => rect(x, 164, 50, 40, '#cdeeff', 9)).join('')}${rect(268, 164, 40, 62, '#cdeeff', 9)}${at(101, 188, 38, 'hop')}${at(159, 188, 38, 'hop', -0.4)}${own(m, stage, 194, 164, 46)}${wheel(115, 244)}${wheel(268, 244)}`;

  // 景點畫面。arriving 時遊覽車開進來，怪獸下車
  function spot(index, m, stage, arriving = false) {
    const bus = arriving ? `<g class="bus-in">${coach(m, stage)}</g>` : '';
    const me = `<g class="${arriving ? 'get-off' : ''}"><g class="${arriving ? 'play hop' : ''}">${traveller(index, m, stage)}</g></g>`;
    return frame(landscape(index) + bus + me, `${SPOTS[index][0]}風景`, arriving ? 'view arriving' : 'view');
  }

  // 路上：景色往後跑，遊覽車前進
  function ride(m, stage, place) {
    serial = 600;
    const strip = (draw, className) => `<g class="${className}">${draw(0)}${draw(400)}</g>`;
    const hills = (o) => `<path d="M${o} 200L${o + 80} 90 ${o + 160} 180 ${o + 260} 70 ${o + 400} 200Z" fill="#9dbfb4"/>`;
    const trees = (o) => [30, 150, 235, 345].map((x, i) => rect(o + x - 5, 205, 10, 36, '#8a5a2b') + dot(o + x, 195 - (i % 2) * 8, 24 + (i % 2) * 6, i % 2 ? '#ffb7cf' : '#5f9e55')).join('');
    const marks = (o) => [10, 110, 210, 310].map((x) => rect(o + x, 270, 50, 7, '#fff3d6', 3)).join('');
    return frame(`<rect width="400" height="300" fill="#bfe2f2"/>${dot(340, 50, 26, '#ffd45c')}${cloudAt(90, 55, 0.7)}${cloudAt(260, 90, 0.5)}
      ${strip(hills, 'scroll slow')}${rect(0, 195, 400, 60, '#b9d6a0')}${strip(trees, 'scroll')}${rect(0, 250, 400, 50, '#8d8478')}${strip(marks, 'scroll fast')}
      <g class="signpost">${rect(176, 80, 8, 80, '#8a5a2b')}${rect(180 - place.length * 14 - 12, 56, place.length * 28 + 24, 42, '#2f6b4f', 10)}${text(180, 86, place, 28, '#fff')}</g>
      <g class="bumpy">${coach(m, stage)}</g>`, `往${place}的路上`, 'view riding');
  }

  // 全螢幕的搭車背景：景色往後跑，一車怪獸在路上前進
  function rideBackdrop() {
    serial = 700;
    const strip = (draw, className) => `<g class="${className}">${draw(0)}${draw(1000)}</g>`;
    const hills = (o) => `<path d="M${o} 330L${o + 140} 180 ${o + 280} 300 ${o + 440} 130 ${o + 600} 290 ${o + 760} 170 ${o + 1000} 330V440H${o}Z" fill="#a9c8cf"/><path d="M${o} 380Q${o + 250} 270 ${o + 500} 360T${o + 1000} 360V440H${o}Z" fill="#b9d6a0"/>`;
    const trees = (o) => [60, 210, 380, 520, 690, 860, 950].map((x, i) => rect(o + x - 6, 392, 12, 52, '#8a5a2b') + dot(o + x, 376 - (i % 2) * 10, 34 + (i % 3) * 5, ['#5f9e55', '#ffb7cf', '#7fb069'][i % 3])).join('');
    const marks = (o) => [20, 220, 420, 620, 820].map((x) => rect(o + x, 528, 110, 10, '#fff3d6', 5)).join('');
    const cloud = (x, y, k) => cloudAt(x, y, k);
    const coachAll = `${rect(60, 150, 260, 92, '#f08a3c', 24)}${rect(60, 208, 260, 14, '#fff3d6')}${[76, 134, 192].map((x) => rect(x, 164, 50, 40, '#cdeeff', 9)).join('')}${rect(268, 164, 40, 62, '#cdeeff', 9)}${at(101, 188, 38, 'hop')}${at(159, 188, 38, 'hop', -0.4)}${at(217, 188, 38, 'hop', -0.8)}${wheel(115, 244)}${wheel(268, 244)}`;
    // 寬螢幕把車開到右邊，不被問答卡片擋住；手機放在畫面下方
    const wide = matchMedia('(min-width: 700px)').matches;
    const box = document.createElement('div');
    box.className = 'backdrop ride-bg';
    box.setAttribute('aria-hidden', 'true');
    box.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 600" preserveAspectRatio="xMidYMax slice"><defs><linearGradient id="ride-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe2f2"/><stop offset="1" stop-color="#eaf5ec"/></linearGradient></defs>
      <rect width="1000" height="600" fill="url(#ride-sky)"/>${dot(840, 110, 50, '#ffd45c')}${cloud(150, 100, 1.3)}${cloud(520, 160, 0.9)}${cloud(780, 230, 1)}
      ${strip(hills, 'scroll-wide slow')}${rect(0, 440, 1000, 160, '#b9d6a0')}${strip(trees, 'scroll-wide')}${rect(0, 470, 1000, 130, '#8d8478')}${strip(marks, 'scroll-wide fast')}
      <g transform="${wide ? 'translate(704 300) scale(0.9)' : 'translate(310 276) scale(1)'}"><g class="bumpy">${coachAll}</g></g></svg>`;
    return box;
  }

  window.Scene = { park, portrait, spot, ride, rideBackdrop };
})();
