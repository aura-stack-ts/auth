import { beforeEach, describe, expect, test, vi } from "vitest"
import { http } from "msw/http"
import { server } from "@test/mocks/server.ts"
// Don't change the order
import { clearClientSpies, getSpy } from "@test/mocks/client-spy.ts"
import { createAuthClient } from "@/client/client.ts"

beforeEach(() => {
    clearClientSpies()
    vi.stubEnv("BASE_URL", "https://client.app.com")
})

describe("isProviderConnected Client", () => {
    test("returns true when the provider is connected", async () => {
        server.use(
            http.get("https://client.app.com/auth/providers/github", () => Response.json({ success: true, connected: true }))
        )

        const client = createAuthClient()
        const response = await client.isProviderConnected("github")
        expect(response).toBe(true)

        expect(getSpy).toHaveBeenCalledWith("/providers/:oauth", {
            params: { oauth: "github" },
        })
    })

    test("returns false when the provider is not connected", async () => {
        server.use(
            http.get("https://client.app.com/auth/providers/github", () => Response.json({ success: false, connected: false }))
        )

        const client = createAuthClient()

        const response = await client.isProviderConnected("github")
        expect(response).toBe(false)

        expect(getSpy).toHaveBeenCalledWith("/providers/:oauth", {
            params: { oauth: "github" },
        })
    })

    test("returns false when the server responds with status 500", async () => {
        server.use(
            http.get("https://client.app.com/auth/providers/github", () =>
                Response.json({ success: false, connected: false }, { status: 500 })
            )
        )

        const client = createAuthClient()

        const response = await client.isProviderConnected("github")
        expect(response).toBe(false)

        expect(getSpy).toHaveBeenCalledWith("/providers/:oauth", {
            params: { oauth: "github" },
        })
    })
})
