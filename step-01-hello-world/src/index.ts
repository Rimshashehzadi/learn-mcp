import { McpServer } from "@modelcontextprotocol/server";
import { createMcpHandler } from "agents/mcp/server";
import { z } from "zod";

/**
 * Build a brand-new MCP server for a single request.
 *
 * The factory is called once per request by the handler below, so nothing
 * created here can leak into the next request. That is what keeps the Worker
 * stateless: any copy of the Worker can answer any request (MCP 2026-07-28
 * removed protocol sessions, so there is no session to preserve).
 */
function createServer() {
  const server = new McpServer({
    name: "learn-mcp-step-01",
    version: "0.1.0",
  });

  // greet: a required name, returned as a friendly greeting.
  server.registerTool(
    "greet",
    {
      description:
        "Return a friendly greeting for a person by name. Use this when the user asks you to say hello to someone or wants a greeting.",
      inputSchema: {
        name: z
          .string()
          .min(1)
          .max(200)
          .describe("The name of the person to greet."),
      },
      annotations: {
        readOnlyHint: true, // Calling it changes nothing outside this response.
      },
    },
    async ({ name }) => {
      const greeting = `Hello, ${name}! Nice to meet you.`;
      return {
        content: [{ type: "text" as const, text: greeting }],
        structuredContent: { greeting },
      };
    },
  );

  // get_time: an optional IANA timezone; UTC when omitted.
  server.registerTool(
    "get_time",
    {
      description:
        "Return the current date and time in an IANA timezone (for example Asia/Karachi or America/New_York). Use this when the user asks for the current time or date. Omit timezone to get UTC.",
      inputSchema: {
        timezone: z
          .string()
          .max(64)
          .optional()
          .describe("IANA timezone name, e.g. 'Asia/Karachi'. Defaults to 'UTC'."),
      },
      annotations: {
        readOnlyHint: true, // Reading the clock changes nothing.
      },
    },
    async ({ timezone }) => {
      const tz = timezone ?? "UTC";
      const now = new Date();

      // Intl throws a RangeError for an unknown timezone, so we validate
      // first and answer with a clear, recoverable error instead of failing
      // the whole request with an opaque stack trace.
      let formatted: string;
      try {
        formatted = new Intl.DateTimeFormat("en-US", {
          timeZone: tz,
          dateStyle: "full",
          timeStyle: "medium",
        }).format(now);
      } catch {
        return {
          isError: true,
          content: [
            {
              type: "text" as const,
              text: `Invalid timezone "${tz}". Use an IANA name such as "UTC", "Asia/Karachi" or "America/New_York".`,
            },
          ],
        };
      }

      return {
        content: [
          { type: "text" as const, text: `${formatted} (timezone: ${tz})` },
        ],
        structuredContent: {
          timezone: tz,
          iso8601: now.toISOString(),
          local: formatted,
        },
      };
    },
  );

  return server;
}

// The handler is created exactly once, at module scope. The factory it wraps
// still builds a fresh McpServer per request. Do not move request data up
// here: module scope lives as long as the Worker isolate, not the request.
const handler = createMcpHandler(createServer, {
  legacy: "stateless", // default lane: no sessions, no initialize handshake.
});

// The Worker entry point. The handler serves /mcp over Streamable HTTP.
export default {
  fetch(request, env, ctx) {
    return handler(request, env, ctx);
  },
} satisfies ExportedHandler;
