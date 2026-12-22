import { describe, test, expect, vi } from "vitest"
import { VERSION } from "@/version.ts"
import { createPKCE } from "@/exports/crypto.ts"
import { sessionPayload } from "@test/setup/presets.ts"
import { GET, jose, SESSION_TOKEN } from "@test/setup/auth.ts"
import { setCookie, getSetCookie, createCookieStore } from "@/shared/http/cookie.ts"
import type { InternalLogger } from "@/@types/internal.ts"

describe("sessionAction", () => {
    const { encodeJWT } = jose

    test("sessionToken cookie not found", async () => {
        const request = await GET(new Request("https://example.com/auth/session"))
        expect(request.status).toBe(401)
        expect(await request.json()).toEqual({
            success: false,
            session: null,
            error: {
                code: "SESSION_MISSING",
                message: "The session is missing. Please sign in again.",
            },
        })
    })

    test("invalid sessionToken cookie", async () => {
        const request = await GET(
            new Request("https://example.com/auth/session", {
                headers: {
                    Cookie: "__Secure-aura-auth.session_token=invalidtoken",
                },
            })
        )
        expect(request.status).toBe(401)
        expect(await request.json()).toEqual({
            success: false,
            session: null,
            error: {
                code: "SESSION_INVALID",
                message: "The session is not valid. Its signature or decryption parameters failed.",
            },
        })
    })

    test("valid sessionToken cookie with correct version", async () => {
        const request = await GET(
            new Request("https://example.com/auth/session", {
                headers: {
                    Cookie: `__Secure-aura-auth.session_token=${SESSION_TOKEN}`,
                },
            })
        )
        expect(request.status).toBe(200)
        expect(await request.json()).toEqual({
            success: true,
            session: { user: sessionPayload, expires: expect.any(String) },
        })
    })

    test("valid sessionToken cookie in insecure connection", async () => {
        const request = await GET(
            new Request("https://example.com/auth/session", {
                headers: {
                    Cookie: `__Secure-aura-auth.session_token=${SESSION_TOKEN}`,
                },
            })
        )
        expect(request.status).toBe(200)
        expect(await request.json()).toMatchObject({
            success: true,
            session: { user: sessionPayload, expires: expect.any(String) },
        })
    })

    test("expired sessionToken cookie", async () => {
        const sessionToken = await encodeJWT({
            exp: Math.floor(Date.now() / 1000) - 3600,
            ...sessionPayload,
        }) // expired 1 hour ago

        const request = await GET(
            new Request("https://example.com/auth/session", {
                headers: {
                    Cookie: `__Secure-aura-auth.session_token=${sessionToken}`,
                },
            })
        )
        expect(request.status).toBe(401)
        expect(await request.json()).toEqual({
            success: false,
            session: null,
            error: {
                code: "SESSION_EXPIRED",
                message: "Your session has expired. Please sign in again.",
            },
        })
        expect(getSetCookie(request.headers, "__Secure-aura-auth.session_token")).toBe("")
    })

    test("verify cache control headers are set", async () => {
        const request = await GET(
            new Request("https://example.com/auth/session", {
                headers: {
                    Cookie: `__Secure-aura-auth.session_token=${SESSION_TOKEN}`,
                },
            })
        )
        const headers = request.headers
        expect(headers.get("Cache-Control")).toBe("no-store, no-cache, must-revalidate, proxy-revalidate, max-age=0")
        expect(headers.get("Pragma")).toBe("no-cache")
        expect(headers.get("Expires")).toBe("0")
        expect(headers.get("Vary")).toBe("Cookie")
    })

    test("invalid access from http", async () => {
        const request = await GET(
            new Request("https://example.com/auth/session", {
                headers: {
                    Cookie: `aura-auth.session_token=${SESSION_TOKEN}`,
                },
            })
        )
        expect(request.status).toBe(401)
        expect(await request.json()).toEqual({
            success: false,
            session: null,
            error: {
                code: "SESSION_MISSING",
                message: "The session is missing. Please sign in again.",
            },
        })
    })

    test("invalid access from https", async () => {
        const request = await GET(
            new Request("https://example.com/auth/session", {
                headers: {
                    Cookie: `aura-auth.session_token=${SESSION_TOKEN}`,
                },
            })
        )
        expect(request.status).toBe(401)
        expect(await request.json()).toEqual({
            success: false,
            session: null,
            error: {
                code: "SESSION_MISSING",
                message: "The session is missing. Please sign in again.",
            },
        })
    })

    test("update default profile function", async () => {
        const mockFetch = vi.fn()
        vi.stubGlobal("fetch", mockFetch)

        const cookies = createCookieStore(true, (() => {}) as unknown as InternalLogger)

        const accessTokenMock = {
            access_token: "access_123",
            token_type: "Bearer",
        }

        /**
         * Mock user info response. For this case it simulates the profile function
         */
        const userInfoMock = {
            id: "user_123",
            email: "john.doe@example.com",
            name: "John Doe",
            image: "https://example.com/john-doe.jpg",
            username: "johndoe",
            nickname: "johnny",
            email_verified: true,
        }

        mockFetch.mockResolvedValueOnce({
            ok: true,
            headers: new Headers({
                "Content-Type": "application/json",
            }),
            json: async () => accessTokenMock,
        })

        mockFetch.mockResolvedValueOnce({
            ok: true,
            headers: new Headers({
                "Content-Type": "application/json",
            }),
            json: async () => userInfoMock,
        })

        const state = setCookie("__Secure-aura-auth.state", "abc", cookies.state.attributes)
        const redirectURI = setCookie(
            "__Secure-aura-auth.redirect_uri",
            "https://example.com/auth/callback/oauth-profile",
            cookies.redirectURI.attributes
        )
        const redirectTo = setCookie("__Secure-aura-auth.redirect_to", "/auth", cookies.redirectTo.attributes)
        const { codeVerifier } = await createPKCE()
        const codeVerifierCookie = setCookie("__Secure-aura-auth.code_verifier", codeVerifier, cookies.codeVerifier.attributes)
        const response = await GET(
            new Request("https://example.com/auth/callback/oauth-profile?code=auth_code_123&state=abc", {
                headers: {
                    Cookie: [state, redirectURI, redirectTo, codeVerifierCookie].join("; "),
                },
            })
        )

        expect(mockFetch).toHaveBeenCalledWith("https://example.com/oauth/access_token", {
            method: "POST",
            headers: {
                Accept: "application/json",
                "Content-Type": "application/x-www-form-urlencoded",
            },
            body: new URLSearchParams({
                client_id: "oauth_client_id",
                client_secret: "oauth_client_secret",
                code: "auth_code_123",
                redirect_uri: "https://example.com/auth/callback/oauth-profile",
                grant_type: "authorization_code",
                code_verifier: codeVerifier,
            }).toString(),
            signal: expect.any(AbortSignal),
        })

        expect(mockFetch).toHaveBeenCalledWith("https://example.com/oauth/userinfo", {
            method: "GET",
            headers: {
                "User-Agent": `Aura Auth/${VERSION}`,
                Accept: "application/json",
                Authorization: "Bearer access_123",
            },
            signal: expect.any(AbortSignal),
        })
        expect(mockFetch).toHaveBeenCalledTimes(2)
        expect(response.status).toBe(302)
        expect(response.headers.get("Location")).toBe("/auth")
        const sessionToken = getSetCookie(response, "__Secure-aura-auth.session_token")
        expect(sessionToken).toBeDefined()

        const requestSession = await GET(
            new Request("https://example.com/auth/session", {
                headers: {
                    Cookie: `__Secure-aura-auth.session_token=${SESSION_TOKEN}`,
                },
            })
        )
        const session = await requestSession.json()
        expect(session).toEqual({
            success: true,
            session: {
                user: { ...sessionPayload },
                expires: expect.any(String),
            },
        })
    })
})
