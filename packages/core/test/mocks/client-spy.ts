import { vi } from "vitest"
import { createClient as createRouterClient } from "@aura-stack/router"
import type { AuthClient } from "@/@types/client.ts"

type RouterClient = ReturnType<typeof createRouterClient<AuthClient>>

type HttpMethod = "get" | "post" | "patch" | "delete"

type RouterClientSpies = {
    [Method in HttpMethod]: ReturnType<typeof vi.fn<RouterClient[Method]>>
}

const { spies } = vi.hoisted(() => ({
    spies: {
        get: vi.fn(),
        post: vi.fn(),
        patch: vi.fn(),
        delete: vi.fn(),
    },
}))

vi.mock("@aura-stack/router", async (importOriginal) => {
    const actual = await importOriginal<typeof import("@aura-stack/router")>()

    return {
        ...actual,

        createClient: (...args: Parameters<typeof actual.createClient>) => {
            const client = actual.createClient<AuthClient>(...args)

            return new Proxy(client, {
                get(target, property, receiver) {
                    if (typeof property === "string" && property in spies) {
                        const method = property as HttpMethod
                        const original = Reflect.get(target, property, receiver)

                        return async (...methodArgs: unknown[]) => {
                            spies[method](...methodArgs)
                            return original.apply(target, methodArgs)
                        }
                    }

                    return Reflect.get(target, property, receiver)
                },
            })
        },
    }
})

export const clientSpy = spies as unknown as RouterClientSpies

export const clearClientSpies = () => {
    Object.values(clientSpy).forEach((spy) => spy.mockClear())
}
