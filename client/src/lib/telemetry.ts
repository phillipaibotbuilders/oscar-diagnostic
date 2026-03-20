async function logEvent(
  conversationId: string | number,
  eventType: string,
  data: Record<string, any> = {}
): Promise<void> {
  try {
    await fetch("/api/events", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        conversationId: String(conversationId),
        eventType,
        ...data,
      }),
    });
  } catch {
    // silent fail — telemetry must never affect UX
  }
}

export { logEvent };
