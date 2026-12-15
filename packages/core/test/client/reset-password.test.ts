import { beforeEach, describe, expect, test, vi } from "vitest"
import { http } from "msw/http"
import { createAuthClient } from "@/client/client.ts"
import { server } from "@test/mocks/server.ts"
import type { AuthClient } from "@/@types/client.ts"
import type { createClient as createRouterClient } from "@aura-stack/router"

type RouterClient = ReturnType<typeof createRouterClient<AuthClient>>

const { postSpy } = vi.hoisted(() => ({
    postSpy: vi.fn<RouterClient["post"]>(),
}))

vi.mock("@aura-stack/router", async (importOriginal) => {
    const actual = await importOriginal<typeof import("@aura-stack/router")>()

    return {
        ...actual,
        createClient: (...args: Parameters<typeof actual.createClient>) => {
            const client = actual.createClient<AuthClient>(...args)
            const originalPost = client.post

            const postSpyMethod = async (...postArgs: Parameters<typeof originalPost>) => {
                postSpy(...postArgs)
                return originalPost(...postArgs)
            }

            return new Proxy(client, {
                get(target, property, receiver) {
                    if (property === "post") {
                        return postSpyMethod
                    }
                    return Reflect.get(target, property, receiver)
                },
            })
        },
    }
})

beforeEach(() => {
    postSpy.mockClear()
    vi.stubEnv("BASE_URL", "https://client.app.com")
})

describe("resetPassword Client", () => {
    test("resets the password successfully", async () => {
        server.use(
            http.post("https://client.app.com/auth/password/reset", () =>
                Response.json({ success: true, redirect: false, redirectURL: null })
            )
        )

        const client = createAuthClient()
        const payload = { token: "reset-token-abc", newPassword: "newpassword123" }

        const response = await client.resetPassword({ payload })
        expect(response).toEqual({ success: true, redirect: false, redirectURL: null })

        expect(postSpy).toHaveBeenCalledWith("/password/reset", {
            body: payload,
            searchParams: { redirect: false },
        })
    })

    test("returns failure when the reset token is invalid", async () => {
        server.use(
            http.post("https://client.app.com/auth/password/reset", () =>
                Response.json({ success: false, redirect: false, redirectURL: null }, { status: 422 })
            )
        )

        const client = createAuthClient()

        const response = await client.resetPassword({
            payload: { token: "invalid-token", newPassword: "newpassword123" },
        })
        expect(response).toEqual({ success: false, redirect: false, redirectURL: null })

        expect(postSpy).toHaveBeenCalledWith("/password/reset", {
            body: { token: "invalid-token", newPassword: "newpassword123" },
            searchParams: { redirect: false },
        })
    })

    test("returns failure when the server rejects the request", async () => {
        server.use(
            http.post("https://client.app.com/auth/password/reset", () =>
                Response.json({ success: false, redirect: false, redirectURL: null }, { status: 500 })
            )
        )

        const client = createAuthClient()

        const response = await client.resetPassword({
            payload: { token: "reset-token-abc", newPassword: "newpassword123" },
        })
        expect(response).toEqual({ success: false, redirect: false, redirectURL: null })

        expect(postSpy).toHaveBeenCalledWith("/password/reset", {
            body: { token: "reset-token-abc", newPassword: "newpassword123" },
            searchParams: { redirect: false },
        })
    })

    test("redirects by default when redirectTo is provided", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.post("https://client.app.com/auth/password/reset", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/login" })
            )
        )

        const client = createAuthClient()

        const payload = { token: "reset-token-abc", newPassword: "newpassword123" }
        const response = await client.resetPassword({ payload, redirectTo: "/login" })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(postSpy).toHaveBeenCalledWith("/password/reset", {
            body: payload,
            searchParams: { redirectTo: "/login", redirect: false },
        })
        expect(assign).toHaveBeenCalledWith("/login")
    })

    test("returns redirectURL without navigating when redirect is false", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.post("https://client.app.com/auth/password/reset", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/login" })
            )
        )

        const client = createAuthClient()

        const payload = { token: "reset-token-abc", newPassword: "newpassword123" }
        const response = await client.resetPassword({ payload, redirect: false, redirectTo: "/login" })
        expect(response).toEqual({ success: true, redirect: false, redirectURL: "/login" })

        expect(postSpy).toHaveBeenCalledWith("/password/reset", {
            body: payload,
            searchParams: { redirectTo: "/login", redirect: false },
        })
        expect(assign).not.toHaveBeenCalled()
    })

    test("redirects when redirect is true and redirectTo is provided", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.post("https://client.app.com/auth/password/reset", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/login" })
            )
        )

        const client = createAuthClient()

        const payload = { token: "reset-token-abc", newPassword: "newpassword123" }
        const response = await client.resetPassword({ payload, redirect: true, redirectTo: "/login" })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(postSpy).toHaveBeenCalledWith("/password/reset", {
            body: payload,
            searchParams: { redirectTo: "/login", redirect: false },
        })
        expect(assign).toHaveBeenCalledWith("/login")
    })

    test("uses the per-call fallbackRedirectTo before the global fallback", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.post("https://client.app.com/auth/password/reset", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/home" })
            )
        )

        const client = createAuthClient({ fallbackRedirectTo: "/admin/settings" })

        const payload = { token: "reset-token-abc", newPassword: "newpassword123" }
        const response = await client.resetPassword({
            payload,
            redirect: true,
            redirectTo: "https://untrusted.example/dashboard",
            fallbackRedirectTo: "/home",
        })

        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(postSpy).toHaveBeenCalledWith("/password/reset", {
            body: payload,
            searchParams: { redirectTo: "/home", redirect: false },
        })
        expect(assign).toHaveBeenCalledWith("/home")
    })

    test("uses the global fallbackRedirectTo when redirectTo is untrusted", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.post("https://client.app.com/auth/password/reset", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/home" })
            )
        )

        const client = createAuthClient({ fallbackRedirectTo: "/home" })

        const payload = { token: "reset-token-abc", newPassword: "newpassword123" }
        const response = await client.resetPassword({
            payload,
            redirect: true,
            redirectTo: "https://untrusted.example/dashboard",
        })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(postSpy).toHaveBeenCalledWith("/password/reset", {
            body: payload,
            searchParams: { redirectTo: "/home", redirect: false },
        })
        expect(assign).toHaveBeenCalledWith("/home")
    })
})
