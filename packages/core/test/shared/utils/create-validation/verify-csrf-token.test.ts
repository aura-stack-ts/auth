import { describe, test, expect } from "vitest"
import { CSRF_TOKEN } from "@test/setup/auth.ts"
import { createContext } from "@/config/context.ts"
import { AuraAuthError } from "@/shared/errors/aura-error.ts"
import { createValidation } from "@/shared/utils/create-validation.ts"
import type { RouterGlobalContext } from "@/@types/internal.ts"
import type { APIOptionsWithRequest, APIOptionsWithSkipCSRFCheck } from "@/@types/api.ts"

describe("verifyCSRFToken", () => {
    const validator = async (
        values: { ctx: RouterGlobalContext<any, any> } & APIOptionsWithSkipCSRFCheck & APIOptionsWithRequest,
        generateToken: boolean = false
    ) => {
        const { ctx, ...options } = values
        return await createValidation(ctx, options).buildRequest("/validator").verifyCSRFToken(generateToken).execute()
    }

    describe("Without generation token", () => {
        test("rejects requests without a CSRF cookie when CSRF checks are required", async () => {
            const ctx = createContext()
            const request = new Request("https://app.com")
            await expect(validator({ ctx, request, skipCSRFCheck: false })).rejects.toThrow(
                new AuraAuthError({ code: "CSRF_TOKEN_MISSING" })
            )
        })

        test("rejects requests without a CSRF cookie even when the CSRF check is skipped", async () => {
            const ctx = createContext()
            const request = new Request("https://app.com")
            await expect(validator({ ctx, request, skipCSRFCheck: true })).rejects.toThrow(
                new AuraAuthError({ code: "CSRF_TOKEN_MISSING" })
            )
        })

        test("rejects a CSRF cookie without a matching double-submit token", async () => {
            const ctx = createContext()
            const request = new Request("https://app.com", { headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` } })
            await expect(validator({ ctx, request, skipCSRFCheck: false })).rejects.toThrow(
                new AuraAuthError({ code: "CSRF_DOUBLE_SUBMIT_FAILED" })
            )
        })

        test("accepts a valid CSRF cookie when the CSRF check is skipped", async () => {
            const ctx = createContext()
            const request = new Request("https://app.com", { headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` } })
            expect(await validator({ ctx, request, skipCSRFCheck: true })).toBeDefined()
        })

        test("rejects an invalid CSRF cookie", async () => {
            const ctx = createContext()
            const request = new Request("https://app.com", {
                headers: { Cookie: `__Host-aura-auth.csrf_token=invalid-token-value` },
            })
            await expect(validator({ ctx, request, skipCSRFCheck: false })).rejects.toThrow(
                new AuraAuthError({ code: "CSRF_TOKEN_INVALID" })
            )
        })

        test("rejects an invalid CSRF cookie when CSRF checks are enabled", async () => {
            const ctx = createContext()
            const request = new Request("https://app.com", {
                headers: { Cookie: `__Host-aura-auth.csrf_token=invalid-token-value` },
            })
            await expect(validator({ ctx, request, skipCSRFCheck: false })).rejects.toThrow(
                new AuraAuthError({ code: "CSRF_TOKEN_INVALID" })
            )
        })

        test("accepts matching CSRF header and cookie tokens", async () => {
            const ctx = createContext()
            const request = new Request("https://app.com", {
                headers: {
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
                },
            })
            expect(await validator({ ctx, request, skipCSRFCheck: false })).toBeDefined()
        })

        test("rejects a CSRF header that does not match the cookie token", async () => {
            const ctx = createContext()
            const request = new Request("https://app.com", {
                headers: {
                    "X-CSRF-Token": "invalid-token-value",
                    Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
                },
            })
            await expect(validator({ ctx, request, skipCSRFCheck: false })).rejects.toThrow(
                new AuraAuthError({ code: "CSRF_TOKEN_INVALID" })
            )
        })

        test("rejects a CSRF cookie that does not match the header token", async () => {
            const ctx = createContext()
            const request = new Request("https://app.com", {
                headers: {
                    "X-CSRF-Token": CSRF_TOKEN,
                    Cookie: `__Host-aura-auth.csrf_token=invalid-token-value`,
                },
            })
            await expect(validator({ ctx, request, skipCSRFCheck: false })).rejects.toThrow(
                new AuraAuthError({ code: "CSRF_TOKEN_INVALID" })
            )
        })

        test("accepts a valid double-submit token", async () => {
            const ctx = createContext()
            const request = new Request("https://app.com", {
                headers: {
                    Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
                },
            })
            expect(await validator({ ctx, request, skipCSRFCheck: false, doubleSubmitToken: CSRF_TOKEN })).toBeDefined()
        })

        test("rejects an invalid double-submit token", async () => {
            const ctx = createContext()
            const request = new Request("https://app.com", {
                headers: {
                    Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
                },
            })
            await expect(
                validator({ ctx, request, skipCSRFCheck: false, doubleSubmitToken: "invalid-value-token" })
            ).rejects.toThrow(new AuraAuthError({ code: "CSRF_TOKEN_INVALID" }))
        })

        test("rejects an invalid double-submit token even when the CSRF check is skipped", async () => {
            const ctx = createContext()
            const request = new Request("https://app.com", {
                headers: {
                    Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
                },
            })
            await expect(
                validator({ ctx, request, skipCSRFCheck: true, doubleSubmitToken: "invalid-value-token" })
            ).rejects.toThrow(new AuraAuthError({ code: "CSRF_TOKEN_INVALID" }))
        })

        test("accepts a valid double-submit token when the CSRF check is skipped", async () => {
            const ctx = createContext()
            const request = new Request("https://app.com", {
                headers: {
                    Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}`,
                },
            })
            expect(await validator({ ctx, request, skipCSRFCheck: true, doubleSubmitToken: CSRF_TOKEN })).toBeDefined()
        })
    })

    describe("Token generation", () => {
        test("generates a CSRF token when token generation is requested", async () => {
            const ctx = createContext()
            const request = new Request("https://app.com")
            expect(await validator({ ctx, request, skipCSRFCheck: true }, true)).toBeDefined()
        })
    })
})
