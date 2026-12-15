import { beforeEach, describe, expect, test, vi } from "vitest"
import { http } from "msw/http"
import { server } from "@test/mocks/server.ts"
import { createAuthClient } from "@/client/client.ts"
import type { AuthClient } from "@/@types/client.ts"
import type { createClient as createRouterClient } from "@aura-stack/router"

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
})

describe("signIn Client", () => {
    test("redirects to the provider by default when redirectTo is omitted", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        const client = createAuthClient({ baseURL: "https://client.app.com" })

        const response = await client.signIn("github")
        expect(response).toEqual({ success: true, redirect: true, signInURL: null })

        expect(getSpy).toHaveBeenCalledWith("/signIn/:oauth", {
            params: { oauth: "github" },
            searchParams: {
                redirect: false,
            },
        })
        expect(assign).toHaveBeenCalledWith("https://client.app.com/auth/signIn/github?")
    })

    test("redirects to the provider by default when redirectTo is provided", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        const client = createAuthClient({ baseURL: "https://client.app.com" })

        const response = await client.signIn("github", { redirectTo: "/dashboard" })
        expect(response).toEqual({ success: true, redirect: true, signInURL: null })

        expect(getSpy).toHaveBeenCalledWith("/signIn/:oauth", {
            params: { oauth: "github" },
            searchParams: {
                redirect: false,
                redirectTo: "/dashboard",
            },
        })
        expect(assign).toHaveBeenCalledWith("https://client.app.com/auth/signIn/github?redirectTo=%2Fdashboard")
    })

    test("does not navigate when redirect is false and redirectTo is omitted", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        const client = createAuthClient({ baseURL: "https://client.app.com" })

        const response = await client.signIn("github", { redirect: false })
        expect(response).toEqual({ success: true, redirect: false, signInURL: "https://client.app.com/auth/signIn/github?" })

        expect(getSpy).toHaveBeenCalledWith("/signIn/:oauth", {
            params: { oauth: "github" },
            searchParams: {
                redirect: false,
            },
        })
        expect(assign).not.toHaveBeenCalled()
    })

    test("returns signInURL without navigating when redirect is false and redirectTo is provided", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        const client = createAuthClient({ baseURL: "https://client.app.com" })

        const response = await client.signIn("github", { redirect: false, redirectTo: "/dashboard" })
        expect(response).toEqual({
            success: true,
            redirect: false,
            signInURL: "https://client.app.com/auth/signIn/github?redirectTo=%2Fdashboard",
        })

        expect(getSpy).toHaveBeenCalledWith("/signIn/:oauth", {
            params: { oauth: "github" },
            searchParams: { redirect: false, redirectTo: "/dashboard" },
        })
        expect(assign).not.toHaveBeenCalled()
    })

    test("redirects to the provider when redirect is true and redirectTo is provided", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        const client = createAuthClient({ baseURL: "https://client.app.com" })

        const response = await client.signIn("github", { redirect: true, redirectTo: "/dashboard" })
        expect(response).toEqual({ success: true, redirect: true, signInURL: null })

        expect(getSpy).toHaveBeenCalledWith("/signIn/:oauth", {
            params: { oauth: "github" },
            searchParams: { redirect: false, redirectTo: "/dashboard" },
        })
        expect(assign).toHaveBeenCalledWith("https://client.app.com/auth/signIn/github?redirectTo=%2Fdashboard")
    })

    test("uses the per-call fallbackRedirectTo before the global fallback", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        const client = createAuthClient({ baseURL: "https://client.app.com", fallbackRedirectTo: "/admin/settings" })

        const response = await client.signIn("github", {
            redirect: true,
            redirectTo: "https://untrusted.example/dashboard",
            fallbackRedirectTo: "/home",
        })
        expect(response).toEqual({ success: true, redirect: true, signInURL: null })

        expect(getSpy).toHaveBeenCalledWith("/signIn/:oauth", {
            params: { oauth: "github" },
            searchParams: { redirect: false, redirectTo: "/home" },
        })
        expect(assign).toHaveBeenCalledWith("https://client.app.com/auth/signIn/github?redirectTo=%2Fhome")
    })

    test("uses the global fallbackRedirectTo when redirectTo is untrusted", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        const client = createAuthClient({ baseURL: "https://client.app.com", fallbackRedirectTo: "/home" })
        const response = await client.signIn("github", { redirect: true, redirectTo: "https://untrusted.example/dashboard" })
        expect(response).toEqual({ success: true, redirect: true, signInURL: null })

        expect(getSpy).toHaveBeenCalledWith("/signIn/:oauth", {
            params: { oauth: "github" },
            searchParams: { redirect: false, redirectTo: "/home" },
        })
        expect(assign).toHaveBeenCalledWith("https://client.app.com/auth/signIn/github?redirectTo=%2Fhome")
    })

    test("returns the API failure payload when the server responds with status 500", async () => {
        server.use(
            http.get("https://client.app.com/auth/signIn/github", () =>
                Response.json({ success: false, redirect: false, signInURL: null }, { status: 500 })
            )
        )

        const client = createAuthClient({ baseURL: "https://client.app.com" })

        const response = await client.signIn("github", { redirect: false })
        expect(response).toEqual({ success: false, redirect: false, signInURL: null })

        expect(getSpy).toHaveBeenCalledWith("/signIn/:oauth", {
            params: { oauth: "github" },
            searchParams: { redirect: false },
        })
    })
})
