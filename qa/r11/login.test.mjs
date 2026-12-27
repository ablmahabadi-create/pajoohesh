// Run with node --experimental-strip-types --test qa/r11/login.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { POST } from '../../src/app/api/dev-login/route.ts';

test('development login uses only the local API and fails closed', async (t) => {
  const env = { ...process.env };
  t.after(() => { process.env = env; });
  Object.assign(process.env, { NODE_ENV:'development', DEV_LOGIN_USER:'fixture', DEV_LOGIN_PASSWORD:'fixture-only', NEXT_PUBLIC_API_BASE_URL:'http://localhost:8000/api/v1' });
  const request = (origin='http://localhost:3000') => new Request('http://localhost:3000/api/dev-login', {method:'POST',headers:{origin, host:'localhost:3000', 'x-dev-login':'1'}});
  const api = t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(String(url),'http://localhost:8000/api/v1/auth/login/');
    assert.equal(init.redirect,'error');
    assert.equal(JSON.parse(init.body).username,'fixture');
    return Response.json({access:'test-token',password:'never-forward'});
  });
  process.env.NODE_ENV='production';
  assert.equal((await POST(request())).status,404);
  process.env.NODE_ENV='development';
  assert.equal((await POST(request('https://example.org'))).status,403);
  process.env.NEXT_PUBLIC_API_BASE_URL='https://example.org/api/v1';
  assert.equal((await POST(request())).ok,false);
  delete process.env.NEXT_PUBLIC_API_BASE_URL;
  assert.equal(api.mock.callCount(),0);
  assert.deepEqual(await (await POST(request())).json(),{access:'test-token'});
  delete process.env.DEV_LOGIN_PASSWORD;
  assert.equal((await POST(request())).ok,false);
  assert.equal(api.mock.callCount(),1);
});
