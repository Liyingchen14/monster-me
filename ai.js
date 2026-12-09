// 呼叫中繼站。任何失敗都回傳 null，由呼叫端改用備用內容
// Gemini 免費層偶爾忙碌（503）或很慢，所以在時間預算內會重試
(function () {
  const relay = () => window.CONFIG?.relay || '';
  const RETRY = new Set([429, 500, 502, 503, 504]);

  async function ask(payload, budget = 25000) {
    if (!relay()) return null;
    const end = Date.now() + budget;
    for (let attempt = 0; attempt < 3 && end - Date.now() > 2500; attempt++) {
      try {
        const response = await fetch(relay(), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
          signal: AbortSignal.timeout(Math.min(12000, end - Date.now())),
        });
        if (response.ok) return await response.json();
        if (!RETRY.has(response.status)) return null;
      } catch (error) {
        // 逾時或網路中斷：換下一次再試
        if (typeof AbortSignal === 'undefined' || !AbortSignal.timeout) return null;
      }
    }
    return null;
  }
  window.AI = { ask, enabled: () => Boolean(relay()) };
})();
