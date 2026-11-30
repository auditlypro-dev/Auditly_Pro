
const jwt = require("jsonwebtoken");

// ==================================================
// AUDITLY PRO - SHOPIFY SECURITY CHECK
// ==================================================

function isValidShop(shop) {
    return (
        typeof shop === "string" &&
        /^[a-z0-9][a-z0-9-]*\.myshopify\.com$/i.test(shop)
    );
}


// ==================================================
// VERIFY SHOPIFY SESSION TOKEN
// ==================================================

function verifyShopifySession(token) {
    const apiKey = process.env.SHOPIFY_API_KEY;
    const apiSecret = process.env.SHOPIFY_API_SECRET;

    if (!apiKey || !apiSecret) {
        throw new Error(
            "Shopify security settings are missing."
        );
    }

    if (!token) {
        throw new Error(
            "Shopify session token is missing."
        );
    }

    const payload = jwt.verify(
        token,
        apiSecret,
        {
            algorithms: ["HS256"],
            audience: apiKey
        }
    );

    const now = Math.floor(Date.now() / 1000);

    if (
        typeof payload.exp !== "number" ||
        payload.exp <= now
    ) {
        throw new Error(
            "Shopify session token has expired."
        );
    }

    if (
        typeof payload.nbf !== "number" ||
        payload.nbf > now
    ) {
        throw new Error(
            "Shopify session token is not yet valid."
        );
    }

    if (
        typeof payload.sub !== "string" ||
        !payload.sub
    ) {
        throw new Error(
            "Shopify user information is missing."
        );
    }

    if (
        typeof payload.iss !== "string" ||
        typeof payload.dest !== "string"
    ) {
        throw new Error(
            "Shopify store information is missing."
        );
    }

    let issuer;
    let destination;

    try {
        issuer = new URL(payload.iss);
        destination = new URL(payload.dest);
    } catch {
        throw new Error(
            "Shopify store address is invalid."
        );
    }

    if (
        issuer.protocol !== "https:" ||
        destination.protocol !== "https:" ||
        issuer.hostname !== destination.hostname ||
        issuer.port ||
        destination.port ||
        destination.pathname !== "/" ||
        destination.search ||
        destination.hash
    ) {
        throw new Error(
            "Shopify store identity could not be verified."
        );
    }

    const shop = destination.hostname.toLowerCase();

    if (!isValidShop(shop)) {
        throw new Error(
            "Invalid Shopify store domain."
        );
    }

    return {
        shop,
        payload
    };
}


// ==================================================
// PROTECT APP REQUESTS
// ==================================================

function requireShopifyAuth(req, res, next) {
    try {
        const authorization =
            req.headers.authorization || "";

        const match =
            authorization.match(/^Bearer\s+(.+)$/i);

        if (!match) {
            throw new Error(
                "Shopify authorization is required."
            );
        }

        const verified =
            verifyShopifySession(match[1]);

        const requestedShop =
            req.query.shop ||
            req.body?.shop;

        if (
            requestedShop &&
            (
                typeof requestedShop !== "string" ||
                requestedShop.toLowerCase() !== verified.shop
            )
        ) {
            return res.status(403).json({
                success: false,
                error:
                    "The requested store does not match the verified Shopify store."
            });
        }

        req.shopifyShop = verified.shop;
        req.shopifyUserId = verified.payload.sub;

        next();

    } catch (error) {
        res.set(
            "X-Shopify-Retry-Invalid-Session-Request",
            "1"
        );

        return res.status(401).json({
            success: false,
            error:
                "Shopify session verification failed. Please reload the app."
        });
    }
}


// ==================================================
// EXPORT
// ==================================================

module.exports = {
    verifyShopifySession,
    requireShopifyAuth,
    isValidShop
};
