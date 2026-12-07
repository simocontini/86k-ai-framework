/**
 * Reads the hook payload (JSON) from stdin.
 * @returns {Promise<Record<string, any>>}
 */
export async function readPayload() {
  const chunks = [];
  for await (const chunk of process.stdin) chunks.push(chunk);
  const text = Buffer.concat(chunks).toString("utf8");
  return text.trim() ? JSON.parse(text) : {};
}
