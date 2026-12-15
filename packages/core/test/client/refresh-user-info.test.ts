import { beforeEach, describe, expect, test, vi } from "vitest"
import { http } from "msw/http"
import { createAuthClient } from "@/client/client.ts"
import type { AuthClient } from "@/@types/client.ts"
import type { createClient as createRouterClient } from "@aura-stack/router"
import { server } from "@test/mocks/server.ts"
import { CSRF_TOKEN } from "@test/setup/auth.ts"
import { sessionPayload } from "@test/setup/presets.ts"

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

describe("refreshUserInfo Client", () => {
    test("refreshes user info successfully", async () => {
        server.use(
            http.post("https://client.app.com/auth/providers/github/user/refresh", () =>
                Response.json({ success: true, session: sessionPayload })
            )
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const response = await client.refreshUserInfo("github")
        expect(response).toEqual(sessionPayload)

        expect(getSpy).toHaveBeenCalledWith("/csrfToken")
        expect(postSpy).toHaveBeenCalledWith("/providers/:oauth/user/refresh", {
            params: { oauth: "github" },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
    })

    test("returns null when the response has no session", async () => {
        server.use(
            http.post("https://client.app.com/auth/providers/github/user/refresh", () =>
                Response.json({ success: false, session: null })
            )
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const response = await client.refreshUserInfo("github")
        expect(response).toBeNull()

        expect(getSpy).toHaveBeenCalledWith("/csrfToken")
        expect(postSpy).toHaveBeenCalledWith("/providers/:oauth/user/refresh", {
            params: { oauth: "github" },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
    })

    test("returns null when the server responds with status 500", async () => {
        server.use(
            http.post("https://client.app.com/auth/providers/github/user/refresh", () =>
                Response.json({ success: false, session: null }, { status: 500 })
            )
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const response = await client.refreshUserInfo("github")
        expect(response).toBeNull()

        expect(getSpy).toHaveBeenCalledWith("/csrfToken")
        expect(postSpy).toHaveBeenCalledWith("/providers/:oauth/user/refresh", {
            params: { oauth: "github" },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
    })
})
