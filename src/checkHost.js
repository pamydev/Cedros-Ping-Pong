export async function checkHost(url, timeoutMs) {
  try {
    const response = await fetch(url, {
      // A redirect is not a 200, so it must not be followed.
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs),
    });
    await response.body?.cancel();
    return { isUp: response.status === 200, detail: `HTTP ${response.status}` };
  } catch (error) {
    return { isUp: false, detail: describeError(error) };
  }
}

function describeError(error) {
  // fetch reports network problems as "fetch failed" and hides the reason in `cause`.
  return error.cause?.code ?? error.cause?.message ?? error.message;
}
