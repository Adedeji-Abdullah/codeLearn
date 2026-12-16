/**
 * Application logger.
 *
 * Use `logger.info(...)`, `logger.warn(...)`, `logger.error({ err }, "message")`
 * instead of console.log. Pino writes structured JSON logs that hosting
 * platforms can search and filter. In development we pretty-print them.
 *
 * SECURITY: `redact` makes sure secrets never end up in log files, even if we
 * accidentally log a whole request.
 */
import { pino } from "pino";

const isDevelopment = (process.env.NODE_ENV ?? "development") === "development";

export const logger = pino({
  level: process.env.LOG_LEVEL ?? (process.env.NODE_ENV === "test" ? "silent" : "info"),
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      'res.headers["set-cookie"]',
      "*.password",
      "*.token",
      "*.secret",
    ],
    censor: "[redacted]",
  },
  ...(isDevelopment ? { transport: { target: "pino-pretty", options: { colorize: true } } } : {}),
});
