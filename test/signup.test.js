import test from "node:test";
import assert from "node:assert/strict";
import { POST } from "../app/api/signup/route.js";

const origin = "https://triptab.example";

function register(body, from = origin) {
  return POST(new Request(origin + "/api/signup", {
    method: "POST", headers: { host: "triptab.example", origin: from }, body: JSON.stringify(body),
  }));
}

test("registration validates same origin and credentials and supports email confirmation", async t => {
  const previousUrl = process.env.TRIPTAB_SUPABASE_URL;
  const previousKey = process.env.TRIPTAB_SUPABASE_KEY;
  process.env.TRIPTAB_SUPABASE_URL = "https://database.example";
  process.env.TRIPTAB_SUPABASE_KEY = "test-only";
  t.after(() => {
    if (previousUrl === undefined) delete process.env.TRIPTAB_SUPABASE_URL;
    else process.env.TRIPTAB_SUPABASE_URL = previousUrl;
    if (previousKey === undefined) delete process.env.TRIPTAB_SUPABASE_KEY;
    else process.env.TRIPTAB_SUPABASE_KEY = previousKey;
  });
  const provider = t.mock.method(globalThis, "fetch", async () => Response.json({ id: "pending-user" }));
  const credentials = { email: " Test@Example.com ", password: "test-password" };
  assert.equal((await register(credentials, "https://cross-site.example")).status, 403);
  assert.equal((await register({ ...credentials, password: "short" })).status, 400);
  assert.equal(provider.mock.calls.length, 0);
  const response = await register(credentials);
  assert.equal(response.status, 202);
  assert.deepEqual(await response.json(), { signedIn: false });
  const [url, options] = provider.mock.calls[0].arguments;
  assert.equal(url.searchParams.get("redirect_to"), origin + "/login");
  assert.deepEqual(JSON.parse(options.body), { email: "test@example.com", password: "test-password" });
});
