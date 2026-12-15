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

describe("signInCredentials Client", () => {
    test("signs in with valid credentials", async () => {
        const client = createAuthClient({
            headers: { "X-CSRF-Token": CSRF_TOKEN, Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const payload = { username: "user", password: "pass" }
        const response = await client.signInCredentials({ payload })
        expect(response).toEqual({ success: true, redirect: false, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/csrfToken")
        expect(postSpy).toHaveBeenCalledWith("/signIn/credentials", {
            body: payload,
            searchParams: { redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN, "Content-Type": "application/json" },
        })
    })

    test("returns failure when the server rejects the credentials", async () => {
        server.use(
            http.post("https://client.app.com/auth/signIn/credentials", () =>
                Response.json({ success: false, redirect: false, redirectURL: null }, { status: 401 })
            )
        )

        const client = createAuthClient({
            headers: { "X-CSRF-Token": CSRF_TOKEN, Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const payload = { username: "user", password: "wrong_pass" }
        const response = await client.signInCredentials({ payload })
        expect(response).toEqual({ success: false, redirect: false, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/csrfToken")
        expect(postSpy).toHaveBeenCalledWith("/signIn/credentials", {
            body: payload,
            searchParams: { redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN, "Content-Type": "application/json" },
        })
    })

    test("redirects by default when redirectTo is provided", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        const client = createAuthClient({
            headers: { "X-CSRF-Token": CSRF_TOKEN, Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const payload = { username: "user", password: "pass" }
        const response = await client.signInCredentials({ payload, redirectTo: "/dashboard" })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/csrfToken")
        expect(postSpy).toHaveBeenCalledWith("/signIn/credentials", {
            body: payload,
            searchParams: { redirectTo: "/dashboard", redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN, "Content-Type": "application/json" },
        })
        expect(assign).toHaveBeenCalledWith("/dashboard")
    })

    test("returns redirectURL without navigating when redirect is false", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        const client = createAuthClient({
            headers: { "X-CSRF-Token": CSRF_TOKEN, Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const payload = { username: "user", password: "pass" }
        const response = await client.signInCredentials({ payload, redirect: false, redirectTo: "/dashboard" })
        expect(response).toEqual({ success: true, redirect: false, redirectURL: "/dashboard" })

        expect(postSpy).toHaveBeenCalledWith("/signIn/credentials", {
            body: payload,
            searchParams: { redirectTo: "/dashboard", redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN, "Content-Type": "application/json" },
        })
        expect(assign).not.toHaveBeenCalled()
    })

    test("redirects when redirect is true and redirectTo is provided", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        const client = createAuthClient({
            headers: { "X-CSRF-Token": CSRF_TOKEN, Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const payload = { username: "user", password: "pass" }
        const response = await client.signInCredentials({ payload, redirect: true, redirectTo: "/dashboard" })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(postSpy).toHaveBeenCalledWith("/signIn/credentials", {
            body: payload,
            searchParams: { redirectTo: "/dashboard", redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN, "Content-Type": "application/json" },
        })
        expect(assign).toHaveBeenCalledWith("/dashboard")
    })

    test("uses the per-call fallbackRedirectTo before the global fallback", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        const client = createAuthClient({
            headers: { "X-CSRF-Token": CSRF_TOKEN, Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
            fallbackRedirectTo: "/admin/settings",
        })

        const payload = { username: "user", password: "pass" }
        const response = await client.signInCredentials({
            payload,
            redirect: true,
            redirectTo: "https://untrusted.example/dashboard",
            fallbackRedirectTo: "/home",
        })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(postSpy).toHaveBeenCalledWith("/signIn/credentials", {
            body: payload,
            searchParams: { redirectTo: "/home", redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN, "Content-Type": "application/json" },
        })
        expect(assign).toHaveBeenCalledWith("/home")
    })

    test("uses the global fallbackRedirectTo when redirectTo is untrusted", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        const client = createAuthClient({
            headers: { "X-CSRF-Token": CSRF_TOKEN, Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
            fallbackRedirectTo: "/home",
        })

        const payload = { username: "user", password: "pass" }
        const response = await client.signInCredentials({
            payload,
            redirect: true,
            redirectTo: "https://untrusted.example/dashboard",
        })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(postSpy).toHaveBeenCalledWith("/signIn/credentials", {
            body: payload,
            searchParams: { redirectTo: "/home", redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN, "Content-Type": "application/json" },
        })
        expect(assign).toHaveBeenCalledWith("/home")
    })

    test("returns the API failure payload when the server responds with status 500", async () => {
        server.use(
            http.post("https://client.app.com/auth/signIn/credentials", () =>
                Response.json({ success: false, redirect: false, redirectURL: null }, { status: 500 })
            )
        )

        const client = createAuthClient({
            headers: { "X-CSRF-Token": CSRF_TOKEN, Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const payload = { username: "user", password: "pass" }
        const response = await client.signInCredentials({ payload })
        expect(response).toEqual({ success: false, redirect: false, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/csrfToken")
        expect(postSpy).toHaveBeenCalledWith("/signIn/credentials", {
            body: payload,
            searchParams: { redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN, "Content-Type": "application/json" },
        })
    })
})
