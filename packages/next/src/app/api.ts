import { headers } from "next/headers"
import type { AuthInstance, Session, User } from "@aura-stack/react"
import type {
    NextSignInCredentials,
    NextSignInReturn,
    NextSignOutReturn,
    NextUpdateSessionOptions,
    NextUpdateSessionReturn,
    NextAPI,
    NextSignUpReturn,
    NextSendVerificationEmailReturn,
    NextVerifyEmailReturn,
    NextForgotPasswordReturn,
    NextResetPasswordReturn,
    NextChangePasswordReturn,
    NextChangeEmailReturn,
    NextVerifyEmailChangeReturn,
    NextCancelEmailChangeReturn,
    NextSendMagicLinkReturn,
    NextVerifyMagicLinkReturn,
} from "@/@types/api"
import type {
    GetSessionAPIOptions,
    SignInAPIOptions,
    SignOutAPIOptions,
    LiteralUnion,
    BuiltInOAuthProvider,
    SignInCredentialsAPIOptions,
    GetProviderTokensAPIOptions,
    AccessTokenAPIOptions,
    SignUpAPIOptions,
    RefreshUserInfoAPIOptions,
    RevokeTokenAPIOptions,
    DisconnectProviderAPIOptions,
    ProviderConnectedAPIOptions,
    SendVerificationEmailAPIOptions,
    VerifyEmailAPIOptions,
    ForgotPasswordAPIOptions,
    ResetPasswordAPIOptions,
    ChangePasswordAPIOptions,
    ChangeEmailAPIOptions,
    VerifyEmailChangeAPIOptions,
    CancelEmailChangeAPIOptions,
    SendMagicLinkAPIOptions,
    VerifyMagicLinkAPIOptions,
    SchemaTypes,
} from "@aura-stack/react/types"
import type { zod } from "@aura-stack/react/identity/zod"
import { redirectIfRequired, setCookies } from "./redirect-if-required"

export const getSession = <DefaultUser extends User = User>({ api }: AuthInstance<DefaultUser>) => {
    return async (options?: GetSessionAPIOptions): Promise<Session<DefaultUser> | null> => {
        try {
            const session = await api.getSession({
                ...options,
                headers: await headers(),
            })
            if (!session.success) {
                return null
            }
            return session.session
        } catch {
            console.error("[error:server] getSession - Failed to retrieve session")
            return null
        }
    }
}

export const signIn = <DefaultUser extends User = User>({ api }: AuthInstance<DefaultUser>) => {
    return async <Options extends SignInAPIOptions>(
        provider: LiteralUnion<BuiltInOAuthProvider>,
        options?: Options
    ): Promise<NextSignInReturn<Options>> => {
        const output = await api.signIn(provider, {
            headers: await headers(),
            ...options,
            redirect: false,
        })
        return redirectIfRequired<NextSignInReturn<Options>>({ options, output })
    }
}

export const signInCredentials = <DefaultUser extends User = User>({ api }: AuthInstance<DefaultUser>) => {
    return async <Options extends SignInCredentialsAPIOptions>(options: Options): Promise<NextSignInCredentials<Options>> => {
        const output = await api.signInCredentials({
            headers: await headers(),
            ...options,
            redirect: false,
        })
        return redirectIfRequired<NextSignInCredentials<Options>>({ options, output })
    }
}

export const updateSession = <DefaultUser extends User = User>({ api }: AuthInstance<DefaultUser>) => {
    return async <Options extends NextUpdateSessionOptions<DefaultUser>>(
        options: Options
    ): Promise<NextUpdateSessionReturn<Options, DefaultUser>> => {
        const output = await api.updateSession({
            headers: await headers(),
            ...options,
            redirect: false,
            session: options.session,
        })
        return redirectIfRequired<NextUpdateSessionReturn<Options, DefaultUser>>({ options, output })
    }
}

export const getProviderTokens = <DefaultUser extends User = User>({ api }: AuthInstance<DefaultUser>) => {
    return async (oauth: LiteralUnion<BuiltInOAuthProvider>, options?: GetProviderTokensAPIOptions) => {
        return await api.getProviderTokens(oauth, { headers: await headers(), ...options })
    }
}

export const getAccessToken = <DefaultUser extends User = User>({ api }: AuthInstance<DefaultUser>) => {
    return async (oauth: LiteralUnion<BuiltInOAuthProvider>, options?: AccessTokenAPIOptions) => {
        return await api.getAccessToken(oauth, { headers: await headers(), ...options })
    }
}

export const signOut = <DefaultUser extends User = User>({ api }: AuthInstance<DefaultUser>) => {
    return async <Options extends SignOutAPIOptions>(options?: Partial<Options>): Promise<NextSignOutReturn<Options>> => {
        const output = await api.signOut({
            headers: await headers(),
            ...options,
            redirect: false,
        })
        return redirectIfRequired<NextSignOutReturn<Options>>({ options, output })
    }
}

export const signUp = <DefaultUser extends User = User>({ api }: AuthInstance<DefaultUser>) => {
    return async <Options extends SignUpAPIOptions>(options: Options): Promise<NextSignUpReturn<Options>> => {
        const output = await api.signUp({
            headers: await headers(),
            ...options,
            redirect: false,
        })
        return redirectIfRequired<NextSignUpReturn<Options>>({ options, output })
    }
}

export const sendVerificationEmail = <DefaultUser extends User = User>({ api }: AuthInstance<DefaultUser>) => {
    return async <Options extends SendVerificationEmailAPIOptions = SendVerificationEmailAPIOptions>(
        email: string,
        options?: Options
    ): Promise<NextSendVerificationEmailReturn<Options>> => {
        const output = await api.sendVerificationEmail(email, {
            headers: await headers(),
            ...options,
            redirect: false,
        })
        return redirectIfRequired<NextSendVerificationEmailReturn<Options>>({ options, output })
    }
}

export const verifyEmail = <DefaultUser extends User = User>({ api }: AuthInstance<DefaultUser>) => {
    return async <Options extends VerifyEmailAPIOptions = VerifyEmailAPIOptions>(
        token: string,
        options?: Options
    ): Promise<NextVerifyEmailReturn<Options>> => {
        const output = await api.verifyEmail(token, {
            headers: await headers(),
            ...options,
            redirect: false,
        })
        return redirectIfRequired<NextVerifyEmailReturn<Options>>({ options, output })
    }
}

export const forgotPassword = <DefaultUser extends User = User>({ api }: AuthInstance<DefaultUser>) => {
    return async <Options extends ForgotPasswordAPIOptions = ForgotPasswordAPIOptions>(
        email: string,
        options?: Options
    ): Promise<NextForgotPasswordReturn<Options>> => {
        const output = await api.forgotPassword(email, {
            headers: await headers(),
            ...options,
            redirect: false,
        })
        return redirectIfRequired<NextForgotPasswordReturn<Options>>({ options, output })
    }
}

export const resetPassword = <DefaultUser extends User = User>({ api }: AuthInstance<DefaultUser>) => {
    return async <Options extends ResetPasswordAPIOptions>(options: Options): Promise<NextResetPasswordReturn<Options>> => {
        const output = await api.resetPassword({
            headers: await headers(),
            ...options,
            redirect: false,
        })
        return redirectIfRequired<NextResetPasswordReturn<Options>>({ options, output })
    }
}

export const changePassword = <DefaultUser extends User = User>({ api }: AuthInstance<DefaultUser>) => {
    return async <Options extends ChangePasswordAPIOptions>(options: Options): Promise<NextChangePasswordReturn<Options>> => {
        const output = await api.changePassword({
            headers: await headers(),
            ...options,
            redirect: false,
        })
        return redirectIfRequired<NextChangePasswordReturn<Options>>({ options, output })
    }
}

export const changeEmail = <DefaultUser extends User = User>({ api }: AuthInstance<DefaultUser>) => {
    return async <Options extends ChangeEmailAPIOptions>(options: Options): Promise<NextChangeEmailReturn<Options>> => {
        const output = await api.changeEmail({
            headers: await headers(),
            ...options,
            redirect: false,
        })
        return redirectIfRequired<NextChangeEmailReturn<Options>>({ options, output })
    }
}

export const verifyEmailChange = <DefaultUser extends User = User>({ api }: AuthInstance<DefaultUser>) => {
    return async <Options extends VerifyEmailChangeAPIOptions>(
        options: Options
    ): Promise<NextVerifyEmailChangeReturn<Options>> => {
        const output = await api.verifyEmailChange({
            headers: await headers(),
            ...options,
            redirect: false,
        })
        return redirectIfRequired<NextVerifyEmailChangeReturn<Options>>({ options, output })
    }
}

export const cancelEmailChange = <DefaultUser extends User = User>({ api }: AuthInstance<DefaultUser>) => {
    return async <Options extends CancelEmailChangeAPIOptions>(
        options: Options
    ): Promise<NextCancelEmailChangeReturn<Options>> => {
        const output = await api.cancelEmailChange({
            headers: await headers(),
            ...options,
            redirect: false,
        })
        return redirectIfRequired<NextCancelEmailChangeReturn<Options>>({ options, output })
    }
}

export const sendMagicLink = <DefaultUser extends User = User>({ api }: AuthInstance<DefaultUser>) => {
    return async <Options extends SendMagicLinkAPIOptions = SendMagicLinkAPIOptions>(
        email: string,
        options?: Options
    ): Promise<NextSendMagicLinkReturn<Options>> => {
        const output = await api.sendMagicLink(email, {
            headers: await headers(),
            ...options,
            redirect: false,
        })
        return redirectIfRequired<NextSendMagicLinkReturn<Options>>({ options, output })
    }
}

export const verifyMagicLink = <DefaultUser extends User = User>({ api }: AuthInstance<DefaultUser>) => {
    return async <Options extends VerifyMagicLinkAPIOptions = VerifyMagicLinkAPIOptions>(
        token: string,
        options?: Options
    ): Promise<NextVerifyMagicLinkReturn<Options>> => {
        const output = await api.verifyMagicLink(token, {
            headers: await headers(),
            ...options,
            redirect: false,
        })
        return redirectIfRequired<NextVerifyMagicLinkReturn<Options>>({ options, output })
    }
}

export const refreshUserInfo = <DefaultUser extends User = User>({ api }: AuthInstance<DefaultUser>) => {
    return async <Options extends RefreshUserInfoAPIOptions>(oauth: LiteralUnion<BuiltInOAuthProvider>, options?: Options) => {
        const refresh = await api.refreshUserInfo(oauth, {
            headers: await headers(),
            ...options,
        })
        await setCookies(refresh.headers)
        return refresh
    }
}

export const revokeToken = <DefaultUser extends User = User>({ api }: AuthInstance<DefaultUser>) => {
    return async <Options extends RevokeTokenAPIOptions>(oauth: LiteralUnion<BuiltInOAuthProvider>, options?: Options) => {
        const revoke = await api.revokeToken(oauth, {
            headers: await headers(),
            ...options,
        })
        await setCookies(revoke.headers)
        return revoke
    }
}

export const disconnectProvider = <DefaultUser extends User = User>({ api }: AuthInstance<DefaultUser>) => {
    return async <Options extends DisconnectProviderAPIOptions>(oauth: LiteralUnion<BuiltInOAuthProvider>, options?: Options) => {
        const disconnect = await api.disconnectProvider(oauth, {
            headers: await headers(),
            ...options,
        })
        await setCookies(disconnect.headers)
        return disconnect
    }
}

export const isProviderConnected = <DefaultUser extends User = User>({ api }: AuthInstance<DefaultUser>) => {
    return async <Options extends ProviderConnectedAPIOptions>(oauth: LiteralUnion<BuiltInOAuthProvider>, options?: Options) => {
        return await api.isProviderConnected(oauth, {
            headers: await headers(),
            ...options,
        })
    }
}

export const api = <DefaultUser extends User = User, SignUpSchema extends SchemaTypes = zod.ZodObject<any>>(
    config: AuthInstance<DefaultUser, SignUpSchema>
): NextAPI<DefaultUser, SignUpSchema> => {
    return {
        getSession: getSession<DefaultUser>(config),
        signIn: signIn<DefaultUser>(config),
        signInCredentials: signInCredentials<DefaultUser>(config),
        updateSession: updateSession<DefaultUser>(config),
        getProviderTokens: getProviderTokens<DefaultUser>(config),
        getAccessToken: getAccessToken<DefaultUser>(config),
        signOut: signOut<DefaultUser>(config),
        signUp: signUp<DefaultUser>(config),
        refreshUserInfo: refreshUserInfo<DefaultUser>(config),
        revokeToken: revokeToken<DefaultUser>(config),
        disconnectProvider: disconnectProvider<DefaultUser>(config),
        isProviderConnected: isProviderConnected<DefaultUser>(config),
        sendVerificationEmail: sendVerificationEmail<DefaultUser>(config),
        verifyEmail: verifyEmail<DefaultUser>(config),
        forgotPassword: forgotPassword<DefaultUser>(config),
        resetPassword: resetPassword<DefaultUser>(config),
        changePassword: changePassword<DefaultUser>(config),
        changeEmail: changeEmail<DefaultUser>(config),
        verifyEmailChange: verifyEmailChange<DefaultUser>(config),
        cancelEmailChange: cancelEmailChange<DefaultUser>(config),
        sendMagicLink: sendMagicLink<DefaultUser>(config),
        verifyMagicLink: verifyMagicLink<DefaultUser>(config),
    }
}
