interface APIResponseOptions extends Record<string, unknown> {
    headers: Headers
    success: boolean
    status?: number
}

export const toAPIResponse = <Return>({ success, headers, status, ...content }: APIResponseOptions): Return => {
    return {
        success,
        headers,
        ...content,
        toResponse: () => {
            return Response.json({ success, ...content }, { headers, status: status ?? 200 })
        },
    } as Return
}
