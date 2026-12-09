import { createServer } from 'node:http'

const api = new URL(process.env.API_BASE_URL)
const siteOrigin = new URL(process.env.DOMAIN_URL).origin
const bracelet = { name: 'ブレスレット', uuid: 'bracelet' }
const earrings = { name: 'イヤリング', uuid: 'earrings' }
const target = { name: 'レディース', uuid: 'women' }
const product = {
    uuid: '11111111-1111-4111-8111-111111111111',
    name: '天然石のブレスレット',
    description: `${'天然石の色に合わせて糸を選び、ひと粒ずつ丁寧に編んでいます。\n'.repeat(14)}お手入れにはやわらかい布をお使いください。`,
    isActive: true,
    isRecommend: false,
    price: 3000,
    category: bracelet,
    target,
    tags: [],
    productImages: ['/image/renewal/wrist.webp', '/image/renewal/stones-pair.webp'].map((apiPath, index) => ({
        apiPath,
        displayOrder: index + 1,
        name: `photo-${index + 1}`,
        uuid: `photo-${index + 1}`,
    })),
    siteDetails: [{ uuid: 'shop-detail', salesSite: { name: 'メルカリShops', uuid: 'shop' }, detailUrl: 'https://example.test/bracelet' }],
}
const other = {
    ...product,
    uuid: '22222222-2222-4222-8222-222222222222',
    name: '小さなイヤリング',
    description: '淡い色の天然石を使ったイヤリングです。',
    category: earrings,
    productImages: [],
    siteDetails: [],
}
const categories = [bracelet, earrings]
const products = [product, other]
const pageInfo = { hasMore: false, nextCursor: '' }
const validUuid = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i

createServer((request, response) => {
    if (request.headers.origin === siteOrigin) {
        response.setHeader('Access-Control-Allow-Origin', siteOrigin)
        response.setHeader('Access-Control-Allow-Headers', 'content-type')
        response.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS')
        response.setHeader('Vary', 'Origin')
    }
    if (request.method === 'OPTIONS') {
        response.writeHead(204).end()
        return
    }

    const url = new URL(request.url, api)
    const responses = {
        '/api/health_check': { message: 'ok' },
        '/api/category': categories,
        '/api/creator': { name: 'とこりり', introduction: '作品を紹介しています。', logo: '', apiPath: '' },
        '/api/target': [target],
    }
    const send = (status, body) => response.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body))

    if (url.pathname === '/api/category/product') {
        const filter = url.searchParams.get('category')
        send(
            200,
            categories
                .filter((category) => filter === 'all' || category.uuid === filter)
                .map((category) => ({ category, pageInfo, products: products.filter((item) => item.category === category) })),
        )
    } else if (url.pathname.startsWith('/api/product/')) {
        const uuid = url.pathname.split('/').at(-1)
        const item = products.find((entry) => entry.uuid === uuid)
        if (item) send(200, item)
        else send(validUuid.test(uuid) ? 404 : 400, {})
    } else if (Object.hasOwn(responses, url.pathname)) {
        send(200, responses[url.pathname])
    } else {
        send(404, {})
    }
}).listen(Number(api.port), api.hostname)
