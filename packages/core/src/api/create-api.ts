import {
    getSession,
    signIn,
    signInCredentials,
    signOut,
    updateSession,
    signUp,
    getProviderTokens,
    getAccessToken,
    refreshUserInfo,
    revokeToken,
    disconnectProvider,
    isProviderConnected,
    sendVerificationEmail,
    verifyEmail,
    forgotPassword,
    resetPassword,
    changePassword,
    changeEmail,
    verifyEmailChange,
    cancelEmailChange,
    sendMagicLink,
    verifyMagicLink,
} from "@/api/index.ts"
import type { ZodObject } from "zod"
import type { InferSchema, RemoveIndexSignature, SchemaTypes, User, Wrap } from "@/@types/index.ts"
import type { RouterGlobalContext } from "@/@types/internal.ts"

import type {
    GetAccessTokenAPI,
    CancelEmailChangeAPI,
    ChangeEmailAPI,
    ChangePasswordAPI,
    DisconnectProviderAPI,
    ForgotPasswordAPI,
    GetProviderTokensAPI,
    GetSessionAPI,
    IsProviderConnectedAPI,
    RefreshUserInfoAPI,
    ResetPasswordAPI,
    RevokeTokenAPI,
    SendMagicLinkAPI,
    SendVerificationEmailAPI,
    SignInAPI,
    SignInCredentialsAPI,
    SignOutAPI,
    SignUpAPI,
    UpdateSessionAPI,
    VerifyEmailAPI,
    VerifyEmailChangeAPI,
    VerifyMagicLinkAPI,
} from "@/@types/api.ts"

type InferSignUp<T> = Wrap<RemoveIndexSignature<InferSchema<T>>>

export type AuthAPI<DefaultUser extends User = User, SignUpPayload extends Record<string, any> = Record<string, any>> = {
    cancelEmailChange: CancelEmailChangeAPI
    changeEmail: ChangeEmailAPI
    changePassword: ChangePasswordAPI
    disconnectProvider: DisconnectProviderAPI
    forgotPassword: ForgotPasswordAPI
    getAccessToken: GetAccessTokenAPI
    getProviderTokens: GetProviderTokensAPI
    getSession: GetSessionAPI<DefaultUser>
    isProviderConnected: IsProviderConnectedAPI
    refreshUserInfo: RefreshUserInfoAPI<DefaultUser>
    resetPassword: ResetPasswordAPI
    revokeToken: RevokeTokenAPI
    sendMagicLink: SendMagicLinkAPI
    sendVerificationEmail: SendVerificationEmailAPI
    signInCredentials: SignInCredentialsAPI
    signIn: SignInAPI
    signOut: SignOutAPI
    signUp: SignUpAPI<SignUpPayload>
    updateSession: UpdateSessionAPI<DefaultUser>
    verifyEmailChange: VerifyEmailChangeAPI
    verifyEmail: VerifyEmailAPI
    verifyMagicLink: VerifyMagicLinkAPI
}

export const createAuthAPI = <DefaultUser extends User = User, SignUpSchema extends SchemaTypes = ZodObject<any>>(
    ctx: RouterGlobalContext<any, any>
): AuthAPI<DefaultUser, InferSignUp<SignUpSchema>> => {
    return {
        /**
         * Retrieves the current session data from the server-side.
         *
         * @param options - Options for the API call, including headers to verify `session_token` cookie.
         * @returns An object containing session data see {@link User}
         */
        getSession: getSession<DefaultUser>(ctx),
        /**
         * Initiates the sign-in flow on the server-side. By default the redirect is automatic, but it can be
         * disabled by setting the `redirect` option to `false`. When redirect is disabled, the API returns the
         * `signInURL` in the response for the client to handle the redirect manually.
         *
         * @param oauth - The OAuth provider to use for sign-in (e.g., "github", "gitlab", "bitbucket").
         * @param options - Optional parameters for the sign-in process, including headers and redirect behavior.
         * @returns The object returned by the API call {@link SignInAPIReturn}
         * @example
         * const response = await api.signIn("github", {
         *   redirectTo: "/dashboard",
         *   request: await getRequest(),
         * })
         */
        signIn: signIn(ctx),
        /**
         * Signs in a user using credentials (`username` and `password`) on the server-side. The credentials must
         * be verified by the `authorize` function provided in the `credentials` configuration option.
         *
         * @param options - Options for the API call, including the credentials payload, headers, and redirect behavior.
         * @returns The object returned by the API call {@link SignInCredentialsAPIReturn}
         * @example
         * const response = await api.signInCredentials({
         *   payload: {
         *     username: "johndoe",
         *     password: "1234567890"
         *   },
         *   redirectTo: "/dashboard",
         *   request: await getRequest(),
         * })
         */
        signInCredentials: signInCredentials(ctx),
        /**
         * Signs up a new user on the server-side. It requires a `payload` with the necessary information for
         * user creation and a callback function configured in `signUp.onCreateUser` to handle the actual user
         * creation logic.
         *
         * @params options - Options for the API call, including the sign-up payload, headers, and redirect behavior.
         * @return The object returned by the API call {@link SignUpAPIReturn}
         * @example
         * const response = await api.signUp({
         *   payload: {
         *     name: "John",
         *     lastName: "Doe",
         *     email: "john.doe@example.com",
         *     password: "1234567890"
         *   },
         *   redirectTo: "/dashboard",
         *   request: await getRequest()
         * })
         */
        signUp: signUp<InferSignUp<SignUpSchema>>(ctx),
        /**
         * Updates the current session on the server-side. It allows partial updates to the session object, such as
         * modifying user fields or extending the session expiry. It implements CSRF Protection by default, for
         * server-side calls it only verifies and validates the CSRF Token, it also provides Double-Submit
         * Cookie protection by requiring the `session_token` cookie to be included in the request headers.
         *
         * @param options - Options for the API call, including the session updates, headers, redirect behavior, and CSRF check bypass.
         * @returns The object returned by the API call {@link UpdateSessionAPIReturn}
         * @example
         * const response = await api.updateSession({
         *   session: {
         *     user: {
         *       name: "John Doe",
         *       email: "john.doe@example.com"
         *     }
         *   },
         *   redirectTo: "/dashboard",
         *   request: await getRequest()
         * })
         */
        updateSession: updateSession<DefaultUser>(ctx),
        /**
         * Retrieves the access token for a specific OAuth provider on the server-side.
         * It implements CSRF Protection by default, for server-side calls it only verifies and validates the CSRF Token,
         * it also provides Double-Submit Cookie protection by requiring the `session_token` cookie to be included in
         * the request headers.
         *
         * @params oauth - The OAuth provider for which to retrieve the access token (e.g., "github", "gitlab", "bitbucket").
         * @params options - Options for the API call, including headers and request object.
         * @example
         * const { success, tokens } = await api.getProviderTokens("github", {
         *    headers: getHeaders()
         * })
         *
         * const { accessToken, refreshToken } = tokens
         */
        getProviderTokens: getProviderTokens(ctx),
        /**
         * Retrieves the access token for a specific OAuth provider on the server-side.
         * It implements CSRF Protection by default, for server-side calls it only verifies and validates the CSRF Token,
         * it also provides Double-Submit Cookie protection by requiring the `session_token` cookie to be included in
         * the request headers.
         *
         * > **NOTE**: This method is based on `getProviderTokens` and it's recommended for simple use cases where only the
         * access token is needed. For more advanced scenarios, consider using `getProviderTokens` directly.
         *
         * @params oauth - The OAuth provider for which to retrieve the access token (e.g., "github", "gitlab", "bitbucket").
         * @params options - Options for the API call, including headers and request object.
         * @example
         * const { success, accessToken } = await api.getAccessToken("github", {
         *    headers: getHeaders()
         * })
         */
        getAccessToken: getAccessToken(ctx),
        /**
         * Refreshes the user profile data from the OAuth provider on the server-side. It makes a request to the
         * `userInfo` endpoint of the specified OAuth provider.
         *
         * @param oauth - The OAuth provider for which to refresh the user profile data (e.g., "github", "gitlab", "bitbucket").
         * @param options - Options for the API call, including headers and request object.
         * @example
         * const { success, session } = await api.refreshUserInfo("github", {
         *    headers: getHeaders()
         * })
         */
        refreshUserInfo: refreshUserInfo<DefaultUser>(ctx),
        /**
         * Revokes the access token for a specific OAuth provider on the server-side. It makes a request to the
         * `revokeToken` endpoint of the specified OAuth provider.
         *
         * @param oauth - The OAuth provider for which to revoke the access token (e.g., "github", "gitlab", "bitbucket").
         * @param options - Options for the API call, including headers and request object.
         * @example
         * const { success, headers } = await api.revokeToken("github", {
         *    headers: getHeaders()
         * })
         * // Use the returned headers to update the response headers in your server-side logic
         * return new Response(null, { status: 200, headers })
         */
        revokeToken: revokeToken(ctx),
        /**
         * Disconnects the OAuth provider for the current session on the server-side. It removes the association
         * between the user's session and the specified OAuth provider.
         * @params oauth - The OAuth provider to disconnect (e.g., "github", "gitlab", "bitbucket").
         * @params options - Options for the API call, including headers and request object.
         * @example
         * const { success, headers } = await api.disconnectProvider("github", {
         *    headers: getHeaders()
         * })
         * // Use the returned headers to update the response headers in your server-side logic
         * return new Response(null, { status: 200, headers })
         */
        disconnectProvider: disconnectProvider(ctx),
        /**
         * Checks if the current session is connected to a specific OAuth provider on the server-side. It verifies
         * the presence of a valid access token for the specified provider in the session.
         *
         * @param oauth - The OAuth provider to check for connection (e.g., "github", "gitlab", "bitbucket").
         * @param options - Options for the API call, including headers and request object.
         * @example
         * const { success, connected } = await api.isProviderConnected("github", {
         *    headers: getHeaders()
         * })
         * if (connected) {
         *    // The session is connected to the GitHub provider
         * }
         */
        isProviderConnected: isProviderConnected(ctx),
        /**
         * Sends a verification email to the specified email address on the server-side.
         *
         * > **NOTE**: This method only works for stateful session strategies, for stateless
         * strategies it will throw an error.
         *
         * @param email - The email address to which the verification email should be sent.
         * @param options - Options for the API call, including headers and request object.
         * @example
         * const { success } = await api.sendVerificationEmail("user@example.com", {
         *   headers: getHeaders()
         * })
         */
        sendVerificationEmail: sendVerificationEmail(ctx),
        /**
         * Verifies an email address using a verification token on the server-side.
         *
         * > **NOTE**: This method only works for stateful session strategies, for stateless
         * strategies it will throw an error.
         *
         * @param token - The verification token received from the email.
         * @example
         * const { success, verified } = await api.verifyEmail("verification-token-here", {
         *   headers: getHeaders(),
         *   redirectTo: "/auth/verified"
         * })
         */
        verifyEmail: verifyEmail(ctx),
        /**
         * Initiates the forgot password flow on the server-side. It sends a password reset email to the specified
         * email address.
         *
         * @param email - The email address to which the password reset email should be sent.
         * @param options - Options for the API call, including headers and request object.
         * @example
         * const { success } = await api.forgotPassword("user@example.com", {
         *   headers: getHeaders()
         * })
         */
        forgotPassword: forgotPassword(ctx),
        /**
         * Resets the password for a user on the server-side. It requires a valid password reset token and the new password.
         *
         * > **NOTE**: This is a complementary method to `forgotPassword` and should be used after the user
         * has received the password reset email and provided a valid token.
         *
         * @param options - Options for the API call, including the reset token, new password, headers, and request object.
         * @example
         * const { success } = await api.resetPassword({
         *   payload: {
         *     token: "reset-token-here",
         *     newPassword: "new-password-here"
         *   }
         * })
         */
        resetPassword: resetPassword(ctx),
        /**
         * Changes the password for a user on the server-side. It requires the current password and the new password.
         *
         * > **NOTE**: This method is intended for authenticated users who want to change their password while logged in.
         *
         * @params options - Options for the API call, including the current password, new password, headers, and request object.
         * @example
         * const { success } = await api.changePassword({
         *   payload: {
         *     currentPassword: "current-password-here",
         *     newPassword: "new-password-here"
         *   },
         * })
         */
        changePassword: changePassword(ctx),
        /**
         * Changes the email address for a user on the server-side. It requires the current password
         * and the new email address.
         *
         * > **NOTE**: This method is intended for authenticated users who want to change their email
         * address while logged in.
         *
         * @params options - Options for the API call, including the current password, new email address, headers, and request object.
         * @example
         * const { success } = await api.changeEmail({
         *   payload: {
         *     currentPassword: "current-password-here",
         *     newEmail: "alice@example.com"
         *   },
         * })
         */
        changeEmail: changeEmail(ctx),
        /**
         * Verifies an email change request on the server-side. It requires a valid email change verification token.
         *
         * > **NOTE**: This method is intended for authenticated users who have requested an email change and
         * received a verification token.
         *
         * @param options - Options for the API call, including the verification token, headers, and request object.
         * @example
         * const { success } = await api.verifyEmailChange({
         *   payload: {
         *     token: "email-change-verification-token-here"
         *   },
         * })
         */
        verifyEmailChange: verifyEmailChange(ctx),
        /**
         * Cancels an email change request on the server-side. It supports two modes of operation:
         * - passing a `payload.token` to cancel the email change request directly (e.g., from a link in an email)
         * - without a token, in which case it cancels the email change request for the currently authenticated user.
         *
         * > **NOTE**: This method is intended for authenticated users who have requested an email change and
         * received a cancellation token or want to cancel the email change request for their own account.
         *
         * @param options - Options for the API call, including the cancellation token (if applicable), headers, and request object.
         * @returns The object returned by the API call {@link CancelEmailChangeAPIReturn}
         * @example
         * // Cancel email change via token (e.g., from a link in an email)
         * const response = await api.cancelEmailChange({
         *   payload: {
         *     token: "email-change-cancellation-token-here"
         *   },
         *   headers: getHeaders()
         * })
         *
         * // Cancel email change via application (for the currently authenticated user)
         * const response = await api.cancelEmailChange({
         *   headers: getHeaders()
         * })
         */
        cancelEmailChange: cancelEmailChange(ctx),
        /**
         * Sends a magic link to the specified email address on the server-side.
         * The magic link allows users to sign in without a password.
         *
         * @param email - The email address to which the magic link should be sent.
         * @param options - Options for the API call, including headers and request object.
         * @returns The object returned by the API call {@link SendMagicLinkAPIReturn}
         * @example
         * const { success } = await api.sendMagicLink("john@example.com", {
         *   headers: getHeaders()
         * })
         */
        sendMagicLink: sendMagicLink(ctx),
        /**
         * Verifies a magic link token on the server-side. It checks the validity of the token and signs in the user if valid.
         *
         * @param token - The magic link token received from the email.
         * @param options - Options for the API call, including headers and request object.
         * @returns The object returned by the API call {@link VerifyMagicLinkAPIReturn}
         * @example
         * const { success } = await api.verifyMagicLink("magic-link-token-here", {
         *   headers: getHeaders()
         * })
         */
        verifyMagicLink: verifyMagicLink(ctx),
        /**
         * Signs out the current session on the server-side. It implements CSRF Protection by default, for
         * server-side calls it only verifies and validates the CSRF Token, it also provides Double-Submit
         * Cookie protection by requiring the `session_token` cookie to be included in the request headers.
         *
         * @param options - Options for the API call, including headers, redirect behavior, and CSRF check bypass.
         * @returns The object returned by the API call {@link SignOutAPIReturn}
         * @example
         * const response = await api.signOut({
         *   redirectTo: "/goodbye",
         *   headers: {
         *     Cookie: "session_token=abc123; csrf_token=def456"
         *   },
         *   // Only set this to true for trusted server-side calls that have already verified the CSRF token
         *   skipCSRFCheck: true
         * })
         */
        signOut: signOut(ctx),
    }
}
