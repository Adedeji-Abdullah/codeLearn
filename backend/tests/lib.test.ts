import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { extractYouTubeId } from "../src/lib/youtube.js";
import { sanitizeRichText } from "../src/lib/sanitize.js";
import { isValidWebhookSignature } from "../src/lib/paystack.js";
import { slugify } from "../src/lib/slug.js";

describe("extractYouTubeId", () => {
  it.each([
    ["https://www.youtube.com/watch?v=dQw4w9WgXcQ", "dQw4w9WgXcQ"],
    ["https://youtu.be/dQw4w9WgXcQ?t=42", "dQw4w9WgXcQ"],
    ["https://www.youtube.com/embed/dQw4w9WgXcQ", "dQw4w9WgXcQ"],
    ["https://youtube.com/shorts/dQw4w9WgXcQ", "dQw4w9WgXcQ"],
    ["dQw4w9WgXcQ", "dQw4w9WgXcQ"],
  ])("reads %s", (input, expected) => {
    expect(extractYouTubeId(input)).toBe(expected);
  });

  it.each(["https://evil.com/watch?v=dQw4w9WgXcQ", "javascript:alert(1)", "https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ", "not a url"])(
    "rejects %s",
    (input) => {
      expect(extractYouTubeId(input)).toBeNull();
    },
  );
});

describe("sanitizeRichText", () => {
  it("removes scripts, event handlers and javascript: links", () => {
    const dirty = `<p onclick="steal()">Hi<script>alert(1)</script></p><a href="javascript:alert(1)">x</a><img src=x onerror=alert(1)>`;
    const clean = sanitizeRichText(dirty);
    expect(clean).not.toMatch(/script|onclick|onerror|javascript:|<img/i);
    expect(clean).toContain("<p>Hi</p>");
  });

  it("keeps formatting and forces safe link attributes", () => {
    const clean = sanitizeRichText(`<h2>Title</h2><p><strong>bold</strong> <a href="https://x.dev">link</a></p>`);
    expect(clean).toContain("<h2>Title</h2>");
    expect(clean).toContain('rel="noopener noreferrer nofollow"');
  });
});

describe("isValidWebhookSignature", () => {
  const body = Buffer.from(JSON.stringify({ event: "charge.success" }));
  it("accepts a correct signature", () => {
    const signature = createHmac("sha512", process.env.PAYSTACK_SECRET_KEY!).update(body).digest("hex");
    expect(isValidWebhookSignature(body, signature)).toBe(true);
  });
  it("rejects a wrong or missing signature", () => {
    expect(isValidWebhookSignature(body, "deadbeef")).toBe(false);
    expect(isValidWebhookSignature(body, undefined)).toBe(false);
  });
});

describe("slugify", () => {
  it("makes url friendly slugs", () => {
    expect(slugify("  JavaScript Essentials! ")).toBe("javascript-essentials");
    expect(slugify("Café & Crème")).toBe("cafe-creme");
  });
});
