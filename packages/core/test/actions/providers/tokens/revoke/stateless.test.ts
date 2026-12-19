import { describe, test, expect, vi } from "vitest"
import { createAuth } from "@/createAuth.ts"
import { CSRF_TOKEN, POST, SESSION_TOKEN, jose } from "@test/setup/auth.ts"
import { oauthCustomService, oauthTokens, sessionPayload } from "@test/setup/presets.ts"

describe("Revoke Action", () => {
    test("throws error when provider is not configured", async () => {
        const response = await POST(
            new Request("https://example.com/auth/providers/unsupported/tokens/revoke", {
                method: "POST",
                headers: new Headers(),
            })
        )
        expect(await response.json()).toEqual({
            code: "UNPROCESSABLE_ENTITY",
            type: "VALIDATION",
            message: "The request body or parameter schema layout contains input format errors.",
            details: {
                oauth: {
                    code: "invalid_value",
                    message: "The OAuth provider is not supported or invalid.",
                },
            },
        })
    })

    test("throws error when session token is missing", async () => {
        const response = await POST(
            new Request("https://example.com/auth/providers/oauth-provider/tokens/revoke", {
                method: "POST",
                headers: new Headers(),
            })
        )
        expect(response.status).toBe(401)
        expect(await response.json()).toEqual({
            success: false,
            error: {
                code: "SESSION_MISSING",
                message: "The session is missing. Please sign in again.",
            },
        })
    })

    test("throws error when CSRF token is missing", async () => {
        const response = await POST(
            new Request("https://example.com/auth/providers/oauth-provider/tokens/revoke", {
                method: "POST",
                headers: {
                    Cookie: `__Secure-aura-auth.session_token=${SESSION_TOKEN}`,
                },
            })
        )
        expect(response.status).toBe(403)
        expect(await response.json()).toEqual({
            success: false,
            error: {
                code: "CSRF_TOKEN_MISSING",
                message: "The CSRF token is missing. Please refresh and try again.",
            },
        })
    })

    test("throws error when CSRF token is invalid", async () => {
        const response = await POST(
            new Request("https://example.com/auth/providers/oauth-provider/tokens/revoke", {
                method: "POST",
                headers: {
                    Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}; __Secure-aura-auth.session_token=${SESSION_TOKEN}`,
                    "X-CSRF-Token": "invalid-token",
                },
            })
        )
        expect(response.status).toBe(403)
        expect(await response.json()).toEqual({
            success: false,
            error: {
                code: "CSRF_TOKEN_INVALID",
                message: "Invalid CSRF token. Please refresh and try again.",
            },
        })
    })

    test("throws error when provider token cookie does not exist", async () => {
        const response = await POST(
            new Request("https://example.com/auth/providers/oauth-provider/tokens/revoke", {
                method: "POST",
                headers: {
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}; __Secure-aura-auth.session_token=${SESSION_TOKEN}`,
                },
            })
        )
        expect(response.status).toBe(401)
        expect(await response.json()).toEqual({
            success: false,
            error: {
                code: "PROVIDER_TOKENS_NOT_FOUND",
                message: "Provider tokens were not found. There is no active provider connection.",
            },
        })
    })

    test("throws error when provider does not have revoke token configured", async () => {
        const encodedTokens = await jose.encodeJWT(oauthTokens as unknown as Record<string, unknown>)

        const { revokeToken: _, ...spread } = oauthCustomService
        const { handlers } = createAuth({ oauth: [spread] })

        const response = await handlers.POST(
            new Request("https://example.com/auth/providers/oauth-provider/tokens/revoke", {
                method: "POST",
                headers: {
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}; __Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.access_token.oauth-provider=${encodedTokens}`,
                },
            })
        )
        expect(response.status).toBe(500)
        expect(await response.json()).toEqual({
            success: false,
            error: {
                code: "OAUTH_INVALID_REVOKE_TOKEN_CONFIG",
                message:
                    "Internal library configuration error. Token revocation operations are not enabled or configured for this identity provider.",
            },
        })
    })

    test("successfully revokes token", async () => {
        const encodedTokens = await jose.encodeJWT(oauthTokens as unknown as Record<string, unknown>)

        const mockFetch = vi.fn()
        mockFetch.mockResolvedValueOnce({
            ok: true,
            status: 200,
        })
        vi.stubGlobal("fetch", mockFetch)

        const response = await POST(
            new Request("https://example.com/auth/providers/oauth-provider/tokens/revoke", {
                method: "POST",
                headers: {
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}; __Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.access_token.oauth-provider=${encodedTokens}`,
                },
            })
        )

        expect(await response.json()).toEqual({
            success: true,
        })

        const setCookieHeader = response.headers.get("set-cookie")
        expect(setCookieHeader).toContain("aura-auth.access_token.oauth-provider=")
        expect(setCookieHeader).toContain("Expires=")

        expect(mockFetch).toHaveBeenCalledWith("https://example.com/oauth/revoke_token", {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded",
                Authorization: expect.stringContaining("Basic"),
            },
            body: expect.any(URLSearchParams),
            signal: expect.any(AbortSignal),
        })
    })

    test("successfully revokes token with 204 status", async () => {
        const encodedTokens = await jose.encodeJWT(oauthTokens as unknown as Record<string, unknown>)

        const mockFetch = vi.fn()
        mockFetch.mockResolvedValueOnce({
            ok: true,
            status: 204,
        })
        vi.stubGlobal("fetch", mockFetch)

        const response = await POST(
            new Request("https://example.com/auth/providers/oauth-provider/tokens/revoke", {
                method: "POST",
                headers: {
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}; __Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.access_token.oauth-provider=${encodedTokens}`,
                },
            })
        )

        expect(await response.json()).toEqual({ success: true })
    })

    test("handles network error during revocation", async () => {
        const encodedTokens = await jose.encodeJWT(oauthTokens as unknown as Record<string, unknown>)

        const mockFetch = vi.fn().mockRejectedValueOnce(new Error("Network connection lost"))
        vi.stubGlobal("fetch", mockFetch)

        const response = await POST(
            new Request("https://example.com/auth/providers/oauth-provider/tokens/revoke", {
                method: "POST",
                headers: {
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}; __Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.access_token.oauth-provider=${encodedTokens}`,
                },
            })
        )

        expect(await response.json()).toEqual({
            success: false,
            error: {
                code: "UNKNOWN_REVOKE_TOKEN_ERROR",
                message: "Failed to revoke token for the OAuth provider",
            },
        })
    })

    test("handles provider returning error response", async () => {
        const encodedTokens = await jose.encodeJWT(oauthTokens as unknown as Record<string, unknown>)

        const mockFetch = vi.fn().mockResolvedValueOnce({
            ok: false,
            status: 400,
        })
        vi.stubGlobal("fetch", mockFetch)

        const response = await POST(
            new Request("https://example.com/auth/providers/oauth-provider/tokens/revoke", {
                method: "POST",
                headers: {
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}; __Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.access_token.oauth-provider=${encodedTokens}`,
                },
            })
        )

        expect(await response.json()).toEqual({
            success: false,
            error: {
                code: "OAUTH_INVALID_REVOKE_TOKEN_RESPONSE",
                message: "Failed to communicate token revocation down to the identity provider.",
            },
        })
    })

    test("handles provider returning unexpected status code", async () => {
        const encodedTokens = await jose.encodeJWT(oauthTokens as unknown as Record<string, unknown>)

        const mockFetch = vi.fn().mockResolvedValueOnce({
            ok: false,
        })
        vi.stubGlobal("fetch", mockFetch)

        const response = await POST(
            new Request("https://example.com/auth/providers/oauth-provider/tokens/revoke", {
                method: "POST",
                headers: {
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}; __Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.access_token.oauth-provider=${encodedTokens}`,
                },
            })
        )

        expect(await response.json()).toEqual({
            success: false,
            error: {
                code: "OAUTH_INVALID_REVOKE_TOKEN_RESPONSE",
                message: "Failed to communicate token revocation down to the identity provider.",
            },
        })
    })

    test("handles malformed provider token cookie", async () => {
        const response = await POST(
            new Request("https://example.com/auth/providers/oauth-provider/tokens/revoke", {
                method: "POST",
                headers: {
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}; __Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.access_token.oauth-provider=invalid-token`,
                },
            })
        )

        expect(await response.json()).toEqual({
            success: false,
            error: {
                code: "UNKNOWN_REVOKE_TOKEN_ERROR",
                message: "Failed to revoke token for the OAuth provider",
            },
        })
    })

    test("handles expired session token", async () => {
        const expiredSessionPayload = {
            ...sessionPayload,
            exp: Math.floor(Date.now() / 1000) - 3600,
        }
        const expiredSessionToken = await jose.encodeJWT(expiredSessionPayload)

        const response = await POST(
            new Request("https://example.com/auth/providers/oauth-provider/tokens/revoke", {
                method: "POST",
                headers: {
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}; __Secure-aura-auth.session_token=${expiredSessionToken}`,
                },
            })
        )

        expect(await response.json()).toEqual({
            success: false,
            error: {
                code: "SESSION_EXPIRED",
                message: "Your session has expired. Please sign in again.",
            },
        })
    })

    test("handles provider with custom revoke token URL", async () => {
        const encodedTokens = await jose.encodeJWT(oauthTokens as unknown as Record<string, unknown>)

        const customRevokeService = {
            ...oauthCustomService,
            revokeToken: "https://custom.example.com/revoke",
        }
        const { handlers } = createAuth({ oauth: [customRevokeService] })

        const mockFetch = vi.fn()
        mockFetch.mockResolvedValueOnce({
            ok: true,
            status: 200,
        })
        vi.stubGlobal("fetch", mockFetch)

        const response = await handlers.POST(
            new Request("https://example.com/auth/providers/oauth-provider/tokens/revoke", {
                method: "POST",
                headers: {
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}; __Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.access_token.oauth-provider=${encodedTokens}`,
                },
            })
        )

        expect(await response.json()).toEqual({ success: true })
        expect(mockFetch).toHaveBeenCalledWith("https://custom.example.com/revoke", expect.any(Object))
    })

    test("handles provider with custom revoke token config object", async () => {
        const encodedTokens = await jose.encodeJWT(oauthTokens as unknown as Record<string, unknown>)

        const customRevokeService = {
            ...oauthCustomService,
            revokeToken: {
                url: "https://custom.example.com/revoke",
                params: {
                    tokenHint: "refresh_token",
                },
                headers: {
                    "X-Custom-Header": "custom-value",
                },
            },
        }
        const { handlers } = createAuth({ oauth: [customRevokeService] })

        const mockFetch = vi.fn()
        mockFetch.mockResolvedValueOnce({
            ok: true,
            headers: new Headers({ "Content-Type": "application/json" }),
            status: 200,
        })
        vi.stubGlobal("fetch", mockFetch)

        const response = await handlers.POST(
            new Request("https://example.com/auth/providers/oauth-provider/tokens/revoke", {
                method: "POST",
                headers: {
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}; __Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.access_token.oauth-provider=${encodedTokens}`,
                },
            })
        )

        expect(await response.json()).toEqual({
            success: true,
        })
        expect(mockFetch).toHaveBeenCalled()
        expect(mockFetch).toHaveBeenCalledWith(
            "https://custom.example.com/revoke",
            expect.objectContaining({
                method: "POST",
                body: expect.any(URLSearchParams),
                headers: {
                    Authorization: expect.stringContaining("Basic"),
                    "Content-Type": "application/x-www-form-urlencoded",
                    "X-Custom-Header": "custom-value",
                },
                signal: expect.any(AbortSignal),
            })
        )
    })
})
