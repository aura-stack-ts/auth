import { vi } from "vitest"
import { createClient as createRouterClient } from "@aura-stack/router"
import type { AuthClient } from "@/@types/client.ts"

type RouterClient = ReturnType<typeof createRouterClient<AuthClient>>

const { spies } = vi.hoisted(() => ({
    spies: {
        get: vi.fn<RouterClient["get"]>(),
        post: vi.fn<RouterClient["post"]>(),
        patch: vi.fn<RouterClient["patch"]>(),
        delete: vi.fn<RouterClient["delete"]>(),
    },
}))

vi.mock("@aura-stack/router", async (importOriginal) => {
    const actual = await importOriginal<typeof import("@aura-stack/router")>()

    return {
        ...actual,
        createClient: (...args: Parameters<typeof actual.createClient>) => {
            const client = actual.createClient<AuthClient>(...args)
            const originalGet = client.get
            const originalPost = client.post
            const originalPatch = client.patch
            const originalDelete = client.delete

            const getSpyMethod = async (...methodArgs: Parameters<typeof originalGet>) => {
                spies.get(...methodArgs)
                return originalGet(...methodArgs)
            }
            const postSpyMethod = async (...methodArgs: Parameters<typeof originalPost>) => {
                spies.post(...methodArgs)
                return originalPost(...methodArgs)
            }
            const patchSpyMethod = async (...methodArgs: Parameters<typeof originalPatch>) => {
                spies.patch(...methodArgs)
                return originalPatch(...methodArgs)
            }
            const deleteSpyMethod = async (...methodArgs: Parameters<typeof originalDelete>) => {
                spies.delete(...methodArgs)
                return originalDelete(...methodArgs)
            }

            return new Proxy(client, {
                get(target, property, receiver) {
                    if (property === "get") {
                        return getSpyMethod
                    }
                    if (property === "post") {
                        return postSpyMethod
                    }
                    if (property === "patch") {
                        return patchSpyMethod
                    }
                    if (property === "delete") {
                        return deleteSpyMethod
                    }
                    return Reflect.get(target, property, receiver)
                },
            })
        },
    }
})

export const clientSpy = spies
export const getSpy = spies.get
export const postSpy = spies.post
export const patchSpy = spies.patch
export const deleteSpy = spies.delete

export const clearClientSpies = () => {
    Object.values(spies).forEach((spy) => spy.mockClear())
}
