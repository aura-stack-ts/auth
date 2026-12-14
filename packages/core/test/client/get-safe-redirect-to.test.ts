import { getSafeRedirectTo } from "@/shared/utils/client.ts"
import { createRedirectTo } from "@/shared/utils/create-redirect-to.ts"
import { describe, test, expect } from "vitest"

describe("getSafeRedirectTo", () => {
    const getRedirect = getSafeRedirectTo({
        baseURL: "https://app.com",
        trustedOrigins: ["https://app.com", "https://example.com"],
        fallbackRedirectTo: undefined,
    })

    const testCases = [
        {
            description: "keeps relative redirect paths unchanged",
            redirectTo: "/home",
            fallbackRedirectTo: undefined,
            expected: "/home",
        },
        {
            description: "converts an absolute same-origin URL to a relative path",
            redirectTo: "https://app.com/welcome",
            fallbackRedirectTo: undefined,
            expected: "/welcome",
        },
        {
            description: "uses the root fallback for an untrusted origin",
            redirectTo: "http://localhost:3000/dasbhoard",
            fallbackRedirectTo: undefined,
            expected: "/",
        },
        {
            description: "allows redirects to configured trusted origins",
            redirectTo: "https://example.com/home",
            fallbackRedirectTo: undefined,
            expected: "https://example.com/home",
        },
        {
            description: "uses the per-call fallback for an untrusted redirect",
            redirectTo: "https://devil.com/dashboard",
            fallbackRedirectTo: "/home",
            expected: "/home",
        },
        {
            description: "uses the root fallback for an untrusted redirect when no per-call fallback is set",
            redirectTo: "https://devil.com/dashboard",
            fallbackRedirectTo: undefined,
            expected: "/",
        },
        {
            description: "returns undefined when no redirect or fallback destination is provided",
            redirectTo: undefined,
            fallbackRedirectTo: undefined,
            expected: undefined,
        },
        {
            description: "returns undefined when redirectTo is omitted, even with a per-call fallback",
            redirectTo: undefined,
            fallbackRedirectTo: "/home",
            expected: undefined,
        },
    ]

    for (const { description, redirectTo, fallbackRedirectTo, expected } of testCases) {
        test(description, () => {
            expect(getRedirect({ redirectTo, fallbackRedirectTo })).toEqual(expected)
        })
    }

    test("preserves /@alice through client normalization and server revalidation", async () => {
        const clientRedirectTo = getRedirect({ redirectTo: "/@alice" })
        const serverRedirectTo = await createRedirectTo(new Request("https://app.com/auth/verify"), clientRedirectTo)

        expect(clientRedirectTo).toBe("/@alice")
        expect(serverRedirectTo).toBe("/@alice")
    })
})
