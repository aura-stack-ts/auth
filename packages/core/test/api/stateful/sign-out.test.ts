import { describe, expect, test, vi } from "vitest"
import { createHash } from "@/exports/crypto.ts"
import { authInstance, CSRF_TOKEN } from "@test/setup/auth.ts"
import { sessionEntityWithUser } from "@test/setup/entities.ts"

describe("signOut API", async () => {
    const SESSION_TOKEN = "valid-session-token"

    test("invalid session", async () => {
        vi.stubEnv("BASE_URL", "https://example.com")

        const revokeSessionMock = vi.fn()
        const sessionTokenMock = vi.fn().mockResolvedValue(null)

        const { api } = authInstance({
            revokeSession: revokeSessionMock,
            getSessionByToken: sessionTokenMock,
        })

        const output = await api.signOut({
            headers: new Headers(),
        })
        expect(output).toEqual({
            success: false,
            redirect: false,
            redirectURL: null,
            error: {
                code: "SESSION_MISSING",
                message: "The session is missing. Please sign in again.",
            },
            headers: expect.any(Headers),
            toResponse: expect.any(Function),
        })
        expect(output.headers).toHaveValidSecurityHeaders()
        expect(output.headers).toHaveValidSetCookies([])

        expect(sessionTokenMock).not.toHaveBeenCalled()
        expect(revokeSessionMock).not.toHaveBeenCalled()
    })

    test("signOut with valid session token", async () => {
        vi.stubEnv("BASE_URL", "https://example.com")

        const revokeSessionMock = vi.fn()
        const sessionTokenMock = vi.fn().mockResolvedValue(sessionEntityWithUser)

        const { api } = authInstance({
            revokeSession: revokeSessionMock,
            getSessionByToken: sessionTokenMock,
        })

        const sessionTokenHash = await createHash(SESSION_TOKEN)

        const output = await api.signOut({
            headers: {
                Cookie: `__Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
                "Set-Cookie": "initial-provider-cookie=initial; Path=/",
            },
        })
        expect(output).toMatchObject({
            success: true,
            redirect: false,
            redirectURL: null,
            headers: expect.any(Headers),
            toResponse: expect.any(Function),
        })
        expect(output.headers).toHaveValidSecurityHeaders()
        expect(output.headers).toHaveValidSetCookies([
            expect.objectContaining({
                name: "__Host-aura-auth.csrf_token",
                value: "",
                expires: new Date(0),
            }),
            expect.objectContaining({
                name: "__Secure-aura-auth.session_token",
                value: "",
                expires: new Date(0),
            }),
        ])

        expect(sessionTokenMock).toHaveBeenCalledWith(sessionTokenHash)
        expect(revokeSessionMock).toHaveBeenCalledWith("session-123", "user_logout")
    })

    test("signOut with baseURL from createAuth config", async () => {
        const revokeSessionMock = vi.fn()
        const sessionTokenMock = vi.fn().mockResolvedValue(sessionEntityWithUser)

        const { api } = authInstance(
            {
                revokeSession: revokeSessionMock,
                getSessionByToken: sessionTokenMock,
            },
            { baseURL: "http://localhost:3000" }
        )

        const sessionTokenHash = await createHash(SESSION_TOKEN)

        const output = await api.signOut({
            headers: {
                Cookie: `aura-auth.session_token=${SESSION_TOKEN}; aura-auth.csrf_token=${CSRF_TOKEN}`,
            },
        })
        expect(output).toMatchObject({
            success: true,
            redirect: false,
            redirectURL: null,
            headers: expect.any(Headers),
            toResponse: expect.any(Function),
        })
        expect(output.headers).toHaveValidSecurityHeaders()
        expect(output.headers).toHaveValidSetCookies([
            expect.objectContaining({
                name: "aura-auth.csrf_token",
                value: "",
                expires: new Date(0),
            }),
            expect.objectContaining({
                name: "aura-auth.session_token",
                value: "",
                expires: new Date(0),
            }),
        ])

        expect(sessionTokenMock).toHaveBeenCalledWith(sessionTokenHash)
        expect(revokeSessionMock).toHaveBeenCalledWith("session-123", "user_logout")
    })
})
