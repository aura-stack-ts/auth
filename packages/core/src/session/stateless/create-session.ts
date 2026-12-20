import type { User } from "@/@types/index.ts"
import type { InternalContextForStateless, SessionStrategy } from "@/@types/internal.ts"

export const createSession = <DefaultUser extends User>(
    ctx: InternalContextForStateless
): SessionStrategy<DefaultUser>["createSession"] => {
    const { logger, identity } = ctx
    return async ({ session }) => {
        if (identity.skipValidation) {
            logger?.log("IDENTITY_VALIDATION_DISABLED")
        }
        const payload = identity.skipValidation ? session : await identity.schemaRegistry.parse(session)
        return ctx.jose.manager.createToken(payload as unknown as DefaultUser)
    }
}
