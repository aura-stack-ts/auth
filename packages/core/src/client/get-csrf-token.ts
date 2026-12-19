import { AuraAuthError } from "@/exports/shared.ts"
import type { ClientContext } from "@/client/context.ts"

export const getCSRFToken = async ({ client }: ClientContext) => {
    try {
        const response = await client.get("/csrfToken")
        if (!response.ok) {
            throw new AuraAuthError({ code: "CSRF_TOKEN_MISSING" })
        }
        const data = await response.json()
        const token = data.csrfToken
        if (!token) {
            throw new AuraAuthError({ code: "CSRF_TOKEN_MISSING" })
        }
        return token
    } catch (error) {
        console.error("Error fetching CSRF token:", error)
        throw new AuraAuthError({ code: "CSRF_TOKEN_MISSING", cause: error })
    }
}
