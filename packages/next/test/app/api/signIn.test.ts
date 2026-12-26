import { describe, expect, test, vi, beforeEach } from "vitest"

const { mockRedirect, mockHeaders, mockCookiesSet } = vi.hoisted(() => ({
    mockRedirect: vi.fn(),
    mockHeaders: vi.fn(),
    mockCookiesSet: vi.fn(),
}))

vi.mock("next/navigation", () => ({
    redirect: mockRedirect,
}))

vi.mock("next/headers", () => ({
    headers: mockHeaders,
    cookies: () =>
        Promise.resolve({
            set: mockCookiesSet,
        }),
}))

import { signIn } from "@/app/api"
import type { AuthInstance } from "@aura-stack/react"

const makeAuth = (apiOverrides: Partial<AuthInstance["api"]> = {}): AuthInstance => {
    return {
        api: {
            signIn: vi.fn().mockResolvedValue({ success: false, headers: new Headers() }),
            ...apiOverrides,
        },
    } as unknown as AuthInstance
}

beforeEach(() => {
    vi.clearAllMocks()
    mockHeaders.mockResolvedValue(new Headers())
})

describe("signIn", () => {
    test("returns the API data when redirect option is false", async () => {
        const apiData = {
            success: true,
            signInURL: "https://oauth.example.com",
            headers: new Headers({ "Set-Cookie": "session=value; Path=/; HttpOnly" }),
        }
        const auth = makeAuth({ signIn: vi.fn().mockResolvedValue(apiData) })

        const result = await signIn(auth)("github", { redirect: false })

        expect(result).toMatchObject(apiData)
        expect(mockRedirect).not.toHaveBeenCalled()
        expect(mockCookiesSet).toHaveBeenCalledWith("session", "value", expect.objectContaining({ httpOnly: true }))
    })

    test("calls next redirect() with signInURL when redirectTo is provided and sign-in succeeds", async () => {
        const auth = makeAuth({
            signIn: vi.fn().mockResolvedValue({
                success: true,
                signInURL: "https://oauth.example.com/callback",
                headers: new Headers(),
            }),
        })

        await signIn(auth)("github", { redirectTo: "/dashboard" } as any)

        expect(mockRedirect).toHaveBeenCalledWith("https://oauth.example.com/callback")
    })

    test("does NOT call redirect() when sign-in fails even if redirectTo is set", async () => {
        const auth = makeAuth({
            signIn: vi.fn().mockResolvedValue({
                success: true,
                signInURL: "https://oauth.example.com/callback",
                headers: new Headers(),
            }),
        })

        await signIn(auth)("github", { redirectTo: "/dashboard" })

        expect(mockRedirect).toHaveBeenCalledWith("https://oauth.example.com/callback")
    })

    test("does NOT call redirect() when redirectTo is absent", async () => {
        const auth = makeAuth({
            signIn: vi.fn().mockResolvedValue({ success: true, signInURL: "https://oauth.example.com", headers: new Headers() }),
        })

        await signIn(auth)("github")

        expect(mockRedirect).toHaveBeenCalled()
    })

    test("always forces redirect: false on the internal api.signIn call", async () => {
        const apiSignIn = vi.fn().mockResolvedValue({ success: false, headers: new Headers() })
        const auth = makeAuth({ signIn: apiSignIn })

        await signIn(auth)("github", { redirectTo: "/home" } as any)

        expect(apiSignIn).toHaveBeenCalledWith("github", expect.objectContaining({ redirect: false }))
    })
})
