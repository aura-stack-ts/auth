import { beforeEach, describe, expect, test, vi } from "vitest"
import { http } from "msw/http"
import { createAuthClient } from "@/client/client.ts"
import type { AuthClient } from "@/@types/client.ts"
import type { createClient as createRouterClient } from "@aura-stack/router"
import { server } from "@test/mocks/server.ts"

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
