import { beforeEach, describe, expect, test, vi } from "vitest"
import { http } from "msw/http"
import { createAuthClient } from "@/client/client.ts"
import { server } from "@test/mocks/server.ts"
import type { AuthClient } from "@/@types/client.ts"
import type { createClient as createRouterClient } from "@aura-stack/router"
import { SESSION_TOKEN } from "@test/setup/auth.ts"
import { sessionPayload } from "@test/setup/presets.ts"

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

describe("getSession Client", () => {
    test("returns the active session", async () => {
        const client = createAuthClient({
            headers: { Cookie: `__Secure-aura-auth.session_token=${SESSION_TOKEN}` },
        })

        const session = await client.getSession()
        expect(session).toEqual({
            user: sessionPayload,
            expires: expect.any(String),
        })

        expect(getSpy).toHaveBeenCalledWith("/session")
    })

    test("returns null when there is no active session", async () => {
        const client = createAuthClient()

        const session = await client.getSession()
        expect(session).toBeNull()

        expect(getSpy).toHaveBeenCalledWith("/session")
    })

    test("returns null when the server responds with 401", async () => {
        const client = createAuthClient({
            headers: { Cookie: "__Secure-aura-auth.session_token=invalid-token" },
        })

        const session = await client.getSession()
        expect(session).toBeNull()

        expect(getSpy).toHaveBeenCalledWith("/session")
    })

    test("returns null when the server responds with status 500", async () => {
        server.use(
            http.get("https://client.app.com/auth/session", () =>
                Response.json({ success: false, session: null }, { status: 500 })
            )
        )

        const client = createAuthClient()

        const session = await client.getSession()
        expect(session).toBeNull()

        expect(getSpy).toHaveBeenCalledWith("/session")
    })
})
