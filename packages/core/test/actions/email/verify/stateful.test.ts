import { describe, test, expect, vi } from "vitest"
import { authInstance, CSRF_TOKEN } from "@test/setup/auth.ts"
import { createHash, createSecretValue } from "@/exports/crypto.ts"
import { emailChangeTokenEntity, sessionEntityWithUser } from "@test/setup/entities.ts"

describe("verifyEmailChangeAction", async () => {
    test("success verifyEmailChange flow", async () => {
        const getSessionByTokenMock = vi.fn().mockReturnValue(sessionEntityWithUser)
        const getTokenByHashMock = vi.fn().mockReturnValue(emailChangeTokenEntity)
        const updateUserMock = vi.fn()
        const revokeTokenMock = vi.fn()
        const revokeAllSessionsMock = vi.fn()

        const {
            handlers: { GET },
        } = authInstance({
            getTokenByHash: getTokenByHashMock,
            updateUser: updateUserMock,
            revokeToken: revokeTokenMock,
            revokeAllSessions: revokeAllSessionsMock,
            getSessionByToken: getSessionByTokenMock,
        })

        const token = createSecretValue()
        const tokenHash = await createHash(token)

        const response = await GET(
            new Request(`https://example.com/auth/email/change/verify?token=${token}`, {
                method: "GET",
                headers: {
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Secure-aura-auth.session_token=valid-token; __Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
                },
            })
        )

        expect(response.status).toBe(200)
        expect(await response.json()).toEqual({
            success: true,
            redirect: false,
            redirectURL: null,
        })

        expect(getSessionByTokenMock).toHaveBeenCalledWith(await createHash("valid-token"))
        expect(getTokenByHashMock).toHaveBeenCalledWith(tokenHash)
        expect(updateUserMock).toHaveBeenCalledWith("user-123", {
            email: "new@example.com",
            emailVerifiedAt: expect.any(Date),
        })
        expect(revokeTokenMock).toHaveBeenCalledWith("token-456")
        expect(revokeAllSessionsMock).toHaveBeenCalledWith("user-123", "email_changed", "session-123")
    })

    test("verifyEmailChange with invalid token", async () => {
        const getSessionByTokenMock = vi.fn().mockReturnValue(null)
        const getTokenByHashMock = vi.fn().mockReturnValue(null)
        const updateUserMock = vi.fn()
        const revokeTokenMock = vi.fn()
        const revokeAllSessionsMock = vi.fn()

        const {
            handlers: { GET },
        } = authInstance({
            getSessionByToken: getSessionByTokenMock,
            getTokenByHash: getTokenByHashMock,
            updateUser: updateUserMock,
            revokeToken: revokeTokenMock,
            revokeAllSessions: revokeAllSessionsMock,
        })

        const token = "invalid-token"

        const response = await GET(
            new Request(`https://example.com/auth/email/change/verify?token=${token}`, {
                method: "GET",
                headers: {
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Secure-aura-auth.session_token=valid-token; __Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
                },
            })
        )

        expect(response.status).toBe(401)
        expect(await response.json()).toEqual({
            success: false,
            redirect: false,
            redirectURL: null,
            error: {
                code: "INVALID_EMAIL_CHANGE_TOKEN",
                message: "Invalid or expired email change token.",
            },
        })

        expect(getSessionByTokenMock).not.toHaveBeenCalled()
        expect(getTokenByHashMock).not.toHaveBeenCalled()
        expect(updateUserMock).not.toHaveBeenCalled()
        expect(revokeTokenMock).not.toHaveBeenCalled()
        expect(revokeAllSessionsMock).not.toHaveBeenCalled()
    })

    test("verifyEmailChange with wrong token type", async () => {
        const wrongTypeToken = {
            ...emailChangeTokenEntity,
            type: "email_verification",
        }

        const getSessionByTokenMock = vi.fn().mockReturnValue(sessionEntityWithUser)
        const getTokenByHashMock = vi.fn().mockReturnValue(wrongTypeToken)
        const updateUserMock = vi.fn()
        const revokeTokenMock = vi.fn()
        const revokeAllSessionsMock = vi.fn()

        const {
            handlers: { GET },
        } = authInstance({
            getSessionByToken: getSessionByTokenMock,
            getTokenByHash: getTokenByHashMock,
            updateUser: updateUserMock,
            revokeToken: revokeTokenMock,
            revokeAllSessions: revokeAllSessionsMock,
        })

        const token = createSecretValue()
        const tokenHash = await createHash(token)

        const response = await GET(
            new Request(`https://example.com/auth/email/change/verify?token=${token}`, {
                method: "GET",
                headers: {
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Secure-aura-auth.session_token=valid-token; __Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
                },
            })
        )

        expect(response.status).toBe(401)
        expect(await response.json()).toEqual({
            success: false,
            redirect: false,
            redirectURL: null,
            error: {
                code: "INVALID_EMAIL_CHANGE_TOKEN",
                message: "Invalid or expired email change token.",
            },
        })

        expect(getSessionByTokenMock).toHaveBeenCalledWith(await createHash("valid-token"))
        expect(getTokenByHashMock).toHaveBeenCalledWith(tokenHash)
        expect(updateUserMock).not.toHaveBeenCalled()
        expect(revokeTokenMock).not.toHaveBeenCalled()
        expect(revokeAllSessionsMock).not.toHaveBeenCalled()
    })

    test("verifyEmailChange with expired token", async () => {
        const expiredToken = {
            ...emailChangeTokenEntity,
            expiresAt: new Date(Date.now() - 1000),
        }
        const getSessionByTokenMock = vi.fn().mockReturnValue(sessionEntityWithUser)
        const getTokenByHashMock = vi.fn().mockReturnValue(expiredToken)
        const updateUserMock = vi.fn()
        const revokeTokenMock = vi.fn()
        const revokeAllSessionsMock = vi.fn()

        const {
            handlers: { GET },
        } = authInstance({
            getSessionByToken: getSessionByTokenMock,
            getTokenByHash: getTokenByHashMock,
            updateUser: updateUserMock,
            revokeToken: revokeTokenMock,
            revokeAllSessions: revokeAllSessionsMock,
        })

        const token = createSecretValue()
        const tokenHash = await createHash(token)

        const response = await GET(
            new Request(`https://example.com/auth/email/change/verify?token=${token}`, {
                method: "GET",
                headers: {
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Secure-aura-auth.session_token=valid-token; __Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
                },
            })
        )

        expect(response.status).toBe(401)
        expect(await response.json()).toEqual({
            success: false,
            redirect: false,
            redirectURL: null,
            error: {
                code: "INVALID_EMAIL_CHANGE_TOKEN",
                message: "Invalid or expired email change token.",
            },
        })

        expect(getSessionByTokenMock).toHaveBeenCalledWith(await createHash("valid-token"))
        expect(getTokenByHashMock).toHaveBeenCalledWith(tokenHash)
        expect(updateUserMock).not.toHaveBeenCalled()
        expect(revokeTokenMock).not.toHaveBeenCalled()
        expect(revokeAllSessionsMock).not.toHaveBeenCalled()
    })

    test("verifyEmailChange with revoked token", async () => {
        const revokedToken = {
            ...emailChangeTokenEntity,
            revokedAt: new Date(),
        }
        const getSessionByTokenMock = vi.fn().mockReturnValue(sessionEntityWithUser)
        const getTokenByHashMock = vi.fn().mockReturnValue(revokedToken)
        const updateUserMock = vi.fn()
        const revokeTokenMock = vi.fn()
        const revokeAllSessionsMock = vi.fn()

        const {
            handlers: { GET },
        } = authInstance({
            getSessionByToken: getSessionByTokenMock,
            getTokenByHash: getTokenByHashMock,
            updateUser: updateUserMock,
            revokeToken: revokeTokenMock,
            revokeAllSessions: revokeAllSessionsMock,
        })

        const token = createSecretValue()
        const tokenHash = await createHash(token)

        const response = await GET(
            new Request(`https://example.com/auth/email/change/verify?token=${token}`, {
                method: "GET",
                headers: {
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Secure-aura-auth.session_token=valid-token; __Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
                },
            })
        )

        expect(response.status).toBe(401)
        expect(await response.json()).toEqual({
            success: false,
            redirect: false,
            redirectURL: null,
            error: {
                code: "INVALID_EMAIL_CHANGE_TOKEN",
                message: "Invalid or expired email change token.",
            },
        })

        expect(getSessionByTokenMock).toHaveBeenCalledWith(await createHash("valid-token"))
        expect(getTokenByHashMock).toHaveBeenCalledWith(tokenHash)
        expect(updateUserMock).not.toHaveBeenCalled()
        expect(revokeTokenMock).not.toHaveBeenCalled()
        expect(revokeAllSessionsMock).not.toHaveBeenCalled()
    })

    test("verifyEmailChange with null newIdentifier", async () => {
        const nullIdentifierToken = {
            ...emailChangeTokenEntity,
            newIdentifier: null,
        }
        const getSessionByTokenMock = vi.fn().mockReturnValue(sessionEntityWithUser)
        const getTokenByHashMock = vi.fn().mockReturnValue(nullIdentifierToken)
        const updateUserMock = vi.fn()
        const revokeTokenMock = vi.fn()
        const revokeAllSessionsMock = vi.fn()

        const {
            handlers: { GET },
        } = authInstance({
            getSessionByToken: getSessionByTokenMock,
            getTokenByHash: getTokenByHashMock,
            updateUser: updateUserMock,
            revokeToken: revokeTokenMock,
            revokeAllSessions: revokeAllSessionsMock,
        })

        const token = createSecretValue()
        const tokenHash = await createHash(token)

        const response = await GET(
            new Request(`https://example.com/auth/email/change/verify?token=${token}`, {
                method: "GET",
                headers: {
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Secure-aura-auth.session_token=valid-token; __Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
                },
            })
        )

        expect(response.status).toBe(401)
        expect(await response.json()).toEqual({
            success: false,
            redirect: false,
            redirectURL: null,
            error: {
                code: "INVALID_EMAIL_CHANGE_TOKEN",
                message: "Invalid or expired email change token.",
            },
        })

        expect(getSessionByTokenMock).toHaveBeenCalledWith(await createHash("valid-token"))
        expect(getTokenByHashMock).toHaveBeenCalledWith(tokenHash)
        expect(updateUserMock).not.toHaveBeenCalled()
        expect(revokeTokenMock).not.toHaveBeenCalled()
        expect(revokeAllSessionsMock).not.toHaveBeenCalled()
    })
})
