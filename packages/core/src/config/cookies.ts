import { createCookieStore } from "@/shared/http/cookie.ts"
import type { AuthConfig } from "@/@types/config.ts"
import type { InternalLogger } from "@/@types/internal.ts"
import type { Identities, SchemaTypes } from "@/identity/index.ts"

export const getPrecomputedCookies = <Identity extends Identities, SignUpSchema extends SchemaTypes>(
    config: AuthConfig<Identity, SignUpSchema> | undefined,
    logger: InternalLogger
) => {
    const cookiePrefix = config?.cookies?.prefix
    const cookieOverrides = config?.cookies?.overrides ?? {}
    const secureCookieStore = createCookieStore(true, logger, cookiePrefix, cookieOverrides)
    const unsecureCookieStore = createCookieStore(false, logger, cookiePrefix, cookieOverrides)

    return {
        trusted: secureCookieStore,
        untrusted: unsecureCookieStore,
    }
}
