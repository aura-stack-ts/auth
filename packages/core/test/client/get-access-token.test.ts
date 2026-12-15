import { beforeEach, describe, expect, test, vi } from "vitest"
import { http } from "msw/http"
import { createAuthClient } from "@/client/client.ts"
import type { AuthClient } from "@/@types/client.ts"
import type { createClient as createRouterClient } from "@aura-stack/router"
import { server } from "@test/mocks/server.ts"
import { CSRF_TOKEN } from "@test/setup/auth.ts"

type RouterClient = ReturnType<typeof createRouterClient<AuthClient>>

const { getSpy } = vi.hoisted(() => ({
    getSpy: vi.fn<RouterClient["get"]>(),
}))

vi.mock("@aura-stack/router", async (importOriginal) => {
    const actual = await importOriginal<typeof import("@aura-stack/router")>()

    return {
        ...actual,
        createClient: (...args: Parameters<typeof actual.createClient>) => {
            const client = actual.createClient<AuthClient>(...args)
            const originalGet = client.get

            const getSpyMethod = async (...getArgs: Parameters<typeof originalGet>) => {
                getSpy(...getArgs)
                return originalGet(...getArgs)
            }

            return new Proxy(client, {
                get(target, property, receiver) {
                    if (property === "get") {
                        return getSpyMethod
                    }
                    return Reflect.get(target, property, receiver)
                },
            })
        },
    }
})

beforeEach(() => {
    getSpy.mockClear()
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
