import type { GetSessionClient } from "@/@types/client.ts"
import type { Session, User } from "@/@types/session.ts"
import type { ClientContext } from "@/client/context.ts"

export const getSession = <DefaultUser extends User = User>({ client }: ClientContext): GetSessionClient<DefaultUser> => {
    return async () => {
        try {
            const response = await client.get("/session")
            if (!response.ok) return null
            const session = await response.json()
            if (!session.success) return null
            return session.session as Session<DefaultUser>
        } catch (error) {
            console.error("Error fetching session:", error)
            return null
        }
    }
}
