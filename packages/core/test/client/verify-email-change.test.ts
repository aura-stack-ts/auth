import { beforeEach, describe, expect, test, vi } from "vitest"
import { http } from "msw/http"
import { server } from "@test/mocks/server.ts"
import { CSRF_TOKEN, SESSION_TOKEN } from "@test/setup/auth.ts"
// Don't change the order
import { clearClientSpies, getSpy } from "@test/mocks/client-spy.ts"
import { createAuthClient } from "@/client/client.ts"

beforeEach(() => {
    clearClientSpies()
    vi.stubEnv("BASE_URL", "https://client.app.com")
})

describe("verifyEmailChange Client", () => {
    test("sends the verification token to the server", async () => {
        const client = createAuthClient({
            headers: { Cookie: `__Secure-aura-auth.session_token=${SESSION_TOKEN}; __Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })
        const response = await client.verifyEmailChange({ payload: { token: "invalid-token" } })
        expect(response).toEqual({
            success: false,
            redirect: false,
            redirectURL: null,
            error: {
                code: "INVALID_EMAIL_CHANGE_TOKEN",
                message: "Invalid or expired email change token.",
            },
        })

        expect(getSpy).toHaveBeenNthCalledWith(1, "/csrfToken")
        expect(getSpy).toHaveBeenNthCalledWith(2, "/email/change/verify", {
            searchParams: { token: "invalid-token", redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
    })

    test("redirects by default when redirectTo is provided", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.get("https://client.app.com/auth/email/change/verify", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/email-updated" })
            )
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const response = await client.verifyEmailChange({
            payload: { token: "change-token-abc" },
            redirectTo: "/email-updated",
        })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(getSpy).toHaveBeenNthCalledWith(2, "/email/change/verify", {
            searchParams: { token: "change-token-abc", redirectTo: "/email-updated", redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
        expect(assign).toHaveBeenCalledWith("/email-updated")
    })

    test("returns redirectURL without navigating when redirect is false", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.get("https://client.app.com/auth/email/change/verify", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/email-updated" })
            )
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const response = await client.verifyEmailChange({
            payload: { token: "change-token-abc" },
            redirect: false,
            redirectTo: "/email-updated",
        })
        expect(response).toEqual({ success: true, redirect: false, redirectURL: "/email-updated" })

        expect(getSpy).toHaveBeenNthCalledWith(2, "/email/change/verify", {
            searchParams: { token: "change-token-abc", redirectTo: "/email-updated", redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
        expect(assign).not.toHaveBeenCalled()
    })

    test("redirects when redirect is true and redirectTo is provided", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.get("https://client.app.com/auth/email/change/verify", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/email-updated" })
            )
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const response = await client.verifyEmailChange({
            payload: { token: "change-token-abc" },
            redirect: true,
            redirectTo: "/email-updated",
        })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(getSpy).toHaveBeenNthCalledWith(2, "/email/change/verify", {
            searchParams: { token: "change-token-abc", redirectTo: "/email-updated", redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
        expect(assign).toHaveBeenCalledWith("/email-updated")
    })

    test("uses the per-call fallbackRedirectTo before the global fallback", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.get("https://client.app.com/auth/email/change/verify", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/home" })
            )
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
            fallbackRedirectTo: "/admin/settings",
        })

        const response = await client.verifyEmailChange({
            payload: { token: "change-token-abc" },
            redirect: true,
            redirectTo: "https://untrusted.example/dashboard",
            fallbackRedirectTo: "/home",
        })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(getSpy).toHaveBeenNthCalledWith(2, "/email/change/verify", {
            searchParams: { token: "change-token-abc", redirectTo: "/home", redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
        expect(assign).toHaveBeenCalledWith("/home")
    })

    test("uses the global fallbackRedirectTo when redirectTo is untrusted", async () => {
        const assign = vi.fn()
        vi.stubGlobal("window", { location: { assign } })

        server.use(
            http.get("https://client.app.com/auth/email/change/verify", () =>
                Response.json({ success: true, redirect: false, redirectURL: "/home" })
            )
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
            fallbackRedirectTo: "/home",
        })

        const response = await client.verifyEmailChange({
            payload: { token: "change-token-abc" },
            redirect: true,
            redirectTo: "https://untrusted.example/dashboard",
        })
        expect(response).toEqual({ success: true, redirect: true, redirectURL: null })

        expect(getSpy).toHaveBeenNthCalledWith(2, "/email/change/verify", {
            searchParams: { token: "change-token-abc", redirectTo: "/home", redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
        expect(assign).toHaveBeenCalledWith("/home")
    })

    test("returns the API failure payload when the server responds with status 500", async () => {
        server.use(
            http.get("https://client.app.com/auth/email/change/verify", () =>
                Response.json({ success: false, redirect: false, redirectURL: null }, { status: 500 })
            )
        )

        const client = createAuthClient({
            headers: { Cookie: `__Host-aura-auth.csrf_token=${CSRF_TOKEN}` },
        })

        const response = await client.verifyEmailChange({ payload: { token: "change-token-abc" } })
        expect(response).toEqual({ success: false, redirect: false, redirectURL: null })

        expect(getSpy).toHaveBeenNthCalledWith(2, "/email/change/verify", {
            searchParams: { token: "change-token-abc", redirect: false },
            headers: { "X-CSRF-Token": CSRF_TOKEN },
        })
    })

    test("does not submit when the CSRF token is unavailable", async () => {
        server.use(http.get("https://client.app.com/auth/csrfToken", () => new Response(null, { status: 500 })))

        const client = createAuthClient()
        const response = await client.verifyEmailChange({ payload: { token: "change-token-abc" } })

        expect(response).toEqual({
            success: false,
            redirect: false,
            redirectURL: null,
            error: {
                code: "UNKNOWN_ERROR",
                message: "An error occurred while processing the request. Please try again.",
            },
        })
        expect(getSpy).toHaveBeenCalledOnce()
        expect(getSpy).toHaveBeenCalledWith("/csrfToken")
    })
})
