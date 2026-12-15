import { beforeEach, describe, expect, test, vi } from "vitest"
import { http } from "msw/http"
import { createAuthClient } from "@/client/client.ts"
import type { AuthClient } from "@/@types/client.ts"
import type { createClient as createRouterClient } from "@aura-stack/router"
import { server } from "@test/mocks/server.ts"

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

describe("forgotPassword Client", () => {
    test("sends a reset email successfully", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.post("https://client.app.com/auth/password/forgot", () =>
                Response.json({ success: true, redirect: true, redirectURL: "/from-referer" })
            )
        )

        const client = createAuthClient()

        const response = await client.forgotPassword("user@example.com")
        expect(response).toEqual({ success: true, redirect: true, redirectURL: "/from-referer" })

        expect(postSpy).toHaveBeenCalledWith("/password/forgot", {
            body: { email: "user@example.com" },
            searchParams: { redirect: false },
        })
        expect(assign).not.toHaveBeenCalled()
    })

    test("returns failure when the server rejects the request", async () => {
        server.use(
            http.post("https://client.app.com/auth/password/forgot", () =>
                Response.json({ success: false, redirect: false, redirectURL: null }, { status: 500 })
            )
        )

        const client = createAuthClient()

        const response = await client.forgotPassword("user@example.com")
        expect(response).toEqual({ success: false, redirect: false, redirectURL: null })

        expect(postSpy).toHaveBeenCalledWith("/password/forgot", {
            body: { email: "user@example.com" },
            searchParams: { redirect: false },
        })
    })

    test("redirects by default when redirectTo is provided", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.post("https://client.app.com/auth/password/forgot", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/check-email" })
            )
        )

        const client = createAuthClient()

        const response = await client.forgotPassword("user@example.com", { redirectTo: "/check-email" })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(postSpy).toHaveBeenCalledWith("/password/forgot", {
            body: { email: "user@example.com" },
            searchParams: { redirectTo: "/check-email", redirect: false },
        })
        expect(assign).toHaveBeenCalledWith("/check-email")
    })

    test("returns redirectURL without navigating when redirect is false", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.post("https://client.app.com/auth/password/forgot", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/check-email" })
            )
        )

        const client = createAuthClient()

        const response = await client.forgotPassword("user@example.com", {
            redirect: false,
            redirectTo: "/check-email",
        })
        expect(response).toEqual({ success: true, redirect: false, redirectURL: "/check-email" })

        expect(postSpy).toHaveBeenCalledWith("/password/forgot", {
            body: { email: "user@example.com" },
            searchParams: { redirectTo: "/check-email", redirect: false },
        })
        expect(assign).not.toHaveBeenCalled()
    })

    test("redirects when redirect is true and redirectTo is provided", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.post("https://client.app.com/auth/password/forgot", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/check-email" })
            )
        )

        const client = createAuthClient()

        const response = await client.forgotPassword("user@example.com", {
            redirect: true,
            redirectTo: "/check-email",
        })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(postSpy).toHaveBeenCalledWith("/password/forgot", {
            body: { email: "user@example.com" },
            searchParams: { redirectTo: "/check-email", redirect: false },
        })
        expect(assign).toHaveBeenCalledWith("/check-email")
    })

    test("uses the global fallbackRedirectTo when redirectTo is untrusted", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.post("https://client.app.com/auth/password/forgot", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/home" })
            )
        )

        const client = createAuthClient({ fallbackRedirectTo: "/home" })

        const response = await client.forgotPassword("user@example.com", {
            redirect: true,
            redirectTo: "https://untrusted.example/dashboard",
        })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(postSpy).toHaveBeenCalledWith("/password/forgot", {
            body: { email: "user@example.com" },
            searchParams: { redirectTo: "/home", redirect: false },
        })
        expect(assign).toHaveBeenCalledWith("/home")
    })

    test("prefers the per-call fallbackRedirectTo over the global fallback", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.post("https://client.app.com/auth/password/forgot", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/home" })
            )
        )

        const client = createAuthClient({ fallbackRedirectTo: "/admin/settings" })
        const response = await client.forgotPassword("user@example.com", {
            redirect: true,
            redirectTo: "https://untrusted.example/dashboard",
            fallbackRedirectTo: "/home",
        })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(postSpy).toHaveBeenCalledWith("/password/forgot", {
            body: { email: "user@example.com" },
            searchParams: { redirectTo: "/home", redirect: false },
        })
        expect(assign).toHaveBeenCalledWith("/home")
    })
})
