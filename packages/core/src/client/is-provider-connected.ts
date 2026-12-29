import type { ClientContext } from "@/client/context.ts"
import type { IsProviderConnectedClient } from "@/@types/index.ts"

export const isProviderConnected = ({ client }: ClientContext): IsProviderConnectedClient => {
    return async (oauth) => {
        try {
            const response = await client.get("/providers/:oauth", { params: { oauth } })
            const json = await response.json()
            return json?.success === true && json?.connected === true
        } catch (error) {
            console.error("Error checking provider connection:", error)
            return false
        }
    }
}
