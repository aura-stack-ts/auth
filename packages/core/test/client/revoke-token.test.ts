import { beforeEach, describe, expect, test, vi } from "vitest"
import { http } from "msw/http"
import { createAuthClient } from "@/client/client.ts"
import { server } from "@test/mocks/server.ts"
import type { AuthClient } from "@/@types/client.ts"
import type { createClient as createRouterClient } from "@aura-stack/router"
import { CSRF_TOKEN } from "@test/setup/auth.ts"

type RouterClient = ReturnType<typeof createRouterClient<AuthClient>>

const { postSpy, getSpy } = vi.hoisted(() => ({
    postSpy: vi.fn<RouterClient["post"]>(),
    getSpy: vi.fn<RouterClient["get"]>(),
}))

vi.mock("@aura-stack/router", async (importOriginal) => {
    const actual = await importOriginal<typeof import("@aura-stack/router")>()

    return {
        ...actual,
        createClient: (...args: Parameters<typeof actual.createClient>) => {
            const client = actual.createClient<AuthClient>(...args)
            const originalGet = client.get
            const originalPost = client.post

            const postSpyMethod = async (...postArgs: Parameters<typeof originalPost>) => {
                postSpy(...postArgs)
                return originalPost(...postArgs)
            }
            const getSpyMethod = async (...getArgs: Parameters<typeof originalGet>) => {
                getSpy(...getArgs)
                return originalGet(...getArgs)
            }

            return new Proxy(client, {
                get(target, property, receiver) {
                    if (property === "post") {
                        return postSpyMethod
                    }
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
    postSpy.mockClear()
    vi.stubEnv("BASE_URL", "https://client.app.com")
})

describe("revokeToken Client", () => {
    test("revokes a provider token successfully", async () => {
        server.use(
            http.post("https://client.app.com/auth/providers/github/tokens/revoke", () => Response.json({ success: true }))
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const response = await client.revokeToken("github")
        expect(response).toBe(true)

        expect(getSpy).toHaveBeenCalledWith("/csrfToken")
        expect(postSpy).toHaveBeenCalledOnce()
        expect(postSpy).toHaveBeenCalledWith("/providers/:oauth/tokens/revoke", {
            params: { oauth: "github" },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
    })

    test("returns false when the server does not confirm revocation", async () => {
        server.use(
            http.post("https://client.app.com/auth/providers/github/tokens/revoke", () => Response.json({ success: false }))
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const response = await client.revokeToken("github")
        expect(response).toBe(false)

        expect(getSpy).toHaveBeenCalledWith("/csrfToken")
        expect(postSpy).toHaveBeenCalledWith("/providers/:oauth/tokens/revoke", {
            params: { oauth: "github" },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
    })

    test("does not submit when the CSRF token is unavailable", async () => {
        server.use(http.get("https://client.app.com/auth/csrfToken", () => new Response(null, { status: 500 })))

        const client = createAuthClient()

        const response = await client.revokeToken("github")
        expect(response).toBe(false)

        expect(getSpy).toHaveBeenCalledWith("/csrfToken")
        expect(postSpy).not.toHaveBeenCalled()
    })

    test("returns false when the server responds with status 500", async () => {
        server.use(
            http.post("https://client.app.com/auth/providers/github/tokens/revoke", () =>
                Response.json({ success: false }, { status: 500 })
            )
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const response = await client.revokeToken("github")
        expect(response).toBe(false)

        expect(getSpy).toHaveBeenCalledWith("/csrfToken")
        expect(postSpy).toHaveBeenCalledWith("/providers/:oauth/tokens/revoke", {
            params: { oauth: "github" },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
    })
})
