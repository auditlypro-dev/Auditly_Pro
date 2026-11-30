
// ==========================================
// Auditly Pro - Secure Shopify Authentication
// ==========================================

const express = require("express");
const router = express.Router();
const crypto = require("crypto");

const {
    saveShop
} = require("../services/supabase");

const {
    verifyShopifySession,
    isValidShop
} = require("../services/shopify-auth");

// ==========================================
// ENVIRONMENT VARIABLES
// ==========================================

const SHOPIFY_API_KEY =
    process.env.SHOPIFY_API_KEY;

const SHOPIFY_API_SECRET =
    process.env.SHOPIFY_API_SECRET;

const HOST =
    (process.env.HOST || "").replace(/\/+$/, "");

const SCOPES =
    process.env.SCOPES;

// ==========================================
// TEMPORARY OAUTH STATE STORAGE
// ==========================================

const oauthStates = new Map();

// ==========================================
// VERIFY SHOPIFY OAUTH CALLBACK HMAC
// ==========================================

function verifyOAuthHmac(queryString) {
    const params = new URLSearchParams(queryString);
    const receivedHmac = params.get("hmac");

    if (
        !receivedHmac ||
        !/^[a-f0-9]{64}$/i.test(receivedHmac)
    ) {
        return false;
    }

    const entries = Array.from(params.entries());

    // Reject duplicate parameters.
    const keys = entries.map(([key]) => key);

    if (new Set(keys).size !== keys.length) {
        return false;
    }

    const message = entries
        .filter(([key]) => key !== "hmac")
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, value]) => `${key}=${value}`)
        .join("&");

    const calculatedHmac = crypto
        .createHmac("sha256", SHOPIFY_API_SECRET)
        .update(message)
        .digest("hex");

    const received = Buffer.from(receivedHmac, "hex");
    const calculated = Buffer.from(calculatedHmac, "hex");

    return (
        received.length === calculated.length &&
        crypto.timingSafeEqual(received, calculated)
    );
}

// ==========================================
// VERIFY OAUTH CALLBACK TIMESTAMP
// ==========================================

function isRecentTimestamp(timestamp) {
    if (!/^\d+$/.test(String(timestamp || ""))) {
        return false;
    }

    const requestTime = Number(timestamp);
    const currentTime = Math.floor(Date.now() / 1000);

    return (
        Number.isSafeInteger(requestTime) &&
        Math.abs(currentTime - requestTime) <= 300
    );
}

// ==========================================
// CHECK REQUIRED CONFIGURATION
// ==========================================

function hasShopifyConfiguration() {
    return !!(
        SHOPIFY_API_KEY &&
        SHOPIFY_API_SECRET &&
        HOST &&
        SCOPES
    );
}

// ==========================================
// CALCULATE TOKEN EXPIRATION
// ==========================================

function getTokenExpiration(tokenData) {
    const expiresIn = Number(tokenData.expires_in);

    if (
        !Number.isFinite(expiresIn) ||
        expiresIn <= 0
    ) {
        throw new Error("Invalid access token expiration.");
    }

    const now = Date.now();

    const expiresAt = new Date(
        now + expiresIn * 1000
    ).toISOString();

    let refreshTokenExpiresAt = null;

    if (tokenData.refresh_token_expires_in != null) {
        const refreshExpiresIn =
            Number(tokenData.refresh_token_expires_in);

        if (
            !Number.isFinite(refreshExpiresIn) ||
            refreshExpiresIn <= 0
        ) {
            throw new Error("Invalid refresh token expiration.");
        }

        refreshTokenExpiresAt = new Date(
            now + refreshExpiresIn * 1000
        ).toISOString();
    }

    return {
        expiresAt,
        refreshTokenExpiresAt
    };
}

// ==========================================
// TEST ROUTE
// ==========================================

router.get("/hello", (req, res) => {
    res.send("HELLO FROM AUDITLY PRO AUTHENTICATION");
});

// ==========================================
// SHOPIFY INSTALL ROUTE
// GET /auth/install?shop=store.myshopify.com
// ==========================================

router.get("/install", (req, res) => {
    const shop = String(req.query.shop || "")
        .trim()
        .toLowerCase();

    if (!isValidShop(shop)) {
        return res.status(400).send(
            "Invalid Shopify shop name."
        );
    }

    if (!hasShopifyConfiguration()) {
        console.error(
            "Shopify authentication configuration is missing."
        );

        return res.status(500).send(
            "Auditly Pro is missing required Shopify configuration."
        );
    }

    const state = crypto
        .randomBytes(32)
        .toString("hex");

    oauthStates.set(state, {
        shop,
        created: Date.now()
    });

    const tenMinutes = 10 * 60 * 1000;

    for (const [savedState, stateData] of oauthStates.entries()) {
        if (Date.now() - stateData.created > tenMinutes) {
            oauthStates.delete(savedState);
        }
    }

    const redirectUri =
        `${HOST}/auth/callback`;

    const installUrl =
        `https://${shop}/admin/oauth/authorize` +
        `?client_id=${encodeURIComponent(SHOPIFY_API_KEY)}` +
        `&scope=${encodeURIComponent(SCOPES)}` +
        `&redirect_uri=${encodeURIComponent(redirectUri)}` +
        `&state=${encodeURIComponent(state)}`;

    console.log(
        "Shopify installation started for:",
        shop
    );

    return res.redirect(installUrl);
});

// ==========================================
// SHOPIFY OAUTH CALLBACK
// GET /auth/callback
// ==========================================

router.get("/callback", async (req, res) => {
    const shop = String(req.query.shop || "")
        .trim()
        .toLowerCase();

    const code = String(req.query.code || "").trim();
    const state = String(req.query.state || "").trim();
    const timestamp = req.query.timestamp;

    if (
        !shop ||
        !code ||
        !state ||
        !isValidShop(shop)
    ) {
        return res.status(400).send(
            "Shopify connection failed. Invalid callback information."
        );
    }

    if (!hasShopifyConfiguration()) {
        return res.status(500).send(
            "Auditly Pro is missing required Shopify configuration."
        );
    }

    // Verify that Shopify signed this callback.
    if (!verifyOAuthHmac(req.originalUrl.split("?")[1] || "")) {
        console.error(
            "Shopify OAuth callback HMAC verification failed."
        );

        return res.status(403).send(
            "Shopify connection could not be verified."
        );
    }

    // Reject old or future callback timestamps.
    if (!isRecentTimestamp(timestamp)) {
        console.error(
            "Shopify OAuth callback timestamp is invalid."
        );

        return res.status(403).send(
            "Shopify connection request expired. Please try again."
        );
    }

    // Verify the original installation request.
    const savedState = oauthStates.get(state);

    if (!savedState) {
        return res.status(403).send(
            "Shopify connection expired. Please connect again."
        );
    }

    if (
        savedState.shop !== shop ||
        Date.now() - savedState.created > 10 * 60 * 1000
    ) {
        oauthStates.delete(state);

        return res.status(403).send(
            "Shopify connection could not be verified. Please try again."
        );
    }

    // State can only be used once.
    oauthStates.delete(state);

    try {
        console.log(
            "Exchanging Shopify authorization code for tokens:",
            shop
        );

        const tokenBody = new URLSearchParams({
            client_id: SHOPIFY_API_KEY,
            client_secret: SHOPIFY_API_SECRET,
            code,
            expiring: "1"
        }).toString();

        const response = await fetch(
            `https://${shop}/admin/oauth/access_token`,
            {
                method: "POST",
                headers: {
                    "Content-Type":
                        "application/x-www-form-urlencoded",
                    "Accept": "application/json"
                },
                body: tokenBody
            }
        );

        const tokenData = await response.json();

        if (!response.ok) {
            console.error(
                "Shopify authorization-code exchange failed:",
                response.status
            );

            return res.status(500).send(
                "Shopify could not complete the connection. Please try again."
            );
        }

        if (
            !tokenData.access_token ||
            !tokenData.refresh_token
        ) {
            console.error(
                "Shopify did not return the required expiring tokens."
            );

            return res.status(500).send(
                "Shopify did not return the required connection information."
            );
        }

        const {
            expiresAt,
            refreshTokenExpiresAt
        } = getTokenExpiration(tokenData);

        await saveShop(
            shop,
            tokenData.access_token,
            tokenData.refresh_token,
            expiresAt,
            refreshTokenExpiresAt
        );

        console.log(
            "Shopify store successfully saved:",
            shop
        );

        return res.redirect(
            `/dashboard?shop=${encodeURIComponent(shop)}`
        );

    } catch (error) {
        console.error(
            "Shopify OAuth or Supabase error:",
            error.message
        );

        return res.status(500).send(
            "Auditly Pro could not complete the Shopify connection. Please try again."
        );
    }
});

// ==========================================
// SHOPIFY EMBEDDED APP TOKEN EXCHANGE
// ==========================================

router.post("/token-exchange", async (req, res) => {
    try {
        const authorization =
            req.headers.authorization || "";

        const match = authorization.match(
            /^Bearer\s+(.+)$/i
        );

        if (!match) {
            res.set(
                "X-Shopify-Retry-Invalid-Session-Request",
                "1"
            );

            return res.status(401).json({
                success: false,
                error: "Shopify authentication token missing."
            });
        }

        // Verify signature and required Shopify session claims.
        const verified = verifyShopifySession(match[1]);
        const shop = verified.shop;

        console.log(
            "Shopify session verified:",
            shop
        );

        const tokenBody = new URLSearchParams({
            client_id: SHOPIFY_API_KEY,
            client_secret: SHOPIFY_API_SECRET,

            grant_type:
                "urn:ietf:params:oauth:grant-type:token-exchange",

            subject_token: match[1],

            subject_token_type:
                "urn:ietf:params:oauth:token-type:id_token",

            requested_token_type:
                "urn:shopify:params:oauth:token-type:offline-access-token",

            expiring: "1"
        }).toString();

        const response = await fetch(
            `https://${shop}/admin/oauth/access_token`,
            {
                method: "POST",
                headers: {
                    "Content-Type":
                        "application/x-www-form-urlencoded",
                    "Accept": "application/json"
                },
                body: tokenBody
            }
        );

        const tokenData = await response.json();

        if (response.status === 400) {
            res.set(
                "X-Shopify-Retry-Invalid-Session-Request",
                "1"
            );

            return res.status(401).json({
                success: false,
                error: "Shopify session expired. Please retry."
            });
        }

        if (!response.ok) {
            console.error(
                "Shopify token exchange failed:",
                response.status
            );

            return res.status(500).json({
                success: false,
                error: "Shopify token exchange failed."
            });
        }

        if (
            !tokenData.access_token ||
            !tokenData.refresh_token
        ) {
            return res.status(500).json({
                success: false,
                error: "Shopify did not return the required tokens."
            });
        }

        const {
            expiresAt,
            refreshTokenExpiresAt
        } = getTokenExpiration(tokenData);

        await saveShop(
            shop,
            tokenData.access_token,
            tokenData.refresh_token,
            expiresAt,
            refreshTokenExpiresAt
        );

        console.log(
            "New expiring Shopify tokens saved:",
            shop
        );

        return res.json({
            success: true,
            shop,
            scope: tokenData.scope || null
        });

    } catch (error) {
        console.error(
            "Shopify token exchange verification failed:",
            error.message
        );

        res.set(
            "X-Shopify-Retry-Invalid-Session-Request",
            "1"
        );

        return res.status(401).json({
            success: false,
            error: "Shopify authentication failed."
        });
    }
});

// ==========================================
// AUTHENTICATION TEST
// ==========================================

router.get("/test", (req, res) => {
    res.json({
        success: true,
        message: "Auditly Pro authentication system is working.",
        architecture: "Shopify OAuth → Supabase",
        expiringTokens: true
    });
});

// ==========================================
// EXPORT ROUTER
// ==========================================

module.exports = router;
