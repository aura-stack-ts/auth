import { beforeEach, describe, expect, test, vi } from "vitest"
import { http } from "msw/http"
import { server } from "@test/mocks/server.ts"
import { CSRF_TOKEN } from "@test/setup/auth.ts"
// Don't change the order
import { clearClientSpies, getSpy } from "@test/mocks/client-spy.ts"
import { createAuthClient } from "@/client/client.ts"

beforeEach(() => {
    clearClientSpies()
    vi.stubEnv("BASE_URL", "https://client.app.com")
})

describe("getAccessToken Client", () => {
    test("returns the provider access token", async () => {
        server.use(
            http.get("https://client.app.com/auth/providers/github/tokens", () =>
                Response.json({
                    success: true,
                    tokens: { accessToken: "brand-new-refreshed-token" },
                })
            )
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const response = await client.getAccessToken("github")
        expect(response).toBe("brand-new-refreshed-token")

        expect(getSpy).toHaveBeenNthCalledWith(1, "/csrfToken")
        expect(getSpy).toHaveBeenNthCalledWith(2, "/providers/:oauth/tokens", {
            params: { oauth: "github" },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
    })

    test("returns null when the provider token request fails", async () => {
        server.use(
            http.get("https://client.app.com/auth/providers/github/tokens", () => Response.json({ success: false, tokens: null }))
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const response = await client.getAccessToken("github")
        expect(response).toBeNull()

        expect(getSpy).toHaveBeenNthCalledWith(1, "/csrfToken")
        expect(getSpy).toHaveBeenNthCalledWith(2, "/providers/:oauth/tokens", {
            params: { oauth: "github" },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
    })

    test("returns null when the server responds with status 500", async () => {
        server.use(
            http.get("https://client.app.com/auth/providers/github/tokens", () =>
                Response.json({ success: false, tokens: null }, { status: 500 })
            )
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const response = await client.getAccessToken("github")
        expect(response).toBeNull()

        expect(getSpy).toHaveBeenNthCalledWith(1, "/csrfToken")
        expect(getSpy).toHaveBeenNthCalledWith(2, "/providers/:oauth/tokens", {
            params: { oauth: "github" },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
    })
})
