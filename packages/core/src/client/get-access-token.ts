import { getProviderTokens } from "@/client/get-provider-tokens.ts"
import type { ClientContext } from "@/client/context.ts"
import type { GetAccessTokenClient } from "@/@types/index.ts"

export const getAccessToken = (context: ClientContext): GetAccessTokenClient => {
    return async (oauth) => {
        const { success, tokens } = await getProviderTokens(context)(oauth)
        return success && tokens ? tokens.accessToken : null
    }
}
