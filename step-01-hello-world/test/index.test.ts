import { exports } from "cloudflare:workers";
import { describe, expect, it } from "vitest";

/**
 * What would break if McpServer were created once at module level?
 *
 * The handler attaches each incoming request to the server it receives. If
 * the McpServer lived in module scope, all 20 concurrent requests would
 * share that one instance (and its one transport), because module scope
 * lives as long as the Worker isolate, not as long as a request. The SDK
 * would be attaching and detaching transports on a shared server, so
 * in-flight call state and replies could cross-wire: one caller could get
 * another caller's greeting, or a request could fail because a previous
 * one still held the transport. The factory pattern (a fresh McpServer per
 * request) makes each request fully independent, which is exactly what the
 * test below proves from the outside.
 */

interface JsonRpcResponse {
  result?: {
    isError?: boolean;
    content?: Array<{ type: string; text?: string }>;
  };
  error?: { message?: string };
}

/**
 * Send one JSON-RPC tools/call request for greet.
 * The 2026-07-28 spec has no initialize handshake: a single request is
 * enough, and the stateless handler answers it with plain JSON (or an SSE
 * stream, which we parse the same way).
 */
async function callGreet(id: number, name: string): Promise<JsonRpcResponse> {
  const response = await exports.default.fetch("http://example.com/mcp", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      accept: "application/json, text/event-stream",
    },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id,
      method: "tools/call",
      params: { name: "greet", arguments: { name } },
    }),
  });

  expect(response.ok).toBe(true);

  const body = await response.text();
  if (response.headers.get("content-type")?.includes("text/event-stream")) {
    // Streamable HTTP may answer as SSE: keep only the data lines and
    // use the last JSON message, which carries the tool result.
    const dataLines = body
      .split("\n")
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice("data:".length).trim())
      .filter((line) => line.length > 0);
    return JSON.parse(dataLines[dataLines.length - 1]) as JsonRpcResponse;
  }
  return JSON.parse(body) as JsonRpcResponse;
}

describe("greet under concurrency", () => {
  it("answers 20 concurrent calls, each with exactly its own name", async () => {
    // Padded indices so no name is a substring of another
    // ("name-03" never appears inside "name-13").
    const names = Array.from(
      { length: 20 },
      (_, i) => `name-${String(i).padStart(2, "0")}`,
    );

    // Fire all 20 requests at once and wait for every reply.
    const responses = await Promise.all(
      names.map((name, i) => callGreet(i + 1, name)),
    );

    responses.forEach((response, i) => {
      const name = names[i];
      expect(response.error).toBeUndefined();
      expect(response.result?.isError).not.toBe(true);

      const text = response.result?.content
        ?.map((part) => part.text ?? "")
        .join("\n");
      expect(text).toBeDefined();

      // This response must contain its own name...
      expect(text).toContain(name);
      // ...and none of the other 19, proving replies never crossed wires.
      for (const other of names) {
        if (other !== name) {
          expect(text).not.toContain(other);
        }
      }
    });
  });
});
