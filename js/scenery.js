/* 바당클린맵 최종 발표 - 코드로 그리는 종이 풍경
   해안(.coast), 드론(.drone), 쓰레기 조각(.trash)을 SVG로 채운다. show.js보다 먼저 실행한다. */
(() => {
  "use strict";

  // 물결 모양의 윗선을 가진 띠
  function wave(y, amp, len, phase = 0) {
    let d = `M ${-300 + phase} ${y} q ${len / 4} ${-amp} ${len / 2} 0`;
    for (let x = -300 + phase + len / 2; x < 2800; x += len / 2) d += ` t ${len / 2} 0`;
    return d + " L 2800 1200 L -300 1200 Z";
  }

  function coastSvg() {
    return `
<svg viewBox="0 0 2400 1080" preserveAspectRatio="none" aria-hidden="true">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#DDF3F7"/><stop offset="1" stop-color="#FBFDFB"/>
    </linearGradient>
  </defs>
  <rect x="-300" y="0" width="3000" height="700" fill="url(#sky)"/>
  <g class="sun">
    <circle cx="1960" cy="170" r="128" fill="#FFE9A6" opacity=".55"/>
    <circle cx="1960" cy="170" r="88" fill="#FFD25A"/>
  </g>
  <g class="cloud" fill="#FFFFFF">
    <path d="M520 190h250a44 44 0 0 0 0-88 60 60 0 0 0-112-22 70 70 0 0 0-128 38 36 36 0 0 0-10 72z" filter="drop-shadow(0 8px 6px rgba(11,46,74,.12))"/>
  </g>
  <g class="cloud c2" fill="#FFFFFF">
    <path d="M1330 250h200a36 36 0 0 0 0-72 50 50 0 0 0-92-18 56 56 0 0 0-104 30 30 30 0 0 0-4 60z" filter="drop-shadow(0 8px 6px rgba(11,46,74,.12))"/>
  </g>
  <!-- 먼 오름과 섬 -->
  <path class="depth" d="M150 500 C 520 470, 760 330, 1010 300 C 1100 290, 1150 292, 1230 304 C 1500 340, 1760 470, 2250 500 Z" fill="#B9DFD2"/>
  <path d="M960 318 C 1020 296, 1180 292, 1260 314 C 1200 322, 1030 326, 960 318 Z" fill="#DDF0E8"/>
  <path class="depth" d="M-100 510 C 200 480, 420 430, 640 440 C 820 448, 980 494, 1200 506 L 1200 540 L -100 540 Z" fill="#8FCDB8"/>
  <!-- 바다: 네 겹의 색종이 -->
  <path class="depth w1" d="${wave(492, 14, 360)}" fill="#A6E0E0"/>
  <path class="depth w2" d="${wave(566, 18, 420, 90)}" fill="#6CCBD0"/>
  <path class="depth w3" d="${wave(648, 20, 480, 40)}" fill="#34B0BB"/>
  <path class="depth w4" d="${wave(732, 22, 520, 150)}" fill="#0E8C9B"/>
  <!-- 현무암 갯바위 -->
  <g class="depth">
    <path d="M250 852 l40 -84 l92 -38 l86 30 l58 -22 l74 52 l36 62 z" fill="#4A535B"/>
    <path d="M290 768 l92 -38 l86 30 l-70 22 l-62 -8 z" fill="#69747D"/>
    <path d="M1830 846 l46 -70 l80 -44 l110 24 l70 58 l40 32 z" fill="#4A535B"/>
    <path d="M1876 776 l80 -44 l110 24 l-96 18 z" fill="#69747D"/>
    <path d="M2060 850 l30 -40 l66 -12 l52 52 z" fill="#3B434A"/>
  </g>
  <!-- 흰 물거품과 모래 -->
  <path class="w2" d="${wave(806, 12, 400, 60)}" fill="#FFFFFF"/>
  <path class="depth" d="${wave(826, 10, 620, 200)}" fill="#F6EBCF"/>
  <path d="${wave(930, 8, 700, 80)}" fill="#F1E2BD" opacity=".7"/>
</svg>`;
  }
  document.querySelectorAll(".coast").forEach((el) => { el.innerHTML = coastSvg(); });

  // 드론(앞에서 본 모습). 프로펠러는 두 장을 번갈아 보여 돌아가는 것처럼 만든다.
  const droneSvg = `
<div class="hover"><svg viewBox="0 0 300 170" aria-hidden="true">
  <g class="p1" fill="#0B2E4A" opacity=".85">
    <ellipse cx="52" cy="38" rx="50" ry="6"/><ellipse cx="248" cy="38" rx="50" ry="6"/>
  </g>
  <g class="p2" fill="#0B2E4A" opacity=".55">
    <ellipse cx="52" cy="38" rx="22" ry="5"/><ellipse cx="248" cy="38" rx="22" ry="5"/>
  </g>
  <rect x="44" y="40" width="16" height="26" rx="5" fill="#24292E"/><rect x="240" y="40" width="16" height="26" rx="5" fill="#24292E"/>
  <path d="M40 62 h220 a8 8 0 0 1 0 16 h-70 l-12 10 h-56 l-12 -10 h-70 a8 8 0 0 1 0 -16z" fill="#0B2E4A"/>
  <rect x="100" y="50" width="100" height="52" rx="20" fill="#FFFDF8"/>
  <rect x="100" y="50" width="100" height="20" rx="10" fill="#0E8C9B"/>
  <circle cx="150" cy="112" r="22" fill="#24292E"/><circle cx="150" cy="112" r="11" fill="#5BB8F5"/><circle cx="145" cy="107" r="4" fill="#fff"/>
  <path d="M106 100 l-18 44 M194 100 l18 44 M76 146 h28 M196 146 h28" stroke="#24292E" stroke-width="7" stroke-linecap="round" fill="none"/>
</svg></div>`;
  document.querySelectorAll(".drone").forEach((el) => { el.innerHTML = droneSvg; });

  // 쓰레기 조각: 분류 색을 그대로 쓴다(플라스틱 노랑, 부표 하늘색, 폐어구 주황, 모자반 갈색)
  const trash = {
    bottle: `<svg viewBox="0 0 120 70"><g transform="rotate(-14 60 35)"><rect x="18" y="20" width="74" height="32" rx="12" fill="#F2C230"/><rect x="88" y="28" width="18" height="16" rx="4" fill="#D9A91C"/><rect x="34" y="20" width="22" height="32" fill="#FFF3B0"/></g></svg>`,
    cap: `<svg viewBox="0 0 70 60"><path d="M10 34 l14 -22 h24 l12 22 l-10 16 h-30z" fill="#F2C230"/><path d="M24 12 h24 l5 10 h-35z" fill="#FFE27A"/></svg>`,
    buoy: `<svg viewBox="0 0 100 100"><circle cx="50" cy="52" r="38" fill="#5BB8F5"/><path d="M14 44 a38 38 0 0 1 72 0 a80 30 0 0 0 -72 0z" fill="#BFE4F7"/><rect x="44" y="6" width="12" height="16" rx="4" fill="#3A8FCB"/></svg>`,
    net: `<svg viewBox="0 0 150 90"><path d="M10 60 q20 -50 60 -34 t70 -6 l-6 50 q-60 22 -118 4z" fill="#F27A30"/><path d="M30 34 l18 44 M58 26 l14 56 M88 30 l8 52 M116 24 l4 52 M16 52 q60 -18 122 -8 M20 68 q56 -12 114 -4" stroke="#B9531A" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`,
    rope: `<svg viewBox="0 0 130 70"><path d="M10 50 q20 -44 44 -14 t40 -4 t28 -14" stroke="#F27A30" stroke-width="13" fill="none" stroke-linecap="round"/><path d="M10 50 q20 -44 44 -14 t40 -4 t28 -14" stroke="#B9531A" stroke-width="3" fill="none" stroke-dasharray="6 10" stroke-linecap="round"/></svg>`,
    weed: `<svg viewBox="0 0 170 80"><path d="M8 58 q18 -40 46 -22 q20 -30 44 -6 q26 -22 40 6 q24 2 24 24 q-80 22 -154 -2z" fill="#8B5E34"/><g fill="#A9794A"><circle cx="40" cy="42" r="8"/><circle cx="74" cy="34" r="7"/><circle cx="104" cy="44" r="8"/><circle cx="134" cy="48" r="6"/></g></svg>`,
  };
  document.querySelectorAll(".trash").forEach((el) => { el.innerHTML = trash[el.dataset.kind] || ""; });

  // 화면 아래에 깔리는 잔물결(자료 장면의 바닥)
  const footSvg = `
<svg viewBox="0 0 2400 150" preserveAspectRatio="none" aria-hidden="true">
  <path class="w1" d="${wave(46, 12, 380)}" fill="#DCF1F2"/>
  <path class="w2" d="${wave(78, 14, 440, 90)}" fill="#BFE6E8"/>
  <path class="w3" d="${wave(112, 12, 500, 40)}" fill="#9AD6DA"/>
</svg>`;
  document.querySelectorAll(".seafoot").forEach((el) => { el.innerHTML = footSvg; });

  // 표와 그래프(js/charts.js). 없으면 빈 채로 둔다.
  const charts = window.CHARTS || {};
  document.querySelectorAll("[data-chart]").forEach((el) => { el.insertAdjacentHTML("beforeend", charts[el.dataset.chart] || ""); });
  const nums = window.CHART_NUMS || {};
  document.querySelectorAll("[data-num]").forEach((el) => { if (nums[el.dataset.num] !== undefined) el.dataset.count = nums[el.dataset.num]; });

  // 마지막 장면의 색종이. 자리와 빠르기는 번호로 정해 매번 같은 모습이 나온다.
  const colors = ["#0E8C9B", "#F2C230", "#5BB8F5", "#F27A30", "#0B2E4A", "#FFFDF8"];
  document.querySelectorAll(".confetti").forEach((el) => {
    let html = "";
    for (let n = 0; n < 70; n++) {
      const left = (n * 137) % 1900, size = 16 + (n * 7) % 18, time = 3.2 + ((n * 13) % 20) / 10, delay = ((n * 29) % 40) / 10;
      html += `<i style="left:${left}px;width:${size}px;height:${Math.round(size * 0.6)}px;background:${colors[n % colors.length]};--t:${time}s;--d:${delay}s;--r:${200 + (n * 53) % 500}deg"></i>`;
    }
    el.innerHTML = html;
  });
})();
