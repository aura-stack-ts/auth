import { describe, test, expect, vi } from "vitest"
import { CSRF_TOKEN, POST, SESSION_TOKEN } from "@test/setup/auth.ts"

describe("signOut action", async () => {
    test("missing csrfToken cookie", async () => {
        const response = await POST(
            new Request("https://example.com/auth/signOut?token_type_hint=session_token", {
                method: "POST",
                headers: {},
            })
        )
        expect(response.status).toBe(401)
        expect(response.headers.get("Location")).toBeNull()
        expect(await response.json()).toEqual({
            success: false,
            redirect: false,
            redirectURL: null,
            error: {
                code: "SESSION_MISSING",
                message: "The session is missing. Please sign in again.",
            },
        })
    })

    test("missing X-CSRF-Token header", async () => {
        const response = await POST(
            new Request("https://example.com/auth/signOut?token_type_hint=session_token", {
                method: "POST",
                headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
            })
        )
        expect(response.status).toBe(401)
        expect(response.headers.get("Location")).toBeNull()
        expect(await response.json()).toEqual({
            success: false,
            redirect: false,
            redirectURL: null,
            error: {
                code: "SESSION_MISSING",
                message: "The session is missing. Please sign in again.",
            },
        })
    })

    test("csrf token mismatch", async () => {
        const response = await POST(
            new Request("https://example.com/auth/signOut?token_type_hint=session_token", {
                method: "POST",
                headers: {
                    "X-CSRF-Token": "invalid-csrf-token",
                    Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
                },
            })
        )
        expect(response.status).toBe(401)
        expect(response.headers.get("Location")).toBeNull()
        expect(await response.json()).toEqual({
            success: false,
            redirect: false,
            redirectURL: null,
            error: {
                code: "SESSION_MISSING",
                message: "The session is missing. Please sign in again.",
            },
        })
    })

    test("sessionToken cookie not present", async () => {
        const response = await POST(
            new Request("https://example.com/auth/signOut?token_type_hint=session_token", {
                method: "POST",
                headers: {
                    Cookie: `__Host-aura-auth.csrfToken=${CSRF_TOKEN}`,
                },
            })
        )
        expect(response.status).toBe(401)
        expect(response.headers.get("Location")).toBeNull()
        expect(await response.json()).toEqual({
            success: false,
            redirect: false,
            redirectURL: null,
            error: {
                code: "SESSION_MISSING",
                message: "The session is missing. Please sign in again.",
            },
        })
    })

    test("invalid sessionToken cookie", async () => {
        const request = await POST(
            new Request("https://example.com/auth/signOut?token_type_hint=session_token", {
                method: "POST",
                headers: {
                    Cookie: `__Secure-aura-auth.session_token=invalid_token; __Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
                },
            })
        )
        expect(request.status).toBe(401)
        expect(request.headers.get("Location")).toBeNull()
        expect(await request.json()).toEqual({
            success: false,
            redirect: false,
            redirectURL: null,
            error: {
                code: "SESSION_INVALID",
                message: "The session is not valid. Its signature or decryption parameters failed.",
            },
        })
    })

    test("expired sessionToken cookie", async () => {
        const decodeJWTMock = vi.spyOn(await import("@/jose.ts"), "createJoseInstance").mockImplementation(() => {
            throw new Error("Token expired")
        })

        const request = await POST(
            new Request("https://example.com/auth/signOut?token_type_hint=session_token", {
                method: "POST",
                headers: {
                    Cookie: `__Secure-aura-auth.session_token=${SESSION_TOKEN}`,
                },
            })
        )
        expect(request.status).toBe(403)
        expect(request.headers.get("Location")).toBeNull()
        expect(await request.json()).toEqual({
            success: false,
            redirect: false,
            redirectURL: null,
            error: {
                code: "CSRF_TOKEN_MISSING",
                message: "The CSRF token is missing. Please refresh and try again.",
            },
        })
        decodeJWTMock.mockRestore()
    })

    test("valid sessionToken cookie with valid csrfToken in a secure connection", async () => {
        const request = await POST(
            new Request("https://example.com/auth/signOut?token_type_hint=session_token", {
                method: "POST",
                headers: {
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
                },
            })
        )
        expect(request.status).toBe(202)
        expect(await request.json()).toEqual({
            success: true,
            redirect: false,
            redirectURL: null,
        })
        expect(request.headers.get("Set-Cookie")).toContain("__Secure-aura-auth.session_token=;")
        expect(request.headers.get("Set-Cookie")).toContain("__Host-aura-auth.csrf_token=;")
    })

    test("valid sessionToken cookie with valid csrfToken in a secure connection with referer", async () => {
        const request = await POST(
            new Request("https://example.com/auth/signOut?token_type_hint=session_token", {
                method: "POST",
                headers: {
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
                    Referer: "https://example.com/auth/form",
                },
            })
        )
        expect(request.status).toBe(302)
        expect(await request.json()).toEqual({
            success: true,
            redirect: true,
            redirectURL: null,
        })
        expect(request.headers.get("Set-Cookie")).toContain("__Secure-aura-auth.session_token=;")
        expect(request.headers.get("Set-Cookie")).toContain("__Host-aura-auth.csrf_token=;")
        expect(request.headers.get("Location")).toContain("/auth/form")
    })

    test("valid sessionToken cookie with valid csrfToken in an insecure connection", async () => {
        const request = await POST(
            new Request("https://example.com/auth/signOut?token_type_hint=session_token", {
                method: "POST",
                headers: {
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
                },
            })
        )
        expect(request.status).toBe(202)
        expect(await request.json()).toEqual({
            success: true,
            redirect: false,
            redirectURL: null,
        })
        expect(request.headers.get("Set-Cookie")).toContain("aura-auth.session_token=;")
        expect(request.headers.get("Set-Cookie")).toContain("aura-auth.csrf_token=;")
    })

    test("valid sessionToken cookie with missing csrfToken", async () => {
        const request = await POST(
            new Request("https://example.com/auth/signOut?token_type_hint=session_token", {
                method: "POST",
                headers: {
                    Cookie: `__Secure-aura-auth.session_token=${SESSION_TOKEN}`,
                },
            })
        )
        expect(request.status).toBe(403)
        expect(await request.json()).toEqual({
            success: false,
            redirect: false,
            redirectURL: null,
            error: {
                code: "CSRF_TOKEN_MISSING",
                message: "The CSRF token is missing. Please refresh and try again.",
            },
        })
    })

    test("valid sessionToken cookie with invalid redirectTo parameter", async () => {
        const request = await POST(
            new Request("https://example.com/auth/signOut?token_type_hint=session_token&redirectTo=https://malicious.com", {
                method: "POST",
                headers: {
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
                },
            })
        )
        expect(request.status).toBe(302)
        expect(request.headers.get("Location")).toBe("/")
        expect(await request.json()).toEqual({
            success: true,
            redirect: true,
            redirectURL: null,
        })
    })
})
