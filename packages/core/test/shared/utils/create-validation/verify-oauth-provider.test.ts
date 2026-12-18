import { describe, test, expect } from "vitest"
import { createContext } from "@/config/context.ts"
import { builtInOAuthProviders } from "@/oauth/index.ts"
import { AuraAuthError } from "@/shared/errors/aura-error.ts"
import { createValidation } from "@/shared/utils/create-validation.ts"

describe("verifyOAuthProvider", () => {
    test("resolves a configured built-in OAuth provider", async () => {
        const ctx = createContext({ oauth: ["github"] })
        expect(await createValidation({ ctx }).verifyOAuthProvider("github").execute()).toEqual({
            provider: {
                ...builtInOAuthProviders.github(),
                clientId: "github-client-id",
                clientSecret: "github-client-secret",
                profile: expect.any(Function),
            },
        })
    })

    test("rejects an OAuth provider that is not configured", async () => {
        const ctx = createContext({ oauth: [] })
        await expect(createValidation({ ctx }).verifyOAuthProvider("github").execute()).rejects.toThrow(
            new AuraAuthError({ code: "UNSUPPORTED_OAUTH_CONFIGURATION" })
        )
    })
})
