import { serverFetch } from '@/lib/server-api';

export async function GET(request: Request) {
  const country = new URL(request.url).searchParams.get('country') || '';
  if (!/^[a-z]{2}$/i.test(country)) return new Response(null, {status:400});
  const result = await serverFetch<{count:number}>(
    `/opportunities/?country=${country.toUpperCase()}&page_size=1`,
    {revalidate:60, signal:AbortSignal.timeout(4500)}
  );
  if (!result.ok || !Number.isSafeInteger(result.data?.count)) return new Response(null,{status:503});
  return Response.json({count:result.data.count});
}
