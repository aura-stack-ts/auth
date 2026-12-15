import { vi, type Mock } from "vitest"
import * as router from "@aura-stack/router"
import type { AuthClient } from "@/@types/client.ts"

export async function spyOnRouterClient(): Promise<{
    get: Mock<AuthClient["GET"]>
    post: Mock<AuthClient["POST"]>
}> {
    const get = vi.fn<AuthClient["GET"]>()
    const post = vi.fn<AuthClient["POST"]>()
    const originalCreateClient = router.createClient<AuthClient>

    vi.spyOn(router, "createClient").mockImplementation((config) => {
        const realClient = originalCreateClient(config)
        get.mockImplementation(realClient.get)
        post.mockImplementation(realClient.post)
        return { ...realClient, get, post }
    })

    return { get, post }
}
