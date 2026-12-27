import { describe, expect, it } from "vitest";
import {
  generateStatelessCode,
  sanitizeUserNamespace,
  signPayload,
  verifyAdminPassword,
  verifySignedPayload,
  verifyStatelessCode,
} from "@/lib/server/auth";

describe("admin auth and access codes", () => {
  it("verifies configured fallback admin password and rejects wrong passwords", () => {
    expect(verifyAdminPassword("ramzi1230@")).toBe(true);
    expect(verifyAdminPassword("wrong-password")).toBe(false);
    expect(verifyAdminPassword("")).toBe(false);
  });

  it("signs and verifies session payloads and rejects tampering", () => {
    const token = signPayload({ role: "admin", iat: 1, exp: 9999999999999 });
    expect(verifySignedPayload<{ role: string }>(token)?.role).toBe("admin");
    expect(verifySignedPayload(token.slice(0, -2) + "xx")).toBeNull();
    expect(verifySignedPayload("invalid-token")).toBeNull();
  });

  it("generates unique verifiable stateless access codes", () => {
    const a = generateStatelessCode(30);
    const b = generateStatelessCode(30);
    expect(a.code).not.toBe(b.code);
    expect(a.userId).not.toBe(b.userId);

    const verified = verifyStatelessCode(a.code);
    expect(verified.valid).toBe(true);
    expect(verified.userId).toBe(a.userId);
    expect(verified.codeId).toBe(a.codeId);

    // Lowercase & whitespace normalization
    expect(verifyStatelessCode(`  ${a.code.toLowerCase()}  `).valid).toBe(true);

    // Tampered signature must fail
    const tampered = `${a.code.slice(0, -1)}${a.code.endsWith("A") ? "B" : "A"}`;
    expect(verifyStatelessCode(tampered).valid).toBe(false);
  });

  it("sanitizes per-user storage namespaces strictly", () => {
    expect(sanitizeUserNamespace("u_abc-123")).toBe("u_abc-123");
    expect(sanitizeUserNamespace("../../etc/passwd")).toBe("etcpasswd");
  });
});
