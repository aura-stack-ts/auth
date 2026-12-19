import { describe, test, expect, vi } from "vitest"
import { VERSION } from "@/version.ts"
import { createAuth } from "@/createAuth.ts"
import { oauthCustomService, oauthTokens } from "@test/setup/presets.ts"
import { CSRF_TOKEN, POST, SESSION_TOKEN, jose } from "@test/setup/auth.ts"

describe("refreshUserInfo action", () => {
    test("unsupported oauth provider", async () => {
        const response = await POST(new Request("https://example.com/auth/unsupported/user/refresh", { method: "POST" }))
        expect(await response.json()).toEqual({
            code: "NOT_FOUND",
            type: "ROUTER_FLOW",
            message: "The requested route address cannot be found or is unavailable on this application endpoint server context.",
        })
    })

    test("invalid operation when the session token is missing", async () => {
        const response = await POST(
            new Request("https://example.com/auth/providers/oauth-provider/user/refresh", { method: "POST" })
        )
        expect(await response.json()).toEqual({
            success: false,
            session: null,
            error: {
                code: "SESSION_MISSING",
                message: "The session is missing. Please sign in again.",
            },
        })
    })

    test("throws error when CSRF token is missing", async () => {
        const response = await POST(
            new Request("https://example.com/auth/providers/oauth-provider/user/refresh", {
                method: "POST",
                headers: {
                    Cookie: `__Secure-aura-auth.session_token=${SESSION_TOKEN}`,
                },
            })
        )
        expect(await response.json()).toEqual({
            success: false,
            session: null,
            error: {
                code: "CSRF_TOKEN_MISSING",
                message: "The CSRF token is missing. Please refresh and try again.",
            },
        })
    })

    test("throws error when CSRF token is invalid", async () => {
        const response = await POST(
            new Request("https://example.com/auth/providers/oauth-provider/user/refresh", {
                method: "POST",
                headers: {
                    Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}; __Secure-aura-auth.session_token=${SESSION_TOKEN}`,
                    "X-CSRF-Token": "invalid-token",
                },
            })
        )
        expect(await response.json()).toEqual({
            success: false,
            session: null,
            error: {
                code: "CSRF_TOKEN_INVALID",
                message: "Invalid CSRF token. Please refresh and try again.",
            },
        })
    })

    test("throws error when provider token does not exist", async () => {
        const response = await POST(
            new Request("https://example.com/auth/providers/oauth-provider/user/refresh", {
                method: "POST",
                headers: {
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}; __Secure-aura-auth.session_token=${SESSION_TOKEN}`,
                },
            })
        )
        expect(await response.json()).toEqual({
            success: false,
            session: null,
            error: {
                code: "INVALID_ACCESS_TOKEN_RETRIEVING_REFRESH_USER_INFO",
                message: "Failed to sync profile data. Your active session access token is missing or invalid.",
            },
        })
    })

    test("successfully refreshes user info", async () => {
        const encodedTokens = await jose.encodeJWT(oauthTokens as unknown as Record<string, unknown>)

        const mockFetch = vi.fn()
        mockFetch.mockResolvedValueOnce({
            ok: true,
            headers: new Headers({ "Content-Type": "application/json" }),
            json: async () => ({
                id: "1234567890",
                email: "john@example.com",
                name: "John Doe",
                image: "https://example.com/image.jpg",
            }),
        })
        vi.stubGlobal("fetch", mockFetch)

        const response = await POST(
            new Request("https://example.com/auth/providers/oauth-provider/user/refresh", {
                method: "POST",
                headers: {
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}; __Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.access_token.oauth-provider=${encodedTokens}`,
                },
            })
        )

        expect(await response.json()).toEqual({
            success: true,
            session: {
                user: {
                    sub: "1234567890",
                    email: "john@example.com",
                    name: "John Doe",
                    image: "https://example.com/image.jpg",
                },
                expires: expect.any(String),
            },
        })
        expect(response.status).toBe(200)
        expect(mockFetch).toHaveBeenCalledWith("https://example.com/oauth/userinfo", {
            method: "GET",
            headers: {
                "User-Agent": `Aura Auth/${VERSION}`,
                Accept: "application/json",
                Authorization: `Bearer ${oauthTokens.accessToken}`,
            },
            signal: expect.any(AbortSignal),
        })
    })

    test("handles getUserInfo network error gracefully", async () => {
        const encodedTokens = await jose.encodeJWT(oauthTokens as unknown as Record<string, unknown>)

        const mockFetch = vi.fn().mockRejectedValueOnce(new Error("Network connection lost"))
        vi.stubGlobal("fetch", mockFetch)

        const response = await POST(
            new Request("https://example.com/auth/providers/oauth-provider/user/refresh", {
                method: "POST",
                headers: {
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}; __Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.access_token.oauth-provider=${encodedTokens}`,
                },
            })
        )

        expect(await response.json()).toEqual({
            success: false,
            session: null,
            error: {
                code: "UNKNOWN_OAUTH_USER_INFO_ERROR",
                message: "Failed to communicate clean state down to the user configuration data provider.",
            },
        })
    })

    test("handles getUserInfo invalid response from provider", async () => {
        const encodedTokens = await jose.encodeJWT(oauthTokens as unknown as Record<string, unknown>)

        const mockFetch = vi.fn().mockResolvedValueOnce({
            ok: false,
            status: 401,
        })
        vi.stubGlobal("fetch", mockFetch)

        const response = await POST(
            new Request("https://example.com/auth/providers/oauth-provider/user/refresh", {
                method: "POST",
                headers: {
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}; __Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.access_token.oauth-provider=${encodedTokens}`,
                },
            })
        )

        expect(await response.json()).toEqual({
            success: false,
            session: null,
            error: {
                code: "INVALID_OAUTH_USER_INFO_RESPONSE",
                message: "The resource userInfo target server returned an error code response.",
            },
        })
    })

    test("handles getUserInfo OAuth error response", async () => {
        const encodedTokens = await jose.encodeJWT(oauthTokens as unknown as Record<string, unknown>)

        const mockFetch = vi.fn().mockResolvedValueOnce({
            ok: true,
            headers: new Headers({ "Content-Type": "application/json" }),
            json: async () => ({
                error: "invalid_token",
                error_description: "The access token expired",
            }),
        })
        vi.stubGlobal("fetch", mockFetch)

        const response = await POST(
            new Request("https://example.com/auth/providers/oauth-provider/user/refresh", {
                method: "POST",
                headers: {
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}; __Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.access_token.oauth-provider=${encodedTokens}`,
                },
            })
        )

        expect(await response.json()).toEqual({
            success: false,
            session: null,
            error: {
                code: "INVALID_OAUTH_USER_INFO_RES_FORMAT",
                message: "The returned user info profile structure payload is corrupted or unexpected.",
            },
        })
    })

    test("handles getUserInfo missing required user fields", async () => {
        const encodedTokens = await jose.encodeJWT(oauthTokens as unknown as Record<string, unknown>)

        const mockFetch = vi.fn().mockResolvedValueOnce({
            ok: true,
            json: async () => ({
                email: "john@example.com",
                name: "John Doe",
            }),
        })
        vi.stubGlobal("fetch", mockFetch)

        const response = await POST(
            new Request("https://example.com/auth/providers/oauth-provider/user/refresh", {
                method: "POST",
                headers: {
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}; __Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.access_token.oauth-provider=${encodedTokens}`,
                },
            })
        )

        expect(await response.json()).toEqual({
            success: false,
            session: null,
            error: {
                code: "UNKNOWN_OAUTH_USER_INFO_ERROR",
                message: "Failed to communicate clean state down to the user configuration data provider.",
            },
        })
    })

    test("handles getProviderTokens failure", async () => {
        const encodedTokens = await jose.encodeJWT({
            ...oauthTokens,
            expiresAt: Math.floor(Date.now() / 1000) - 3600,
        } as unknown as Record<string, unknown>)

        const { refreshToken: _, ...spread } = oauthCustomService
        const { handlers } = createAuth({ oauth: [spread] })

        const response = await handlers.POST(
            new Request("https://example.com/auth/providers/oauth-provider/user/refresh", {
                method: "POST",
                headers: {
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}; __Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.access_token.oauth-provider=${encodedTokens}`,
                },
            })
        )

        expect(await response.json()).toEqual({
            success: false,
            session: null,
            error: {
                code: "INVALID_ACCESS_TOKEN_RETRIEVING_REFRESH_USER_INFO",
                message: "Failed to sync profile data. Your active session access token is missing or invalid.",
            },
        })
    })

    test("handles expired access token with successful refresh", async () => {
        const encodedTokens = await jose.encodeJWT({
            ...oauthTokens,
            expiresAt: Math.floor(Date.now() / 1000) - 3600,
        } as unknown as Record<string, unknown>)

        const mockFetch = vi.fn()
        mockFetch.mockResolvedValueOnce({
            ok: true,
            headers: new Headers({ "Content-Type": "application/json" }),
            json: async () => oauthTokens,
        })
        mockFetch.mockResolvedValueOnce({
            ok: true,
            headers: new Headers({ "Content-Type": "application/json" }),
            json: async () => ({
                id: "1234567890",
                email: "john@example.com",
                name: "John Doe",
                image: "https://example.com/image.jpg",
            }),
        })
        vi.stubGlobal("fetch", mockFetch)

        const response = await POST(
            new Request("https://example.com/auth/providers/oauth-provider/user/refresh", {
                method: "POST",
                headers: {
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}; __Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.access_token.oauth-provider=${encodedTokens}`,
                },
            })
        )

        expect(await response.json()).toEqual({
            success: true,
            session: {
                user: {
                    sub: "1234567890",
                    email: "john@example.com",
                    name: "John Doe",
                    image: "https://example.com/image.jpg",
                },
                expires: expect.any(String),
            },
        })
        expect(mockFetch).toHaveBeenCalledTimes(2)
    })

    test("handles invalid user info response with missing content type", async () => {
        const encodedTokens = await jose.encodeJWT(oauthTokens as unknown as Record<string, unknown>)

        const mockFetch = vi.fn().mockResolvedValueOnce({
            ok: true,
            headers: {
                get: (name: string) => (name === "content-type" ? "text/html" : null),
            },
            json: async () => ({
                id: "1234567890",
                email: "john@example.com",
            }),
        })
        vi.stubGlobal("fetch", mockFetch)

        const response = await POST(
            new Request("https://example.com/auth/providers/oauth-provider/user/refresh", {
                method: "POST",
                headers: {
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}; __Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.access_token.oauth-provider=${encodedTokens}`,
                },
            })
        )

        expect(await response.json()).toEqual({
            success: false,
            session: null,
            error: {
                code: "OAUTH_INVALID_CONTENT_TYPE",
                message:
                    "The identity provider returned an unreadable response format. Please try again or check the provider status.",
            },
        })
    })

    test("handles session token verification failure", async () => {
        const invalidSessionToken = "invalid.session.token"

        const response = await POST(
            new Request("https://example.com/auth/providers/oauth-provider/user/refresh", {
                method: "POST",
                headers: {
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}; __Secure-aura-auth.session_token=${invalidSessionToken}`,
                },
            })
        )

        expect(await response.json()).toEqual({
            success: false,
            session: null,
            error: {
                code: "SESSION_INVALID",
                message: "The session is not valid. Its signature or decryption parameters failed.",
            },
        })
    })

    test("updates session cookie with new session token", async () => {
        const encodedTokens = await jose.encodeJWT(oauthTokens as unknown as Record<string, unknown>)

        const mockFetch = vi.fn()
        mockFetch.mockResolvedValueOnce({
            ok: true,
            headers: new Headers({ "Content-Type": "application/json" }),
            json: async () => ({
                id: "1234567890",
                email: "john@example.com",
                name: "John Doe",
                image: "https://example.com/image.jpg",
            }),
        })
        vi.stubGlobal("fetch", mockFetch)

        const response = await POST(
            new Request("https://example.com/auth/providers/oauth-provider/user/refresh", {
                method: "POST",
                headers: {
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}; __Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.access_token.oauth-provider=${encodedTokens}`,
                },
            })
        )

        expect(await response.json()).toEqual({
            success: true,
            session: {
                user: {
                    sub: "1234567890",
                    email: "john@example.com",
                    name: "John Doe",
                    image: "https://example.com/image.jpg",
                },
                expires: expect.any(String),
            },
        })
        expect(response.headers.get("set-cookie")).toContain("aura-auth.session_token=")
    })

    test("handles malformed provider tokens cookie", async () => {
        const response = await POST(
            new Request("https://example.com/auth/providers/oauth-provider/user/refresh", {
                method: "POST",
                headers: {
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}; __Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.access_token.oauth-provider=malformed-token`,
                },
            })
        )

        expect(await response.json()).toEqual({
            success: false,
            session: null,
            error: {
                code: "INVALID_ACCESS_TOKEN_RETRIEVING_REFRESH_USER_INFO",
                message: "Failed to sync profile data. Your active session access token is missing or invalid.",
            },
        })
    })

    test("successfully refreshes with custom profile function", async () => {
        const encodedTokens = await jose.encodeJWT(oauthTokens as unknown as Record<string, unknown>)

        const mockFetch = vi.fn()
        mockFetch.mockResolvedValueOnce({
            ok: true,
            headers: new Headers({ "Content-Type": "application/json" }),
            json: async () => ({
                id: "1234567890",
                email: "john@example.com",
                name: "John Doe",
                image: "https://example.com/image.jpg",
                nickname: "johnny",
                email_verified: true,
            }),
        })
        vi.stubGlobal("fetch", mockFetch)

        const response = await POST(
            new Request("https://example.com/auth/providers/oauth-profile/user/refresh", {
                method: "POST",
                headers: {
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}; __Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.access_token.oauth-profile=${encodedTokens}`,
                },
            })
        )

        expect(await response.json()).toEqual({
            success: true,
            session: {
                user: {
                    sub: "1234567890",
                    email: "john@example.com",
                    name: "John Doe",
                    image: "https://example.com/image.jpg",
                },
                expires: expect.any(String),
            },
        })
    })
})
