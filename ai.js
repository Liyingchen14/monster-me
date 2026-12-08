// 呼叫中繼站。任何失敗都回傳 null，由呼叫端改用備用內容
(function () {
  const relay = () => window.CONFIG?.relay || '';
  async function ask(payload) {
    if (!relay()) return null;
    try {
      const response = await fetch(relay(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(10000),
      });
      return response.ok ? await response.json() : null;
    } catch {
      return null;
    }
  }
  window.AI = { ask, enabled: () => Boolean(relay()) };
})();
