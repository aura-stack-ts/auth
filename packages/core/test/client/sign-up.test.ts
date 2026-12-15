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

describe("signUp Client", () => {
    test("signUp", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        const client = createAuthClient({ headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` } })

        const response = await client.signUp({
            payload: { username: "John", lastName: "Doe", password: "1234567890" },
        })
        expect(response).toEqual({ success: true, redirect: false, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/csrfToken")
        expect(postSpy).toHaveBeenCalledWith("/signUp", {
            body: { username: "John", lastName: "Doe", password: "1234567890" },
            searchParams: {
                redirect: false,
            },
            headers: {
                "X-CSRF-Token": CSRF_TOKEN,
            },
        })
        expect(assign).not.toHaveBeenCalled()
    })

    test("signUp with redirect option", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        const client = createAuthClient({ headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` } })

        const response = await client.signUp({
            payload: { username: "John", lastName: "Doe", password: "1234567890" },
            redirectTo: "/welcome",
        })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/csrfToken")
        expect(postSpy).toHaveBeenCalledWith("/signUp", {
            body: { username: "John", lastName: "Doe", password: "1234567890" },
            searchParams: {
                redirectTo: "/welcome",
                redirect: false,
            },
            headers: {
                "X-CSRF-Token": CSRF_TOKEN,
            },
        })
        expect(assign).toHaveBeenCalledWith("/welcome")
    })

    test("signUp with redirect: false & redirectTo", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        const client = createAuthClient({ headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` } })

        const payload = { username: "John", lastName: "Doe", password: "1234567890" }
        const response = await client.signUp({ payload, redirect: false, redirectTo: "/welcome" })
        expect(response).toEqual({ success: true, redirect: false, redirectURL: "/welcome" })

        expect(postSpy).toHaveBeenCalledWith("/signUp", {
            body: payload,
            searchParams: { redirectTo: "/welcome", redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
        expect(assign).not.toHaveBeenCalled()
    })

    test("signUp with redirect: true & redirectTo", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        const client = createAuthClient({ headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` } })

        const payload = { username: "John", lastName: "Doe", password: "1234567890" }
        const response = await client.signUp({ payload, redirect: true, redirectTo: "/welcome" })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(postSpy).toHaveBeenCalledWith("/signUp", {
            body: payload,
            searchParams: { redirectTo: "/welcome", redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
        expect(assign).toHaveBeenCalledWith("/welcome")
    })

    test("signUp prefers the per-call fallbackRedirectTo over the global fallback", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
            fallbackRedirectTo: "/admin/settings",
        })

        const payload = { username: "John", lastName: "Doe", password: "1234567890" }
        const response = await client.signUp({
            payload,
            redirect: true,
            redirectTo: "https://untrusted.example/dashboard",
            fallbackRedirectTo: "/home",
        })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(postSpy).toHaveBeenCalledWith("/signUp", {
            body: payload,
            searchParams: { redirectTo: "/home", redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
        expect(assign).toHaveBeenCalledWith("/home")
    })

    test("signUp uses the global fallbackRedirectTo", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
            fallbackRedirectTo: "/home",
        })

        const payload = { username: "John", lastName: "Doe", password: "1234567890" }
        const response = await client.signUp({
            payload,
            redirect: true,
            redirectTo: "https://untrusted.example/dashboard",
        })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(postSpy).toHaveBeenCalledWith("/signUp", {
            body: payload,
            searchParams: { redirectTo: "/home", redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
        expect(assign).toHaveBeenCalledWith("/home")
    })

    test("returns the API failure payload when the server responds with status 500", async () => {
        server.use(
            http.post("https://client.app.com/auth/signUp", () =>
                Response.json({ success: false, redirect: false, redirectURL: null }, { status: 500 })
            )
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })
        const payload = { username: "John", lastName: "Doe", password: "1234567890" }
        const response = await client.signUp({ payload })
        expect(response).toEqual({ success: false, redirect: false, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/csrfToken")
        expect(postSpy).toHaveBeenCalledWith("/signUp", {
            body: payload,
            searchParams: { redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
    })
})
