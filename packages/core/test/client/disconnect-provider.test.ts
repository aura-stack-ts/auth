import { beforeEach, describe, expect, test, vi } from "vitest"
import { http } from "msw/http"
import { server } from "@test/mocks/server.ts"
import { CSRF_TOKEN } from "@test/setup/auth.ts"
// Don't change the order
import { clearClientSpies, deleteSpy, getSpy } from "@test/mocks/client-spy.ts"
import { createAuthClient } from "@/client/client.ts"

beforeEach(() => {
    clearClientSpies()
    vi.stubEnv("BASE_URL", "https://client.app.com")
})

describe("disconnectProvider Client", () => {
    test("disconnects the provider successfully", async () => {
        server.use(http.delete("https://client.app.com/auth/providers/github", () => Response.json({ success: true })))

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const response = await client.disconnectProvider("github")
        expect(response).toBe(true)

        expect(getSpy).toHaveBeenCalledWith("/csrfToken")
        expect(deleteSpy).toHaveBeenCalledWith("/providers/:oauth", {
            params: { oauth: "github" },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
    })

    test("returns false when the provider disconnection fails", async () => {
        server.use(http.delete("https://client.app.com/auth/providers/github", () => Response.json({ success: false })))

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const response = await client.disconnectProvider("github")
        expect(response).toBe(false)

        expect(getSpy).toHaveBeenCalledWith("/csrfToken")
        expect(deleteSpy).toHaveBeenCalledWith("/providers/:oauth", {
            params: { oauth: "github" },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
    })

    test("returns false when the server responds with status 500", async () => {
        server.use(
            http.delete("https://client.app.com/auth/providers/github", () => Response.json({ success: false }, { status: 500 }))
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })
        const response = await client.disconnectProvider("github")

        expect(response).toBe(false)
        expect(getSpy).toHaveBeenCalledWith("/csrfToken")
        expect(deleteSpy).toHaveBeenCalledWith("/providers/:oauth", {
            params: { oauth: "github" },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
    })
})
