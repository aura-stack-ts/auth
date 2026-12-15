import { beforeEach, describe, expect, test, vi } from "vitest"
import { http } from "msw/http"
import { createAuthClient } from "@/client/client.ts"
import type { AuthClient } from "@/@types/client.ts"
import type { createClient as createRouterClient } from "@aura-stack/router"
import { server } from "@test/mocks/server.ts"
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

describe("changePassword Client", () => {
    test("changes the password successfully", async () => {
        server.use(
            http.post("https://client.app.com/auth/password/change", () =>
                Response.json({ success: true, redirect: false, redirectURL: null })
            )
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const payload = { currentPassword: "oldpass", newPassword: "newpass" }
        const response = await client.changePassword({ payload })
        expect(response).toEqual({ success: true, redirect: false, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/csrfToken")
        expect(postSpy).toHaveBeenCalledWith("/password/change", {
            body: payload,
            searchParams: { redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
    })

    test("returns failure when the current password is incorrect", async () => {
        server.use(
            http.post("https://client.app.com/auth/password/change", () =>
                Response.json({ success: false, redirect: false, redirectURL: null }, { status: 401 })
            )
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const response = await client.changePassword({
            payload: { currentPassword: "wrongpass", newPassword: "newpass" },
        })
        expect(response).toEqual({ success: false, redirect: false, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/csrfToken")
        expect(postSpy).toHaveBeenCalledWith("/password/change", {
            body: { currentPassword: "wrongpass", newPassword: "newpass" },
            searchParams: { redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
    })

    test("does not submit when the CSRF token is unavailable", async () => {
        server.use(http.get("https://client.app.com/auth/csrfToken", () => new Response(null, { status: 500 })))

        const client = createAuthClient()

        const response = await client.changePassword({
            payload: { currentPassword: "oldpass", newPassword: "newpass" },
        })
        expect(response).toEqual({ success: false, redirect: false, redirectURL: null })

        expect(getSpy).toHaveBeenCalledWith("/csrfToken")
        expect(postSpy).not.toHaveBeenCalled()
    })

    test("redirects by default when redirectTo is provided", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.post("https://client.app.com/auth/password/change", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/settings" })
            )
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const payload = { currentPassword: "oldpass", newPassword: "newpass" }
        const response = await client.changePassword({ payload, redirectTo: "/settings" })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(postSpy).toHaveBeenCalledWith("/password/change", {
            body: payload,
            searchParams: { redirectTo: "/settings", redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
        expect(assign).toHaveBeenCalledWith("/settings")
    })

    test("returns redirectURL without navigating when redirect is false", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.post("https://client.app.com/auth/password/change", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/settings" })
            )
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const payload = { currentPassword: "oldpass", newPassword: "newpass" }
        const response = await client.changePassword({ payload, redirect: false, redirectTo: "/settings" })
        expect(response).toEqual({ success: true, redirect: false, redirectURL: "/settings" })

        expect(postSpy).toHaveBeenCalledWith("/password/change", {
            body: payload,
            searchParams: { redirectTo: "/settings", redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
        expect(assign).not.toHaveBeenCalled()
    })

    test("redirects when redirect is true and redirectTo is provided", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.post("https://client.app.com/auth/password/change", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/settings" })
            )
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const payload = { currentPassword: "oldpass", newPassword: "newpass" }
        const response = await client.changePassword({ payload, redirect: true, redirectTo: "/settings" })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(postSpy).toHaveBeenCalledWith("/password/change", {
            body: payload,
            searchParams: { redirectTo: "/settings", redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
        expect(assign).toHaveBeenCalledWith("/settings")
    })

    test("uses the global fallbackRedirectTo when redirectTo is untrusted", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.post("https://client.app.com/auth/password/change", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/home" })
            )
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
            fallbackRedirectTo: "/home",
        })

        const payload = { currentPassword: "oldpass", newPassword: "newpass" }
        const response = await client.changePassword({
            payload,
            redirect: true,
            redirectTo: "https://untrusted.example/dashboard",
        })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(postSpy).toHaveBeenCalledWith("/password/change", {
            body: payload,
            searchParams: { redirectTo: "/home", redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
        expect(assign).toHaveBeenCalledWith("/home")
    })

    test("prefers the per-call fallbackRedirectTo over the global fallback", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.post("https://client.app.com/auth/password/change", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/home" })
            )
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
            fallbackRedirectTo: "/admin/settings",
        })

        const payload = { currentPassword: "oldpass", newPassword: "newpass" }
        const response = await client.changePassword({
            payload,
            redirect: true,
            redirectTo: "https://untrusted.example/dashboard",
            fallbackRedirectTo: "/home",
        })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(postSpy).toHaveBeenCalledWith("/password/change", {
            body: payload,
            searchParams: { redirectTo: "/home", redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
        expect(assign).toHaveBeenCalledWith("/home")
    })

    test("returns the API failure payload when the server responds with status 500", async () => {
        server.use(
            http.post("https://client.app.com/auth/password/change", () =>
                Response.json({ success: false, redirect: false, redirectURL: null }, { status: 500 })
            )
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })
        const payload = { currentPassword: "oldpass", newPassword: "newpass" }
        const response = await client.changePassword({ payload })

        expect(response).toEqual({ success: false, redirect: false, redirectURL: null })
        expect(getSpy).toHaveBeenCalledWith("/csrfToken")
        expect(postSpy).toHaveBeenCalledWith("/password/change", {
            body: payload,
            searchParams: { redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
    })
})
