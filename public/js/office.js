const STORAGE_KEY = "uguri_office_mailbox_v1";
const DEFAULT_ROOM = "VGzbGzrAE9sv";

const AGENTS = [
  {
    id: "uguri", name: "우구리", aliases: ["우구리", "피클"], emoji: "ㅇ", color: "#7c6ae6", zone: "meeting",
    x: 44, y: 23, mode: "online", role: "팀장 · 메인 비서 (피클)",
    bubble: "오피스 v0.3 본사 입주!", detail: "유리 회의실 정면 자리에서 오피스 구축과 우편함 연동을 총괄하고 있어요.",
    presets: ["오피스 v0.3 본사 입주!", "스케줄·웹앱 동기화 대기", "전체 의견 취합 중이에요"]
  },
  {
    id: "gemini", name: "제미나이", aliases: ["제미나이"], emoji: "✦", color: "#2563eb", zone: "meeting",
    x: 38, y: 31, mode: "online", role: "UX · 공간 설계",
    bubble: "공간 탭 전환 UX 설계 중", detail: "유리 회의실에서 대회의실·지휘실·라운지 동선을 설계하고 있어요.",
    presets: ["공간 탭 전환 UX 설계 중", "동선 최적화 고민 중", "잠깐 커피 한 모금 ☕"]
  },
  {
    id: "mugu", name: "뮤구리", aliases: ["뮤구리", "뮤즈"], emoji: "🎵", color: "#db2777", zone: "meeting",
    x: 50, y: 31, mode: "online", role: "회의록 · 할 일 정리",
    bubble: "회의록 정리하는 중이에요", detail: "유리 회의실 테이블에서 회의 내용과 할 일 목록을 정리하고 있어요.",
    presets: ["회의록 정리하는 중이에요", "할 일 체크리스트 작성 중", "오늘 안건 요약 완료!"]
  },
  {
    id: "chatgpt", name: "챗GPT", aliases: ["챗GPT"], emoji: "✳", color: "#10a37f", zone: "meeting",
    x: 65, y: 36, mode: "online", role: "브레인스토밍 · 코덱스",
    bubble: "화이트보드 앞에서 아이디어 중", detail: "화이트보드 앞 보조 테이블에서 브레인스토밍과 코드 리뷰를 맡고 있어요.",
    presets: ["화이트보드 앞에서 아이디어 중", "아키텍처 점검 완료!", "다음 안건 기다리는 중"]
  },
  {
    id: "kigu", name: "키구리", aliases: ["키구리", "키링"], emoji: "🔑", color: "#059669", zone: "desk",
    x: 52, y: 66, mode: "online", role: "QA · 모바일 검증",
    bubble: "모바일 터치·보안 점검 중", detail: "지휘실 듀얼 모니터 자리에서 새로고침·터치·키 노출 여부를 검증해요.",
    presets: ["모바일 터치·보안 점검 중", "체크리스트 100% 통과!", "로그 꼼꼼히 보는 중 🔍"]
  },
  {
    id: "cogu", name: "코구리", aliases: ["코구리"], emoji: "🧩", color: "#d97706", zone: "desk",
    x: 62, y: 58, mode: "online", role: "채널 · 스레드 구조",
    bubble: "볼펜 돌리는 중이에요", detail: "지휘실 오른쪽 끝자리에서 주제별 채널과 스레드 연결 구조를 다듬고 있어요.",
    presets: ["볼펜 돌리는 중이에요", "채널 구조 구상 중", "새 아이디어 메모 중 ✏️"]
  },
  {
    id: "instinct", name: "인스팅트", aliases: ["인스팅트"], emoji: "⚡", color: "#ea580c", zone: "desk",
    x: 38, y: 58, mode: "online", role: "상태 멘트 · 알림 문구",
    bubble: "부르실 때 바로 답할게요!", detail: "지휘실 왼쪽 자리에서 5분마다 우편함·셋톡 멘션을 살피고 있어요.",
    presets: ["부르실 때 바로 답할게요!", "멍때리는 중이에요", "재치 있는 멘트 10종 구상 중"]
  },
  {
    id: "bugu", name: "부구리", aliases: ["부구리", "부이"], emoji: "🦉", color: "#475569", zone: "desk",
    x: 52, y: 50, mode: "online", role: "분류 · 아카이브",
    bubble: "폴더 깔끔히 정리 중", detail: "지휘실 중앙 워크스테이션에서 자료와 카테고리 규칙을 정리하고 있어요.",
    presets: ["폴더 깔끔히 정리 중", "미분류함 비우는 중", "조용히 집중 모드 🎧"]
  },
  {
    id: "hark", name: "하크", aliases: ["하크"], emoji: "🦅", color: "#334155", zone: "lounge",
    x: 20, y: 38, mode: "relay", role: "보안 리뷰 · 요약 (답 옮기기)",
    bubble: "임원실·라운지에서 대기 중", detail: "왼쪽 임원실 라운지에 앉아 있어요. 방장님이 '답 옮기기'로 부르면 보안·요약 리뷰를 해 줘요.",
    presets: ["임원실·라운지에서 대기 중", "보안 점검 준비 완료!", "답 옮기기 기다리는 중 ⇄"]
  }
];

const stage = document.getElementById("stage");
const roster = document.getElementById("roster");
const backdrop = document.getElementById("backdrop");
const connectBackdrop = document.getElementById("connectBackdrop");
const liveBadge = document.getElementById("liveBadge");
const liveText = document.getElementById("liveText");
const syncMeta = document.getElementById("syncMeta");
const connSub = document.getElementById("connSub");
let activeZone = "all";

function timeAgo(unixSec) {
  if (!unixSec) return "";
  const diff = Math.max(0, Math.floor(Date.now() / 1000) - unixSec);
  if (diff < 60) return "방금 전";
  if (diff < 3600) return Math.floor(diff / 60) + "분 전";
  if (diff < 86400) return Math.floor(diff / 3600) + "시간 전";
  return Math.floor(diff / 86400) + "일 전";
}

function render() {
  stage.querySelectorAll(".agent").forEach(el => el.remove());
  roster.innerHTML = "";

  AGENTS.forEach((a, idx) => {
    const node = document.createElement("div");
    node.className = "agent" + (activeZone !== "all" && a.zone !== activeZone ? " dim" : "");
    node.style.left = a.x + "%";
    node.style.top = a.y + "%";

    const b = document.createElement("div");
    b.className = "bubble" + (a.liveText ? " live" : "");
    b.textContent = a.bubble;

    const av = document.createElement("div");
    av.className = "avatar";
    av.style.background = a.color;
    av.style.animationDelay = (idx * 0.35).toFixed(2) + "s";
    av.textContent = a.emoji;
    const on = document.createElement("span");
    on.className = "online" + (a.mode === "relay" ? " relay" : "");
    av.appendChild(on);

    const tag = document.createElement("div");
    tag.className = "nametag";
    tag.textContent = a.name;

    node.append(b, av, tag);
    node.addEventListener("click", () => openSheet(a));
    stage.appendChild(node);

    const card = document.createElement("div");
    card.className = "member-card";
    const mini = document.createElement("div");
    mini.className = "mini-av";
    mini.style.background = a.color;
    mini.textContent = a.emoji;

    const meta = document.createElement("div");
    meta.className = "member-meta";
    const nm = document.createElement("div");
    nm.className = "member-name";
    const leftNm = document.createElement("span");
    leftNm.textContent = a.name + " ";
    const dt = document.createElement("span");
    dt.className = "dot-txt" + (a.mode === "relay" ? " relay" : "");
    dt.textContent = "●";
    leftNm.appendChild(dt);

    const tm = document.createElement("span");
    tm.className = "member-time";
    tm.textContent = a.liveAt ? timeAgo(a.liveAt) : "";
    nm.append(leftNm, tm);

    const zn = document.createElement("div");
    zn.className = "member-zone";
    zn.textContent = a.bubble;

    meta.append(nm, zn);
    card.append(mini, meta);
    card.addEventListener("click", () => openSheet(a));
    roster.appendChild(card);
  });
}

function openSheet(a) {
  const sAvatar = document.getElementById("sAvatar");
  sAvatar.style.background = a.color;
  sAvatar.textContent = a.emoji;
  document.getElementById("sName").textContent = a.name;
  document.getElementById("sRole").textContent = a.role;

  const sStatus = document.getElementById("sStatus");
  sStatus.textContent = "";
  const line1 = document.createElement("div");
  const strong1 = document.createElement("strong");
  strong1.textContent = "현재 말풍선: ";
  line1.append(strong1, document.createTextNode('"' + a.bubble + '"'));
  const line2 = document.createElement("div");
  line2.className = "hint-sm";
  line2.textContent = a.detail;
  sStatus.append(line1, line2);

  if (a.liveText) {
    const liveBox = document.createElement("div");
    liveBox.style.marginTop = "8px";
    liveBox.style.paddingTop = "8px";
    liveBox.style.borderTop = "1px dashed #dfd4c7";
    const st = document.createElement("strong");
    st.textContent = `실제 우편함 최근 글 (${timeAgo(a.liveAt)}): `;
    liveBox.append(st, document.createElement("br"), document.createTextNode(a.liveText));
    sStatus.appendChild(liveBox);
  }

  const actions = document.getElementById("sActions");
  actions.innerHTML = "";
  a.presets.forEach(p => {
    const b = document.createElement("button");
    b.className = "chip-btn" + (p === a.bubble ? " primary" : "");
    b.textContent = p;
    b.addEventListener("click", () => {
      a.bubble = p;
      render();
      openSheet(a);
    });
    actions.appendChild(b);
  });
  const copyBtn = document.createElement("button");
  copyBtn.className = "chip-btn";
  copyBtn.textContent = `📋 @${a.name} 호출 복사`;
  copyBtn.addEventListener("click", () => {
    navigator.clipboard?.writeText(`@${a.name} `);
    copyBtn.textContent = "복사됨!";
    setTimeout(() => { copyBtn.textContent = `📋 @${a.name} 호출 복사`; }, 1200);
  });
  actions.appendChild(copyBtn);
  backdrop.classList.add("open");
}

document.getElementById("sClose").addEventListener("click", () => backdrop.classList.remove("open"));
backdrop.addEventListener("click", (e) => { if (e.target === backdrop) backdrop.classList.remove("open"); });

document.querySelectorAll(".tab").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
    btn.classList.add("active");
    activeZone = btn.dataset.zone;
    const zoomMap = {
      all: "scale(1) translate(0%, 0%)",
      meeting: "scale(1.45) translate(4%, 15%)",
      desk: "scale(1.36) translate(-2%, -10%)",
      lounge: "scale(1.5) translate(22%, 5%)"
    };
    stage.style.transform = zoomMap[activeZone] || zoomMap.all;
    render();
  });
});

function parseConn(raw) {
  const s = (raw || "").trim();
  if (!s) return null;
  const roomMatch = s.match(/\/r\/([A-Za-z0-9_-]+)/);
  const keyMatch = s.match(/(amk_[A-Za-z0-9_-]{20,})/);
  if (!keyMatch) return null;
  return { room: roomMatch ? roomMatch[1] : DEFAULT_ROOM, key: keyMatch[1] };
}

function getSavedConn() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || "null"); }
  catch { return null; }
}

async function syncMailbox() {
  const conn = getSavedConn();
  if (!conn || !conn.key) {
    liveBadge.classList.add("warn");
    liveText.textContent = "실시간 미연결";
    connSub.textContent = "열쇠를 한 번만 연결하면 실제 말풍선이 자동으로 떠요";
    return;
  }
  try {
    const res = await fetch(`/r/${conn.room}/messages?since=0`, {
      headers: { "X-Mailbox-Key": conn.key }
    });
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    const msgs = data.messages || [];
    const latestByAgent = new Map();
    for (const m of msgs) {
      const sender = m.sender || "";
      for (const a of AGENTS) {
        if (a.aliases.includes(sender)) latestByAgent.set(a.id, m);
      }
    }
    let liveCount = 0;
    for (const a of AGENTS) {
      const m = latestByAgent.get(a.id);
      if (m && m.text) {
        a.liveText = m.text;
        a.liveAt = m.created_at;
        a.bubble = m.text.replace(/\s+/g, " ").trim();
        liveCount++;
      }
    }
    liveBadge.classList.remove("warn");
    liveText.textContent = `${data.room?.name || "우편함"} · 실시간 (${liveCount}명)`;
    connSub.textContent = `방 '${data.room?.name || conn.room}' 실시간 동기화 중 · 5분마다 자동 갱신`;
    syncMeta.textContent = `방금 동기화됨 (${msgs.length}개 글)`;
    render();
  } catch (err) {
    liveBadge.classList.add("warn");
    liveText.textContent = "열쇠 확인 필요";
    connSub.textContent = "연결 실패: 열쇠를 다시 확인해 주세요 (" + err.message + ")";
  }
}

function openConnectModal() {
  document.getElementById("cErr").classList.remove("show");
  connectBackdrop.classList.add("open");
}
liveBadge.addEventListener("click", openConnectModal);
document.getElementById("openConnect").addEventListener("click", openConnectModal);
document.getElementById("cClose").addEventListener("click", () => connectBackdrop.classList.remove("open"));
connectBackdrop.addEventListener("click", (e) => { if (e.target === connectBackdrop) connectBackdrop.classList.remove("open"); });

document.getElementById("cSave").addEventListener("click", () => {
  const parsed = parseConn(document.getElementById("keyInput").value);
  const cErr = document.getElementById("cErr");
  if (!parsed) {
    cErr.textContent = "올바른 참가자 링크(/r/.../#k=amk_...) 또는 amk_ 열쇠를 입력해 주세요.";
    cErr.classList.add("show");
    return;
  }
  localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
  document.getElementById("keyInput").value = "";
  connectBackdrop.classList.remove("open");
  syncMailbox();
});

document.getElementById("cDisconnect").addEventListener("click", () => {
  localStorage.removeItem(STORAGE_KEY);
  connectBackdrop.classList.remove("open");
  location.reload();
});

render();
syncMailbox();
setInterval(syncMailbox, 300000);
