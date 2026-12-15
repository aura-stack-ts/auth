import { beforeEach, describe, expect, test, vi } from "vitest"
import { http } from "msw/http"
import { createAuthClient } from "@/client/client.ts"
import type { AuthClient } from "@/@types/client.ts"
import type { createClient as createRouterClient } from "@aura-stack/router"
import { server } from "@test/mocks/server.ts"
import { CSRF_TOKEN } from "@test/setup/auth.ts"

type RouterClient = ReturnType<typeof createRouterClient<AuthClient>>

const { getSpy, deleteSpy } = vi.hoisted(() => ({
    getSpy: vi.fn<RouterClient["get"]>(),
    deleteSpy: vi.fn<RouterClient["delete"]>(),
}))

vi.mock("@aura-stack/router", async (importOriginal) => {
    const actual = await importOriginal<typeof import("@aura-stack/router")>()

    return {
        ...actual,
        createClient: (...args: Parameters<typeof actual.createClient>) => {
            const client = actual.createClient<AuthClient>(...args)
            const originalGet = client.get
            const originalDelete = client.delete

            const getSpyMethod = async (...getArgs: Parameters<typeof originalGet>) => {
                getSpy(...getArgs)
                return originalGet(...getArgs)
            }
            const deleteSpyMethod = async (...deleteArgs: Parameters<typeof originalDelete>) => {
                deleteSpy(...deleteArgs)
                return originalDelete(...deleteArgs)
            }

            return new Proxy(client, {
                get(target, property, receiver) {
                    if (property === "get") {
                        return getSpyMethod
                    }
                    if (property === "delete") {
                        return deleteSpyMethod
                    }
                    return Reflect.get(target, property, receiver)
                },
            })
        },
    }
})

beforeEach(() => {
    getSpy.mockClear()
    deleteSpy.mockClear()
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
            http.delete("https://client.app.com/auth/providers/github", () =>
                Response.json({ success: false }, { status: 500 })
            )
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
