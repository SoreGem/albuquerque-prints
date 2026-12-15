import { connect, type TLSSocket } from "node:tls";
import { Buffer } from "node:buffer";

/**
 * Minimal SMTP client for sending through a mailbox such as Gmail
 * (smtp.gmail.com, port 465, an app password). It uses node:tls, which runs in
 * `next dev` and natively on Cloudflare Workers (nodejs_compat), so no mail
 * library is needed. Only implicit TLS (port 465) is supported.
 */
export interface SmtpConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  /** Display name shown as the sender, e.g. "Wallfy Arts". */
  fromName: string;
}

export interface SmtpMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
}

const TIMEOUT_MS = 20_000;
const ADDRESS = /^[^\s<>@",;:\\]+@[^\s<>@",;:\\]+\.[^\s<>@",;:\\]+$/;

interface Reply {
  code: number;
  text: string;
}

/** Reads SMTP replies (multi-line "250-..." until "250 ...") from a TLS socket. */
class ReplyReader {
  private buffer = "";
  private lines: string[] = [];
  private waiting: { resolve: (reply: Reply) => void; reject: (error: Error) => void } | null = null;
  private failure: Error | null = null;

  constructor(socket: TLSSocket) {
    socket.setEncoding("utf8");
    socket.on("data", (chunk: string) => {
      this.buffer += chunk;
      let index;
      while ((index = this.buffer.indexOf("\r\n")) >= 0) {
        this.lines.push(this.buffer.slice(0, index));
        this.buffer = this.buffer.slice(index + 2);
      }
      this.flush();
    });
    socket.on("error", (error: Error) => this.fail(error));
    socket.on("close", () => this.fail(new Error("The mail server closed the connection.")));
  }

  private fail(error: Error) {
    if (!this.failure) this.failure = error;
    if (this.waiting) {
      this.waiting.reject(this.failure);
      this.waiting = null;
    }
  }

  private flush() {
    if (!this.waiting) return;
    const end = this.lines.findIndex((line) => /^\d{3}(?: |$)/.test(line));
    if (end < 0) return;
    const replyLines = this.lines.splice(0, end + 1);
    const code = Number(replyLines[end].slice(0, 3));
    const text = replyLines.map((line) => line.slice(4)).join(" ");
    this.waiting.resolve({ code, text });
    this.waiting = null;
  }

  next(): Promise<Reply> {
    return new Promise((resolve, reject) => {
      this.waiting = { resolve, reject };
      this.flush();
      if (this.waiting && this.failure) this.fail(this.failure);
    });
  }
}

function assertAddress(value: string, label: string) {
  if (!ADDRESS.test(value)) throw new Error(`Invalid ${label} email address.`);
}

/** RFC 2047 encoded-word, so names and subjects may contain any character (₹, emoji, quotes). */
function encodeHeader(value: string): string {
  return `=?UTF-8?B?${Buffer.from(value.replace(/[\r\n]+/g, " "), "utf8").toString("base64")}?=`;
}

function base64Lines(value: string): string {
  return (Buffer.from(value, "utf8").toString("base64").match(/.{1,76}/g) ?? []).join("\r\n");
}

function buildMessage(config: SmtpConfig, message: SmtpMessage): string {
  const boundary = `wallfy-${crypto.randomUUID()}`;
  const domain = config.user.split("@")[1];
  const headers = [
    `From: ${encodeHeader(config.fromName)} <${config.user}>`,
    `To: <${message.to}>`,
    ...(message.replyTo ? [`Reply-To: <${message.replyTo}>`] : []),
    `Subject: ${encodeHeader(message.subject)}`,
    `Date: ${new Date().toUTCString().replace("GMT", "+0000")}`,
    `Message-ID: <${crypto.randomUUID()}@${domain}>`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
  ];
  const part = (type: string, body: string) =>
    [
      `--${boundary}`,
      `Content-Type: ${type}; charset=UTF-8`,
      "Content-Transfer-Encoding: base64",
      "",
      base64Lines(body),
    ].join("\r\n");
  return [
    headers.join("\r\n"),
    "",
    part("text/plain", message.text),
    part("text/html", message.html),
    `--${boundary}--`,
  ].join("\r\n");
}

/** Sends one email over SMTP. Throws with a readable reason on any failure. */
export async function sendSmtpMail(config: SmtpConfig, message: SmtpMessage): Promise<void> {
  if (config.port !== 465) throw new Error("SMTP_PORT must be 465 (SSL). Other ports are not supported.");
  assertAddress(config.user, "SMTP_USER");
  assertAddress(message.to, "recipient");
  if (message.replyTo) assertAddress(message.replyTo, "reply-to");

  const socket = connect({ host: config.host, port: config.port, servername: config.host });
  const timer = setTimeout(
    () => socket.destroy(new Error(`The mail server did not answer within ${TIMEOUT_MS / 1000} seconds.`)),
    TIMEOUT_MS,
  );
  const reader = new ReplyReader(socket);

  async function step(command: string | null, expected: number[], what: string): Promise<Reply> {
    if (command !== null) socket.write(`${command}\r\n`);
    const reply = await reader.next();
    if (!expected.includes(reply.code)) {
      throw new Error(`Mail server refused ${what} (${reply.code}): ${reply.text.slice(0, 200)}`);
    }
    return reply;
  }

  try {
    await step(null, [220], "the connection");
    await step("EHLO wallfy-arts", [250], "the greeting");
    const credentials = Buffer.from(`\0${config.user}\0${config.password}`, "utf8").toString("base64");
    try {
      await step(`AUTH PLAIN ${credentials}`, [235], "the login");
    } catch (error) {
      throw new Error(
        `${error instanceof Error ? error.message : "Login failed."} Check SMTP_USER, and use a Google app password (not your normal password) for SMTP_PASSWORD.`,
      );
    }
    await step(`MAIL FROM:<${config.user}>`, [250], "the sender");
    await step(`RCPT TO:<${message.to}>`, [250, 251], "the recipient");
    await step("DATA", [354], "the message");
    // Dot-stuffing: a line starting with "." gets an extra "." (base64 lines never do, headers might).
    const body = buildMessage(config, message).replace(/^\./gm, "..");
    await step(`${body}\r\n.`, [250], "the message");
    // The email is accepted at this point; a missing goodbye must not turn it into a failure.
    await step("QUIT", [221], "quit").catch(() => {});
  } finally {
    clearTimeout(timer);
    socket.end();
  }
}
