const loopback = new Set(["localhost", "127.0.0.1", "[::1]"]);

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development")
    return new Response(null, { status: 404 });
  const host = request.headers.get("host");
  if (
    !host ||
    !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host) ||
    request.headers.get("origin") !==
      `${new URL(request.url).protocol}//${host}` ||
    !["1", "user"].includes(request.headers.get("x-dev-login") ?? "") ||
    request.headers.has("forwarded") ||
    (request.headers.has("x-forwarded-host") &&
      request.headers.get("x-forwarded-host") !== host)
  )
    return new Response(null, { status: 403 });
  // x-dev-login: "user" logs in the local non-admin test account;
  // any other value ("1") logs in the local admin account.
  const isUser = request.headers.get("x-dev-login") === "user";
  const username = isUser
      ? process.env.DEV_USER_LOGIN_USER
      : process.env.DEV_LOGIN_USER,
    password = isUser
      ? process.env.DEV_USER_LOGIN_PASSWORD
      : process.env.DEV_LOGIN_PASSWORD;
  if (!username || !password) return new Response(null, { status: 503 });
  try {
    const url = new URL(
      `${process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1"}/auth/login/`,
    );
    if (
      !loopback.has(url.hostname) ||
      !["http:", "https:"].includes(url.protocol)
    )
      return new Response(null, { status: 503 });
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username, password }),
      redirect: "error",
      cache: "no-store",
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) return new Response(null, { status: res.status });
    const { access, refresh } = await res.json();
    if (!access || typeof access !== "string") throw Error();
    return Response.json(
      { access, refresh: typeof refresh === "string" ? refresh : undefined },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return new Response(null, { status: 502 });
  }
}
