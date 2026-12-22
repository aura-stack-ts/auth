import { describe, test, expect, vi } from "vitest"
import { createHash } from "@/exports/crypto.ts"
import { authInstance, CSRF_TOKEN } from "@test/setup/auth.ts"
import { accountEntityWithCredentials, credentialAccountEntity, sessionEntityWithUser, userEntity } from "@test/setup/entities.ts"

describe("changeEmailAction", async () => {
    test("success changeEmail flow", async () => {
        const getSessionByTokenMock = vi.fn().mockReturnValue(sessionEntityWithUser)
        const getAccountsByUserIdMock = vi.fn().mockReturnValue([accountEntityWithCredentials])
        const getCredentialAccountMock = vi.fn().mockReturnValue(credentialAccountEntity)
        const getUserByIdMock = vi.fn().mockReturnValue(userEntity)
        const getUserByEmailMock = vi.fn().mockReturnValue(null)
        const revokeAllVerificationTokensMock = vi.fn().mockReturnValue(1)
        const createTokenMock = vi.fn()
        const sendEmailChangeVerificationMock = vi.fn()

        const {
            handlers: { POST },
        } = authInstance(
            {
                getSessionByToken: getSessionByTokenMock,
                getAccountsByUserId: getAccountsByUserIdMock,
                getCredentialAccount: getCredentialAccountMock,
                getUserById: getUserByIdMock,
                getUserByEmail: getUserByEmailMock,
                revokeAllVerificationTokens: revokeAllVerificationTokensMock,
                createToken: createTokenMock,
            },
            {
                emailChange: {
                    sendEmailChangeVerification: sendEmailChangeVerificationMock,
                },
            }
        )

        const sessionToken = "valid-token"
        const sessionTokenHash = await createHash(sessionToken)

        const confirmToken = "valid-token"
        const confirmTokenHash = await createHash(confirmToken)

        const cancelToken = "valid-cancel-token"
        const cancelTokenHash = await createHash(cancelToken)

        vi.spyOn(await import("@/exports/crypto.ts"), "createSecretValue")
            .mockReturnValueOnce(confirmToken)
            .mockReturnValueOnce(cancelToken)

        const response = await POST(
            new Request("https://example.com/auth/email/change", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Secure-aura-auth.session_token=${sessionToken}; __Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
                },
                body: JSON.stringify({
                    currentPassword: "current-password",
                    newEmail: "new@example.com",
                }),
            })
        )

        expect(response.status).toBe(200)
        expect(await response.json()).toEqual({
            success: true,
            redirect: false,
            redirectURL: null,
        })

        expect(getSessionByTokenMock).toHaveBeenCalledWith(sessionTokenHash)
        expect(getAccountsByUserIdMock).toHaveBeenCalledWith("user-123")
        expect(getCredentialAccountMock).toHaveBeenCalledWith("account-321")
        expect(getUserByEmailMock).toHaveBeenCalledWith("new@example.com")
        expect(getUserByIdMock).toHaveBeenCalledWith("user-123")
        expect(revokeAllVerificationTokensMock).toHaveBeenNthCalledWith(1, "user-123", "email_change")
        expect(revokeAllVerificationTokensMock).toHaveBeenNthCalledWith(2, "user-123", "email_change_cancel")
        expect(createTokenMock).toHaveBeenCalledTimes(2)
        expect(createTokenMock).toHaveBeenNthCalledWith(1, {
            userId: "user-123",
            identifier: "john@example.com",
            newIdentifier: "new@example.com",
            type: "email_change",
            expiresAt: expect.any(Date),
            tokenHash: confirmTokenHash,
        })
        expect(createTokenMock).toHaveBeenNthCalledWith(2, {
            userId: "user-123",
            identifier: "john@example.com",
            newIdentifier: "new@example.com",
            type: "email_change_cancel",
            expiresAt: expect.any(Date),
            tokenHash: cancelTokenHash,
        })

        expect(sendEmailChangeVerificationMock).toHaveBeenCalledWith({
            email: "john@example.com",
            newEmail: "new@example.com",
            confirmToken: confirmToken,
            confirmURL: `https://example.com/auth/email/change/verify?token=${confirmToken}`,
            cancelToken: cancelToken,
            cancelURL: `https://example.com/auth/email/change/cancel?token=${cancelToken}`,
        })
    })

    test("changeEmail with no credentials account", async () => {
        const getSessionByTokenMock = vi.fn().mockReturnValue(sessionEntityWithUser)
        const getAccountsByUserIdMock = vi.fn().mockReturnValue([])
        const getCredentialAccountMock = vi.fn()
        const getUserByIdMock = vi.fn()
        const getUserByEmailMock = vi.fn()
        const revokeAllVerificationTokensMock = vi.fn()
        const createTokenMock = vi.fn()
        const sendEmailChangeVerificationMock = vi.fn()

        const {
            handlers: { POST },
        } = authInstance(
            {
                getSessionByToken: getSessionByTokenMock,
                getAccountsByUserId: getAccountsByUserIdMock,
                getCredentialAccount: getCredentialAccountMock,
                getUserById: getUserByIdMock,
                getUserByEmail: getUserByEmailMock,
                revokeAllVerificationTokens: revokeAllVerificationTokensMock,
                createToken: createTokenMock,
            },
            {
                emailChange: {
                    sendEmailChangeVerification: sendEmailChangeVerificationMock,
                },
            }
        )

        const sessionToken = "valid-session-token"
        const sessionTokenHash = await createHash(sessionToken)

        const response = await POST(
            new Request("https://example.com/auth/email/change", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Secure-aura-auth.session_token=${sessionToken}; __Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
                },
                body: JSON.stringify({
                    currentPassword: "current-password",
                    newEmail: "new@example.com",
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

        expect(getSessionByTokenMock).toHaveBeenCalledWith(sessionTokenHash)
        expect(getAccountsByUserIdMock).toHaveBeenCalledWith("user-123")
        expect(getCredentialAccountMock).not.toHaveBeenCalled()
        expect(getUserByEmailMock).not.toHaveBeenCalled()
        expect(getUserByIdMock).not.toHaveBeenCalled()
        expect(revokeAllVerificationTokensMock).not.toHaveBeenCalled()
        expect(createTokenMock).not.toHaveBeenCalled()
        expect(sendEmailChangeVerificationMock).not.toHaveBeenCalled()
    })

    test("changeEmail with invalid current password", async () => {
        const getSessionByTokenMock = vi.fn().mockReturnValue(sessionEntityWithUser)
        const getAccountsByUserIdMock = vi.fn().mockReturnValue([accountEntityWithCredentials])
        const getCredentialAccountMock = vi.fn().mockReturnValue(credentialAccountEntity)
        const getUserByIdMock = vi.fn()
        const getUserByEmailMock = vi.fn()
        const revokeAllVerificationTokensMock = vi.fn()
        const createTokenMock = vi.fn()
        const sendEmailChangeVerificationMock = vi.fn()

        const {
            handlers: { POST },
        } = authInstance(
            {
                getSessionByToken: getSessionByTokenMock,
                getAccountsByUserId: getAccountsByUserIdMock,
                getCredentialAccount: getCredentialAccountMock,
                getUserById: getUserByIdMock,
                getUserByEmail: getUserByEmailMock,
                revokeAllVerificationTokens: revokeAllVerificationTokensMock,
                createToken: createTokenMock,
            },
            {
                emailChange: {
                    sendEmailChangeVerification: sendEmailChangeVerificationMock,
                },
            }
        )

        const sessionToken = "valid-session-token"
        const sessionTokenHash = await createHash(sessionToken)

        const response = await POST(
            new Request("https://example.com/auth/email/change", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Secure-aura-auth.session_token=${sessionToken}; __Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
                },
                body: JSON.stringify({
                    currentPassword: "wrong-password",
                    newEmail: "new@example.com",
                }),
            })
        )

        expect(response.status).toBe(401)
        expect(await response.json()).toEqual({
            success: false,
            redirect: false,
            redirectURL: null,
            error: {
                code: "INVALID_CURRENT_PASSWORD",
                message: "The current password is incorrect. Please try again.",
            },
        })

        expect(getSessionByTokenMock).toHaveBeenCalledWith(sessionTokenHash)
        expect(getAccountsByUserIdMock).toHaveBeenCalledWith("user-123")
        expect(getCredentialAccountMock).toHaveBeenCalledWith("account-321")
        expect(getUserByEmailMock).not.toHaveBeenCalled()
        expect(getUserByIdMock).not.toHaveBeenCalled()
        expect(revokeAllVerificationTokensMock).not.toHaveBeenCalled()
        expect(createTokenMock).not.toHaveBeenCalled()
        expect(sendEmailChangeVerificationMock).not.toHaveBeenCalled()
    })

    test("changeEmail with email already registered", async () => {
        const getSessionByTokenMock = vi.fn().mockReturnValue(sessionEntityWithUser)
        const getAccountsByUserIdMock = vi.fn().mockReturnValue([accountEntityWithCredentials])
        const getCredentialAccountMock = vi.fn().mockReturnValue(credentialAccountEntity)
        const getUserByIdMock = vi.fn().mockReturnValue(userEntity)
        const getUserByEmailMock = vi.fn().mockReturnValue(userEntity)
        const revokeAllVerificationTokensMock = vi.fn()
        const createTokenMock = vi.fn()
        const sendEmailChangeVerificationMock = vi.fn()

        const {
            handlers: { POST },
        } = authInstance(
            {
                getSessionByToken: getSessionByTokenMock,
                getAccountsByUserId: getAccountsByUserIdMock,
                getCredentialAccount: getCredentialAccountMock,
                getUserById: getUserByIdMock,
                getUserByEmail: getUserByEmailMock,
                revokeAllVerificationTokens: revokeAllVerificationTokensMock,
                createToken: createTokenMock,
            },
            {
                emailChange: {
                    sendEmailChangeVerification: sendEmailChangeVerificationMock,
                },
            }
        )

        const sessionToken = "valid-session-token"
        const sessionTokenHash = await createHash(sessionToken)

        const response = await POST(
            new Request("https://example.com/auth/email/change", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Secure-aura-auth.session_token=${sessionToken}; __Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
                },
                body: JSON.stringify({
                    currentPassword: "current-password",
                    newEmail: "new@example.com",
                }),
            })
        )

        expect(response.status).toBe(409)
        expect(await response.json()).toEqual({
            success: false,
            redirect: false,
            redirectURL: null,
            error: {
                code: "EMAIL_ALREADY_REGISTERED",
                message: "This email address is already registered. Please sign in or use a different email.",
            },
        })

        expect(getSessionByTokenMock).toHaveBeenCalledWith(sessionTokenHash)
        expect(getAccountsByUserIdMock).toHaveBeenCalledWith("user-123")
        expect(getCredentialAccountMock).toHaveBeenCalledWith("account-321")
        expect(getUserByEmailMock).toHaveBeenCalledWith("new@example.com")
        expect(getUserByIdMock).not.toHaveBeenCalled()
        expect(revokeAllVerificationTokensMock).not.toHaveBeenCalled()
        expect(createTokenMock).not.toHaveBeenCalled()
        expect(sendEmailChangeVerificationMock).not.toHaveBeenCalled()
    })
})
