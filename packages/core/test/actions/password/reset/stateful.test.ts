import { describe, test, expect, vi } from "vitest"
import { createHash, createSecretValue } from "@/exports/crypto.ts"
import { authInstance } from "@test/setup/auth.ts"
import { resetPasswordAccountEntity, resetPasswordTokenEntity } from "@test/setup/entities.ts"

describe("resetPasswordAction", async () => {
    test("success resetPassword flow", async () => {
        const getTokenByHashMock = vi.fn().mockReturnValue(resetPasswordTokenEntity)
        const getAccountsByUserIdMock = vi.fn().mockReturnValue([resetPasswordAccountEntity])
        const updatePasswordHashMock = vi.fn()
        const revokeTokenMock = vi.fn()
        const revokeAllSessionsMock = vi.fn()

        const token = createSecretValue()
        const tokenHash = await createHash(token)
        vi.spyOn(await import("@/exports/crypto.ts"), "createSecretValue").mockReturnValue(token)

        const {
            handlers: { POST },
        } = authInstance({
            getTokenByHash: getTokenByHashMock,
            getAccountsByUserId: getAccountsByUserIdMock,
            updatePasswordHash: updatePasswordHashMock,
            revokeToken: revokeTokenMock,
            revokeAllSessions: revokeAllSessionsMock,
        })

        const response = await POST(
            new Request("https://example.com/auth/password/reset", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    token,
                    newPassword: "new-password",
                }),
            })
        )

        expect(response.status).toBe(200)
        expect(await response.json()).toEqual({
            success: true,
            redirect: false,
            redirectURL: null,
        })

        expect(getTokenByHashMock).toHaveBeenCalledWith(tokenHash)
        expect(getAccountsByUserIdMock).toHaveBeenCalledWith("user-123")
        expect(updatePasswordHashMock).toHaveBeenCalledWith("account-123", expect.any(String))
        expect(revokeTokenMock).toHaveBeenCalledWith("token-123")
        expect(revokeAllSessionsMock).toHaveBeenCalledWith("user-123", "password_changed")
    })

    test("resetPassword with no-existing token", async () => {
        const getTokenByHashMock = vi.fn().mockReturnValue(null)
        const getAccountsByUserIdMock = vi.fn().mockReturnValue([])
        const updatePasswordHashMock = vi.fn()
        const revokeTokenMock = vi.fn()
        const revokeAllSessionsMock = vi.fn()

        const token = createSecretValue()
        const tokenHash = await createHash(token)
        vi.spyOn(await import("@/exports/crypto.ts"), "createSecretValue").mockReturnValue(token)

        const {
            handlers: { POST },
        } = authInstance({
            getTokenByHash: getTokenByHashMock,
            getAccountsByUserId: getAccountsByUserIdMock,
            updatePasswordHash: updatePasswordHashMock,
            revokeToken: revokeTokenMock,
            revokeAllSessions: revokeAllSessionsMock,
        })

        const response = await POST(
            new Request("https://example.com/auth/password/reset", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    token,
                    newPassword: "new-password",
                }),
            })
        )

        expect(response.status).toBe(422)
        expect(await response.json()).toEqual({
            success: false,
            redirect: false,
            redirectURL: null,
            error: {
                code: "INVALID_RESET_PASSWORD_TOKEN",
                message: "Invalid or expired password reset token.",
            },
        })

        expect(getTokenByHashMock).toHaveBeenCalledWith(tokenHash)
        expect(getAccountsByUserIdMock).not.toHaveBeenCalled()
        expect(updatePasswordHashMock).not.toHaveBeenCalled()
        expect(revokeTokenMock).not.toHaveBeenCalled()
        expect(revokeAllSessionsMock).not.toHaveBeenCalled()
    })

    test("resetPassword with no-credentials account", async () => {
        const getTokenByHashMock = vi.fn().mockReturnValue(resetPasswordTokenEntity)
        const getAccountsByUserIdMock = vi.fn().mockReturnValue([])
        const updatePasswordHashMock = vi.fn()
        const revokeTokenMock = vi.fn()
        const revokeAllSessionsMock = vi.fn()

        const token = createSecretValue()
        const tokenHash = await createHash(token)
        vi.spyOn(await import("@/exports/crypto.ts"), "createSecretValue").mockReturnValue(token)

        const {
            handlers: { POST },
        } = authInstance({
            getTokenByHash: getTokenByHashMock,
            getAccountsByUserId: getAccountsByUserIdMock,
            updatePasswordHash: updatePasswordHashMock,
            revokeToken: revokeTokenMock,
            revokeAllSessions: revokeAllSessionsMock,
        })

        const response = await POST(
            new Request("https://example.com/auth/password/reset", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    token,
                    newPassword: "new-password",
                }),
            })
        )

        expect(response.status).toBe(404)
        expect(await response.json()).toEqual({
            success: false,
            redirect: false,
            redirectURL: null,
            error: {
                code: "NO_CREDENTIALS_ACCOUNT_FOUND",
                message: "No credential account found for the user. Please contact support.",
            },
        })

        expect(getTokenByHashMock).toHaveBeenCalledWith(tokenHash)
        expect(getAccountsByUserIdMock).toHaveBeenCalledWith("user-123")
        expect(updatePasswordHashMock).not.toHaveBeenCalled()
        expect(revokeTokenMock).not.toHaveBeenCalled()
        expect(revokeAllSessionsMock).not.toHaveBeenCalled()
    })

    test("resetPassword with expired token", async () => {
        const expiredTokenEntity = {
            ...resetPasswordTokenEntity,
            expiresAt: new Date(Date.now() - 1000),
        }

        const getTokenByHashMock = vi.fn().mockReturnValue(expiredTokenEntity)
        const getAccountsByUserIdMock = vi.fn().mockReturnValue([resetPasswordAccountEntity])
        const updatePasswordHashMock = vi.fn()
        const revokeTokenMock = vi.fn()
        const revokeAllSessionsMock = vi.fn()

        const token = createSecretValue()
        const tokenHash = await createHash(token)
        vi.spyOn(await import("@/exports/crypto.ts"), "createSecretValue").mockReturnValue(token)

        const {
            handlers: { POST },
        } = authInstance({
            getTokenByHash: getTokenByHashMock,
            getAccountsByUserId: getAccountsByUserIdMock,
            updatePasswordHash: updatePasswordHashMock,
            revokeToken: revokeTokenMock,
            revokeAllSessions: revokeAllSessionsMock,
        })

        const response = await POST(
            new Request("https://example.com/auth/password/reset", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    token,
                    newPassword: "new-password",
                }),
            })
        )

        expect(response.status).toBe(422)
        expect(await response.json()).toEqual({
            success: false,
            redirect: false,
            redirectURL: null,
            error: {
                code: "INVALID_RESET_PASSWORD_TOKEN",
                message: "Invalid or expired password reset token.",
            },
        })

        expect(getTokenByHashMock).toHaveBeenCalledWith(tokenHash)
        expect(getAccountsByUserIdMock).not.toHaveBeenCalled()
        expect(updatePasswordHashMock).not.toHaveBeenCalled()
        expect(revokeTokenMock).not.toHaveBeenCalled()
        expect(revokeAllSessionsMock).not.toHaveBeenCalled()
    })

    test("resetPassword with revoked token", async () => {
        const revokedTokenEntity = {
            ...resetPasswordTokenEntity,
            revokedAt: new Date(),
        }

        const getTokenByHashMock = vi.fn().mockReturnValue(revokedTokenEntity)
        const getAccountsByUserIdMock = vi.fn().mockReturnValue([resetPasswordAccountEntity])
        const updatePasswordHashMock = vi.fn()
        const revokeTokenMock = vi.fn()
        const revokeAllSessionsMock = vi.fn()

        const token = createSecretValue()
        const tokenHash = await createHash(token)
        vi.spyOn(await import("@/exports/crypto.ts"), "createSecretValue").mockReturnValue(token)

        const {
            handlers: { POST },
        } = authInstance({
            getTokenByHash: getTokenByHashMock,
            getAccountsByUserId: getAccountsByUserIdMock,
            updatePasswordHash: updatePasswordHashMock,
            revokeToken: revokeTokenMock,
            revokeAllSessions: revokeAllSessionsMock,
        })

        const response = await POST(
            new Request("https://example.com/auth/password/reset", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    token,
                    newPassword: "new-password",
                }),
            })
        )

        expect(response.status).toBe(422)
        expect(await response.json()).toEqual({
            success: false,
            redirect: false,
            redirectURL: null,
            error: {
                code: "INVALID_RESET_PASSWORD_TOKEN",
                message: "Invalid or expired password reset token.",
            },
        })
        expect(getTokenByHashMock).toHaveBeenCalledWith(tokenHash)
        expect(getAccountsByUserIdMock).not.toHaveBeenCalled()
        expect(updatePasswordHashMock).not.toHaveBeenCalled()
        expect(revokeTokenMock).not.toHaveBeenCalled()
        expect(revokeAllSessionsMock).not.toHaveBeenCalled()
    })
})
