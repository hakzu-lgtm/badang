/* 바당클린맵 최종 발표 - 재생 엔진
   - 대본과 길이는 js/lines.js(window.SHOW)에서 읽는다.
   - 시간은 자체 시계로 잰다(멈춤 가능). 음성은 줄이 시작할 때 함께 튼다.
   - 음성이나 그림 파일이 없어도 멈추지 않고 끝까지 간다. */
(() => {
  "use strict";

  const SHOW = window.SHOW;
  const params = new URLSearchParams(location.search);
  const STILL = params.get("still") === "1";            // 확인용: 움직임 없이 그 줄의 끝 모습만 보여 준다
  const stage = document.getElementById("stage");
  const sub = document.getElementById("sub");
  const bar = document.getElementById("bar");
  const clock = document.getElementById("clock");
  const toast = document.getElementById("toast");

  const state = {
    scene: 0, line: 0, t: 0,                 // t: 지금 줄이 시작한 뒤 흐른 시간(초)
    running: false, paused: false,
    voice: params.get("voice") !== "0", music: params.get("music") !== "0",
    pending: [], audio: null, switching: false,
  };

  // ── 화면 크기 맞추기 ──
  function fit() {
    document.documentElement.style.setProperty("--fit", Math.min(innerWidth / 1920, innerHeight / 1080));
  }
  addEventListener("resize", fit);
  fit();

  // ── 등장인물: 자세 그림을 바꿔 끼워 움직인다 ──
  const ANIMS = {
    idle: { seq: [1], ms: 600, cls: "" },
    wave: { seq: [1, 2], ms: 330, cls: "" },
    work: { seq: [3], ms: 600, cls: "" },
    cheer: { seq: [1, 4], ms: 300, cls: "hop" },
    worry: { seq: [2, 3], ms: 620, cls: "" },
    happy: { seq: [4], ms: 600, cls: "hop" },
    point: { seq: [5], ms: 600, cls: "" },
    talk: { seq: [1, 6], ms: 300, cls: "" },
    walk: { seq: [7, 8], ms: 240, cls: "walking" },
  };
  const POSES = 8;
  const chars = [...document.querySelectorAll(".char")];
  chars.forEach((el) => {
    const who = el.dataset.who;
    const body = document.createElement("div");
    body.className = "body " + (el.dataset.idle || "sway");
    for (let n = 1; n <= POSES; n++) {
      const img = new Image();
      img.dataset.pose = n;
      img.alt = "";
      img.onerror = () => { img.dataset.missing = "1"; if (n === 1) el.classList.add("noimg"); };
      img.src = `img/char_${who}_${n}.png`;
      body.appendChild(img);
    }
    el.appendChild(body);
    el._anim = el.dataset.anim || "idle";
    el._frame = 0;
    if (ANIMS[el._anim].cls) el.classList.add(ANIMS[el._anim].cls);
    showPose(el, ANIMS[el._anim].seq[0]);
  });
  function showPose(el, pose) {
    // 그 자세의 그림이 없으면 기본 자세(1번)로 대신한다
    const wanted = el.querySelector(`img[data-pose="${pose}"]`);
    const use = wanted && !wanted.dataset.missing ? pose : 1;
    el.querySelectorAll("img").forEach((img) => img.classList.toggle("show", Number(img.dataset.pose) === use));
  }
  function setAnim(el, name) {
    if (!ANIMS[name]) return;
    el.classList.remove("hop", "walking");
    el._anim = name;
    el._frame = 0;
    el._next = 0;
    if (ANIMS[name].cls) el.classList.add(ANIMS[name].cls);
    showPose(el, ANIMS[name].seq[0]);
  }
  function tickChars(now) {
    chars.forEach((el) => {
      const anim = ANIMS[el._anim];
      if (anim.seq.length < 2 || !el.closest(".scene.active")) return;
      if (!el._next) el._next = now + anim.ms;
      if (now >= el._next) {
        el._frame = (el._frame + 1) % anim.seq.length;
        showPose(el, anim.seq[el._frame]);
        el._next = now + anim.ms;
      }
    });
  }

  // ── 장면과 신호(cue) 읽기 ──
  // data-cue="줄[@비율][+초]:클래스;..."  예) "1:on"  "2@0.4:on;3:zoom"  "2@0.9:sfx-click"  "1@0.2+1.4:work"
  // 시점 = 그 줄의 말하는 길이 x 비율 + 초.  "-클래스"는 그 클래스를 뗀다.
  const scenes = SHOW.scenes.map((info) => {
    const el = document.getElementById(info.id);
    const cues = [];
    el.querySelectorAll("[data-cue]").forEach((node) => {
      node.dataset.cue.split(";").forEach((part) => {
        const match = part.trim().match(/^(\d+)(?:@([\d.]+))?(?:\+([\d.]+))?:(.+)$/);
        if (match) cues.push({ line: Number(match[1]) - 1, frac: Number(match[2] || 0), plus: Number(match[3] || 0), cls: match[4], node });
        if (!node._base) node._base = new Set(node.classList);   // 처음 상태(장면을 다시 열 때 되돌린다)
      });
    });
    return { ...info, el, cues };
  });
  scenes.forEach(() => bar.appendChild(document.createElement("i")));

  function applyCue(cue, instant) {
    const { node, cls } = cue;
    if (cls.startsWith("sfx-")) {
      if (!instant) playSfx(cls.slice(4));
    } else if (node.classList.contains("char") && ANIMS[cls]) {
      setAnim(node, cls);
    } else if (cls.startsWith("-")) {
      node.classList.remove(cls.slice(1));
    } else {
      node.classList.add(cls);
    }
  }
  function resetScene(scene) {
    scene.cues.forEach(({ node, cls }) => {
      if (cls.startsWith("sfx-") || ANIMS[cls]) return;
      const name = cls.replace(/^-/, "");
      node.classList.toggle(name, node._base.has(name));
    });
    scene.el.querySelectorAll(".char").forEach((el) => setAnim(el, el.dataset.anim || "idle"));
  }

  // ── 소리 ──
  const sounds = {};
  function sound(src) {
    if (!sounds[src]) {
      const audio = new Audio(src);
      audio.preload = "auto";
      audio.onerror = () => { audio._broken = true; };
      sounds[src] = audio;
    }
    return sounds[src];
  }
  function playSfx(name) {
    if (!state.voice && !state.music) return;
    const audio = sound(`audio/sfx_${name}.mp3`);
    if (audio._broken) return;
    audio.volume = 0.45;
    audio.currentTime = 0;
    audio.play().catch(() => {});
  }
  function stopVoice() {
    if (state.audio) { state.audio.pause(); state.audio = null; }
  }
  function playVoice(line) {
    stopVoice();
    if (!state.voice || !line.audio) return;
    const audio = sound(line.audio);
    if (audio._broken) return;
    audio.volume = 1;
    try { audio.currentTime = 0; } catch (error) { /* 아직 못 읽은 파일 */ }
    audio.play().catch(() => {});
    state.audio = audio;
  }
  // 배경음악: 재생기 두 개를 번갈아 쓰며 곡의 끝과 다음 곡의 처음을 겹쳐 잇는다
  const BGM_VOLUME = 0.16, BGM_FADE = 2.0;
  const bgmList = [].concat(SHOW.bgm || []);
  const players = bgmList.length ? [new Audio(), new Audio()] : [];
  let playerNow = 0, trackNow = 0, bgmBroken = false;
  players.forEach((player) => { player.preload = "auto"; player.onerror = () => { bgmBroken = true; }; });
  function startBgm() {
    if (!players.length) return;
    players.forEach((player) => { player.pause(); player.volume = 0; });
    playerNow = 0;
    trackNow = 0;
    players[0].src = bgmList[0];
    players[0].play().catch(() => {});
  }
  function tickBgm() {
    if (!players.length || bgmBroken) return;
    const current = players[playerNow], other = players[1 - playerNow];
    const target = state.music && state.running && !state.paused ? BGM_VOLUME : 0;
    const left = current.duration ? current.duration - current.currentTime : Infinity;
    if (left < BGM_FADE && other.paused) {
      trackNow = (trackNow + 1) % bgmList.length;
      other.src = bgmList[trackNow];
      other.volume = 0;
      other.play().catch(() => {});
    }
    if (left < BGM_FADE) {
      const mix = Math.max(0, left / BGM_FADE);
      current.volume = target * mix;
      other.volume = target * (1 - mix);
      if (left < 0.08 || current.ended) { current.pause(); playerNow = 1 - playerNow; }
    } else {
      current.volume += (target - current.volume) * 0.08;
    }
  }

  // ── 진행 ──
  const lineOf = () => scenes[state.scene].lines[state.line];
  const lineLength = (line) => line.dur + line.gap;

  function startLine() {
    const scene = scenes[state.scene], line = lineOf();
    state.t = 0;
    sub.textContent = line.text;
    state.pending = scene.cues.filter((cue) => cue.line === state.line)
      .map((cue) => ({ ...cue, at: cue.frac * line.dur + cue.plus }))
      .sort((a, b) => a.at - b.at);
    if (!state.paused) playVoice(line);
  }
  function flushLine() {
    state.pending.forEach((cue) => applyCue(cue, true));
    state.pending = [];
  }
  function showScene(index, lineIndex = 0, animate = true) {
    const from = scenes[state.scene], to = scenes[index];
    stopVoice();
    flushLine();
    if (from !== to || !to.el.classList.contains("active")) {
      scenes.forEach((scene) => scene.el.classList.remove("enter", "leave"));
      if (from !== to) {
        from.el.classList.remove("active");
        if (animate) from.el.classList.add("leave");
      }
      resetScene(to);
      to.el.classList.add("active");
      if (animate) to.el.classList.add("enter");
      const old = from;
      setTimeout(() => { if (old !== scenes[state.scene]) { old.el.classList.remove("leave"); resetScene(old); } }, animate ? 800 : 0);
    } else {
      resetScene(to);
    }
    state.scene = index;
    state.line = lineIndex;
    // 건너뛴 앞줄의 신호는 바로 적용한다
    to.cues.filter((cue) => cue.line < lineIndex).forEach((cue) => applyCue(cue, true));
    startLine();
  }
  function next() {
    const scene = scenes[state.scene];
    if (state.line + 1 < scene.lines.length) {
      flushLine();
      state.line += 1;
      startLine();
    } else if (state.scene + 1 < scenes.length) {
      showScene(state.scene + 1);
    } else {
      flushLine();
      stopVoice();
      state.running = false;
      say("끝. Home 키를 누르면 처음부터 다시 봅니다");
    }
  }
  function prev() {
    if (state.line > 0 || state.t > 1.5) showScene(state.scene, 0, false);
    else if (state.scene > 0) showScene(state.scene - 1, 0, false);
    state.running = true;
  }
  function restart() {
    state.running = true;
    state.paused = false;
    document.body.classList.remove("paused");
    showScene(0, 0, false);
  }
  function togglePause() {
    state.paused = !state.paused;
    document.body.classList.toggle("paused", state.paused);
    if (state.audio) state.paused ? state.audio.pause() : state.audio.play().catch(() => {});
    say(state.paused ? "멈춤" : "다시 재생");
  }
  let toastTimer = 0;
  function say(message) {
    toast.textContent = message;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("show"), 1600);
  }

  // ── 시계 ──
  const total = scenes.reduce((sum, scene) => sum + scene.lines.reduce((s, line) => s + lineLength(line), 0), 0);
  const fmt = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`;
  function elapsed() {
    let sum = 0;
    for (let s = 0; s < state.scene; s++) sum += scenes[s].lines.reduce((x, line) => x + lineLength(line), 0);
    for (let l = 0; l < state.line; l++) sum += lineLength(scenes[state.scene].lines[l]);
    return sum + Math.min(state.t, lineLength(lineOf()));
  }
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (state.running && !state.paused) {
      state.t += dt;
      const line = lineOf();
      while (state.pending.length && state.pending[0].at <= state.t) applyCue(state.pending.shift(), false);
      if (state.t >= lineLength(line)) next();
    }
    tickChars(now);
    tickBgm();
    const sceneLength = scenes[state.scene].lines.reduce((s, line) => s + lineLength(line), 0);
    let within = Math.min(state.t, lineLength(lineOf()));
    for (let l = 0; l < state.line; l++) within += lineLength(scenes[state.scene].lines[l]);
    [...bar.children].forEach((seg, i) => seg.style.setProperty("--p", i < state.scene ? 1 : i === state.scene ? within / sceneLength : 0));
    clock.textContent = `${fmt(elapsed())} / ${fmt(total)}`;
    requestAnimationFrame(frame);
  }

  // ── 조작 ──
  // ?scene=s5 → 그 장면부터 시작
  const startAt = Math.max(0, scenes.findIndex((scene) => scene.id === params.get("scene")));
  function begin() {
    if (document.body.classList.contains("started")) return;
    document.body.classList.add("started");
    state.running = true;
    startBgm();
    showScene(startAt, 0, false);
  }
  document.getElementById("cover").addEventListener("click", begin);
  addEventListener("keydown", (event) => {
    const key = event.key;
    if (!document.body.classList.contains("started")) {
      if (key === " " || key === "Enter" || key === "ArrowRight") { event.preventDefault(); begin(); }
      if (key === "f" || key === "F") toggleFull();
      return;
    }
    if (key === " ") { event.preventDefault(); togglePause(); }
    else if (key === "ArrowRight" || key === "PageDown") { state.running = true; next(); }
    else if (key === "ArrowLeft" || key === "PageUp") prev();
    else if (key === "Home") restart();
    else if (key === "f" || key === "F") toggleFull();
    else if (key === "n" || key === "N") { state.voice = !state.voice; if (!state.voice) stopVoice(); say(state.voice ? "음성 켬" : "음성 끔 (발표자가 직접 말하기)"); }
    else if (key === "m" || key === "M") { state.music = !state.music; say(state.music ? "배경음악 켬" : "배경음악 끔"); }
    else if (key === "s" || key === "S") document.body.classList.toggle("nosub");
    else if (key === "t" || key === "T") document.body.classList.toggle("noclock");
  });
  function toggleFull() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen().catch(() => {});
  }

  // ── 시작 ──
  if (STILL) {
    // 확인용 주소: ?still=1&scene=s4b&line=2  → 그 줄까지의 모습을 움직임 없이 보여 준다
    document.body.classList.add("started", "still", "noclock");
    const index = Math.max(0, scenes.findIndex((scene) => scene.id === params.get("scene")));
    const lineIndex = Math.max(1, Number(params.get("line") || 1)) - 1;
    state.scene = index;
    showScene(index, Math.min(lineIndex, scenes[index].lines.length - 1), false);
    flushLine();
    setTimeout(() => { state.t = 99; }, 0);
  }
  if (params.get("clock") === "1") document.body.classList.remove("noclock");
  requestAnimationFrame(frame);
  window.__show = { state, scenes, total, players };
})();
