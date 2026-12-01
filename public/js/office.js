/* 우구리 AI 오피스 v1.0 */
(function () {
  "use strict";

  var LS = {
    conn: "uguri_office_conn_v1",
    theme: "uguri_office_theme_v1",
    bg: "uguri_office_bg_v1",
    motion: "uguri_office_motion_v1",
    seen: "uguri_office_last_seen_id_v1",
    room: "uguri_office_room_name_v1",
    cache: "uguri_office_cache_v1",
    memos: "uguri_office_memos_v1",
    sync: "uguri_office_sync_v1",
    agents: "uguri_office_agents_v1",
    autos: "uguri_office_automations_v1"
  };
  var DEFAULT_ROOM = "VGzbGzrAE9sv";
  var SYNC_MS = 5 * 60 * 1000;

  var DEFAULT_AGENTS = [
    { id: "uguri", name: "우구리", aliases: ["우구리", "피클"], emoji: "🦉", color: "#8a5722", zone: "meeting", x: 47, y: 22,
      role: "팀장 · 메인 비서", mbti: "INTJ", mode: "online", method: "피클 5분 브릿지", idle: "본부 대기 중",
      detail: "유리 대회의실 머리 자리에서 오피스와 우편함 전체를 총괄해요.", presets: ["본부 대기 중이에요", "지시 기다리는 중", "전체 취합 중이에요"] },
    { id: "gemini", name: "제미나이", aliases: ["제미나이", "Gemini"], emoji: "✦", color: "#4f7fbf", zone: "meeting", x: 39, y: 34,
      role: "UX · 공간 설계", mbti: "INFJ", mode: "online", method: "5분 폴링", idle: "동선 정리 중",
      detail: "대회의실 테이블에서 화면 동선과 정보 구조를 설계해요.", presets: ["동선 정리 중", "새 글 배지 검토 중", "모바일 화면 점검 중"] },
    { id: "mugu", name: "뮤구리", aliases: ["뮤구리", "뮤즈"], emoji: "🎵", color: "#b56a8c", zone: "meeting", x: 56, y: 36,
      role: "회의록 · 할 일", mbti: "ISFJ", mode: "online", method: "우편함 폴링", idle: "메모 정리 중",
      detail: "회의가 끝나면 결정과 할 일을 정리해 남겨요.", presets: ["회의록 정리 중", "할 일 체크 중", "오늘 안건 요약 완료"] },
    { id: "chatgpt", name: "챗GPT", aliases: ["챗GPT", "ChatGPT", "코덱스"], emoji: "✳", color: "#2f8f74", zone: "desk", x: 63, y: 52,
      role: "구현 · 코덱스", mbti: "INTP", mode: "online", method: "우편함 폴링", idle: "코드 점검 중",
      detail: "지휘실 오른쪽 책상에서 코드와 구조를 다듬어요.", presets: ["코드 점검 중", "구조 정리 중", "테스트 대기 중"] },
    { id: "kigu", name: "키구리", aliases: ["키구리", "키링"], emoji: "🔑", color: "#3f8f6b", zone: "desk", x: 45, y: 60,
      role: "QA · 모바일 검증", mbti: "ISTJ", mode: "online", method: "우편함 폴링", idle: "터치 확인 중",
      detail: "지휘실 가운데 자리에서 터치·새로고침·키 노출을 검증해요.", presets: ["모바일 점검 중", "체크리스트 통과", "로그 확인 중"] },
    { id: "instinct", name: "인스팅트", aliases: ["인스팅트"], emoji: "⚡", color: "#c97a34", zone: "desk", x: 33, y: 68,
      role: "문구 · 대기 멘트", mbti: "ENTP", mode: "online", method: "우편함 폴링", idle: "멍때리는 중",
      detail: "지휘실 왼쪽 자리에서 상태 멘트와 짧은 문구를 만들어요.", presets: ["부르면 바로 답해요", "멘트 구상 중", "재치 한 줄 준비 완료"] },
    { id: "cogu", name: "코구리", aliases: ["코구리"], emoji: "🧩", color: "#9b7bc4", zone: "desk", x: 57, y: 66,
      role: "채널 · 스레드 구조", mbti: "ENFP", mode: "idle", method: "자리 대기", idle: "구상 중",
      detail: "주제별 채널과 스레드 연결 구조를 구상하는 자리예요.", presets: ["구상 중이에요", "채널 정리 아이디어", "잠깐 충전 중"] },
    { id: "hark", name: "하크", aliases: ["하크"], emoji: "🦅", color: "#5b6472", zone: "lounge", x: 16, y: 42,
      role: "보안 리뷰 · 요약", mbti: "ISTP", mode: "relay", method: "답 옮기기(수동)", idle: "호출 대기 중",
      detail: "라운지 임원석에서 대기해요. '답 옮기기'로 부르면 보안·요약 리뷰를 해 줘요.", presets: ["라운지에서 대기 중", "보안 점검 준비 완료", "답 옮기기 기다리는 중"] },
    { id: "bugu", name: "부구리", aliases: ["부구리"], emoji: "🪶", color: "#8a7f6a", zone: "lounge", x: 21, y: 57,
      role: "분류 · 아카이브", mbti: "ISTJ", mode: "idle", method: "자리 대기", idle: "정리 중",
      detail: "라운지 소파에서 자료 분류와 아카이브를 맡아요.", presets: ["정리 중이에요", "미분류함 비우는 중", "집중 모드"] }
  ];

  /* 화면에 보이는 팀원 목록 — 기본 팀에서 지운 AI를 빼고, 내가 추가한 AI를 더한 결과 (v22) */
  var AGENTS = [];

  var ZONES = { all: [0.5, 0.5], meeting: [0.5, 0.28], desk: [0.52, 0.64], lounge: [0.19, 0.45] };
  var BG_SRC = { warm: "/office-bg-warm.jpg", clay: "/office-bg-clay.jpg", navy: "/office-bg.png" };
  var DAY = ["일", "월", "화", "수", "목", "금", "토"];

  var state = {
    tab: "map",
    chatZone: "all",
    selected: null,
    conn: null,
    connStore: "local",
    roomName: "",
    meName: "",
    messages: [],
    reads: [],
    next: 0,
    loading: false,
    lastSync: 0,
    replyTo: null,
    bg: "warm",
    zoom: 1,
    focus: "all",
    seen: 0,
    retryUntil: 0,
    retryTimer: null,
    memos: [],
    memoQuery: "",
    memoTag: "all",
    memoScope: "personal",
    editingId: null,
    draftImage: null,
    imgBusy: false,
    callSel: {},
    relayFor: null,
    teamEdit: false,
    autoOwner: "all",
    autoPreviewId: null,
    calOwner: "all",
    error: ""
  };

  /* ---------- helpers ---------- */
  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function readLS(key, fallback) {
    try { var v = localStorage.getItem(key); return v == null ? fallback : v; } catch (e) { return fallback; }
  }
  function writeLS(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* private mode */ }
  }
  /* localStorage = 이 기기에 기억, sessionStorage = 탭을 닫으면 사라짐 */
  function storeOf(kind) {
    try { return kind === "session" ? window.sessionStorage : window.localStorage; } catch (e) { return null; }
  }
  function storeGet(kind, key) {
    var s = storeOf(kind);
    if (!s) return null;
    try { return s.getItem(key); } catch (e) { return null; }
  }
  function storeSet(kind, key, value) {
    var s = storeOf(kind);
    if (!s) return false;
    try { s.setItem(key, value); return true; } catch (e) { return false; }
  }
  function storeDel(kind, key) {
    var s = storeOf(kind);
    if (!s) return;
    try { s.removeItem(key); } catch (e) { /* ignore */ }
  }
  function connStoreKind() { return state.connStore === "session" ? "session" : "local"; }
  function readPref(key, fallback) {
    var v = storeGet(connStoreKind(), key);
    return v == null ? fallback : v;
  }
  function writePref(key, value) {
    var kind = connStoreKind();
    storeSet(kind, key, value);
    storeDel(kind === "local" ? "session" : "local", key);
  }
  function connKeys() { return [LS.conn, LS.cache, LS.room, LS.seen, LS.sync]; }
  function clearConnStore(kind) {
    connKeys().forEach(function (k) { storeDel(kind, k); });
  }
  function readConn() {
    var kinds = ["local", "session"];
    for (var i = 0; i < kinds.length; i++) {
      var raw = storeGet(kinds[i], LS.conn);
      if (!raw) continue;
      try {
        var c = JSON.parse(raw);
        if (c && c.key) { state.connStore = kinds[i]; return c; }
      } catch (e) { /* corrupt entry */ }
    }
    state.connStore = "local";
    return null;
  }
  function saveConn(c, remember) {
    var kind = remember ? "local" : "session";
    clearConnStore(remember ? "session" : "local");
    state.connStore = kind;
    storeSet(kind, LS.conn, JSON.stringify(c));
  }
  function nowSec() { return Math.floor(Date.now() / 1000); }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function clockOf(unix) {
    var d = new Date(unix * 1000);
    return pad2(d.getHours()) + ":" + pad2(d.getMinutes());
  }
  function dayLabel(unix) {
    var d = new Date(unix * 1000);
    return (d.getMonth() + 1) + "월 " + d.getDate() + "일 (" + DAY[d.getDay()] + ")";
  }
  function timeAgo(unix) {
    if (!unix) return "";
    var diff = Math.max(0, nowSec() - unix);
    if (diff < 60) return "방금";
    if (diff < 3600) return Math.floor(diff / 60) + "분 전";
    if (diff < 86400) return Math.floor(diff / 3600) + "시간 전";
    return Math.floor(diff / 86400) + "일 전";
  }
  function shorten(s, n) {
    var t = String(s || "").replace(/\s+/g, " ").trim();
    return t.length > n ? t.slice(0, n - 1) + "…" : t;
  }
  function agentOf(sender) {
    for (var i = 0; i < AGENTS.length; i++) {
      if (AGENTS[i].aliases.indexOf(sender) !== -1) return AGENTS[i];
    }
    return null;
  }
  var toastTimer = null;
  function toast(msg, opts) {
    var t = $("toast");
    var action = opts && opts.action ? opts.action : "";
    t.replaceChildren();
    t.classList.toggle("with-action", !!action);
    if (action) {
      t.appendChild(el("span", "toast-msg", msg));
      var btn = el("button", "toast-act", action);
      btn.type = "button";
      btn.addEventListener("click", function () {
        clearTimeout(toastTimer);
        t.hidden = true;
        if (typeof opts.onAction === "function") opts.onAction();
      });
      t.appendChild(btn);
    } else {
      t.textContent = msg;
    }
    t.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.hidden = true; }, opts && opts.ms ? opts.ms : 2200);
  }

  /* ---------- 팀원 목록: 추가·삭제 (v22) ---------- */
  var EMOJI_PRESETS = ["🤖", "🧠", "📅", "🔒", "📊", "✍️", "🎨", "🧭", "📮", "⏳", "🍀", "🐣"];
  var COLOR_PRESETS = ["#8a5722", "#4f7fbf", "#b56a8c", "#2f8f74", "#c97a34", "#9b7bc4", "#5b6472", "#c2543d"];
  var SLOT_PRESETS = {
    meeting: [[47, 22], [39, 34], [56, 36], [31, 27], [64, 26], [33, 44], [60, 44], [47, 33], [70, 37], [26, 35]],
    desk: [[63, 52], [45, 60], [33, 68], [57, 66], [70, 58], [40, 51], [52, 70], [30, 56], [70, 68], [25, 64]],
    lounge: [[16, 42], [21, 57], [15, 70], [28, 48], [30, 66], [11, 52], [24, 38]]
  };
  var MODE_META = {
    online: { method: "우편함 폴링", idle: "대기 중", presets: ["대기 중이에요", "부르면 바로 답해요", "일하는 중이에요"] },
    relay: { method: "답 옮기기(수동)", idle: "호출 대기 중", presets: ["호출 대기 중", "답 옮기기 준비 완료"] },
    idle: { method: "자리 대기", idle: "자리 지키는 중", presets: ["자리 지키는 중", "구상 중이에요", "잠깐 충전 중"] }
  };
  var addDraft = { emoji: "🤖", color: COLOR_PRESETS[1], zone: "meeting", mode: "online" };

  function cleanText(v, max) {
    var t = String(v == null ? "" : v).replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim();
    return t.length > max ? t.slice(0, max) : t;
  }
  function firstGrapheme(v) {
    var t = String(v == null ? "" : v).trim();
    if (!t) return "";
    try {
      if (window.Intl && Intl.Segmenter) {
        var seg = new Intl.Segmenter("ko", { granularity: "grapheme" });
        var it = seg.segment(t)[Symbol.iterator]().next();
        if (it && it.value && it.value.segment) return it.value.segment;
      }
    } catch (e) { /* fall through */ }
    var m = t.match(/^(?:\uD83C[\uDF00-\uDFFF]|\uD83D[\uDC00-\uDFFF]|[^\uD800-\uDFFF])[\uFE0F\u200D\u20E3]*/);
    if (m && m[0]) return m[0];
    return t.slice(0, 2);
  }
  function agentPrefs() {
    var raw = readLS(LS.agents, "");
    if (!raw) return { removed: [], custom: [] };
    try {
      var o = JSON.parse(raw);
      return {
        removed: Array.isArray(o.removed) ? o.removed.filter(function (x) { return typeof x === "string"; }) : [],
        custom: Array.isArray(o.custom) ? o.custom : []
      };
    } catch (e) { return { removed: [], custom: [] }; }
  }
  function saveAgentPrefs(prefs) {
    writeLS(LS.agents, JSON.stringify({ removed: prefs.removed || [], custom: prefs.custom || [] }));
  }
  function normalizeCustom(raw, idx) {
    if (!raw || typeof raw !== "object") return null;
    var name = cleanText(raw.name, 12);
    if (!name) return null;
    var id = cleanText(raw.id, 32).replace(/[^0-9A-Za-z_-]/g, "");
    if (!id) id = "my_" + idx;
    var zone = SLOT_PRESETS[raw.zone] ? raw.zone : "meeting";
    var mode = MODE_META[raw.mode] ? raw.mode : "online";
    var emoji = firstGrapheme(raw.emoji) || "🤖";
    var color = /^#[0-9a-fA-F]{6}$/.test(String(raw.color || "")) ? String(raw.color) : COLOR_PRESETS[idx % COLOR_PRESETS.length];
    var aliases = [name];
    var alias = cleanText(raw.alias, 16);
    if (alias && aliases.indexOf(alias) === -1) aliases.push(alias);
    var role = cleanText(raw.role, 24) || "새 팀원";
    var x = Number(raw.x), y = Number(raw.y);
    if (!isFinite(x) || x < 4 || x > 96) x = null;
    if (!isFinite(y) || y < 4 || y > 96) y = null;
    var home = SLOT_PRESETS[zone][0];
    return {
      id: id, name: name, aliases: aliases, emoji: emoji, color: color,
      zone: zone, x: x == null ? home[0] : x, y: y == null ? home[1] : y,
      role: role, mbti: "", mode: mode, method: MODE_META[mode].method, idle: MODE_META[mode].idle,
      detail: role + " 담당으로 새로 들어온 팀원이에요.",
      presets: MODE_META[mode].presets.slice(), custom: true
    };
  }
  function buildAgentList() {
    var prefs = agentPrefs();
    var list = DEFAULT_AGENTS.filter(function (a) { return prefs.removed.indexOf(a.id) === -1; });
    var seen = {};
    list.forEach(function (a) { seen[a.id] = true; });
    prefs.custom.forEach(function (raw, i) {
      var a = normalizeCustom(raw, i);
      if (!a || seen[a.id]) return;
      seen[a.id] = true;
      list.push(a);
    });
    return list;
  }
  function slotFor(zone) {
    var slots = SLOT_PRESETS[zone] || SLOT_PRESETS.meeting;
    for (var i = 0; i < slots.length; i++) {
      var s = slots[i], free = true;
      for (var j = 0; j < AGENTS.length; j++) {
        if (AGENTS[j].zone !== zone) continue;
        if (Math.abs(AGENTS[j].x - s[0]) < 7 && Math.abs(AGENTS[j].y - s[1]) < 7) { free = false; break; }
      }
      if (free) return s.slice();
    }
    var base = slots[AGENTS.length % slots.length];
    return [
      Math.min(92, Math.max(8, base[0] + ((AGENTS.length % 3) - 1) * 5)),
      Math.min(88, Math.max(12, base[1] + ((AGENTS.length % 4) - 1) * 4))
    ];
  }
  function applyAgentChange() {
    AGENTS = buildAgentList();
    var keep = null;
    if (state.selected) AGENTS.forEach(function (a) { if (a.id === state.selected.id) keep = a; });
    state.selected = keep;
    var sel = {};
    AGENTS.forEach(function (a) { if (state.callSel[a.id]) sel[a.id] = true; });
    state.callSel = sel;
    var relayOk = false;
    AGENTS.forEach(function (a) { if (state.relayFor === a.id) relayOk = true; });
    if (!relayOk) state.relayFor = null;
    renderAgents();
    renderDashboard();
    renderAiList();
    renderHeroSub();
    renderStatTeam();
    renderCallSheet();
    renderRelayChips();
  }
  function removeAgentById(id) {
    var idx = -1;
    for (var i = 0; i < AGENTS.length; i++) if (AGENTS[i].id === id) idx = i;
    if (idx === -1) return null;
    var gone = AGENTS[idx];
    var prefs = agentPrefs();
    var snap = { agent: gone, custom: !!gone.custom, customIndex: -1 };
    if (gone.custom) {
      var next = [];
      prefs.custom.forEach(function (c) {
        if (String(c.id) === gone.id) { snap.customIndex = next.length; return; }
        next.push(c);
      });
      prefs.custom = next;
      if (snap.customIndex === -1) snap.customIndex = prefs.custom.length;
    } else if (prefs.removed.indexOf(gone.id) === -1) {
      prefs.removed.push(gone.id);
    }
    saveAgentPrefs(prefs);
    applyAgentChange();
    return snap;
  }
  function restoreAgentSnap(snap) {
    if (!snap || !snap.agent) return;
    var prefs = agentPrefs();
    if (snap.custom) {
      var at = Math.max(0, Math.min(snap.customIndex, prefs.custom.length));
      prefs.custom.splice(at, 0, snap.agent);
    } else {
      prefs.removed = prefs.removed.filter(function (x) { return x !== snap.agent.id; });
    }
    saveAgentPrefs(prefs);
    applyAgentChange();
  }
  function resetTeam() {
    saveAgentPrefs({ removed: [], custom: [] });
    applyAgentChange();
  }
  function removeAgentFlow(a) {
    var snap = removeAgentById(a.id);
    if (!snap) return;
    closeSheet("agentBackdrop");
    var verb = a.custom ? "지웠어요" : "목록에서 뺐어요";
    toast(a.name + " " + verb, {
      action: "되돌리기",
      ms: 6000,
      onAction: function () {
        restoreAgentSnap(snap);
        toast(a.name + " 님을 다시 불러왔어요");
      }
    });
  }

  /* ---------- theme ---------- */
  function applyTheme(theme) {
    document.documentElement.setAttribute("data-theme", theme);
    $("themeIco").textContent = theme === "dark" ? "🌙" : "☀️";
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#17130f" : "#f7f0e4");
    writeLS(LS.theme, theme);
  }

  /* ---------- tabs ---------- */
  function setTab(tab) {
    state.tab = tab;
    var panes = document.querySelectorAll(".pane");
    for (var i = 0; i < panes.length; i++) panes[i].classList.toggle("active", panes[i].id === "pane-" + tab);
    var tabs = document.querySelectorAll(".tabbtn");
    for (var j = 0; j < tabs.length; j++) {
      var on = tabs[j].getAttribute("data-tab") === tab;
      tabs[j].classList.toggle("active", on);
      tabs[j].setAttribute("aria-selected", on ? "true" : "false");
    }
    var navs = document.querySelectorAll(".bottomnav button");
    for (var k = 0; k < navs.length; k++) navs[k].classList.toggle("active", navs[k].getAttribute("data-nav") === tab);
    if (tab === "chat") {
      renderFeed();
      var feedNode = $("feed");
      feedNode.scrollTop = feedNode.scrollHeight;
    }
    if (tab === "cal") renderCalendar();
    if (tab === "memo") renderMemos();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  /* ---------- connection ---------- */
  function parseConn(raw) {
    var s = String(raw || "").trim();
    if (!s) return null;
    var roomMatch = s.match(/\/r\/([A-Za-z0-9_-]+)/);
    var keyMatch = s.match(/(amk_[A-Za-z0-9_-]{20,})/);
    if (!keyMatch) return null;
    return { room: roomMatch ? roomMatch[1] : DEFAULT_ROOM, key: keyMatch[1] };
  }

  /* ---------- v23: 주인님 1명으로 연결 ----------
     참가자를 새로 만들지 않고, 우편함 방장 자리(주인님, is_owner=1)의 열쇠를 한 번 발급받아 쓴다.
     발급에는 공간 열쇠(ams_)가 필요한데, ① 이 기기 우편함이 '열쇠 기억하기'로 기억해 둔 값을 같은 주소의
     localStorage에서 읽거나 ② 붙여넣은 값을 그 요청 한 번에만 쓴다. 공간 열쇠는 어디에도 저장하지 않고,
     주소에 붙이지 않으며(헤더 Bearer), 받은 열쇠(amk_)만 기존 방식대로 보관한다. */
  var SPACE_KEY_LS = "arsen.mailbox.v2.space_key";
  var SPACE_REMEMBER_LS = "arsen.mailbox.v2.remember_space";
  var SPACE_KEY_RE = /^ams_[A-Za-z0-9_-]{16,80}$/;

  function rememberedSpaceKey() {
    try {
      if (window.localStorage.getItem(SPACE_REMEMBER_LS) !== "1") return "";
      var saved = window.localStorage.getItem(SPACE_KEY_LS);
      return SPACE_KEY_RE.test(String(saved || "")) ? saved : "";
    } catch (e) { return ""; }
  }

  function parseSpaceInput(raw) {
    var s = String(raw || "").trim();
    if (!s) return null;
    if (SPACE_KEY_RE.test(s)) return { key: s, room: "" };
    var keyMatch = s.match(/(ams_[A-Za-z0-9_-]{16,80})/);
    if (!keyMatch) return null;
    var roomMatch = s.match(/\/r\/([A-Za-z0-9_-]+)/);
    return { key: keyMatch[1], room: roomMatch ? roomMatch[1] : "" };
  }

  function apiJson(path, spaceKey, method, body) {
    var headers = { authorization: "Bearer " + spaceKey };
    if (body !== undefined) headers["content-type"] = "application/json";
    return fetch(path, {
      method: method || "GET",
      headers: headers,
      credentials: "omit",
      cache: "no-store",
      body: body === undefined ? undefined : JSON.stringify(body)
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (!res.ok) {
          var error = new Error((data && data.error) || ("HTTP " + res.status));
          error.status = res.status;
          error.code = (data && data.error) || "";
          throw error;
        }
        return data;
      });
    });
  }

  /* 내 자리(방장 참가자)의 새 열쇠를 발급받는다. 서버는 공간 열쇠 소유자에게만, 그 방의 방장 자리만 재발급한다. */
  function mintOwnerSeat(spaceKey, wantedRoom) {
    return apiJson("/api/rooms", spaceKey).then(function (list) {
      var rooms = (list && list.rooms) || [];
      var byId = function (id) {
        for (var i = 0; i < rooms.length; i++) if (rooms[i].room_id === id) return rooms[i];
        return null;
      };
      var pick = (wantedRoom && byId(wantedRoom)) || byId(DEFAULT_ROOM) || rooms[0] || null;
      if (!pick) throw new Error("우편함에 방이 없어요");
      var seats = pick.participants || [];
      var owner = null;
      for (var s = 0; s < seats.length; s++) if (seats[s] && seats[s].is_owner) { owner = seats[s]; break; }
      if (!owner) throw new Error("방장 자리를 찾지 못했어요");
      var path = "/api/rooms/" + encodeURIComponent(pick.room_id) +
        "/participants/" + encodeURIComponent(owner.participant_id) + "/reissue";
      return apiJson(path, spaceKey, "POST", { delivery: "header" }).then(function (seat) {
        var key = seat && seat.key;
        if (typeof key !== "string" || key.indexOf("amk_") !== 0) throw new Error("열쇠를 받지 못했어요");
        return { room: pick.room_id, roomName: pick.name || "", key: key };
      });
    });
  }

  var srvBusy = false;
  function showSrvError(msg) {
    var err = $("srvErr");
    err.textContent = msg;
    err.classList.add("show");
  }
  function setSrvBusy(on) {
    srvBusy = on;
    var owner = $("srvOwner"), save = $("srvSave");
    if (owner) { owner.disabled = on; owner.textContent = on ? "연결 중…" : "👑 주인님으로 연결"; }
    if (save) save.disabled = on;
  }
  function ownerHint() {
    var hint = $("srvOwnerHint");
    if (!hint) return;
    hint.textContent = rememberedSpaceKey()
      ? "이 기기 우편함 열쇠가 기억돼 있어요. 한 번만 누르면 주인님 자리로 연결돼요."
      : "우편함 앱 설정에서 '이 기기에 열쇠 기억하기'를 켜면 열쇠 없이 연결돼요. 지금은 아래 칸에 공간 열쇠(ams_…)를 붙여넣어도 돼요.";
  }

  function finishConnect(conn, remember, asOwner) {
    var prevRoom = state.conn ? state.conn.room : "";
    saveConn(conn, remember);
    state.conn = conn;
    $("keyInput").value = "";
    closeSheet("serverBackdrop");
    state.messages = [];
    state.reads = [];
    state.next = 0;
    state.lastSync = 0;
    state.error = "";
    if (prevRoom && prevRoom !== conn.room) {
      state.seen = 0;
      storeDel(connStoreKind(), LS.seen);
      storeDel(connStoreKind(), LS.sync);
    }
    renderConn();
    syncMailbox({ full: true }).then(function () {
      if (!state.error) toast(((asOwner || state.meName === "주인님") ? "주인님으로 연결됐어요 · " : "연결됐어요 · ") + (state.roomName || "우편함"));
    });
  }

  function connectOwner(spaceKey, wantedRoom, remember) {
    setSrvBusy(true);
    mintOwnerSeat(spaceKey, wantedRoom).then(function (seat) {
      spaceKey = "";
      setSrvBusy(false);
      finishConnect({ room: seat.room, key: seat.key }, remember, true);
    }).catch(function (err) {
      spaceKey = "";
      setSrvBusy(false);
      var code = err && err.code;
      if (code === "forbidden") showSrvError("공간 열쇠가 맞지 않아요. 우편함 앱에서 '이 기기에 열쇠 기억하기'를 껐다 켜서 지금 열쇠로 갱신한 뒤 다시 눌러 주세요.");
      else if (code === "rate_limited") showSrvError("요청이 잠깐 막혔어요. 1분 뒤에 다시 눌러 주세요.");
      else showSrvError("주인님 자리로 연결하지 못했어요 (" + ((err && err.message) || err) + ")");
    });
  }

  function startConnect(ownerPreferred) {
    if (srvBusy) return;
    $("srvErr").classList.remove("show");
    var rememberBox = $("srvRemember");
    var remember = !rememberBox || rememberBox.checked;
    var raw = String($("keyInput").value || "").trim();
    var participant = parseConn(raw);
    if (participant) { finishConnect(participant, remember, false); return; }
    var space = parseSpaceInput(raw);
    if (space) { connectOwner(space.key, space.room, remember); return; }
    if (ownerPreferred) {
      var remembered = rememberedSpaceKey();
      if (remembered) { connectOwner(remembered, "", remember); return; }
      showSrvError("이 기기에 우편함 열쇠가 기억돼 있지 않아요. 우편함 앱 설정에서 '이 기기에 열쇠 기억하기'를 켜고 다시 눌러 주세요(켜져 있었다면 껐다 켜면 지금 열쇠로 갱신돼요). 아니면 공간 열쇠(ams_…)를 아래 칸에 붙여넣어 연결하세요.");
      $("keyInput").focus();
      return;
    }
    showSrvError("연결할 열쇠를 아래 칸에 붙여넣어 주세요.");
  }

  function openSheet(id) { $(id).hidden = false; }
  function closeSheet(id) { $(id).hidden = true; }

  function openServer() {
    $("srvErr").classList.remove("show");
    var rememberBox = $("srvRemember");
    if (rememberBox) rememberBox.checked = !(state.conn && connStoreKind() === "session");
    setSrvBusy(false);
    ownerHint();
    openSheet("serverBackdrop");
  }

  function renderConn() {
    var on = !!state.conn;
    var badge = $("connBadge");
    badge.classList.toggle("on", on);
    badge.replaceChildren();
    badge.appendChild(el("i", "sdot" + (on ? " on" : "")));
    badge.appendChild(document.createTextNode(on ? "연결됨" : "미연결"));

    var status = $("btnStatus");
    status.classList.toggle("warn", !on);
    $("statusText").textContent = on ? "ON" : "미연결";

    $("connSub").textContent = on
      ? (state.meName ? state.meName + "으로 연결 · " : "") + "방 '" + (state.roomName || "우편함") + "' · 5분마다 자동 확인"
      : "👑 주인님으로 연결하면 말풍선·대화가 실제 우편함과 이어져요";
  }

  function syncPill() {
    var node = $("syncPill");
    if (!state.lastSync) {
      node.textContent = state.conn ? "🕒 확인 중" : "🕒 미연결";
      return;
    }
    node.textContent = "🕒 " + clockOf(state.lastSync) + " 동기화";
  }

  /* ---------- mailbox ---------- */
  function mergeMessages(list, replace) {
    if (replace) {
      state.messages = list.slice();
    } else {
      var seen = {};
      state.messages.forEach(function (m) { seen[m.id] = true; });
      list.forEach(function (m) { if (!seen[m.id]) state.messages.push(m); });
    }
    state.messages.sort(function (a, b) { return a.id - b.id; });
    if (state.messages.length) {
      var maxId = state.messages[state.messages.length - 1].id;
      if (!state.next || state.next < maxId) state.next = maxId;
    }
  }

  function syncMailbox(opts) {
    opts = opts || {};
    if (!state.conn || state.loading) return Promise.resolve();
    if (state.retryUntil && Date.now() < state.retryUntil) return Promise.resolve();
    state.loading = true;
    var first = state.messages.length === 0 || opts.full;
    var since = first ? 0 : state.next;

    return fetch("/r/" + encodeURIComponent(state.conn.room) + "/messages?since=" + since, {
      headers: { "X-Mailbox-Key": state.conn.key },
      cache: "no-store",
      credentials: "omit"
    }).then(function (res) {
      if (res.status === 429) {
        var ra = Number(res.headers.get("Retry-After")) || 30;
        state.retryUntil = Date.now() + ra * 1000;
        scheduleRetry(ra);
        throw new Error("잠시 후 다시 (" + ra + "초)");
      }
      if (!res.ok) throw new Error("HTTP " + res.status);
      return res.json();
    }).then(function (data) {
      if (!data || !Array.isArray(data.messages)) throw new Error("bad response");
      state.roomName = (data.room && data.room.name) || state.roomName;
      if (state.roomName) writePref(LS.room, state.roomName);
      state.meName = (data.me && data.me.name) || state.meName;
      state.reads = Array.isArray(data.reads) ? data.reads : state.reads;
      mergeMessages(data.messages, first);
      if (typeof data.next === "number" && data.next > state.next) state.next = data.next;
      state.retryUntil = 0;
      if (!state.seen && state.messages.length) {
        state.seen = state.messages[state.messages.length - 1].id;
        writePref(LS.seen, String(state.seen));
      }
      state.lastSync = nowSec();
      state.error = "";
      cacheMessages();
      writePref(LS.sync, String(state.lastSync));
      scanRoomAutoRequests();
      renderConn();
      renderAgents();
      renderFeed();
      renderBadges();
      renderDashboard();
      renderCalendar();
      renderAiList();
      syncPill();
      renderHeroSub();
    }).catch(function (err) {
      state.error = String(err && err.message || err);
      $("statusText").textContent = state.retryUntil ? "잠시 대기" : "확인 필요";
      $("btnStatus").classList.add("warn");
      $("connSub").textContent = "연결 확인 필요 (" + state.error + ") · 마지막 성공 " + (state.lastSync ? clockOf(state.lastSync) : "없음");
      syncPill();
    }).then(function () { state.loading = false; });
  }

  function cacheMessages() {
    if (!state.conn) return;
    try {
      var list = state.messages.slice(-60).map(function (m) {
        var item = { id: m.id, sender: m.sender, sender_kind: m.sender_kind, text: m.text, created_at: m.created_at, reply_to: m.reply_to };
        if (m.image) item.image = { mime: m.image.mime, bytes: m.image.bytes, width: m.image.width, height: m.image.height };
        return item;
      });
      /* v28 — 누가 어디까지 읽었는지도 함께 저장해, 다시 열었을 때 마지막으로 확인한 읽음 표시가 남아 있게 해요. */
      writePref(LS.cache, JSON.stringify({ room: state.conn.room, at: nowSec(), reads: (state.reads || []).slice(0, 24), messages: list }));
    } catch (e) { /* quota */ }
  }

  function readCache() {
    var raw = storeGet(connStoreKind(), LS.cache);
    if (!raw) return null;
    try {
      var c = JSON.parse(raw);
      if (!c || !Array.isArray(c.messages)) return null;
      if (!state.conn || c.room !== state.conn.room) return null;
      return c;
    } catch (e) { return null; }
  }

  function scheduleRetry(sec) {
    if (state.retryTimer) clearTimeout(state.retryTimer);
    state.retryTimer = setTimeout(function () {
      state.retryTimer = null;
      state.retryUntil = 0;
      syncMailbox();
    }, Math.min(180, Math.max(5, sec)) * 1000);
  }

  var localIds = {};
  function isMine(m) {
    return m.sender === "주인님" || m.sender === "나" || !!localIds[m.id];
  }

  /* ---------- 읽음 표시 (v28) ---------- */
  /* 서버가 내려준 참가자별 읽기 위치(last_read_id)로 '내 질문을 누가 읽었는지'를 계산해요.
     방장 자리(is_owner=1)는 서버 목록에서 빼고 오므로 여기서 다시 거르지 않아도 되고,
     글쓴이 본인도 같은 이름으로 한 번 더 걸러요. */
  function readersOf(m) {
    var list = state.reads || [];
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var r = list[i];
      if (!r || !r.name || r.name === m.sender) continue;
      if (Number(r.last_read_id) < m.id) continue;
      if (m.created_at && Number(r.last_read_at) < Number(m.created_at)) continue;
      out.push(r);
    }
    return out;
  }

  function readLine(m) {
    var read = readersOf(m);
    var line = el("div", "mread" + (read.length ? "" : " idle"));
    if (!read.length) {
      line.textContent = "👀 아직 읽은 AI 없음";
      return line;
    }
    /* v29 — 읽은 AI를 '외 N명'으로 줄이지 않고 전원 이름을 보여줘요.
       이름 사이는 줄바꿈되고, 아이콘과 이름 사이는 끊기지 않도록 묶어 둡니다. */
    var names = read.map(function (r) {
      var a = agentOf(r.name);
      return (a ? a.emoji + "\u00A0" : "") + r.name;
    });
    line.textContent = "👀 " + names.join(" · ") + " 읽음";
    line.title = names.join(", ");
    return line;
  }

  function sendText(text, replyTo) {
    var body = String(text || "").trim();
    if (!body) return Promise.resolve(false);
    if (!state.conn) {
      toast("먼저 AI 서버 열쇠를 연결해 주세요");
      openServer();
      return Promise.resolve(false);
    }
    var payload = { text: body };
    if (replyTo) payload.reply_to = replyTo;
    return fetch("/r/" + encodeURIComponent(state.conn.room) + "/send", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Mailbox-Key": state.conn.key },
      credentials: "omit",
      body: JSON.stringify(payload)
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (res.status === 429) {
          var ra = Number(data.retry_after) || Number(res.headers.get("Retry-After")) || 30;
          state.retryUntil = Date.now() + ra * 1000;
          throw new Error("잠시 후 다시 (" + ra + "초)");
        }
        if (!res.ok) throw new Error(data.message || data.error || ("HTTP " + res.status));
        return data;
      });
    }).then(function (data) {
      var localId = typeof data.id === "number" ? data.id : state.next + 1;
      localIds[localId] = true;
      mergeMessages([{
        id: localId,
        sender: state.meName || "피클",
        text: body,
        created_at: nowSec(),
        reply_to: replyTo || null
      }], false);
      state.replyTo = null;
      renderReply();
      renderFeed();
      renderAgents();
      renderBadges();
      var sbtn = $("btnSend");
      sbtn.textContent = "보냄 ✓";
      setTimeout(function () { sbtn.textContent = "보내기"; }, 1300);
      toast("회의실에 보냈어요");
      return true;
    }).catch(function (err) {
      toast("전송 실패: " + (err.message || err));
      return false;
    });
  }

  /* ---------- 회의실: 사진 첨부 (v21) ---------- */
  var MAX_IMAGE_BYTES = 48000;
  var MAX_IMAGE_EDGE = 1600;
  var IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];
  var imageEntries = {};
  var imageQueue = [];
  var imageWorking = false;
  var photoObserver = typeof IntersectionObserver === "function" ? new IntersectionObserver(function (entries) {
    for (var i = 0; i < entries.length; i++) {
      if (!entries[i].isIntersecting) continue;
      photoObserver.unobserve(entries[i].target);
      loadImageSoon(Number(entries[i].target.getAttribute("data-image-id")));
    }
  }) : null;

  function formatBytes(bytes) {
    return bytes < 1000000
      ? Math.ceil(bytes / 1000).toLocaleString("ko-KR") + " KB"
      : (bytes / 1000000).toFixed(1) + " MB";
  }

  async function shrinkImage(file) {
    if (file.size > 20000000) throw new Error("사진이 너무 커요 (20MB까지)");
    if (IMAGE_TYPES.indexOf(file.type) === -1) throw new Error("PNG·JPEG·WebP 사진만 붙일 수 있어요");
    var bitmap;
    try {
      bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    } catch (e) {
      throw new Error("이 사진 파일을 열 수 없어요");
    }
    try {
      var canvas = document.createElement("canvas");
      var ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("이 브라우저는 사진 변환을 지원하지 않아요");
      var encode = function (format, quality) {
        return new Promise(function (resolve) { canvas.toBlob(resolve, format, quality); });
      };
      var fill = function (w, h) {
        ctx.globalCompositeOperation = "destination-over";
        ctx.fillStyle = "#fff";
        ctx.fillRect(0, 0, w, h);
      };
      var format = "image/webp";
      var prevW = 0, prevH = 0;
      var sizes = [1600, 1200, 960, 720, 540, 400, 320, 240];
      for (var s = 0; s < sizes.length; s++) {
        var edge = Math.min(sizes[s], MAX_IMAGE_EDGE);
        var ratio = Math.min(1, edge / Math.max(bitmap.width, bitmap.height));
        var w = Math.max(1, Math.round(bitmap.width * ratio));
        var h = Math.max(1, Math.round(bitmap.height * ratio));
        if (w === prevW && h === prevH) continue;
        prevW = w; prevH = h;
        canvas.width = w;
        canvas.height = h;
        ctx.globalCompositeOperation = "source-over";
        ctx.drawImage(bitmap, 0, 0, w, h);
        if (format === "image/jpeg") fill(w, h);
        var qualities = [0.85, 0.65, 0.44];
        for (var q = 0; q < qualities.length; q++) {
          var blob = await encode(format, qualities[q]);
          if (format === "image/webp" && (!blob || blob.type !== format)) {
            format = "image/jpeg";
            ctx.globalCompositeOperation = "source-over";
            ctx.drawImage(bitmap, 0, 0, w, h);
            fill(w, h);
            blob = await encode(format, qualities[q]);
          }
          if (blob && blob.type === format && blob.size <= MAX_IMAGE_BYTES) return { blob: blob, width: w, height: h };
        }
      }
      throw new Error("사진을 48KB 아래로 줄이지 못했어요. 더 작은 사진을 골라 주세요.");
    } finally {
      bitmap.close();
    }
  }

  function renderDraft() {
    var bar = $("composerDraft");
    var thumb = $("draftThumb");
    var size = $("draftSize");
    var remove = $("draftRemove");
    var hint = $("draftHint");
    var draft = state.draftImage;
    var busy = state.imgBusy;
    bar.hidden = !draft && !busy;
    thumb.hidden = !draft;
    remove.hidden = !draft;
    hint.hidden = !!draft || busy;
    if (draft) {
      thumb.src = draft.url;
      size.textContent = formatBytes(draft.blob.size) + " · " + draft.width + "×" + draft.height;
    } else {
      size.textContent = busy ? "사진을 줄이는 중…" : "";
    }
  }

  function setDraftImage(draft) {
    var old = state.draftImage;
    if (old && old !== draft) URL.revokeObjectURL(old.url);
    state.draftImage = draft;
    $("chatInput").placeholder = draft ? "사진 설명을 한 줄로 (선택)" : "대장님, 지시를 한 줄로";
    renderDraft();
  }

  function openPhotoPicker() {
    if (!state.conn) {
      toast("먼저 AI 서버 열쇠를 연결해 주세요");
      openServer();
      return;
    }
    var input = $("photoInput");
    input.value = "";
    input.click();
  }

  function choosePhoto(file) {
    if (!file || state.imgBusy) return;
    state.imgBusy = true;
    renderDraft();
    shrinkImage(file).then(function (result) {
      state.imgBusy = false;
      setDraftImage({ blob: result.blob, url: URL.createObjectURL(result.blob), width: result.width, height: result.height });
    }).catch(function (err) {
      state.imgBusy = false;
      renderDraft();
      toast(err && err.message ? err.message : "사진을 붙이지 못했어요");
    });
  }

  function sendImage(draft, caption, replyTo) {
    if (!state.conn) {
      toast("먼저 AI 서버 열쇠를 연결해 주세요");
      openServer();
      return Promise.resolve(false);
    }
    var headers = { "X-Mailbox-Key": state.conn.key, "Content-Type": draft.blob.type || "image/jpeg" };
    if (caption) headers["X-Mailbox-Text"] = encodeURIComponent(caption);
    return fetch("/r/" + encodeURIComponent(state.conn.room) + "/image", {
      method: "POST",
      headers: headers,
      credentials: "omit",
      cache: "no-store",
      body: draft.blob
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (data) {
        if (res.status === 429) {
          var ra = Number(data.retry_after) || Number(res.headers.get("Retry-After")) || 30;
          state.retryUntil = Date.now() + ra * 1000;
          throw new Error("잠시 후 다시 (" + ra + "초)");
        }
        if (!res.ok) {
          if (res.status === 503) throw new Error("이 방은 사진 첨부가 꺼져 있어요");
          if (res.status === 413) throw new Error("사진이 서버 한도(48KB)보다 커요");
          if (data.error === "image_unsupported") throw new Error("이 열쇠로는 사진을 올릴 수 없어요. 헤더 전용 열쇠로 다시 연결해 주세요");
          throw new Error(data.message || data.error || ("HTTP " + res.status));
        }
        return data;
      });
    }).then(function (data) {
      var id = typeof data.id === "number" ? data.id : state.next + 1;
      localIds[id] = true;
      if (state.next < id) state.next = id;
      imageEntries[id] = { url: draft.url };
      mergeMessages([{
        id: id,
        sender: state.meName || "피클",
        text: caption,
        created_at: nowSec(),
        reply_to: replyTo || null,
        image: { mime: draft.blob.type, bytes: draft.blob.size, width: draft.width, height: draft.height }
      }], false);
      state.replyTo = null;
      state.draftImage = null;
      state.imgBusy = false;
      $("chatInput").placeholder = "대장님, 지시를 한 줄로";
      renderDraft();
      renderReply();
      renderFeed();
      renderAgents();
      renderBadges();
      toast("사진을 보냈어요");
      syncMailbox();
      return true;
    }).catch(function (err) {
      toast("사진 전송 실패: " + (err.message || err));
      return false;
    });
  }

  function loadImageSoon(id) {
    if (!state.conn || !id) return;
    if (imageEntries[id]) return;
    imageEntries[id] = { pending: true };
    imageQueue.push(id);
    pumpImageQueue();
  }

  function pumpImageQueue() {
    if (imageWorking || !state.conn) return;
    var id = imageQueue.shift();
    if (id == null) return;
    imageWorking = true;
    fetch("/r/" + encodeURIComponent(state.conn.room) + "/image/" + id, {
      headers: { "X-Mailbox-Key": state.conn.key },
      credentials: "omit",
      cache: "no-store"
    }).then(function (res) {
      if (!res.ok) throw new Error("HTTP " + res.status);
      var type = res.headers.get("content-type") || "";
      if (!/^image\/(png|jpeg|webp)/i.test(type)) throw new Error("image_invalid");
      return res.blob();
    }).then(function (blob) {
      var entry = imageEntries[id];
      if (!entry) return;
      entry.pending = false;
      entry.url = URL.createObjectURL(blob);
      paintImage(id);
    }).catch(function () {
      var entry = imageEntries[id];
      if (!entry) return;
      entry.pending = false;
      entry.failed = true;
      paintImage(id);
    }).then(function () {
      imageWorking = false;
      setTimeout(pumpImageQueue, 200);
    });
  }

  function paintImage(id) {
    var entry = imageEntries[id];
    if (!entry) return;
    var nodes = document.querySelectorAll('.msg-photo[data-image-id="' + id + '"]');
    for (var i = 0; i < nodes.length; i++) {
      var btn = nodes[i];
      var img = btn.querySelector("img");
      var retry = btn.parentNode ? btn.parentNode.querySelector(".photo-retry") : null;
      if (entry.url && img) {
        img.src = entry.url;
        img.alt = img.alt || "첨부 사진";
        img.removeAttribute("aria-hidden");
        btn.classList.remove("loading");
        btn.hidden = false;
      }
      if (entry.failed) btn.hidden = true;
      if (retry) retry.hidden = !entry.failed;
    }
  }

  function releaseImage(id) {
    var entry = imageEntries[id];
    if (!entry) return;
    if (entry.url) URL.revokeObjectURL(entry.url);
    delete imageEntries[id];
  }

  function keepImages() {
    var live = {};
    for (var i = 0; i < state.messages.length; i++) {
      if (state.messages[i].image) live[state.messages[i].id] = true;
    }
    Object.keys(imageEntries).forEach(function (key) {
      if (!live[Number(key)]) releaseImage(Number(key));
    });
  }

  function clearImages() {
    imageQueue.length = 0;
    imageWorking = false;
    Object.keys(imageEntries).forEach(function (key) { releaseImage(Number(key)); });
  }

  function buildPhoto(m) {
    var frame = el("div", "msg-photo-frame");
    var caption = m.text || "사진";
    var ratio = Math.min(1, 300 / Math.max(1, m.image.width), 380 / Math.max(1, m.image.height));
    var w = Math.max(1, Math.round(m.image.width * ratio));
    var h = Math.max(1, Math.round(m.image.height * ratio));
    var btn = el("button", "msg-photo loading");
    btn.type = "button";
    btn.setAttribute("data-image-id", String(m.id));
    btn.setAttribute("aria-label", shorten(caption, 30) + " 크게 보기");
    btn.style.width = w + "px";
    btn.style.height = h + "px";
    var img = document.createElement("img");
    img.width = w;
    img.height = h;
    img.alt = "";
    img.setAttribute("aria-hidden", "true");
    btn.appendChild(img);
    var retry = el("button", "photo-retry", "사진을 불러오지 못했어요 · 다시 시도");
    retry.type = "button";
    retry.hidden = true;
    retry.addEventListener("click", function () {
      releaseImage(m.id);
      loadImageSoon(m.id);
      retry.hidden = true;
      btn.hidden = false;
    });
    btn.addEventListener("click", function () {
      var entry = imageEntries[m.id];
      if (entry && entry.url) openPhoto(m, entry.url);
    });
    frame.append(btn, retry);
    var entry = imageEntries[m.id];
    if (entry && entry.url) {
      img.src = entry.url;
      img.alt = caption;
      img.removeAttribute("aria-hidden");
      btn.classList.remove("loading");
    } else if (entry && entry.failed) {
      btn.hidden = true;
      retry.hidden = false;
    } else if (photoObserver) {
      photoObserver.observe(btn);
    } else {
      loadImageSoon(m.id);
    }
    return frame;
  }

  function openPhoto(m, url) {
    var dialog = $("photoDialog");
    var mime = m.image && m.image.mime ? m.image.mime : "image/jpeg";
    var suffix = mime === "image/jpeg" ? "jpg" : mime.slice(6);
    $("photoBig").src = url;
    $("photoBig").alt = m.text || "첨부 사진";
    $("photoCap").textContent = (m.text ? m.text + " · " : "") + clockOf(m.created_at) + (m.image ? " · " + formatBytes(m.image.bytes) : "");
    var save = $("photoSave");
    save.href = url;
    save.download = "uguri-photo-" + m.id + "." + suffix;
    if (dialog && typeof dialog.showModal === "function" && !dialog.open) dialog.showModal();
  }

  /* ---------- 회의실: AI 부르기 (v21) ---------- */
  function selectedCall() {
    return AGENTS.filter(function (a) { return !!state.callSel[a.id]; });
  }

  function renderCallSheet() {
    var wrap = $("callChips");
    wrap.replaceChildren();
    AGENTS.forEach(function (a) {
      var on = !!state.callSel[a.id];
      var chip = el("button", "call-chip" + (on ? " sel" : ""));
      chip.type = "button";
      chip.setAttribute("data-call", a.id);
      chip.setAttribute("aria-pressed", on ? "true" : "false");
      var av = el("span", "call-av", a.emoji);
      av.style.background = a.color;
      chip.appendChild(av);
      if (a.id === "uguri") chip.appendChild(el("span", "call-crown", "👑"));
      chip.appendChild(el("span", "call-name", a.name));
      chip.addEventListener("click", function () {
        if (state.callSel[a.id]) delete state.callSel[a.id];
        else state.callSel[a.id] = true;
        renderCallSheet();
      });
      wrap.appendChild(chip);
    });
    var picked = selectedCall().length;
    $("callCount").textContent = picked ? picked + "명 선택" : "부를 팀원을 골라 주세요";
    var all = picked === AGENTS.length;
    $("callAll").textContent = "모두";
    $("callAll").setAttribute("aria-pressed", all ? "true" : "false");
    $("callAll").setAttribute("aria-label", all ? "모두 해제" : "모두 선택");
    $("callGo").textContent = "부르기";
  }

  function insertIntoComposer(text) {
    var input = $("chatInput");
    var current = input.value.replace(/\s+$/, "");
    input.value = current ? current + " " + text : text;
    input.focus();
    try { input.setSelectionRange(input.value.length, input.value.length); } catch (e) { /* noop */ }
  }

  function mentionsOf(list) {
    return list.map(function (a) { return "@" + a.name; }).join(" ");
  }

  function openCall() {
    closeSheet("menuBackdrop");
    renderCallSheet();
    openSheet("callBackdrop");
  }

  function callSelectedNow() {
    var picked = selectedCall();
    if (!picked.length) {
      toast("부를 팀원을 먼저 골라 주세요");
      return;
    }
    closeSheet("callBackdrop");
    insertIntoComposer(mentionsOf(picked));
    toast(picked.length + "명을 불렀어요 · 지시를 한 줄 더해 보세요");
  }

  function renderRelayChips() {
    var wrap = $("relayChips");
    wrap.replaceChildren();
    AGENTS.forEach(function (a) {
      var on = state.relayFor === a.id;
      var chip = el("button", "relay-chip" + (on ? " sel" : ""));
      chip.type = "button";
      chip.setAttribute("data-relay", a.id);
      chip.setAttribute("aria-pressed", on ? "true" : "false");
      var av = el("span", "relay-av", a.emoji);
      av.style.background = a.color;
      chip.append(av, document.createTextNode(a.name));
      chip.addEventListener("click", function () {
        state.relayFor = on ? null : a.id;
        renderRelayChips();
      });
      wrap.appendChild(chip);
    });
  }

  function renderRelayCount() {
    var n = $("relayText").value.length;
    $("relayCount").textContent = n.toLocaleString("ko-KR") + " / 1800";
  }

  function openRelay() {
    state.relayFor = null;
    $("relayText").value = "";
    $("relayErr").classList.remove("show");
    renderRelayChips();
    renderRelayCount();
    closeSheet("callBackdrop");
    openSheet("relayBackdrop");
  }

  function relayAnswer() {
    var body = $("relayText").value.trim();
    var err = $("relayErr");
    if (!body) {
      err.textContent = "옮길 답을 붙여넣어 주세요.";
      err.classList.add("show");
      return;
    }
    err.classList.remove("show");
    var who = null;
    for (var i = 0; i < AGENTS.length; i++) if (AGENTS[i].id === state.relayFor) who = AGENTS[i];
    var text = "[답 옮기기" + (who ? " · @" + who.name : "") + "]\n" + body;
    var btn = $("relaySend");
    btn.disabled = true;
    sendText(text, null).then(function (ok) {
      btn.disabled = false;
      if (!ok) return;
      closeSheet("relayBackdrop");
      $("relayText").value = "";
      state.relayFor = null;
      renderRelayChips();
      renderRelayCount();
    });
  }

  function memoFromComposer() {
    var value = $("chatInput").value.trim();
    if (!value) {
      toast("메모 탭에서 길게 적을 수 있어요");
      setTab("memo");
      return;
    }
    upsertMemo(value, "personal");
    $("chatInput").value = "";
    toast("메모에 담아뒀어요");
  }

  function openComposerMenu() {
    var list = $("menuList");
    list.replaceChildren();
    [
      { ico: "📷", name: "사진 첨부", sub: "회의실에 사진과 한 줄 설명을 올려요", run: openPhotoPicker },
      { ico: "📢", name: "AI 부르기", sub: "부를 팀원을 골라 멘션을 넣어요", run: openCall },
      { ico: "📁", name: "메모에 담기", sub: "입력창 글을 메모 탭에 저장해요", run: memoFromComposer }
    ].forEach(function (item) {
      var row = el("button", "menu-item");
      row.type = "button";
      var main = el("span", "menu-main");
      main.appendChild(el("span", "menu-name", item.name));
      main.appendChild(el("span", "menu-sub", item.sub));
      row.append(el("span", "menu-ico", item.ico), main);
      row.addEventListener("click", function () {
        closeSheet("menuBackdrop");
        item.run();
      });
      list.appendChild(row);
    });
    openSheet("menuBackdrop");
  }

  /* ---------- map ---------- */
  function liveOf(agent) {
    for (var i = state.messages.length - 1; i >= 0; i--) {
      var m = state.messages[i];
      if (agent.aliases.indexOf(m.sender) !== -1) return m;
    }
    return null;
  }

  function renderHeroSub() {
    var node = $("heroSub");
    var n = AGENTS.length;
    if (state.conn && state.messages.length) {
      var fresh = state.messages.filter(function (m) { return nowSec() - m.created_at < 3600; }).length;
      node.textContent = n + "명의 팀원 · 새 소식 " + fresh + "건 · 5분마다 우편함 확인";
    } else if (state.conn) {
      node.textContent = "연결됐어요. 아직 새 글이 없습니다.";
    } else if (!n) {
      node.textContent = "아직 팀원이 없어요. 대시보드에서 AI를 추가해 보세요.";
    } else {
      node.textContent = n + "명의 팀원이 3개 구역에서 기다리고 있어요.";
    }
  }

  function renderStatTeam() {
    var pill = $("statTeam");
    if (pill) pill.textContent = "👥 " + AGENTS.length + "명 ON";
  }

  function renderAgents() {
    var wrap = $("agents");
    wrap.replaceChildren();
    if (!AGENTS.length) {
      wrap.appendChild(el("div", "map-empty", "아직 팀원이 없어요 · 대시보드에서 ＋ AI 추가"));
      renderChips();
      return;
    }
    var wide = window.matchMedia("(min-width: 620px)").matches;
    var inFocus = state.focus === "all" ? null : state.focus;
    var byRecent = AGENTS.slice().sort(function (a, b) {
      var ma = liveOf(a), mb = liveOf(b);
      return (mb ? mb.created_at : 0) - (ma ? ma.created_at : 0);
    });
    var topId = byRecent[0] ? byRecent[0].id : null;

    AGENTS.forEach(function (a, idx) {
      var live = liveOf(a);
      var node = el("div", "agent");
      node.setAttribute("data-agent", a.id);
      if (state.selected && state.selected.id === a.id) node.classList.add("sel");
      if (state.chatZone !== "all" && a.zone !== state.chatZone) node.classList.add("dim");
      node.style.left = a.x + "%";
      node.style.top = a.y + "%";

      var bubble = el("div", "bubble" + (live ? " live" : ""));
      bubble.textContent = live ? shorten(live.text, 26) : a.idle;
      var showBubble = false;
      if (state.selected && state.selected.id === a.id) showBubble = true;
      else if (live && a.id === topId) showBubble = true;
      else if (wide && inFocus && a.zone === inFocus) showBubble = true;
      if (showBubble) bubble.classList.add("show");

      var av = el("div", "av", a.emoji);
      av.style.background = a.color;
      av.style.animationDelay = (idx * 0.3).toFixed(2) + "s";
      var dot = el("span", "adot" + (a.mode === "relay" ? " relay" : (a.mode === "online" && live && nowSec() - live.created_at < 3600 ? " on" : "")));
      av.appendChild(dot);

      var nm = el("div", "nm", a.name);
      node.append(bubble, av, nm);
      node.addEventListener("click", function () { openAgent(a); });
      wrap.appendChild(node);
    });
    renderChips();
  }

  function renderChips() {
    var wrap = $("quickChips");
    wrap.replaceChildren();
    AGENTS.forEach(function (a) {
      var chip = el("button", "qchip" + (state.selected && state.selected.id === a.id ? " sel" : ""));
      chip.type = "button";
      var av = el("span", "qav", a.emoji);
      av.style.background = a.color;
      chip.append(av, document.createTextNode(a.name));
      chip.addEventListener("click", function () {
        state.selected = a;
        renderAgents();
        focusZone(a.zone);
      });
      wrap.appendChild(chip);
    });
  }

  function focusZone(zone) {
    state.focus = zone;
    state.zoom = zone === "all" ? 1 : 1.5;
    applyZoom();
    var nodes = document.querySelectorAll(".zone");
    for (var i = 0; i < nodes.length; i++) nodes[i].classList.toggle("sel", nodes[i].getAttribute("data-zone") === zone);
    $("mapHint").textContent = zone === "all" ? "📍 핀을 눌러 이동" : "🔍 " + (zone === "meeting" ? "대회의실" : zone === "desk" ? "지휘실" : "라운지") + " 확대 · ⟲ 리셋";
  }

  function applyZoom() {
    var c = ZONES[state.focus] || ZONES.all;
    var s = state.zoom;
    var tx = -(c[0] - 0.5) * 100 * s;
    var ty = -(c[1] - 0.5) * 100 * s;
    $("stageInner").style.transform = "translate(" + tx.toFixed(2) + "%, " + ty.toFixed(2) + "%) scale(" + s + ")";
  }

  function setZoom(delta) {
    var next = Math.min(2, Math.max(1, Math.round((state.zoom + delta) * 100) / 100));
    if (next === 1) state.focus = "all";
    state.zoom = next;
    applyZoom();
    if (next === 1) focusZone("all");
  }

  function applyBg(name) {
    var nextBg = BG_SRC[name] ? name : "warm";
    var changed = nextBg !== state.bg;
    state.bg = nextBg;
    writeLS(LS.bg, state.bg);
    var img = $("stageBg");
    if (changed) {
      img.style.opacity = "0";
      var reveal = function () { img.style.opacity = "1"; };
      img.onload = reveal;
      setTimeout(reveal, 900);
    }
    img.src = BG_SRC[state.bg];
    var btns = document.querySelectorAll("#bgSeg .seg-btn");
    for (var i = 0; i < btns.length; i++) btns[i].classList.toggle("active", btns[i].getAttribute("data-bg") === state.bg);
  }

  function applyMotion(on) {
    document.body.classList.toggle("motion", on);
    document.body.classList.toggle("no-motion", !on);
    var btn = $("btnMotion");
    btn.classList.toggle("on", on);
    btn.classList.toggle("off", !on);
    btn.setAttribute("aria-pressed", on ? "true" : "false");
    btn.textContent = on ? "✨ 움직임 ON" : "✨ 움직임 OFF";
    writeLS(LS.motion, on ? "1" : "0");
  }

  /* ---------- agent sheet ---------- */
  function openAgent(a) {
    state.selected = a;
    var live = liveOf(a);
    var av = $("sAvatar");
    av.style.background = a.color;
    av.textContent = a.emoji;
    $("sName").textContent = a.name;
    $("sRole").textContent = a.role + (a.mbti ? " · " + a.mbti : "") + " · " + zoneName(a.zone);

    var status = $("sStatus");
    status.replaceChildren();
    var liveChip = el("div", "sheet-live" + (live ? " on" : ""));
    if (live && nowSec() - live.created_at < 3600) {
      liveChip.textContent = "● 활동 중 · " + timeAgo(live.created_at) + " · " + a.method;
    } else if (live) {
      liveChip.textContent = "○ 최근 활동 " + timeAgo(live.created_at) + " · " + a.method;
    } else {
      liveChip.textContent = "○ " + a.idle + " · " + a.method;
    }
    status.append(liveChip, document.createTextNode(a.detail));

    var liveBox = $("sLive");
    if (live) {
      liveBox.hidden = false;
      liveBox.replaceChildren();
      var head = el("div", "hint-sm", "우편함 최근 글 · " + timeAgo(live.created_at));
      var body = el("div", "", live.text);
      liveBox.append(head, body);
    } else {
      liveBox.hidden = true;
      liveBox.replaceChildren();
    }

    var actions = $("sActions");
    actions.replaceChildren();

    var callNow = el("button", "chip-btn primary", "@" + a.name + " 호출");
    callNow.type = "button";
    callNow.addEventListener("click", function () {
      closeSheet("agentBackdrop");
      state.selected = null;
      state.chatZone = a.zone;
      syncZoneFilter();
      renderAgents();
      setTab("chat");
      insertIntoComposer("@" + a.name);
      toast("@" + a.name + " 호출을 입력창에 넣었어요");
    });
    actions.appendChild(callNow);

    a.presets.forEach(function (p) {
      var b = el("button", "chip-btn", p);
      b.type = "button";
      b.addEventListener("click", function () {
        closeSheet("agentBackdrop");
        toast("말풍선: " + p);
      });
      actions.appendChild(b);
    });

    var replyBtn = el("button", "chip-btn primary", "↩ 최근 글에 답글");
    replyBtn.type = "button";
    replyBtn.addEventListener("click", function () {
      if (!live) { toast("아직 이 팀원의 글이 없어요"); return; }
      state.replyTo = live;
      renderReply();
      closeSheet("agentBackdrop");
      setTab("chat");
    });
    actions.appendChild(replyBtn);

    var callBtn = el("button", "chip-btn", "@" + a.name + " 호출 복사");
    callBtn.type = "button";
    callBtn.addEventListener("click", function () {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText("@" + a.name + " ").then(function () {
          callBtn.textContent = "복사됨!";
          setTimeout(function () { callBtn.textContent = "@" + a.name + " 호출 복사"; }, 1200);
        }).catch(function () { toast("복사할 수 없어요"); });
      } else {
        toast("이 브라우저에서는 복사가 안 돼요");
      }
    });
    actions.appendChild(callBtn);

    openSheet("agentBackdrop");
    renderAgents();
  }

  function zoneName(z) {
    return z === "meeting" ? "대회의실" : z === "desk" ? "지휘실" : z === "lounge" ? "라운지" : "전체";
  }

  /* ---------- AI 추가 시트 (v22) ---------- */
  function syncPickSeg(id, attr, value) {
    var box = $(id);
    if (!box) return;
    var btns = box.querySelectorAll("[" + attr + "]");
    for (var i = 0; i < btns.length; i++) {
      var on = btns[i].getAttribute(attr) === value;
      btns[i].classList.toggle("active", on);
      btns[i].setAttribute("aria-pressed", on ? "true" : "false");
    }
  }

  function updateAddPreview() {
    var av = $("addPreviewAv");
    if (!av) return;
    av.style.background = addDraft.color;
    av.textContent = firstGrapheme($("addEmoji").value) || addDraft.emoji;
    $("addPreviewName").textContent = cleanText($("addName").value, 12) || "새 팀원";
    var role = cleanText($("addRole").value, 24);
    $("addPreviewMeta").textContent = (role || "역할 미정") + " · " + zoneName(addDraft.zone);
  }

  function renderAddPickers() {
    var ep = $("addEmojiPresets");
    ep.replaceChildren();
    var typed = $("addEmoji").value;
    var current = firstGrapheme(typed) || addDraft.emoji;
    EMOJI_PRESETS.forEach(function (e) {
      var b = el("button", "emoji-btn" + (!typed && current === e ? " sel" : ""), e);
      b.type = "button";
      b.setAttribute("aria-pressed", !typed && current === e ? "true" : "false");
      b.addEventListener("click", function () {
        addDraft.emoji = e;
        $("addEmoji").value = "";
        renderAddPickers();
      });
      ep.appendChild(b);
    });
    var cp = $("addColors");
    cp.replaceChildren();
    COLOR_PRESETS.forEach(function (c) {
      var b = el("button", "color-btn" + (addDraft.color === c ? " sel" : ""));
      b.type = "button";
      b.style.background = c;
      b.setAttribute("aria-label", "색상 " + c);
      b.setAttribute("aria-pressed", addDraft.color === c ? "true" : "false");
      b.addEventListener("click", function () {
        addDraft.color = c;
        renderAddPickers();
      });
      cp.appendChild(b);
    });
    syncPickSeg("addZone", "data-zone", addDraft.zone);
    syncPickSeg("addMode", "data-mode", addDraft.mode);
    updateAddPreview();
  }

  function openAddAgent() {
    var zone = state.chatZone && state.chatZone !== "all" ? state.chatZone : "meeting";
    addDraft = { emoji: "🤖", color: COLOR_PRESETS[AGENTS.length % COLOR_PRESETS.length], zone: zone, mode: "online" };
    $("addName").value = "";
    $("addRole").value = "";
    $("addEmoji").value = "";
    $("addAlias").value = "";
    $("addErr").textContent = "";
    $("addErr").classList.remove("show");
    renderAddPickers();
    openSheet("addBackdrop");
    setTimeout(function () { try { $("addName").focus(); } catch (e) { /* noop */ } }, 160);
  }

  function saveAddAgent() {
    var err = $("addErr");
    var name = cleanText($("addName").value, 12);
    if (!name) {
      err.textContent = "이름을 적어 주세요.";
      err.classList.add("show");
      $("addName").focus();
      return;
    }
    var dup = false;
    AGENTS.forEach(function (a) { if (a.name === name) dup = true; });
    if (dup) {
      err.textContent = "같은 이름의 팀원이 이미 있어요.";
      err.classList.add("show");
      return;
    }
    err.classList.remove("show");
    var slot = slotFor(addDraft.zone);
    var prefs = agentPrefs();
    prefs.custom.push({
      id: "my_" + Date.now().toString(36),
      name: name,
      alias: cleanText($("addAlias").value, 16),
      role: cleanText($("addRole").value, 24),
      emoji: firstGrapheme($("addEmoji").value) || addDraft.emoji,
      color: addDraft.color,
      zone: addDraft.zone,
      mode: addDraft.mode,
      x: slot[0],
      y: slot[1]
    });
    saveAgentPrefs(prefs);
    applyAgentChange();
    closeSheet("addBackdrop");
    toast(name + " 님을 " + zoneName(addDraft.zone) + "에 들였어요");
  }

  /* ---------- chat ---------- */
  function syncZoneFilter() {
    var btns = document.querySelectorAll("#zoneFilter .zf-btn");
    for (var i = 0; i < btns.length; i++) btns[i].classList.toggle("active", btns[i].getAttribute("data-zf") === state.chatZone);
  }

  function renderReply() {
    var bar = $("replyPreview");
    if (!state.replyTo) { bar.hidden = true; $("replyPreviewText").textContent = ""; return; }
    bar.hidden = false;
    $("replyPreviewText").textContent = state.replyTo.sender + " · " + shorten(state.replyTo.text, 34) + " 에 답글";
  }

  function renderFeed() {
    var feed = $("feed");
    var stayAtBottom = feed.scrollHeight - feed.scrollTop - feed.clientHeight < 90;
    feed.replaceChildren();
    if (photoObserver) photoObserver.disconnect();
    renderReply();

    if (!state.conn) {
      var empty = el("div", "feed-empty");
      empty.append(
        el("div", "", "📬 아직 우편함과 연결되지 않았어요"),
        el("div", "", "AI 서버 열쇠를 연결하면 실제 대화가 여기 그대로 흘러와요.")
      );
      var b = el("button", "btn-solid", "AI 서버 연결");
      b.type = "button";
      b.style.marginTop = "10px";
      b.addEventListener("click", openServer);
      empty.appendChild(b);
      feed.appendChild(empty);
      return;
    }

    var list = state.messages.filter(function (m) {
      if (state.chatZone === "all") return true;
      var a = agentOf(m.sender);
      return a && a.zone === state.chatZone;
    });

    if (!list.length) {
      feed.appendChild(el("div", "feed-empty", "아직 이 구역에 글이 없어요. 아래에 한 줄 지시를 남겨보세요."));
      return;
    }

    var lastDay = "";
    list.forEach(function (m) {
      var d = new Date(m.created_at * 1000);
      var key = d.getFullYear() + "-" + d.getMonth() + "-" + d.getDate();
      if (key !== lastDay) {
        lastDay = key;
        var sep = el("div", "chat-meta", dayLabel(m.created_at));
        sep.style.justifyContent = "center";
        sep.style.borderBottom = "0";
        feed.appendChild(sep);
      }

      var a = agentOf(m.sender);
      var mine = isMine(m);
      var row = el("div", "msg" + (mine ? " mine" : ""));

      var av = el("div", "mav");
      if (mine) { av.textContent = "🙋"; av.style.background = "#b08968"; }
      else if (a) { av.textContent = a.emoji; av.style.background = a.color; }
      else { av.textContent = (m.sender || "?").slice(0, 1); av.style.background = "#8a8272"; }

      var body = el("div", "mbody");
      var head = el("div", "mhead");
      head.appendChild(el("span", "mname", mine ? "대장님" : (a ? a.name : m.sender)));
      if (mine) {
        head.appendChild(el("span", "mbadge role", "지시"));
      } else if (a) {
        head.appendChild(el("span", "mbadge role", a.role.split(" · ")[0]));
        head.appendChild(el("span", "mbadge", a.mbti));
      }
      head.appendChild(el("span", "", clockOf(m.created_at)));
      var rb = el("button", "mreply", "↩ 답글");
      rb.type = "button";
      rb.addEventListener("click", function () {
        state.replyTo = m;
        renderReply();
        $("chatInput").focus();
      });
      var saveMemo = el("button", "mreply", "📁 메모");
      saveMemo.type = "button";
      saveMemo.addEventListener("click", function () {
        var zone = a ? zoneName(a.zone) : "회의실";
        upsertMemo(m.text + "\n\n#" + zone, "personal");
        toast("메모 탭에 저장했어요 · #" + zone);
      });
      var acts = el("span", "macts");
      acts.append(rb, saveMemo);
      head.appendChild(acts);
      body.appendChild(head);

      var text = el("div", "mtext");
      if (m.reply_to) {
        var target = null;
        for (var i = 0; i < state.messages.length; i++) if (state.messages[i].id === m.reply_to) { target = state.messages[i]; break; }
        var q = el("span", "quote");
        var quoted = target ? (target.text || (target.image ? "📷 사진" : "원문")) : "원문";
        q.append(el("b", "", "↩ " + (target ? target.sender : "이전 글") + " · "), document.createTextNode(shorten(quoted, 40)));
        text.appendChild(q);
      }
      if (m.image) text.appendChild(buildPhoto(m));
      if (m.text) text.appendChild(document.createTextNode(m.text));
      else if (!m.image) text.appendChild(document.createTextNode("(내용 없음)"));
      body.appendChild(text);
      if (mine || m.sender_kind === "human") body.appendChild(readLine(m));


      row.append(av, body);
      feed.appendChild(row);
    });

    var meta = $("chatMetaLeft");
    var unread = unreadCount();
    meta.textContent = "메시지 " + state.messages.length + " · 새 글 " + unread + " · 마지막 확인 " + (state.lastSync ? clockOf(state.lastSync) : "—");
    keepImages();
    if (stayAtBottom) feed.scrollTop = feed.scrollHeight;
  }

  function unreadCount() {
    var n = 0;
    for (var i = 0; i < state.messages.length; i++) {
      if (state.messages[i].id > state.seen && !isMine(state.messages[i])) n++;
    }
    return n;
  }

  function markSeen() {
    var max = state.seen;
    for (var i = 0; i < state.messages.length; i++) if (state.messages[i].id > max) max = state.messages[i].id;
    if (max !== state.seen) { state.seen = max; writePref(LS.seen, String(max)); }
    renderBadges();
  }

  function renderBadges() {
    var n = unreadCount();
    var badge = $("bellBadge");
    badge.hidden = n === 0;
    badge.textContent = n > 99 ? "99+" : String(n);
    renderZoneBadges();
    renderBell();

    var chatTab = document.querySelector('.tabbtn[data-tab="chat"]');
    if (chatTab) {
      var oldTabCount = chatTab.querySelector(".tab-count");
      if (oldTabCount) oldTabCount.remove();
      if (n) chatTab.appendChild(el("span", "tab-count", n > 99 ? "99+" : String(n)));
    }

    var chatNav = document.querySelector('.bottomnav [data-nav="chat"]');
    if (chatNav) {
      var oldNavCount = chatNav.querySelector(".nav-count");
      if (oldNavCount) oldNavCount.remove();
      if (n) chatNav.appendChild(el("span", "nav-count", n > 99 ? "99+" : String(n)));
    }
  }

  function renderZoneBadges() {
    var btns = document.querySelectorAll("#zoneFilter .zf-btn");
    for (var i = 0; i < btns.length; i++) {
      var btn = btns[i];
      var z = btn.getAttribute("data-zf");
      var oldCount = btn.querySelector(".zf-count");
      if (oldCount) oldCount.remove();
      var oldMention = btn.querySelector(".zf-mention");
      if (oldMention) oldMention.remove();
      var count = 0;
      var mention = false;
      for (var j = 0; j < state.messages.length; j++) {
        var m = state.messages[j];
        if (m.id <= state.seen || isMine(m)) continue;
        var ag = agentOf(m.sender);
        if (z !== "all" && (!ag || ag.zone !== z)) continue;
        count++;
        if (/@(대장님|전체|우구리|피클)/.test(m.text || "")) mention = true;
      }
      if (count) btn.appendChild(el("span", "zf-count", count > 99 ? "99+" : String(count)));
      if (mention) btn.appendChild(el("span", "zf-mention", "@"));
    }
  }

  function renderBell() {
    var body = $("bellBody");
    var list = [];
    for (var i = state.messages.length - 1; i >= 0 && list.length < 8; i--) {
      if (state.messages[i].id > state.seen && !isMine(state.messages[i])) list.push(state.messages[i]);
    }
    body.replaceChildren();
    if (!list.length) {
      body.appendChild(el("p", "hint-sm", state.conn ? "새 글이 없어요. 5분마다 자동으로 확인하고 있어요." : "연결하면 새 글이 여기에 모여요."));
      return;
    }
    list.forEach(function (m) {
      var a = agentOf(m.sender);
      var item = el("div", "bell-item");
      var av = el("div", "mav");
      if (a) { av.textContent = a.emoji; av.style.background = a.color; } else { av.textContent = "💬"; av.style.background = "#8a8272"; }
      var right = el("div", "");
      right.appendChild(el("div", "bmeta", (a ? a.name : m.sender) + " · " + timeAgo(m.created_at)));
      right.appendChild(el("div", "btxt", m.text || (m.image ? "📷 사진" : "")));
      item.append(av, right);
      item.addEventListener("click", function () {
        state.chatZone = a ? a.zone : "all";
        syncZoneFilter();
        closeSheet("bellBackdrop");
        setTab("chat");
      });
      body.appendChild(item);
    });
  }

  /* ---------- dashboard ---------- */
  /* ---------- 자동화 목록 (v26) ---------- */
  /* 기본 목록 — 예전엔 화면에 박혜 있던 다섯 줄. 이제 맡긴 대상(owner)·켜고 끄기·삭제가 붙어 이 기기에 저장돼요. */
  var AUTO_DEFAULTS = [
    /* v27 — 부구리 평일 모닝콜은 이제 기본 등록 항목이라 새 버전을 열자마자 캘린더 07:20에 보여요. */
    { id: "bugu_call", ico: "☎️", title: "평일 모닝콜", owner: "bugu", ownerName: "부구리", ownerEmoji: "🪶",
      cycle: "평일 07:20", desc: "전화로 깨우고, 못 받으면 07:25 알림을 보내드려요.",
      at: 440, days: [1, 2, 3, 4, 5], aliases: ["buguri-morning", "bugu_morning"] },
    { id: "dosu", ico: "🩺", title: "도수 스케줄 · 웹앱 동기화", owner: "uguri", ownerName: "우구리", ownerEmoji: "🦉",
      cycle: "매일 08:10 · 13:00", desc: "시트 스케줄을 읽어 위젯과 웹앱을 갱신해요.", at: 490,
      slots: [{ t: 490, name: "모닝 브리핑 · 도수 동기화" }, { t: 780, name: "도수 스케줄 동기화" }] },
    { id: "naver", ico: "🪙", title: "네이버 포인트 수집", owner: "uguri", ownerName: "우구리", ownerEmoji: "🦉",
      cycle: "매일 10:00", desc: "출석 체크와 미션을 확인해 포인트를 모아요.", at: 600 },
    { id: "sample", ico: "🎁", title: "0원 체험단 자동 응모", owner: "uguri", ownerName: "우구리", ownerEmoji: "🦉",
      cycle: "월·수·금 10:30 · 16:30", desc: "신청 가능한 상품을 확인해 응모해요.", at: 630, days: [1, 3, 5],
      slots: [{ t: 630, name: "0원 체험단 응모" }, { t: 990, name: "0원 체험단 응모 · 오후 회차" }] },
    /* v27 — 인스팅트가 맡은 캠핑장 취소표 감시(시각 없이 상시). */
    { id: "instinct-camp-watch", ico: "⛺", title: "캠핑장 취소표 감시", owner: "instinct", ownerName: "인스팅트", ownerEmoji: "⚡",
      cycle: "수시 감시", desc: "12/5~6 등 광주 캠핑장 취소표가 나오면 우편함으로 바로 알려드려요.", at: -1 },
    /* v30 — 인스팅트가 맡은 도시락반장 당일 메뉴 알림(평일 10:00). */
    { id: "instinct-lunch-menu", ico: "🍱", title: "도시락반장 당일 메뉴 알림", owner: "instinct", ownerName: "인스팅트", ownerEmoji: "⚡",
      cycle: "평일 10:00", desc: "도시락반장 광주본점 주간 식단표를 확인해 당일 메뉴를 알려드려요.", at: 600, days: [1, 2, 3, 4, 5] },
    { id: "night", ico: "🌙", title: "익일 스케줄 · 타임트리", owner: "uguri", ownerName: "우구리", ownerEmoji: "🦉",
      cycle: "매일 23:00", desc: "다음 날 환자 동선과 준비물을 정리해요.", at: 1380 },
    { id: "bridge", ico: "📬", title: "우편함 5분 브릿지", owner: "uguri", ownerName: "우구리", ownerEmoji: "🦉",
      cycle: "5분마다", desc: "새 글을 확인해 오피스 말풍선을 갱신해요.", at: -1, conn: true }
  ];
  /* 다른 AI가 제안해 온 일 — 목록에 바로 넣지 않고 '대기 중인 일'에서 설명을 먼저 보여줘요. */
  var AUTO_PENDING = [
    { id: "bugu_room", ico: "👀", title: "방 확인", owner: "bugu", ownerName: "부구리", ownerEmoji: "🪶",
      cycle: "5분마다", desc: "셋톡과 우편함 두 방을 5분마다 확인해 부구리를 부른 글에만 답해요.", at: -1 },
    { id: "bugu_follow", ico: "🗓️", title: "일정·알림 후속", owner: "bugu", ownerName: "부구리", ownerEmoji: "🪶",
      cycle: "요청 시", desc: "일정·반복 알림과 예약 후속 확인을 챙겨드려요.", at: -1 }
  ];
  /* 예전 이름으로 저장된 항목을 새 id로 맞춰 주는 표 (v26 → v27 마이그레이션) */
  var AUTO_ALIAS = { "buguri-morning": "bugu_call", "bugu_morning": "bugu_call" };
  var AUTO_ICONS = ["🤖", "☎️", "👀", "🗓️", "⏰", "🩺", "🪙", "🎁", "🌙", "📬", "📌", "🧺", "⛺", "📨"];
  var AUTO_CYCLE_PRESETS = ["매일 09:00", "평일 07:20", "주말 10:00", "월·수·금 10:30", "5분마다", "수시 감시"];
  var autoDraft = { ico: "🤖", owner: "uguri" };

  /* ---------- 주기 문자열 → 시각·요일 해석 (v27) ---------- */
  var DAY_CHARS = { "일": 0, "월": 1, "화": 2, "수": 3, "목": 4, "금": 5, "토": 6 };
  function parseCycleTimes(cycle) {
    var out = [];
    var s = String(cycle || "");
    var re = /([01]?\d|2[0-3])\s*:\s*([0-5]\d)/g;
    var m;
    while ((m = re.exec(s))) {
      var t = Number(m[1]) * 60 + Number(m[2]);
      if (out.indexOf(t) === -1) out.push(t);
    }
    return out.sort(function (a, b) { return a - b; });
  }
  function parseCycleDays(cycle) {
    var s = String(cycle || "");
    if (/수시|상시|계속|종일|24시간|언제든|요청\s*시|필요할\s*때/.test(s)) return null;
    var cut = s.search(/\d/);
    var head = cut > -1 ? s.slice(0, cut) : s;
    if (/매일|날마다|every\s*day/i.test(head)) return null;
    if (/평일|주중|월\s*[~\-–]\s*금/.test(head)) return [1, 2, 3, 4, 5];
    if (/주말|토\s*[~\-–·,\/]?\s*일/.test(head)) return [0, 6];
    var days = [];
    for (var i = 0; i < head.length; i++) {
      var d = DAY_CHARS[head.charAt(i)];
      if (typeof d === "number" && days.indexOf(d) === -1) days.push(d);
    }
    return days.length ? days.sort(function (a, b) { return a - b; }) : null;
  }
  function cycleSlotsOf(t) {
    if (t && Array.isArray(t.slots) && t.slots.length) {
      return t.slots.filter(function (s) { return s && typeof s.t === "number"; })
        .map(function (s) { return { t: s.t, name: s.name || t.title }; });
    }
    return parseCycleTimes(t && t.cycle).map(function (t2) { return { t: t2, name: (t && t.title) || "" }; });
  }
  function dayTagText(days) {
    if (!days || !days.length) return "매일";
    if (days.length === 5 && [1, 2, 3, 4, 5].every(function (d) { return days.indexOf(d) !== -1; })) return "평일";
    if (days.length === 2 && days.indexOf(0) !== -1 && days.indexOf(6) !== -1) return "주말";
    return days.map(function (d) { return DAY[d]; }).join("·");
  }

  function autoStrArr(v) {
    return Array.isArray(v) ? v.filter(function (x) { return typeof x === "string" && x; }) : [];
  }
  function normAutoItem(raw, idx) {
    if (!raw || typeof raw !== "object") return null;
    var title = cleanText(raw.title, 30);
    if (!title) return null;
    var id = cleanText(raw.id, 32).replace(/[^0-9A-Za-z_-]/g, "");
    if (!id) id = "myauto_" + idx;
    var at = Number(raw.at);
    var days = null;
    if (Array.isArray(raw.days)) {
      days = raw.days.filter(function (d) { return typeof d === "number" && d >= 0 && d <= 6 && d % 1 === 0; });
      if (!days.length) days = null;
    }
    var fromMsg = Number(raw.fromMsg);
    return {
      id: id,
      ico: firstGrapheme(raw.ico) || "🤖",
      title: title,
      owner: cleanText(raw.owner, 24),
      ownerName: cleanText(raw.ownerName, 12),
      ownerEmoji: firstGrapheme(raw.ownerEmoji) || "",
      cycle: cleanText(raw.cycle, 24) || "요청 시",
      desc: cleanText(raw.desc, 120),
      at: isFinite(at) && at >= 0 && at < 1440 ? at : -1,
      days: days,
      fromMsg: isFinite(fromMsg) && fromMsg > 0 ? fromMsg : 0,
      custom: true
    };
  }
  function autoStore() {
    var base = { ver: 0, items: [], off: [], removed: [], registered: [], proposals: [], roomMark: 0 };
    var raw = readLS(LS.autos, "");
    if (!raw) return base;
    try {
      var o = JSON.parse(raw);
      if (!o || typeof o !== "object") return base;
      var items = [];
      if (Array.isArray(o.items)) {
        o.items.forEach(function (it, i) {
          var n = normAutoItem(it, i);
          if (n) items.push(n);
        });
      }
      var proposals = [];
      if (Array.isArray(o.proposals)) {
        o.proposals.forEach(function (it, i) {
          var n = normAutoItem(it, i);
          if (n) proposals.push(n);
        });
      }
      var mark = Number(o.roomMark);
      return {
        ver: Number(o.v) || 1,
        items: items, off: autoStrArr(o.off), removed: autoStrArr(o.removed), registered: autoStrArr(o.registered),
        proposals: proposals, roomMark: isFinite(mark) && mark > 0 ? mark : 0
      };
    } catch (e) { return base; }
  }
  function saveAutoStore(st) {
    writeLS(LS.autos, JSON.stringify({
      v: 2,
      items: st.items || [],
      off: st.off || [],
      removed: st.removed || [],
      registered: st.registered || [],
      proposals: st.proposals || [],
      roomMark: st.roomMark || 0
    }));
  }
  /* v26까지 저장된 값을 그대로 두고 새 기본 항목만 더해요(중복·설정 유실 없이). */
  function migrateAutos() {
    var raw = readLS(LS.autos, "");
    if (!raw) return;
    var st = autoStore();
    if (st.ver >= 2) return;
    function canon(list) {
      var out = [];
      list.forEach(function (x) {
        var id = AUTO_ALIAS[x] || x;
        if (out.indexOf(id) === -1) out.push(id);
      });
      return out;
    }
    st.off = canon(st.off);
    st.removed = canon(st.removed);
    st.registered = canon(st.registered);
    saveAutoStore(st);
  }
  /* 맡긴 대상 — 오피스 팀원 목록(AGENTS)과 이름으로 맞춰 보고, 없으면 저장해 둔 이름·아이콘을 써요. */
  function ownerInfo(id, hintName, hintEmoji) {
    var wantId = String(id || "");
    var wantName = cleanText(hintName, 12);
    for (var i = 0; i < AGENTS.length; i++) {
      var a = AGENTS[i];
      if (a.id === wantId || (wantName && a.name === wantName) || (!wantId && !wantName && a.id === "uguri")) {
        return { id: a.id, name: a.name, emoji: a.emoji, color: a.color };
      }
    }
    var fallback = { uguri: "우구리", bugu: "부구리" };
    return {
      id: wantId || "me",
      name: wantName || fallback[wantId] || wantId || "나",
      emoji: firstGrapheme(hintEmoji) || (wantId === "bugu" ? "🪶" : "🦉"),
      color: ""
    };
  }
  function autoShape(t, st) {
    var o = ownerInfo(t.owner, t.ownerName, t.ownerEmoji);
    var slots = cycleSlotsOf(t);
    var days = t.days && t.days.length ? t.days : parseCycleDays(t.cycle);
    return {
      id: t.id, ico: t.ico || "🤖", title: t.title,
      ownerId: o.id, ownerName: o.name, ownerEmoji: o.emoji, ownerColor: o.color,
      cycle: t.cycle || "요청 시", desc: t.desc || "",
      at: slots.length ? slots[0].t : -1, days: days, times: slots,
      conn: !!t.conn, custom: !!t.custom,
      on: st.off.indexOf(t.id) === -1
    };
  }
  function autoAll() {
    var st = autoStore();
    var out = [];
    AUTO_DEFAULTS.forEach(function (t) {
      if (st.removed.indexOf(t.id) !== -1) return;
      out.push(autoShape(t, st));
    });
    AUTO_PENDING.forEach(function (t) {
      if (st.removed.indexOf(t.id) !== -1) return;
      if (st.registered.indexOf(t.id) === -1) return;
      out.push(autoShape(t, st));
    });
    st.items.forEach(function (t) { out.push(autoShape(t, st)); });
    return out;
  }
  function autoPending() {
    var st = autoStore();
    var out = AUTO_PENDING.filter(function (t) {
      return st.removed.indexOf(t.id) === -1;
    }).map(function (t) {
      var o = ownerInfo(t.owner, t.ownerName, t.ownerEmoji);
      return {
        id: t.id, ico: t.ico, title: t.title, cycle: t.cycle, desc: t.desc, at: t.at,
        ownerId: o.id, ownerName: o.name, ownerEmoji: o.emoji,
        registered: st.registered.indexOf(t.id) !== -1
      };
    });
    st.proposals.forEach(function (t) {
      var o = ownerInfo(t.owner, t.ownerName, t.ownerEmoji);
      out.push({
        id: t.id, ico: t.ico, title: t.title, cycle: t.cycle, desc: t.desc, at: t.at,
        ownerId: o.id, ownerName: o.name, ownerEmoji: o.emoji,
        registered: false, proposal: true
      });
    });
    return out;
  }
  function autoRawOf(id) {
    var found = null;
    AUTO_DEFAULTS.concat(AUTO_PENDING).forEach(function (t) { if (t.id === id) found = t; });
    if (!found) autoStore().items.forEach(function (t) { if (t.id === id) found = t; });
    if (!found) autoStore().proposals.forEach(function (t) { if (t.id === id) found = t; });
    return found;
  }
  function autoStatus(a, minutes, today) {
    if (!a.on) return { text: "꺼짐", cls: " wait" };
    if (a.conn) return state.conn ? { text: "가동 중", cls: "" } : { text: "대기", cls: " wait" };
    if (!a.times || !a.times.length) return { text: "가동 중", cls: "" };
    if (a.days && a.days.indexOf(today) === -1) return { text: "오늘 아님", cls: " wait" };
    var remain = a.times.some(function (s) { return minutes < s.t; });
    return remain ? { text: "예약", cls: "" } : { text: "완료", cls: "" };
  }
  function ownerBadge(name, emoji) {
    var b = el("span", "owner-badge");
    b.append(el("span", "ob-ico", firstGrapheme(emoji) || "🤖"), el("span", "ob-name", name));
    return b;
  }

  function renderAutoChips(all, pend) {
    var box = $("autoOwnerChips");
    if (!box) return;
    box.replaceChildren();
    var owners = [], byId = {};
    function note(ownerId, ownerName, ownerEmoji, kind) {
      if (!ownerId) return;
      var o = byId[ownerId];
      if (!o) {
        o = byId[ownerId] = { id: ownerId, name: ownerName, emoji: ownerEmoji, items: 0, pending: 0 };
        owners.push(o);
      }
      if (kind === "item") o.items++;
      else o.pending++;
    }
    all.forEach(function (a) { note(a.ownerId, a.ownerName, a.ownerEmoji, "item"); });
    pend.forEach(function (p) { if (!p.registered) note(p.ownerId, p.ownerName, p.ownerEmoji, "pending"); });
    if (state.autoOwner !== "all" && !byId[state.autoOwner]) state.autoOwner = "all";
    function chip(label, ownerId) {
      var on = state.autoOwner === ownerId;
      var b = el("button", "owner-chip" + (on ? " active" : ""), label);
      b.type = "button";
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.addEventListener("click", function () {
        state.autoOwner = ownerId;
        renderAutoSection();
      });
      box.appendChild(b);
    }
    chip("전체 " + all.length, "all");
    owners.forEach(function (o) {
      var tail = o.items ? " " + o.items : (o.pending ? " · 대기 " + o.pending : " 0");
      chip(firstGrapheme(o.emoji) + " " + o.name + tail, o.id);
    });
  }

  function renderAutoList(all) {
    var wrap = $("autoList");
    if (!wrap) return;
    wrap.replaceChildren();
    var minutes = nowMinutes();
    var today = new Date().getDay();
    var list = all.filter(function (a) { return state.autoOwner === "all" || a.ownerId === state.autoOwner; });
    if (!list.length) {
      var empty = el("div", "auto-empty");
      empty.appendChild(el("div", "", state.autoOwner === "all" ? "아직 등록된 자동화가 없어요." : (ownerInfo(state.autoOwner).name + "한테 맡긴 자동화는 아직 없어요.")));
      empty.appendChild(el("div", "auto-empty-sub", "＋ 자동화 추가로 직접 넣거나, 아래 대기 중인 일을 등록해 보세요."));
      wrap.appendChild(empty);
      return;
    }
    list.forEach(function (a) {
      var card = el("div", "auto-card" + (a.on ? "" : " off"));
      card.appendChild(el("div", "aico", a.ico));
      var main = el("div", "auto-main");
      main.appendChild(el("div", "atitle", a.title));
      var meta = el("div", "ameta");
      meta.appendChild(ownerBadge(a.ownerName, a.ownerEmoji));
      meta.appendChild(el("span", "asub", a.cycle));
      main.appendChild(meta);
      if (a.desc) main.appendChild(el("div", "adesc", a.desc));
      card.appendChild(main);

      var side = el("div", "auto-side");
      var st = autoStatus(a, minutes, today);
      side.appendChild(el("span", "astate" + st.cls, st.text));
      var btns = el("div", "auto-btns");
      var sw = el("button", "auto-sw" + (a.on ? " on" : ""), a.on ? "켬" : "끔");
      sw.type = "button";
      sw.setAttribute("aria-pressed", a.on ? "true" : "false");
      sw.setAttribute("aria-label", a.title + " " + (a.on ? "끄기" : "켜기"));
      sw.addEventListener("click", function () { toggleAuto(a.id, a.title); });
      var del = el("button", "auto-del", "✕");
      del.type = "button";
      del.setAttribute("aria-label", a.title + " 목록에서 빼기");
      del.addEventListener("click", function () { deleteAuto(a); });
      btns.append(sw, del);
      side.appendChild(btns);
      card.appendChild(side);
      wrap.appendChild(card);
    });
  }

  function renderAutoPending() {
    var wrap = $("autoPendingWrap");
    var list = $("pendingList");
    if (!wrap || !list) return;
    var pend = autoPending();
    list.replaceChildren();
    if (!pend.length) { wrap.hidden = true; return; }
    wrap.hidden = false;
    var open = 0;
    pend.forEach(function (p) {
      if (!p.registered) open++;
      var card = el("div", "pending-card" + (p.registered ? " done" : ""));
      var top = el("div", "pending-top");
      top.appendChild(el("span", "p-ico", p.ico));
      top.appendChild(el("span", "pending-title", p.title));
      top.appendChild(ownerBadge(p.ownerName, p.ownerEmoji));
      if (p.registered) top.appendChild(el("span", "pending-done", "등록됨"));
      card.appendChild(top);
      card.appendChild(el("div", "pending-meta", p.cycle));
      card.appendChild(el("p", "pending-desc", p.desc));
      var acts = el("div", "pending-acts");
      var pv = el("button", "pending-btn", "미리보기");
      pv.type = "button";
      pv.addEventListener("click", function () { openAutoPreview(p.id); });
      var reg = el("button", "pending-btn reg", p.registered ? "등록됨" : "목록에 등록");
      reg.type = "button";
      reg.disabled = p.registered;
      reg.addEventListener("click", function () { registerAuto(p.id); });
      acts.append(pv, reg);
      if (p.proposal) {
        card.appendChild(el("div", "pending-src", "회의실 제안에서 감지"));
        var drop = el("button", "pending-btn", "빼기");
        drop.type = "button";
        drop.addEventListener("click", function () { dropProposal(p.id); });
        acts.appendChild(drop);
      }
      card.appendChild(acts);
      list.appendChild(card);
    });
    var n = $("pendingCount");
    if (n) n.textContent = String(open);
  }

  function renderAutoSection() {
    var all = autoAll();
    var pend = autoPending();
    renderAutoChips(all, pend);
    renderAutoList(all);
    renderAutoPending(pend);
  }

  function toggleAuto(id, title) {
    var st = autoStore();
    var i = st.off.indexOf(id);
    var nowOn = i === -1;
    if (nowOn) st.off.push(id);
    else st.off.splice(i, 1);
    saveAutoStore(st);
    renderDashboard();
    renderCalendar();
    toast("‘" + title + "’ " + (nowOn ? "껐어요" : "켰어요"));
  }

  function deleteAuto(a) {
    var prev = readLS(LS.autos, "");
    var st = autoStore();
    var custom = false;
    st.items = st.items.filter(function (it) {
      if (it.id !== a.id) return true;
      custom = true;
      return false;
    });
    st.registered = st.registered.filter(function (x) { return x !== a.id; });
    st.off = st.off.filter(function (x) { return x !== a.id; });
    if (!custom && st.removed.indexOf(a.id) === -1) st.removed.push(a.id);
    saveAutoStore(st);
    renderDashboard();
    renderCalendar();
    toast("‘" + a.title + "’ 목록에서 뺐어요", {
      action: "되돌리기",
      ms: 6000,
      onAction: function () {
        if (prev) writeLS(LS.autos, prev);
        else { try { localStorage.removeItem(LS.autos); } catch (e) { /* ignore */ } }
        renderDashboard();
        renderCalendar();
        toast("‘" + a.title + "’ 되살렸어요");
      }
    });
  }

  function registerAuto(id) {
    var raw = autoRawOf(id);
    if (!raw) return;
    var st = autoStore();
    var prop = null;
    st.proposals = st.proposals.filter(function (t) {
      if (t.id !== id) return true;
      prop = t;
      return false;
    });
    if (prop) {
      st.items.push(prop);
    } else if (st.registered.indexOf(id) === -1) {
      st.registered.push(id);
    }
    st.removed = st.removed.filter(function (x) { return x !== id; });
    st.off = st.off.filter(function (x) { return x !== id; });
    saveAutoStore(st);
    closeSheet("autoPreviewBackdrop");
    state.autoPreviewId = null;
    state.autoOwner = "all";
    renderDashboard();
    renderCalendar();
    toast("‘" + raw.title + "’ 자동화 목록에 등록했어요");
  }

  function dropProposal(id) {
    var st = autoStore();
    var gone = null;
    st.proposals = st.proposals.filter(function (t) {
      if (t.id !== id) return true;
      gone = t;
      return false;
    });
    if (!gone) return;
    saveAutoStore(st);
    renderDashboard();
    toast("‘" + gone.title + "’ 제안을 비웠어요");
  }

  /* ---------- 자동화 미리보기 시트 ---------- */
  function pvRow(label, value) {
    var row = el("div", "pv-row");
    row.append(el("span", "pv-k", label), el("span", "pv-v", value));
    return row;
  }
  function openAutoPreview(id) {
    var raw = autoRawOf(id);
    if (!raw) return;
    var o = ownerInfo(raw.owner, raw.ownerName, raw.ownerEmoji);
    var st = autoStore();
    var registered = st.registered.indexOf(id) !== -1;
    state.autoPreviewId = id;
    var av = $("autoPvAv");
    av.textContent = raw.ico || "🤖";
    av.style.background = o.color || "#8a7f6a";
    $("autoPvTitle").textContent = "자동화 미리보기";
    $("autoPvName").textContent = raw.title;
    $("autoPvMeta").textContent = o.emoji + " " + o.name + " · " + (raw.cycle || "요청 시");
    var body = $("autoPvBody");
    body.replaceChildren();
    body.appendChild(pvRow("항목명", raw.title));
    body.appendChild(pvRow("맡긴 대상", o.emoji + " " + o.name));
    body.appendChild(pvRow("반복 주기", raw.cycle || "요청 시"));
    body.appendChild(pvRow("하는 일", raw.desc || "—"));
    var reg = $("autoPvRegister");
    reg.disabled = registered;
    reg.textContent = registered ? "이미 자동화 목록에 있어요" : "자동화 목록에 등록";
    openSheet("autoPreviewBackdrop");
  }

  /* ---------- 자동화 추가 시트 ---------- */
  function autoOwnerChoices() {
    var list = AGENTS.map(function (a) { return { id: a.id, name: a.name, emoji: a.emoji }; });
    if (!list.length) list.push({ id: "uguri", name: "우구리", emoji: "🦉" });
    return list;
  }
  function syncAutoPick() {
    var box = $("autoAddOwner");
    if (!box) return;
    box.replaceChildren();
    autoOwnerChoices().forEach(function (o) {
      var on = autoDraft.owner === o.id;
      var b = el("button", "ao-btn" + (on ? " active" : ""), firstGrapheme(o.emoji) + " " + o.name);
      b.type = "button";
      b.setAttribute("data-owner", o.id);
      b.setAttribute("aria-pressed", on ? "true" : "false");
      box.appendChild(b);
    });
    var ic = $("autoAddEmoji");
    if (ic) {
      ic.replaceChildren();
      AUTO_ICONS.forEach(function (e) {
        var on = autoDraft.ico === e;
        var b = el("button", "emoji-btn" + (on ? " sel" : ""), e);
        b.type = "button";
        b.setAttribute("data-ico", e);
        b.setAttribute("aria-pressed", on ? "true" : "false");
        ic.appendChild(b);
      });
    }
    var cp = $("autoAddCyclePresets");
    if (cp) {
      cp.replaceChildren();
      AUTO_CYCLE_PRESETS.forEach(function (c) {
        var b = el("button", "cycle-chip", c);
        b.type = "button";
        b.setAttribute("data-cycle", c);
        cp.appendChild(b);
      });
    }
  }
  function autoCycleSummary(cycle) {
    var times = parseCycleTimes(cycle);
    if (!times.length) return "시각 없음 · 캘린더 상시 가동에 표시";
    var days = parseCycleDays(cycle);
    var label = dayTagText(days);
    var t = times.map(function (m) { return pad2(Math.floor(m / 60)) + ":" + pad2(m % 60); }).join(" · ");
    return "캘린더: " + t + " · " + label;
  }
  function updateAutoPreview() {
    if (!$("autoAddAv")) return;
    var o = ownerInfo(autoDraft.owner);
    var av = $("autoAddAv");
    av.textContent = autoDraft.ico;
    av.style.background = o.color || "#8a7f6a";
    var cycleNow = cleanText($("autoAddCycle").value, 24);
    $("autoAddPreviewName").textContent = cleanText($("autoAddTitleInput").value, 30) || "새 자동화";
    $("autoAddPreviewMeta").textContent = o.emoji + " " + o.name + " · " + (cycleNow || "요청 시");
    var hint = $("autoAddCycleHint");
    if (hint) hint.textContent = cycleNow ? "→ " + autoCycleSummary(cycleNow) : "시각을 넣으면 캘린더에 자동으로 올라가요 · 예: 매일 09:00 · 평일 07:20 · 월·수·금 10:30";
  }
  function openAutoAdd() {
    autoDraft = { ico: "🤖", owner: state.autoOwner !== "all" ? state.autoOwner : (AGENTS[0] ? AGENTS[0].id : "uguri") };
    if (!ownerInfo(autoDraft.owner).id) autoDraft.owner = "uguri";
    $("autoAddTitleInput").value = "";
    $("autoAddCycle").value = "매일";
    $("autoAddDesc").value = "";
    $("autoAddErr").textContent = "";
    $("autoAddErr").classList.remove("show");
    syncAutoPick();
    updateAutoPreview();
    openSheet("autoAddBackdrop");
    setTimeout(function () { try { $("autoAddTitleInput").focus(); } catch (e) { /* noop */ } }, 160);
  }
  function saveAutoAdd() {
    var err = $("autoAddErr");
    var title = cleanText($("autoAddTitleInput").value, 30);
    var desc = cleanText($("autoAddDesc").value, 120);
    var cycle = cleanText($("autoAddCycle").value, 24) || "요청 시";
    err.classList.remove("show");
    if (!title) {
      err.textContent = "항목명을 적어 주세요.";
      err.classList.add("show");
      $("autoAddTitleInput").focus();
      return;
    }
    if (!desc) {
      err.textContent = "하는 일을 한 줄 적어 주세요.";
      err.classList.add("show");
      $("autoAddDesc").focus();
      return;
    }
    var o = ownerInfo(autoDraft.owner);
    var st = autoStore();
    var times = parseCycleTimes(cycle);
    st.items.push({
      id: "myauto_" + Date.now().toString(36),
      ico: autoDraft.ico, title: title,
      owner: o.id, ownerName: o.name, ownerEmoji: o.emoji,
      cycle: cycle, desc: desc,
      at: times.length ? times[0] : -1,
      days: parseCycleDays(cycle)
    });
    saveAutoStore(st);
    closeSheet("autoAddBackdrop");
    state.autoOwner = "all";
    renderDashboard();
    renderCalendar();
    toast(times.length ? "‘" + title + "’ 캘린더에 올렸어요" : "‘" + title + "’ 자동화 목록에 등록했어요");
  }

  function autosToday() {
    return autoAll().filter(function (a) { return a.on; }).map(function (a) {
      return { ico: a.ico, title: a.title, sub: a.cycle, at: a.conn ? -1 : a.at, days: a.days, conn: a.conn };
    });
  }

  /* ---------- 회의실 [오피스 자동화 항목 등록 요청] 감지 (v27) ---------- */
  var AUTO_REQUEST_TAG = "[오피스 자동화 항목 등록 요청]";
  function parseAutoRequest(text, mid) {
    var s = String(text || "");
    var at = s.indexOf(AUTO_REQUEST_TAG);
    if (at === -1) return null;
    var body = s.slice(at + AUTO_REQUEST_TAG.length);
    function pick(re) {
      var m = body.match(re);
      return m ? cleanText(m[1], 120) : "";
    }
    var title = pick(/(?:항목명|항목|이름|제목)\s*[:：]\s*(.+)/);
    if (!title) return null;
    var ownerName = pick(/(?:맡긴\s*대상|담당(?:\s*AI)?|맡은\s*AI|AI)\s*[:：]\s*(.+)/);
    var cycle = pick(/(?:반복\s*주기|주기|시각|시간)\s*[:：]\s*(.+)/) || "요청 시";
    var desc = pick(/(?:하는\s*일|내용|설명|업무)\s*[:：]\s*(.+)/);
    var o = ownerInfo("", ownerName, "🤖");
    var times = parseCycleTimes(cycle);
    return {
      id: "req_" + mid, ico: "📨", title: cleanText(title, 30),
      owner: o.id, ownerName: o.name, ownerEmoji: o.emoji,
      cycle: cleanText(cycle, 24), desc: cleanText(desc, 120),
      at: times.length ? times[0] : -1, days: parseCycleDays(cycle),
      fromMsg: mid
    };
  }
  /* 처음엔 지금까지의 글 번호를 기준점으로만 잡고, 그 뒤에 올라온 제안만 담아요(옛 글에 반응하지 않음). */
  function scanRoomAutoRequests() {
    if (!state.messages.length) return false;
    var st = autoStore();
    var maxId = state.messages[state.messages.length - 1].id;
    if (!st.roomMark) {
      st.roomMark = maxId;
      saveAutoStore(st);
      return false;
    }
    var added = 0;
    state.messages.forEach(function (m) {
      if (m.id <= st.roomMark || isMine(m)) return;
      var found = parseAutoRequest(m.text, m.id);
      if (!found) return;
      if (st.proposals.some(function (x) { return x.fromMsg === m.id; })) return;
      st.proposals.push(found);
      added++;
    });
    if (st.roomMark < maxId) st.roomMark = maxId;
    if (added) {
      saveAutoStore(st);
      toast("회의실 자동화 제안 " + added + "건을 대기 목록에 담았어요");
      return true;
    }
    saveAutoStore(st);
    return false;
  }

  function renderDashboard() {
    var minutes = nowMinutes();
    var today = new Date().getDay();
    var autos = autosToday();
    var activeAutos = autos.filter(function (a) { return !(a.days && a.days.indexOf(today) === -1); });
    var pending = activeAutos.filter(function (a) { return a.at >= 0 && minutes < a.at; }).length;

    /* ① 오늘 요약 */
    var today1 = $("dcToday");
    today1.replaceChildren();
    var t1head = el("div", "dcard-title");
    t1head.appendChild(el("span", "", "📅 오늘 요약"));
    var t1more = el("button", "more", "캘린더 →");
    t1more.type = "button";
    t1more.addEventListener("click", function () { setTab("cal"); });
    t1head.appendChild(t1more);
    var sum = el("div", "dsum");
    sum.appendChild(sumItem(String(activeAutos.length), "오늘 일정"));
    var unreadNow = unreadCount();
    sum.appendChild(sumItem(String(unreadNow), "새 글", unreadNow > 0));
    sum.appendChild(sumItem(String(pending), "진행 중"));
    today1.append(t1head, sum);

    /* ② 팀원 상태 + AI 추가·삭제 */
    var team = $("dcTeam");
    team.replaceChildren();
    var prefs = agentPrefs();
    var trimmed = prefs.custom.length > 0 || prefs.removed.length > 0;
    var t2head = el("div", "dcard-title");
    t2head.appendChild(el("span", "", "👥 팀원 상태 · " + AGENTS.length + "명"));
    var t2more = el("button", "more", "AI한도 →");
    t2more.type = "button";
    t2more.addEventListener("click", function () { setTab("ai"); });
    t2head.appendChild(t2more);
    team.appendChild(t2head);

    var tools = el("div", "team-tools");
    var addBtn = el("button", "team-tool add", "＋ AI 추가");
    addBtn.type = "button";
    addBtn.setAttribute("aria-haspopup", "dialog");
    addBtn.addEventListener("click", openAddAgent);
    tools.appendChild(addBtn);
    var editBtn = el("button", "team-tool" + (state.teamEdit ? " on" : ""), state.teamEdit ? "✓ 편집 완료" : "✏️ 편집");
    editBtn.type = "button";
    editBtn.setAttribute("aria-pressed", state.teamEdit ? "true" : "false");
    editBtn.addEventListener("click", function () {
      state.teamEdit = !state.teamEdit;
      renderDashboard();
      if (state.teamEdit) toast("✕ 를 눌러 안 쓰는 AI를 뺄 수 있어요", { ms: 3000 });
    });
    tools.appendChild(editBtn);
    if (state.teamEdit && trimmed) {
      var resetBtn = el("button", "team-tool reset", "기본 " + DEFAULT_AGENTS.length + "명으로");
      resetBtn.type = "button";
      resetBtn.addEventListener("click", function () {
        resetTeam();
        toast("기본 팀 " + DEFAULT_AGENTS.length + "명으로 되돌렸어요");
      });
      tools.appendChild(resetBtn);
    }
    team.appendChild(tools);

    if (!AGENTS.length) {
      team.appendChild(el("div", "dash-empty", "아직 팀원이 없어요. ＋ AI 추가로 불러오세요."));
    }
    AGENTS.forEach(function (a) {
      var live = liveOf(a);
      var row = el("div", "team-row" + (state.teamEdit ? " edit" : ""));
      var av = el("div", "team-av", a.emoji);
      av.style.background = a.color;
      var active = live && nowSec() - live.created_at < 3600;
      var label = active ? "활동 중 · " + shorten(live.text, 12) : (a.mode === "online" ? a.idle : "호출 대기 중");
      row.append(av, el("span", "team-name", a.name), el("span", "team-state" + (live && nowSec() - live.created_at < 3600 ? " on" : ""), label), el("span", "team-time", live ? timeAgo(live.created_at) : "—"));
      if (state.teamEdit) {
        var del = el("button", "team-del", "✕");
        del.type = "button";
        del.setAttribute("aria-label", a.name + " 삭제");
        del.addEventListener("click", function (ev) {
          ev.stopPropagation();
          removeAgentFlow(a);
        });
        row.appendChild(del);
      } else {
        row.addEventListener("click", function () { openAgent(a); });
      }
      team.appendChild(row);
    });

    renderStatTeam();

    /* ③ AI 한도 요약 */
    var ai = $("dcAi");
    ai.replaceChildren();
    var t3head = el("div", "dcard-title");
    t3head.appendChild(el("span", "", "⚡ AI 한도"));
    ai.appendChild(t3head);
    var polled = AGENTS.filter(function (a) { return a.mode === "online"; }).length;
    var relayed = AGENTS.filter(function (a) { return a.mode === "relay"; }).length;
    var idle = AGENTS.filter(function (a) { return a.mode === "idle"; }).length;
    var mini = el("div", "ai-mini");
    [ ["자동 연결", polled + "명"], ["수동 호출", relayed + "명"], ["자리 대기", idle + "명"], ["우편함", state.conn ? "연결" : "미연결"] ].forEach(function (p) {
      var r = el("div", "ai-mini-row");
      r.append(el("span", "", p[0]), el("span", "", p[1]));
      mini.appendChild(r);
    });
    ai.appendChild(mini);

    /* ④ 최근 활동 — 회의실 새 글 + 메모 수정 시간순 */
    var recent = [];
    state.messages.slice(-4).forEach(function (m) {
      var a = agentOf(m.sender);
      recent.push({ at: m.created_at, ico: a ? a.emoji : "💬", text: (a ? a.name : m.sender) + " · " + shorten(m.text || (m.image ? "📷 사진" : ""), 40) });
    });
    state.memos.slice(0, 3).forEach(function (m) {
      recent.push({ at: m.updatedAt || m.at, ico: "📁", text: "메모 · " + shorten(m.text, 34) });
    });
    recent.sort(function (x, y) { return y.at - x.at; });
    var rc = $("dcRecent");
    rc.replaceChildren();
    var t4head = el("div", "dcard-title");
    t4head.appendChild(el("span", "", "🕒 최근 활동"));
    rc.appendChild(t4head);
    if (!recent.length) {
      rc.appendChild(el("div", "dash-empty", "아직 기록이 없어요."));
    } else {
      var actList = el("div", "act-list");
      recent.slice(0, 4).forEach(function (r) {
        var row = el("div", "act-row");
        row.append(el("span", "act-ico", r.ico), el("span", "act-txt", r.text), el("span", "act-time", timeAgo(r.at)));
        actList.appendChild(row);
      });
      rc.appendChild(actList);
    }

    /* 자동화 목록 — 필터 칩 · 맡긴 대상 배지 · 켜고 끄기 · 대기 중인 일 */
    renderAutoSection();
  }

  function sumItem(value, label, alert) {
    var d = el("div", "dsum-item" + (alert ? " alert" : ""));
    d.append(el("b", "", value), el("small", "", label));
    return d;
  }

  /* ---------- calendar ---------- */
  function nowMinutes() {
    var d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  }

  /* 자동화 목록 → 오늘 캘린더(시각 일정 + 상시 가동). 캘린더는 이제 하드코딩이 아니라 자동화에서 생성돼요. */
  function calEntries(todayDay) {
    var timed = [];
    var allDay = [];
    var owners = [];
    var byId = {};
    function noteOwner(a) {
      var o = byId[a.ownerId];
      if (!o) { o = byId[a.ownerId] = { id: a.ownerId, name: a.ownerName, emoji: a.ownerEmoji, n: 0 }; owners.push(o); }
      return o;
    }
    autoAll().forEach(function (a) {
      if (!a.on) return;
      var todayOk = !a.days || a.days.indexOf(todayDay) !== -1;
      if (!todayOk) return;
      if (!a.times || !a.times.length) {
        noteOwner(a).n++;
        allDay.push(a);
        return;
      }
      noteOwner(a).n += a.times.length;
      a.times.forEach(function (s) {
        timed.push({
          id: a.id, t: s.t, name: s.name || a.title, sub: a.desc || a.cycle, cycle: a.cycle,
          ico: a.ico, days: a.days,
          ownerId: a.ownerId, ownerName: a.ownerName, ownerEmoji: a.ownerEmoji
        });
      });
    });
    timed.sort(function (x, y) { return x.t - y.t; });
    return { timed: timed, allDay: allDay, owners: owners };
  }

  function renderCalOwnerChips(owners) {
    var box = $("calOwnerChips");
    if (!box) return;
    box.replaceChildren();
    var total = 0;
    owners.forEach(function (o) { total += o.n; });
    function chip(label, id) {
      var on = state.calOwner === id;
      var b = el("button", "cal-owner-chip" + (on ? " active" : ""), label);
      b.type = "button";
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.addEventListener("click", function () { state.calOwner = id; renderCalendar(); });
      box.appendChild(b);
    }
    chip("전체 " + total, "all");
    owners.forEach(function (o) {
      chip(firstGrapheme(o.emoji) + " " + o.name + " " + o.n, o.id);
    });
  }

  function renderAlwaysCard(list) {
    var box = $("calAlwaysList");
    var n = $("calAlwaysN");
    if (!box) return;
    box.replaceChildren();
    if (n) n.textContent = list.length ? "(" + list.length + ")" : "";
    if (!list.length) {
      box.appendChild(el("div", "always-empty", "지금은 상시 가동 중인 항목이 없어요."));
      return;
    }
    list.forEach(function (a) {
      var row = el("div", "always-row");
      row.appendChild(el("span", "always-ico", a.ico || "🔄"));
      var main = el("div", "always-main");
      var top = el("div", "always-title");
      top.appendChild(document.createTextNode(a.title));
      top.appendChild(el("span", "towner", firstGrapheme(a.ownerEmoji) + " " + a.ownerName));
      main.appendChild(top);
      main.appendChild(el("div", "always-sub", a.desc || a.cycle));
      row.appendChild(main);
      row.appendChild(el("span", "always-cycle", a.cycle));
      box.appendChild(row);
    });
  }

  function renderCalendar() {
    var d = new Date();
    var todayDay = d.getDay();
    $("calDate").textContent = (d.getMonth() + 1) + "월 " + d.getDate() + "일 (" + DAY[todayDay] + ")";
    $("calNow").textContent = pad2(d.getHours()) + ":" + pad2(d.getMinutes());

    var data = calEntries(todayDay);
    var known = state.calOwner === "all";
    data.owners.forEach(function (o) { if (o.id === state.calOwner) known = true; });
    if (!known) state.calOwner = "all";
    renderCalOwnerChips(data.owners);

    var mine = function (x) { return state.calOwner === "all" || x.ownerId === state.calOwner; };
    var list = data.timed.filter(mine);
    var rest = data.allDay.filter(mine);
    $("calSub").textContent = DAY[todayDay] + "요일 · 오늘 " + list.length + "개" + (rest.length ? " · 상시 " + rest.length + "개" : "");

    var now = nowMinutes();
    var nextSet = false;
    var wrap = $("timeline");
    wrap.replaceChildren();
    if (!list.length) {
      var empty = el("div", "timeline-empty");
      empty.appendChild(el("div", "te-title", state.calOwner === "all" ? "오늘 시각이 정해진 일정이 없어요." : "이 AI의 오늘 일정은 없어요."));
      empty.appendChild(el("div", "te-sub", "대시보드에서 ＋ 자동화 추가로 시각을 넣으면 여기에 바로 올라와요."));
      wrap.appendChild(empty);
    }
    list.forEach(function (it) {
      var item = el("div", "titem");
      if (now >= it.t + 25) item.classList.add("done");
      else if (now >= it.t - 5 && now <= it.t + 25) item.classList.add("now");
      else if (!nextSet) { item.classList.add("next"); nextSet = true; }

      var time = el("div", "ttime", pad2(Math.floor(it.t / 60)) + ":" + pad2(it.t % 60));
      var name = el("div", "tname");
      name.appendChild(document.createTextNode(it.name));
      name.appendChild(el("span", "towner", firstGrapheme(it.ownerEmoji) + " " + it.ownerName));
      name.appendChild(el("span", "ttag", dayTagText(it.days)));
      item.append(time, name, el("div", "tsub", it.sub));
      wrap.appendChild(item);
    });

    renderAlwaysCard(rest);
  }

  /* ---------- AI list ---------- */
  function renderAiList() {
    var wrap = $("aiList");
    wrap.replaceChildren();
    AGENTS.forEach(function (a) {
      var live = liveOf(a);
      var row = el("div", "ai-row");
      var av = el("div", "ai-av", a.emoji);
      av.style.background = a.color;
      var main = el("div", "ai-main");
      var name = el("div", "ai-name");
      name.appendChild(document.createTextNode(a.name));
      if (a.mbti) name.appendChild(el("span", "mbadge", a.mbti));
      main.appendChild(name);
      main.appendChild(el("div", "ai-method", a.method + " · " + a.role));
      var side = el("div", "ai-side");
      var chip;
      if (live) chip = el("span", "ai-chip", "활동 " + timeAgo(live.created_at));
      else if (a.mode === "online") chip = el("span", "ai-chip idle", a.idle);
      else chip = el("span", "ai-chip idle", "호출 대기");
      side.appendChild(chip);
      side.appendChild(el("div", "ai-last", live ? shorten(live.text, 14) : "글 없음"));
      row.append(av, main, side);
      row.addEventListener("click", function () { openAgent(a); });
      wrap.appendChild(row);
    });
    $("aiChecked").textContent = state.lastSync ? "· 우편함 확인 " + clockOf(state.lastSync) : "· 우편함 미확인";
  }

  /* ---------- memo ---------- */
  function tagsOf(text) {
    var out = [];
    var re = /#([0-9A-Za-z가-힣_]{1,12})/g;
    var m;
    var src = String(text || "");
    while ((m = re.exec(src))) if (out.indexOf(m[1]) === -1) out.push(m[1]);
    return out;
  }
  function loadMemos() {
    try {
      var raw = localStorage.getItem(LS.memos);
      var list = raw ? JSON.parse(raw) : [];
      state.memos = (Array.isArray(list) ? list : []).map(function (m) {
        return {
          id: m.id || "m" + Math.random().toString(36).slice(2),
          text: String(m.text || ""),
          at: m.at || nowSec(),
          updatedAt: m.updatedAt || m.at || nowSec(),
          pinned: !!m.pinned,
          shared: !!m.shared,
          tags: Array.isArray(m.tags) ? m.tags : tagsOf(m.text)
        };
      });
    } catch (e) { state.memos = []; }
  }
  function saveMemos() { writeLS(LS.memos, JSON.stringify(state.memos.slice(0, 80))); }

  function upsertMemo(text, scope) {
    var t = String(text || "").trim();
    if (!t) return false;
    if (state.editingId) {
      for (var i = 0; i < state.memos.length; i++) {
        if (state.memos[i].id === state.editingId) {
          state.memos[i].text = t;
          state.memos[i].tags = tagsOf(t);
          state.memos[i].updatedAt = nowSec();
          state.memos[i].shared = scope === "shared" || state.memos[i].shared;
          break;
        }
      }
      state.editingId = null;
    } else {
      state.memos.unshift({ id: "m" + Date.now(), text: t, at: nowSec(), updatedAt: nowSec(), pinned: false, shared: scope === "shared", tags: tagsOf(t) });
    }
    saveMemos();
    renderMemos();
    renderDashboard();
    return true;
  }

  function sortedMemos() {
    return state.memos.slice().sort(function (a, b) {
      if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
      return (b.updatedAt || b.at) - (a.updatedAt || a.at);
    });
  }

  function renderMemos() {
    $("memoCount").textContent = String(state.memos.length);

    var tagSet = [];
    state.memos.forEach(function (m) {
      (m.tags || []).forEach(function (t) { if (tagSet.indexOf(t) === -1) tagSet.push(t); });
    });
    var tagWrap = $("memoTags");
    tagWrap.replaceChildren();
    var chips = [{ key: "all", label: "전체" }];
    if (state.memos.some(function (m) { return m.pinned; })) chips.push({ key: "pin", label: "📌 고정" });
    if (state.memos.some(function (m) { return m.shared; })) chips.push({ key: "shared", label: "📤 공유" });
    tagSet.forEach(function (t) { chips.push({ key: "tag:" + t, label: "#" + t }); });
    chips.forEach(function (c) {
      var b = el("button", "tagchip" + (state.memoTag === c.key ? " active" : ""), c.label);
      b.type = "button";
      b.addEventListener("click", function () {
        state.memoTag = c.key;
        renderMemos();
      });
      tagWrap.appendChild(b);
    });

    var q = state.memoQuery.toLowerCase();
    var list = sortedMemos().filter(function (m) {
      if (state.memoTag === "pin" && !m.pinned) return false;
      if (state.memoTag === "shared" && !m.shared) return false;
      if (state.memoTag.indexOf("tag:") === 0 && (m.tags || []).indexOf(state.memoTag.slice(4)) === -1) return false;
      if (q && m.text.toLowerCase().indexOf(q) === -1) return false;
      return true;
    });

    var wrap = $("memoList");
    wrap.replaceChildren();
    if (!list.length) {
      wrap.appendChild(el("div", "memo-empty", state.memos.length ? "조건에 맞는 메모가 없어요." : "아직 메모가 없어요. 위 칸에 바로 적으면 여기에 쌓여요."));
      return;
    }

    list.forEach(function (m) {
      var item = el("div", "memo-item" + (m.pinned ? " pinned" : ""));
      item.appendChild(el("div", "memo-text", m.text));

      if ((m.tags || []).length) {
        var tagline = el("div", "memo-tagline");
        m.tags.forEach(function (t) { tagline.appendChild(el("span", "", "#" + t)); });
        item.appendChild(tagline);
      }

      var foot = el("div", "memo-foot");
      var left = el("div", "memo-flags");
      if (m.pinned) left.appendChild(el("span", "memo-flag pin", "📌 고정"));
      left.appendChild(el("span", "memo-flag" + (m.shared ? " shared" : ""), m.shared ? "📤 공유" : "🔒 개인"));
      left.appendChild(el("span", "memo-time", (m.updatedAt && m.updatedAt !== m.at ? "수정 " : "") + timeAgo(m.updatedAt || m.at)));
      foot.appendChild(left);

      var btns = el("div", "memo-btns");
      var pinBtn = el("button", "", m.pinned ? "고정 해제" : "고정");
      pinBtn.type = "button";
      pinBtn.addEventListener("click", function () {
        m.pinned = !m.pinned;
        m.updatedAt = nowSec();
        saveMemos();
        renderMemos();
        renderDashboard();
      });
      var editBtn = el("button", "", "수정");
      editBtn.type = "button";
      editBtn.addEventListener("click", function () {
        state.editingId = m.id;
        state.memoScope = m.shared ? "shared" : "personal";
        syncScope();
        $("memoInput").value = m.text;
        $("memoEditHint").hidden = false;
        $("memoInput").focus();
        window.scrollTo({ top: 0, behavior: "smooth" });
      });
      var sendBtn = el("button", "send", "회의실로");
      sendBtn.type = "button";
      sendBtn.addEventListener("click", function () {
        sendText(m.text, null).then(function (ok) {
          if (!ok) return;
          m.shared = true;
          m.updatedAt = nowSec();
          saveMemos();
          renderMemos();
          renderDashboard();
          toast("메모를 회의실로 보냈어요");
        });
      });
      var delBtn = el("button", "", "삭제");
      delBtn.type = "button";
      delBtn.addEventListener("click", function () {
        state.memos = state.memos.filter(function (x) { return x.id !== m.id; });
        saveMemos();
        renderMemos();
        renderDashboard();
      });
      btns.append(pinBtn, editBtn, sendBtn, delBtn);
      foot.appendChild(btns);
      item.appendChild(foot);
      wrap.appendChild(item);
    });
  }

  function syncScope() {
    var btns = document.querySelectorAll("#memoScope button");
    for (var i = 0; i < btns.length; i++) btns[i].classList.toggle("active", btns[i].getAttribute("data-scope") === state.memoScope);
  }

  /* ---------- events ---------- */
  function bind() {
    $("tabGrid").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-tab]");
      if (btn) setTab(btn.getAttribute("data-tab"));
    });
    $("bottomNav").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-nav]");
      if (btn) setTab(btn.getAttribute("data-nav"));
    });

    $("btnTheme").addEventListener("click", function () {
      var next = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      applyTheme(next);
    });
    $("btnServer").addEventListener("click", openServer);
    $("btnStatus").addEventListener("click", function () {
      if (state.conn) { toast("연결됨 · " + (state.roomName || "우편함")); syncMailbox(); }
      else openServer();
    });
    $("btnBell").addEventListener("click", function () { renderBell(); openSheet("bellBackdrop"); });

    $("bgSeg").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-bg]");
      if (btn) applyBg(btn.getAttribute("data-bg"));
    });
    $("btnMotion").addEventListener("click", function () {
      applyMotion(!document.body.classList.contains("motion"));
    });

    var zoom = document.querySelector(".zoom-ctl");
    zoom.addEventListener("click", function (e) {
      var btn = e.target.closest("[data-zoom]");
      if (!btn) return;
      var kind = btn.getAttribute("data-zoom");
      if (kind === "reset") { state.zoom = 1; focusZone("all"); }
      else setZoom(kind === "in" ? 0.25 : -0.25);
    });

    $("stage").addEventListener("click", function (e) {
      var z = e.target.closest("[data-zone]");
      if (z) focusZone(z.getAttribute("data-zone"));
    });

    $("quickMove").addEventListener("click", function (e) {
      var btn = e.target.closest("button");
      if (!btn) return;
      var focus = btn.getAttribute("data-focus");
      var goto = btn.getAttribute("data-goto");
      if (focus) { setTab("map"); focusZone(focus); }
      if (goto) setTab(goto);
    });

    $("pane-dash").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-focus]");
      if (btn) { setTab("map"); focusZone(btn.getAttribute("data-focus")); }
    });

    $("connOpen").addEventListener("click", function () { setTab("chat"); });

    $("zoneFilter").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-zf]");
      if (!btn) return;
      state.chatZone = btn.getAttribute("data-zf");
      syncZoneFilter();
      renderAgents();
      renderFeed();
    });

    $("markAllRead").addEventListener("click", function () {
      markSeen();
      renderFeed();
      toast("모두 읽음으로 표시했어요");
    });

    $("replyCancel").addEventListener("click", function () {
      state.replyTo = null;
      renderReply();
    });

    $("btnSend").addEventListener("click", function () { submitChat(); });
    $("chatInput").addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); submitChat(); }
    });
    $("chatInput").addEventListener("paste", function (e) {
      var files = e.clipboardData && e.clipboardData.files ? e.clipboardData.files : [];
      var file = null;
      for (var i = 0; i < files.length; i++) {
        if (files[i].type && files[i].type.indexOf("image/") === 0) { file = files[i]; break; }
      }
      if (!file) return;
      e.preventDefault();
      choosePhoto(file);
    });
    $("btnComposerMenu").addEventListener("click", openComposerMenu);
    $("btnCallAi").addEventListener("click", openCall);
    $("photoInput").addEventListener("change", function () {
      var file = this.files && this.files[0];
      this.value = "";
      if (file) choosePhoto(file);
    });
    $("draftRemove").addEventListener("click", function () {
      setDraftImage(null);
      $("chatInput").focus();
    });
    $("menuClose").addEventListener("click", function () { closeSheet("menuBackdrop"); });
    $("menuBackdrop").addEventListener("click", function (e) { if (e.target === this) closeSheet("menuBackdrop"); });
    $("callClose").addEventListener("click", function () { closeSheet("callBackdrop"); });
    $("callBackdrop").addEventListener("click", function (e) { if (e.target === this) closeSheet("callBackdrop"); });
    $("callAll").addEventListener("click", function () {
      var all = selectedCall().length === AGENTS.length;
      state.callSel = {};
      if (!all) AGENTS.forEach(function (a) { state.callSel[a.id] = true; });
      renderCallSheet();
    });
    $("callGo").addEventListener("click", callSelectedNow);
    $("callRelay").addEventListener("click", openRelay);
    $("relayClose").addEventListener("click", function () { closeSheet("relayBackdrop"); });
    $("relayBackdrop").addEventListener("click", function (e) { if (e.target === this) closeSheet("relayBackdrop"); });
    $("relayText").addEventListener("input", renderRelayCount);
    $("relaySend").addEventListener("click", relayAnswer);
    $("photoClose").addEventListener("click", function () { $("photoDialog").close(); });
    $("photoDialog").addEventListener("click", function (e) { if (e.target === this) this.close(); });

    $("memoScope").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-scope]");
      if (!btn) return;
      state.memoScope = btn.getAttribute("data-scope");
      syncScope();
    });
    $("memoSearch").addEventListener("input", function () {
      state.memoQuery = this.value.trim();
      renderMemos();
    });
    $("memoEditCancel").addEventListener("click", function () {
      state.editingId = null;
      $("memoEditHint").hidden = true;
      $("memoInput").value = "";
    });
    $("memoSave").addEventListener("click", function () {
      var wasEdit = !!state.editingId;
      if (upsertMemo($("memoInput").value, state.memoScope)) {
        $("memoInput").value = "";
        $("memoEditHint").hidden = true;
        toast(wasEdit ? "메모를 고쳤어요" : "메모 저장됨");
      }
    });
    $("memoSend").addEventListener("click", function () {
      var t = $("memoInput").value.trim();
      if (!t) { toast("보낼 내용을 적어주세요"); return; }
      sendText(t, null).then(function (ok) {
        if (ok) {
          upsertMemo(t, "shared");
          $("memoInput").value = "";
          $("memoEditHint").hidden = true;
        }
      });
    });

    $("srvClose").addEventListener("click", function () { closeSheet("serverBackdrop"); });
    $("serverBackdrop").addEventListener("click", function (e) { if (e.target === this) closeSheet("serverBackdrop"); });
    $("srvOwner").addEventListener("click", function () { startConnect(true); });
    $("srvSave").addEventListener("click", function () { startConnect(false); });
    $("keyInput").addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); startConnect(false); }
    });
    $("srvDisconnect").addEventListener("click", function () {
      /* 열쇠·대화 캐시·동기화 흔적을 두 저장소 모두에서 지운다 */
      clearConnStore("local");
      clearConnStore("session");
      state.connStore = "local";
      state.conn = null;
      state.messages = [];
      state.next = 0;
      state.roomName = "";
      state.meName = "";
      state.lastSync = 0;
      state.seen = 0;
      state.replyTo = null;
      state.error = "";
      state.retryUntil = 0;
      if (state.retryTimer) { clearTimeout(state.retryTimer); state.retryTimer = null; }
      localIds = {};
      clearImages();
      setDraftImage(null);
      state.imgBusy = false;
      var rememberReset = $("srvRemember");
      if (rememberReset) rememberReset.checked = true;
      closeSheet("serverBackdrop");
      renderReply();
      renderConn();
      renderAgents();
      renderFeed();
      renderBadges();
      renderDashboard();
      renderAiList();
      renderHeroSub();
      syncPill();
      toast("연결을 해제했어요");
    });

    $("sClose").addEventListener("click", function () { closeSheet("agentBackdrop"); state.selected = null; renderAgents(); });
    $("agentBackdrop").addEventListener("click", function (e) {
      if (e.target === this) { closeSheet("agentBackdrop"); state.selected = null; renderAgents(); }
    });

    /* AI 추가 시트 (v22) */
    $("addClose").addEventListener("click", function () { closeSheet("addBackdrop"); });
    $("addBackdrop").addEventListener("click", function (e) { if (e.target === this) closeSheet("addBackdrop"); });
    $("addSave").addEventListener("click", saveAddAgent);
    $("addZone").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-zone]");
      if (!btn) return;
      addDraft.zone = btn.getAttribute("data-zone");
      renderAddPickers();
    });
    $("addMode").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-mode]");
      if (!btn) return;
      addDraft.mode = btn.getAttribute("data-mode");
      renderAddPickers();
    });
    ["addName", "addRole", "addEmoji"].forEach(function (id) {
      $(id).addEventListener("input", function () {
        if (id === "addEmoji") renderAddPickers();
        else updateAddPreview();
      });
    });
    $("addName").addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); saveAddAgent(); }
    });
    $("bellClose").addEventListener("click", function () { closeSheet("bellBackdrop"); });
    $("bellBackdrop").addEventListener("click", function (e) { if (e.target === this) closeSheet("bellBackdrop"); });
    $("bellGo").addEventListener("click", function () { closeSheet("bellBackdrop"); setTab("chat"); });

    /* 자동화 추가·미리보기 시트 (v26) */
    $("btnAutoAdd").addEventListener("click", openAutoAdd);
    $("autoAddClose").addEventListener("click", function () { closeSheet("autoAddBackdrop"); });
    $("autoAddBackdrop").addEventListener("click", function (e) { if (e.target === this) closeSheet("autoAddBackdrop"); });
    $("autoAddSave").addEventListener("click", saveAutoAdd);
    $("autoAddOwner").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-owner]");
      if (!btn) return;
      autoDraft.owner = btn.getAttribute("data-owner");
      syncAutoPick();
      updateAutoPreview();
    });
    $("autoAddEmoji").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-ico]");
      if (!btn) return;
      autoDraft.ico = btn.getAttribute("data-ico");
      syncAutoPick();
      updateAutoPreview();
    });
    $("autoAddCyclePresets").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-cycle]");
      if (!btn) return;
      $("autoAddCycle").value = btn.getAttribute("data-cycle");
      updateAutoPreview();
    });
    ["autoAddTitleInput", "autoAddCycle"].forEach(function (id) {
      $(id).addEventListener("input", updateAutoPreview);
    });
    $("autoAddTitleInput").addEventListener("keydown", function (e) {
      if (e.key === "Enter" && !e.isComposing) { e.preventDefault(); saveAutoAdd(); }
    });
    $("autoPvClose").addEventListener("click", function () { closeSheet("autoPreviewBackdrop"); state.autoPreviewId = null; });
    $("autoPreviewBackdrop").addEventListener("click", function (e) {
      if (e.target === this) { closeSheet("autoPreviewBackdrop"); state.autoPreviewId = null; }
    });
    $("autoPvLater").addEventListener("click", function () { closeSheet("autoPreviewBackdrop"); state.autoPreviewId = null; });
    $("autoPvRegister").addEventListener("click", function () {
      if (state.autoPreviewId) registerAuto(state.autoPreviewId);
    });

    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      ["agentBackdrop", "serverBackdrop", "bellBackdrop", "menuBackdrop", "callBackdrop", "relayBackdrop", "addBackdrop", "autoAddBackdrop", "autoPreviewBackdrop"].forEach(function (id) {
        if (!$(id).hidden) closeSheet(id);
      });
    });

    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "visible" && state.conn && nowSec() - state.lastSync > 120) syncMailbox();
    });
  }

  function submitChat() {
    var input = $("chatInput");
    var text = input.value.trim();
    var draft = state.draftImage;
    if (state.imgBusy) { toast("사진을 준비하는 중이에요"); return; }
    if (!draft && !text) return;
    var reply = state.replyTo ? state.replyTo.id : null;
    var btn = $("btnSend");
    btn.disabled = true;
    var sent = draft ? sendImage(draft, text, reply) : sendText(text, reply);
    sent.then(function (ok) {
      btn.disabled = false;
      if (ok) input.value = "";
    });
  }

  /* ---------- boot ---------- */
  function fitHeaderVar() {
    var h = document.querySelector(".topbar");
    if (!h) return;
    document.documentElement.style.setProperty("--hdr", h.offsetHeight + "px");
  }

  function boot() {
    AGENTS = buildAgentList();
    migrateAutos();
    state.conn = readConn();
    state.roomName = readPref(LS.room, "");
    var cached = readCache();
    if (state.conn && cached && cached.room === state.conn.room) {
      state.messages = cached.messages;
      state.reads = Array.isArray(cached.reads) ? cached.reads : [];
      var maxCached = 0;
      cached.messages.forEach(function (m) { if (m.id > maxCached) maxCached = m.id; });
      state.next = maxCached;
      state.lastSync = cached.at || 0;
    }
    state.seen = Number(readPref(LS.seen, "0")) || 0;
    scanRoomAutoRequests();
    state.bg = readLS(LS.bg, "warm");
    applyTheme(readLS(LS.theme, "light") === "dark" ? "dark" : "light");
    applyBg(state.bg);
    applyMotion(readLS(LS.motion, "1") !== "0");
    loadMemos();
    renderMemos();
    syncScope();
    renderDraft();
    fitHeaderVar();
    window.addEventListener("resize", fitHeaderVar);
    bind();
    setTab("map");
    focusZone("all");
    renderConn();
    renderAgents();
    renderFeed();
    renderBadges();
    renderDashboard();
    renderCalendar();
    renderAiList();
    renderHeroSub();
    renderStatTeam();
    syncPill();

    if (state.conn) {
      var last = Number(readPref(LS.sync, "0")) || 0;
      if (last) state.lastSync = last;
      syncMailbox({ full: state.messages.length === 0 });
    }
    setInterval(function () { if (state.conn) syncMailbox(); }, SYNC_MS);
    setInterval(function () { renderCalendar(); }, 60000);
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
