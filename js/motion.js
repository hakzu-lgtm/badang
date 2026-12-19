/* 바당클린맵 최종 발표 - 모션그래픽 층의 준비 작업 (css/motion.css와 짝)
   - [data-kt] 안의 글을 낱말(.w)과 글자(.c)로 쪼개 키네틱 타이포그래피를 할 수 있게 한다.
   - 노트북 목업(.frame.device)에 주소창 줄을 끼운다.
   show.js보다 먼저 실행한다. 이 파일이 없어도 발표는 그대로 돌아간다(글자가 한꺼번에 나올 뿐이다). */
(() => {
  "use strict";

  // 카드와 머리글의 제목도 글자 단위로 솟아오르게 한다
  document.querySelectorAll(".rule h3, .card h3, .step h3, .head").forEach((el) => {
    if (!el.dataset.kt) el.dataset.kt = "rise";
  });

  // 글을 낱말과 글자로 쪼갠다. 숫자가 올라가는 칸(data-count, data-num)과 그림은 건드리지 않는다.
  function splitText(root) {
    let charIndex = 0, wordIndex = 0;
    const walk = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === 3) {
          const pieces = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { pieces.appendChild(document.createTextNode(" ")); return; }
            const word = document.createElement("span");
            word.className = "w";
            word.style.setProperty("--wi", wordIndex++);
            [...part].forEach((letter) => {
              const span = document.createElement("span");
              span.className = "c";
              span.textContent = letter;
              span.style.setProperty("--i", charIndex++);
              word.appendChild(span);
            });
            pieces.appendChild(word);
          });
          child.replaceWith(pieces);
        } else if (child.nodeType === 1 && !child.matches("img, svg, small, [data-count], [data-num]")) {
          walk(child);
        }
      });
    };
    walk(root);
  }
  document.querySelectorAll("[data-kt]").forEach((el) => {
    el.classList.add("kt");
    splitText(el);
  });

  // 노트북 목업: 화면 위에 주소창 줄을 넣는다
  document.querySelectorAll(".frame.device").forEach((frame) => {
    const view = frame.querySelector(".view");
    if (!view) return;
    const bar = document.createElement("div");
    bar.className = "chrome";
    bar.innerHTML = "<i></i><i></i><i></i><span>바당클린맵</span>";
    frame.insertBefore(bar, view);
  });
})();
