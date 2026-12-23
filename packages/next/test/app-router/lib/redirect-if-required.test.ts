import { describe, test, expect, vi, beforeEach } from "vitest"
import { redirectIfRequired } from "@/lib/redirect-if-required"

const { redirect, cookies } = vi.hoisted(() => ({
    redirect: vi.fn().mockReturnValue("redirect"),
    cookies: vi.fn().mockResolvedValue({
        set: vi.fn(),
    }),
}))

vi.mock("next/navigation", () => ({ redirect }))
vi.mock("next/headers", () => ({ cookies }))

describe("redirectIfRequired", () => {
    const headers = new Headers()

    beforeEach(() => {
        vi.clearAllMocks()
        cookies.mockResolvedValue({
            set: vi.fn(),
        })
    })

    describe("with redirectURL", () => {
        test("should return output when redirectURL is null", async () => {
            const output = {
                success: false,
                redirect: false,
                redirectURL: null,
                headers,
            }

            const result = await redirectIfRequired({
                options: { redirect: false },
                output,
            })

            expect(result).toBe(output)
            expect(redirect).not.toHaveBeenCalled()
        })

        test("should return output when redirectTo is undefined", async () => {
            const output = {
                success: true,
                redirect: false,
                redirectURL: null,
                headers,
            }

            const result = await redirectIfRequired({
                options: { redirect: false },
                output,
            })

            expect(result).toBe(output)
            expect(redirect).not.toHaveBeenCalled()
        })

        test("should redirect when redirectTo is provided", async () => {
            const output = {
                success: true,
                redirect: false,
                redirectURL: "/dashboard",
                headers,
            }

            const result = await redirectIfRequired({
                options: {
                    redirect: false,
                    redirectTo: "/dashboard",
                },
                output,
            })

            expect(result).toBe("redirect")
            expect(redirect).toHaveBeenCalledOnce()
            expect(redirect).toHaveBeenCalledWith("/dashboard")
        })

        test("should redirect when redirectTo is provided and redirect is enabled", async () => {
            const output = {
                success: true,
                redirect: false,
                redirectURL: "/dashboard",
                headers,
            }

            const result = await redirectIfRequired({
                options: {
                    redirect: true,
                    redirectTo: "/dashboard",
                },
                output,
            })

            expect(result).toBe("redirect")
            expect(redirect).toHaveBeenCalledOnce()
            expect(redirect).toHaveBeenCalledWith("/dashboard")
        })

        test("should set cookies before redirecting", async () => {
            const output = {
                success: true,
                redirect: false,
                redirectURL: "/dashboard",
                headers,
            }

            await redirectIfRequired({
                options: {
                    redirect: false,
                    redirectTo: "/dashboard",
                },
                output,
            })

            expect(cookies).toHaveBeenCalled()
            expect(redirect).toHaveBeenCalledWith("/dashboard")
        })

        test("should set cookies even when no redirect happens", async () => {
            const output = {
                success: false,
                redirect: false,
                redirectURL: null,
                headers,
            }

            await redirectIfRequired({
                options: { redirect: false },
                output,
            })

            expect(cookies).toHaveBeenCalled()
            expect(redirect).not.toHaveBeenCalled()
        })
    })

    describe("with signInURL", () => {
        test("should redirect even when fallbackRedirectTo is not configured", async () => {
            const output = {
                success: true,
                redirect: false,
                signInURL: "https://oauth.example.com/authorize",
                headers,
            }

            const result = await redirectIfRequired({
                options: {},
                output,
            })

            expect(result).toBe("redirect")
            expect(redirect).toHaveBeenCalledWith("https://oauth.example.com/authorize")
        })

        test("should return output when redirect is explicitly disabled", async () => {
            const output = {
                success: true,
                redirect: false,
                signInURL: "https://oauth.example.com/authorize",
                headers,
            }

            const result = await redirectIfRequired({
                options: { redirect: false },
                output,
            })

            expect(result).toBe(output)
            expect(redirect).not.toHaveBeenCalled()
            expect(cookies).toHaveBeenCalled()
        })

        test("should return output when signInURL is null", async () => {
            const output = {
                success: false,
                redirect: false,
                signInURL: null,
                headers,
            }

            const result = await redirectIfRequired({
                options: { redirect: false },
                output,
            })

            expect(result).toBe(output)
            expect(redirect).not.toHaveBeenCalled()
        })

        test("should return output when redirectTo is undefined", async () => {
            const output = {
                success: true,
                redirect: false,
                signInURL: null,
                headers,
            }

            const result = await redirectIfRequired({
                options: { redirect: false },
                output,
            })

            expect(result).toBe(output)
            expect(redirect).not.toHaveBeenCalled()
        })

        test("should return output when redirect is disabled, even with redirectTo", async () => {
            const output = {
                success: true,
                redirect: false,
                signInURL: "/dashboard",
                headers,
            }

            const result = await redirectIfRequired({
                options: {
                    redirect: false,
                    redirectTo: "/dashboard",
                },
                output,
            })

            expect(result).toBe(output)
            expect(redirect).not.toHaveBeenCalled()
            expect(cookies).toHaveBeenCalled()
        })

        test("should set cookies before redirecting", async () => {
            const output = {
                success: true,
                redirect: false,
                signInURL: "/dashboard",
                headers,
            }

            await redirectIfRequired({
                options: {
                    redirect: true,
                    redirectTo: "/dashboard",
                },
                output,
            })

            expect(cookies).toHaveBeenCalled()
            expect(redirect).toHaveBeenCalledWith("/dashboard")
        })

        test("should set cookies even when no redirect happens", async () => {
            const output = {
                success: false,
                redirect: false,
                signInURL: null,
                headers,
            }

            await redirectIfRequired({
                options: { redirect: false },
                output,
            })

            expect(cookies).toHaveBeenCalled()
            expect(redirect).not.toHaveBeenCalled()
        })
    })
})
