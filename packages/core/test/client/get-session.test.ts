import { beforeEach, describe, expect, test, vi } from "vitest"
import { http } from "msw/http"
import { server } from "@test/mocks/server.ts"
import { SESSION_TOKEN } from "@test/setup/auth.ts"
import { sessionPayload } from "@test/setup/presets.ts"
// Don't change the order
import { clearClientSpies, getSpy } from "@test/mocks/client-spy.ts"
import { createAuthClient } from "@/client/client.ts"

beforeEach(() => {
    clearClientSpies()
    vi.stubEnv("BASE_URL", "https://client.app.com")
})

describe("getSession Client", () => {
    test("returns the active session", async () => {
        const client = createAuthClient({
            headers: { Cookie: `__Secure-aura-auth.session_token=${SESSION_TOKEN}` },
        })

        const session = await client.getSession()
        expect(session).toEqual({
            user: sessionPayload,
            expires: expect.any(String),
        })

        expect(getSpy).toHaveBeenCalledWith("/session")
    })

    test("returns null when there is no active session", async () => {
        const client = createAuthClient()

        const session = await client.getSession()
        expect(session).toBeNull()

        expect(getSpy).toHaveBeenCalledWith("/session")
    })

    test("returns null when the server responds with 401", async () => {
        const client = createAuthClient({
            headers: { Cookie: "__Secure-aura-auth.session_token=invalid-token" },
        })

        const session = await client.getSession()
        expect(session).toBeNull()

        expect(getSpy).toHaveBeenCalledWith("/session")
    })

    test("returns null when the server responds with status 500", async () => {
        server.use(
            http.get("https://client.app.com/auth/session", () =>
                Response.json({ success: false, session: null }, { status: 500 })
            )
        )

        const client = createAuthClient()

        const session = await client.getSession()
        expect(session).toBeNull()

        expect(getSpy).toHaveBeenCalledWith("/session")
    })
})
