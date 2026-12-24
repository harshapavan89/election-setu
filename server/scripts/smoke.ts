/**
 * Boots the Express app without touching PostgreSQL and exercises the parts
 * that do not need it: health, the envelope, validation, auth rejection and
 * the rate limiter. Proves the wiring; it is not a substitute for Phase 7.
 */
import http from "node:http";
import { createApp } from "../src/app";

const server = http.createServer(createApp());

function request(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
  return new Promise<{ status: number; body: string }>((resolve, reject) => {
    const address = server.address();
    const port = typeof address === "object" && address ? address.port : 0;
    const payload = body === undefined ? undefined : JSON.stringify(body);
    const req = http.request(
      { host: "127.0.0.1", port, path, method, headers: { "content-type": "application/json", ...headers } },
      (res) => {
        let data = "";
        res.on("data", (chunk) => (data += chunk));
        res.on("end", () => resolve({ status: res.statusCode ?? 0, body: data }));
      },
    );
    req.on("error", reject);
    if (payload) req.write(payload);
    req.end();
  });
}

const checks: { name: string; run: () => Promise<boolean>; detail?: string }[] = [];
let failures = 0;

function check(name: string, run: () => Promise<[boolean, string]>) {
  checks.push({
    name,
    run: async () => {
      const [passed, detail] = await run();
      console.log(`${passed ? "PASS" : "FAIL"}  ${name}${detail ? ` — ${detail}` : ""}`);
      if (!passed) failures += 1;
      return passed;
    },
  });
}

check("health returns the success envelope", async () => {
  const res = await request("GET", "/api/health");
  const json = JSON.parse(res.body);
  return [res.status === 200 && json.success === true && json.data.status === "ok", `status ${res.status}`];
});

check("unknown route returns NOT_FOUND with a request id", async () => {
  const res = await request("GET", "/api/nope");
  const json = JSON.parse(res.body);
  return [
    res.status === 404 && json.error.code === "NOT_FOUND" && typeof json.error.requestId === "string",
    `code ${json.error?.code}`,
  ];
});

check("a protected route rejects a missing token", async () => {
  const res = await request("GET", "/api/dashboard/summary");
  const json = JSON.parse(res.body);
  return [res.status === 401 && json.error.code === "UNAUTHENTICATED", `status ${res.status}`];
});

check("a protected route rejects a forged token", async () => {
  const res = await request("GET", "/api/voters", undefined, { authorization: "Bearer not.a.jwt" });
  const json = JSON.parse(res.body);
  return [res.status === 401 && json.error.code === "UNAUTHENTICATED", `code ${json.error?.code}`];
});

check("admin routes reject an anonymous caller", async () => {
  const res = await request("GET", "/api/admin/inquiries");
  return [res.status === 401, `status ${res.status}`];
});

check("validation reports per-field errors", async () => {
  const res = await request("POST", "/api/inquiries", { name: "A", mobile: "123" });
  const json = JSON.parse(res.body);
  return [
    res.status === 400 && json.error.code === "VALIDATION_ERROR" && Boolean(json.error.fields?.mobile),
    `fields ${JSON.stringify(json.error?.fields ?? {})}`,
  ];
});

check("malformed JSON is a 400, not a 500", async () => {
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 0;
  const res = await new Promise<{ status: number }>((resolve, reject) => {
    const req = http.request(
      { host: "127.0.0.1", port, path: "/api/inquiries", method: "POST", headers: { "content-type": "application/json" } },
      (r) => {
        r.resume();
        r.on("end", () => resolve({ status: r.statusCode ?? 0 }));
      },
    );
    req.on("error", reject);
    req.write("{ not json");
    req.end();
  });
  return [res.status === 400, `status ${res.status}`];
});

check("login is rate limited after 5 attempts", async () => {
  let last = 0;
  for (let i = 0; i < 7; i += 1) {
    const res = await request("POST", "/api/auth/login", { mobile: "9876543210", password: "wrongpass" });
    last = res.status;
  }
  // 429 without ever reaching the database proves the limiter runs first.
  return [last === 429, `final status ${last}`];
});

check("a signed-file download without a signature is refused", async () => {
  const res = await request("GET", "/api/files/11111111-1111-1111-1111-111111111111/download");
  const json = JSON.parse(res.body);
  return [res.status === 400 || res.status === 403, `code ${json.error?.code}`];
});

server.listen(0, async () => {
  for (const c of checks) await c.run();
  console.log(failures === 0 ? "\nALL CHECKS PASSED" : `\n${failures} CHECK(S) FAILED`);
  server.close();
  process.exit(failures === 0 ? 0 : 1);
});
