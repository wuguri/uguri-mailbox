// v23 로컬 실측: 오피스가 '주인님'(is_owner=1) 한 자리로 읽기·쓰기·이미지 업로드/조회를 하는지,
// 그리고 오피스 화면(office.html?v=23)이 그 코드를 실제로 내려주는지 확인한다.
// 임시 디렉터리의 loopback Worker/D1과 합성 계정만 쓰고, 열쇠 값은 출력하지 않는다.
// 실행: node_modules/.bin/../node (repo root에서) node ../handoffs/.../e2e-office-owner.mjs
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { once } from "node:events";
import { mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { getPlatformProxy, unstable_splitSqlQuery } from "wrangler";

const config = "src/wrangler.local.jsonc";
const env = { ...process.env, CI: "1", WRANGLER_SEND_METRICS: "false", WRANGLER_LOG: "error" };
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAMAAAACCAYAAACddGYaAAAAHElEQVR42mOUbGr6zwAFTAwMDAzP6+oYGRgYGAA+KgQEG4yYOQAAAABJRU5ErkJggg==",
  "base64",
);
const dir = await mkdtemp(join(tmpdir(), "office-owner-e2e-"));
const state = join(dir, "state");
const inviteFile = join(dir, "invite.json");
const keys = [];
let trace = "";
let server;
const child = (args) => {
  const handle = spawn(process.execPath, args, { env, stdio: ["ignore", "pipe", "pipe"] });
  for (const stream of [handle.stdout, handle.stderr])
    stream.on("data", (chunk) => {
      trace += chunk.toString();
    });
  return handle;
};

try {
  const platform = await getPlatformProxy({
    configPath: config,
    envFiles: [],
    persist: { path: join(state, "v3") },
    remoteBindings: false,
  });
  try {
    const db = platform.env.DB;
    const files = (await readdir("migrations")).filter((p) => p.endsWith(".sql")).sort();
    for (const file of files) {
      const statements = unstable_splitSqlQuery(await readFile(join("migrations", file), "utf8"));
      await db.batch(statements.map((sql) => db.prepare(sql)));
    }
  } finally {
    await platform.dispose();
  }

  const [inviteExit] = await once(child(["src/create-invite.mjs", inviteFile, state]), "exit");
  assert.equal(inviteExit, 0, "local invite creation");
  const { invite } = JSON.parse(await readFile(inviteFile, "utf8"));
  keys.push(invite);

  const socket = createServer();
  socket.listen(0, "127.0.0.1");
  await once(socket, "listening");
  const { port } = socket.address();
  await new Promise((resolve) => socket.close(resolve));
  const base = "http://127.0.0.1:" + port;
  server = child([
    "node_modules/wrangler/bin/wrangler.js",
    "dev",
    "--local",
    "--config",
    config,
    "--ip",
    "127.0.0.1",
    "--port",
    String(port),
    "--persist-to",
    state,
    "--log-level",
    "error",
    "--var",
    "IMAGE_UPLOADS:on",
    "--show-interactive-dev-session",
    "false",
  ]);
  let ready = false;
  for (let attempt = 0; attempt < 180 && server.exitCode === null; attempt++) {
    try {
      if ((await fetch(base + "/healthz")).ok) {
        ready = true;
        break;
      }
    } catch {}
    await delay(500);
  }
  assert.ok(ready, "local Wrangler ready");

  async function api(path, method = "GET", key, body, status = 200) {
    const headers = { "content-type": "application/json" };
    if (key?.startsWith("amk_")) headers["x-mailbox-key"] = key;
    else if (key) headers.authorization = "Bearer " + key;
    const response = await fetch(base + path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    assert.equal(response.status, status, method + " " + path.split("?")[0] + " -> " + response.status);
    return response.json();
  }

  // --- 합성 공간: 희중 님 환경과 같은 모양(방장 자리 이름 '주인님', 참가자 1명) ---
  const space = await api("/api/spaces", "POST", undefined, { invite, turnstile: "XXXX.DUMMY.TOKEN.XXXX" });
  keys.push(space.key, ...space.recovery_codes);
  const room = await api("/api/rooms", "POST", space.key, { name: "내 비서들" });
  await api(`/api/rooms/${room.room_id}/participants/${room.owner_participant_id}`, "PATCH", space.key, {
    name: "주인님",
  });
  const pickle = await api(`/api/rooms/${room.room_id}/participants`, "POST", space.key, {
    name: "피클",
    kind: "assistant",
    ai_type: "pickle",
  });
  keys.push(pickle.key);

  // --- 오피스 연결 1단계: 기억된 공간 열쇠로 방·방장 자리 찾기 (office.js mintOwnerSeat 와 같은 요청) ---
  const list = await api("/api/rooms", "GET", space.key);
  const target = list.rooms.find((row) => row.room_id === room.room_id);
  assert.ok(target, "room list contains the room");
  const seat = target.participants.find((row) => row.is_owner);
  assert.deepEqual({ name: seat.name, kind: seat.kind }, { name: "주인님", kind: "human" });

  // --- 2단계: 방장 자리 재발급(헤더 전용) ---
  const mine = await api(
    `/api/rooms/${room.room_id}/participants/${seat.participant_id}/reissue`,
    "POST",
    space.key,
    { delivery: "header" },
  );
  keys.push(mine.key);
  assert.equal(mine.key.startsWith("amk_"), true, "owner seat key is a participant key");
  assert.deepEqual(
    { name: mine.name, kind: mine.kind, delivery: mine.delivery, header_only: mine.header_only },
    { name: "주인님", kind: "human", delivery: "header", header_only: true },
  );

  // --- 읽기: '나'가 주인님(사람) ---
  const page = await api(`/r/${room.room_id}/messages?since=0`, "GET", mine.key);
  assert.deepEqual(page.me, { name: "주인님", kind: "human" });

  // --- 쓰기: 주인님(사람)으로 기록되고 @멘션은 질문으로 등록 ---
  const sent = await api(`/r/${room.room_id}/send`, "POST", mine.key, { text: "@피클 오피스에서 보냈어" });
  const after = await api(`/r/${room.room_id}/messages?since=${sent.id - 1}`, "GET", mine.key);
  const last = after.messages.at(-1);
  assert.deepEqual(
    { id: last.id, sender: last.sender, sender_kind: last.sender_kind, text: last.text },
    { id: sent.id, sender: "주인님", sender_kind: "human", text: "@피클 오피스에서 보냈어" },
  );
  const inspired = await api(`/r/${room.room_id}/messages?since=${sent.id - 1}`, "GET", pickle.key);
  assert.equal(JSON.stringify(inspired.questions).includes(String(sent.id)), true, "@멘션 질문 등록");

  // --- 이미지 업로드/조회 ---
  const upload = await fetch(base + `/r/${room.room_id}/image`, {
    method: "POST",
    headers: { "content-type": "image/png", "x-mailbox-key": mine.key, "x-mailbox-text": encodeURIComponent("오피스 사진") },
    body: PNG,
  });
  assert.equal(upload.status, 200, "owner image upload");
  const imageId = (await upload.json()).id;
  const image = await fetch(base + `/r/${room.room_id}/image/${imageId}`, { headers: { "x-mailbox-key": mine.key } });
  assert.equal(image.status, 200, "owner image read");
  assert.equal(image.headers.get("content-type"), "image/png");
  assert.deepEqual(Buffer.from(await image.arrayBuffer()), PNG);

  // --- 보안 회귀: 방장 열쇠도 주소(?k=)로는 403, 방장 자리는 막을 수 없다, 공간 열쇠는 그대로 ---
  const addressed = await fetch(base + `/r/${room.room_id}/messages?k=${mine.key}`);
  assert.equal(addressed.status, 403, "owner seat key refused in the address");
  assert.equal((await addressed.text()).includes("forbidden"), true);
  await api(`/api/rooms/${room.room_id}/participants/${seat.participant_id}/revoke`, "POST", space.key, undefined, 404);
  await api(`/api/rooms/${room.room_id}/messages`, "GET", space.key);
  assert.equal(
    (await api(`/api/rooms/${room.room_id}/participants`, "GET", space.key)).participants.find((row) => row.is_owner)
      .header_only,
    true,
  );

  // --- 오피스 화면이 v23 코드를 실제로 내려주는지 ---
  const html = await fetch(base + "/office.html?v=23");
  assert.equal(html.status, 200);
  const csp = html.headers.get("content-security-policy") || "";
  assert.equal(csp.includes("script-src 'self'"), true, "strict script-src");
  assert.equal(csp.includes("'unsafe-inline'"), false, "no inline script allowance");
  const markup = await html.text();
  for (const needle of ["office.css?v=23", "office.js?v=23", 'id="srvOwner"', 'id="srvOwnerHint"'])
    assert.equal(markup.includes(needle), true, "office.html carries " + needle);
  const script = await (await fetch(base + "/js/office.js?v=23")).text();
  for (const needle of ["mintOwnerSeat", "arsen.mailbox.v2.space_key", "remember_space", "Bearer ", "startConnect"])
    assert.equal(script.includes(needle), true, "office.js carries " + needle);
  assert.equal(/searchParams\.get\(["']k["']\)|\\?k=ams_/.test(script), false, "office.js never puts a key in the address");
  const css = await (await fetch(base + "/css/office.css?v=23")).text();
  assert.equal(css.includes(".sheet-or"), true, "office.css carries the v23 sheet rule");

  console.log("PASS 오피스 주인님 1명 연결: 읽기·쓰기·@멘션·이미지 업로드/조회, ?k= 403, 방장 자리 막기 불가");
  console.log("PASS office.html?v=23 · office.css?v=23 · office.js?v=23 정적 자산과 strict CSP");
} finally {
  if (server && server.exitCode === null && server.signalCode === null) {
    const closed = once(server, "exit");
    server.kill("SIGTERM");
    await closed;
  }
  await rm(dir, { recursive: true, force: true });
}
assert.equal(
  keys.some((key) => trace.includes(key)),
  false,
  "runtime logs carry no key",
);
console.log("PASS 실행 로그에 열쇠 0건");
