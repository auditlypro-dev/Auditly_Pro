
const express = require("express");
const router = express.Router();

const { createClient } = require("@supabase/supabase-js");

const {
    runAudit,
    getShopPolicies
} = require("../services/audit");

const { requireShopifyAuth } = require("../services/shopify-auth");

console.log("🔐 AUDITLY PRO SECURED API FILE");

// ==================================================
// CONFIGURATION
// ==================================================

const SHOPIFY_API_VERSION =
    process.env.SHOPIFY_API_VERSION || "2026-07";

const SHOPIFY_API_KEY =
    process.env.SHOPIFY_API_KEY;

const SHOPIFY_API_SECRET =
    process.env.SHOPIFY_API_SECRET;

const SUPABASE_URL =
    process.env.SUPABASE_URL;

const SUPABASE_SERVICE_ROLE_KEY =
    process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("Auditly Pro database settings are missing.");
}

if (!SHOPIFY_API_KEY || !SHOPIFY_API_SECRET) {
    throw new Error("Shopify app security settings are missing.");
}

const supabase = createClient(
    SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY
);

// ==================================================
// TOKEN REFRESH LOCK
// ==================================================

const refreshLocks = new Map();

// ==================================================
// FIND THE VERIFIED SHOP
// ==================================================

async function getShopRecord(shop) {
    const { data, error } = await supabase
        .from("shops")
        .select("*")
        .eq("shop", shop)
        .limit(1);

    if (error) {
        console.error("Supabase shop lookup failed:", error.message);
        throw new Error("Unable to look up the Shopify store.");
    }

    if (!data || data.length === 0) {
        return null;
    }

    return data[0];
}

// ==================================================
// REFRESH SHOPIFY ACCESS TOKEN
// ==================================================

async function refreshShopifyToken(shop, shopRecord) {
    if (refreshLocks.has(shop)) {
        return await refreshLocks.get(shop);
    }

    const refreshPromise = (async () => {
        if (!shopRecord.refresh_token) {
            throw new Error("No Shopify refresh token is stored.");
        }

        const response = await fetch(
            `https://${shop}/admin/oauth/access_token`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/x-www-form-urlencoded",
                    "Accept": "application/json"
                },
                body: new URLSearchParams({
                    client_id: SHOPIFY_API_KEY,
                    client_secret: SHOPIFY_API_SECRET,
                    grant_type: "refresh_token",
                    refresh_token: shopRecord.refresh_token
                }).toString()
            }
        );

        const tokenData = await response.json();

        if (!response.ok || !tokenData.access_token || !tokenData.refresh_token) {
            console.error("Shopify token refresh failed:", tokenData);
            throw new Error("Shopify could not refresh the store connection.");
        }

        const now = Date.now();
        const expiresIn = Number(tokenData.expires_in);

        if (!Number.isFinite(expiresIn) || expiresIn <= 0) {
            throw new Error("Shopify returned an invalid token expiration.");
        }

        const expiresAt = new Date(
            now + expiresIn * 1000
        ).toISOString();

        const refreshTokenExpiresAt =
            tokenData.refresh_token_expires_in
                ? new Date(
                    now +
                    Number(tokenData.refresh_token_expires_in) * 1000
                ).toISOString()
                : shopRecord.refresh_token_expires_at;

        const { error } = await supabase
            .from("shops")
            .update({
                access_token: tokenData.access_token,
                refresh_token: tokenData.refresh_token,
                expires_at: expiresAt,
                refresh_token_expires_at: refreshTokenExpiresAt,
                updated_at: new Date().toISOString()
            })
            .eq("shop", shop);

        if (error) {
            console.error("Unable to save refreshed token:", error.message);
            throw new Error("Unable to save the refreshed Shopify connection.");
        }

        console.log("Shopify access token refreshed.");

        return tokenData.access_token;
    })();

    refreshLocks.set(shop, refreshPromise);

    try {
        return await refreshPromise;
    } finally {
        refreshLocks.delete(shop);
    }
}

// ==================================================
// GET A VALID SHOPIFY ACCESS TOKEN
// ==================================================

async function getValidAccessToken(shop, shopRecord) {
    if (!shopRecord || !shopRecord.access_token) {
        throw new Error("No Shopify access token is stored.");
    }

    if (!shopRecord.expires_at) {
        throw new Error("The Shopify token expiration is missing. Reconnect the app.");
    }

    const expirationTime = new Date(shopRecord.expires_at).getTime();

    if (!Number.isFinite(expirationTime)) {
        throw new Error("The Shopify token expiration is invalid.");
    }

    const refreshBuffer = 5 * 60 * 1000;

    if (Date.now() < expirationTime - refreshBuffer) {
        return shopRecord.access_token;
    }

    return await refreshShopifyToken(shop, shopRecord);
}

// ==================================================
// SHOPIFY GRAPHQL REQUEST
// ==================================================

async function shopifyGraphQL(shop, accessToken, query, variables = {}) {
    const response = await fetch(
        `https://${shop}/admin/api/${SHOPIFY_API_VERSION}/graphql.json`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json",
                "X-Shopify-Access-Token": accessToken
            },
            body: JSON.stringify({
                query,
                variables
            })
        }
    );

    const data = await response.json();

    if (!response.ok) {
        console.error("Shopify GraphQL HTTP error:", response.status);
        throw new Error("Shopify could not complete the store request.");
    }

    if (data.errors) {
        console.error("Shopify GraphQL errors:", data.errors);
        throw new Error("Shopify returned an error while processing the request.");
    }

    return data;
}

// ==================================================
// STORE INFORMATION
// GET /api/store
// ==================================================

router.get(
    "/store",
    requireShopifyAuth,
    async (req, res) => {
        try {
            const shop = req.shopifyShop;
            const shopRecord = await getShopRecord(shop);

            if (!shopRecord) {
                return res.status(404).json({
                    success: false,
                    error: "Shop not found. Connect Shopify first."
                });
            }

            const accessToken = await getValidAccessToken(
                shop,
                shopRecord
            );

            const query = `
                query {
                    shop {
                        id
                        name
                        email
                        myshopifyDomain
                        primaryDomain {
                            host
                            url
                        }
                        currencyCode
                        timezoneAbbreviation
                    }
                }
            `;

            const shopifyData = await shopifyGraphQL(
                shop,
                accessToken,
                query
            );

            return res.json({
                success: true,
                shop: shopifyData.data.shop
            });

        } catch (error) {
            console.error("Store information error:", error);

            return res.status(500).json({
                success: false,
                error: "Unable to retrieve Shopify store information."
            });
        }
    }
);

// ==================================================
// RUN STORE AUDIT
// POST /api/audit
// ==================================================

router.post(
    "/audit",
    requireShopifyAuth,
    async (req, res) => {
        try {
            const shop = req.shopifyShop;
            console.log("Starting authenticated audit for:", shop);

            const shopRecord = await getShopRecord(shop);

            if (!shopRecord) {
                return res.status(404).json({
                    success: false,
                    error: "Shop not found. Connect Shopify first."
                });
            }

            const accessToken = await getValidAccessToken(
                shop,
                shopRecord
            );

             const audit = await runAudit(
    shop,
    accessToken
);

// Save the completed audit to historical records.
try {
    const { error: historyError } = await supabase
        .from("audit_history")
        .insert({
            shop: shop,
            audit_date: audit.auditDate,
            score: audit.score,
            total_products: audit.summary.totalProducts,
            products_with_issues: audit.summary.productsWithIssues,
            policies_found: audit.summary.policiesFound,
            policies_missing: audit.summary.policiesMissing
        });

    if (historyError) {
        console.error(
            "Unable to save audit history:",
            historyError.message
        );
    } else {
        console.log("Audit history saved:", shop);
    }

} catch (historyError) {
    console.error(
        "Audit history saving failed:",
        historyError.message
    );
}

console.log("Store audit completed:", shop);

return res.json(audit);

        } catch (error) {
            console.error("Audit error:", error);

            return res.status(500).json({
                success: false,
                error: "Unable to complete the store audit."
            });
        }
    }
);
// ==================================================
// AUDIT HISTORY
// GET /api/audit-history?period=7d
// ==================================================

router.get(
    "/audit-history",
    requireShopifyAuth,
    async (req, res) => {
        try {
            const shop = req.shopifyShop;

            const period = String(
                req.query.period || "30d"
            );

            const allowedPeriods = [
                "7d",
                "30d",
                "1m",
                "6m",
                "1y",
                "all"
            ];

            if (!allowedPeriods.includes(period)) {
                return res.status(400).json({
                    success: false,
                    error: "Invalid audit history period."
                });
            }

            let startDate = null;

            if (period !== "all") {
                startDate = new Date();

                switch (period) {
                    case "7d":
                        startDate.setDate(
                            startDate.getDate() - 7
                        );
                        break;

                    case "30d":
                        startDate.setDate(
                            startDate.getDate() - 30
                        );
                        break;

                    case "1m":
                        startDate.setMonth(
                            startDate.getMonth() - 1
                        );
                        break;

                    case "6m":
                        startDate.setMonth(
                            startDate.getMonth() - 6
                        );
                        break;

                    case "1y":
                        startDate.setFullYear(
                            startDate.getFullYear() - 1
                        );
                        break;
                }
            }

            let history = [];
            let page = 0;
            const pageSize = 1000;

            while (true) {
                let query = supabase
                    .from("audit_history")
                    .select(`
                        audit_date,
                        score,
                        total_products,
                        products_with_issues,
                        policies_found,
                        policies_missing
                    `)
                    .eq("shop", shop)
                    .order("audit_date", {
                        ascending: true
                    })
                    .range(
                        page * pageSize,
                        (page + 1) * pageSize - 1
                    );

                if (startDate) {
                    query = query.gte(
                        "audit_date",
                        startDate.toISOString()
                    );
                }

                const {
                    data,
                    error
                } = await query;

                if (error) {
                    console.error(
                        "Audit history retrieval failed:",
                        error.message
                    );

                    throw new Error(
                        "Unable to retrieve audit history."
                    );
                }

                history.push(...(data || []));

                if (!data || data.length < pageSize) {
                    break;
                }

                page++;
            }

            return res.json({
                success: true,
                shop,
                period,
                history
            });

        } catch (error) {
            console.error(
                "Audit history error:",
                error
            );

            return res.status(500).json({
                success: false,
                error: "Unable to retrieve audit history."
            });
        }
    }
);
// ==================================================
// SHOPIFY GRANTED SCOPES
// GET /api/shopify/scopes
// ==================================================

router.get(
    "/shopify/scopes",
    requireShopifyAuth,
    async (req, res) => {
        try {
            const shop = req.shopifyShop;
            const shopRecord = await getShopRecord(shop);

            if (!shopRecord) {
                return res.status(404).json({
                    success: false,
                    error: "Shop not found. Connect Shopify first."
                });
            }

            const accessToken = await getValidAccessToken(
                shop,
                shopRecord
            );

            const query = `
                query {
                    currentAppInstallation {
                        accessScopes {
                            handle
                            description
                        }
                    }
                }
            `;

            const shopifyData = await shopifyGraphQL(
                shop,
                accessToken,
                query
            );

            const accessScopes =
                shopifyData.data?.currentAppInstallation?.accessScopes || [];

            const scopeHandles = accessScopes.map(
                scope => scope.handle
            );

            return res.json({
                success: true,
                shop,
                readLegalPolicies: scopeHandles.includes(
                    "read_legal_policies"
                ),
                totalScopes: accessScopes.length,
                scopes: accessScopes
            });

        } catch (error) {
            console.error("Shopify scope check failed:", error);

            return res.status(500).json({
                success: false,
                error: "Unable to retrieve Shopify granted scopes."
            });
        }
    }
);

// ==================================================
// DEBUG - CURRENT VERIFIED SHOP ONLY
// GET /api/debug
// ==================================================

router.get(
    "/debug",
    requireShopifyAuth,
    async (req, res) => {
        try {
            const shop = req.shopifyShop;
            const shopRecord = await getShopRecord(shop);

            if (!shopRecord) {
                return res.status(404).json({
                    success: false,
                    error: "Shop not found."
                });
            }

            return res.json({
                success: true,
                shop: {
                    shop: shopRecord.shop,
                    installed_at: shopRecord.installed_at,
                    updated_at: shopRecord.updated_at,
                    expires_at: shopRecord.expires_at,
                    refresh_token_expires_at:
                        shopRecord.refresh_token_expires_at
                }
            });

        } catch (error) {
            console.error("Debug request failed:", error);

            return res.status(500).json({
                success: false,
                error: "Unable to retrieve store diagnostics."
            });
        }
    }
);

// ==================================================
// COMPLIANCE AUDIT AVAILABILITY
// GET /api/compliance-status
// ==================================================

router.get(
    "/compliance-status",
    requireShopifyAuth,
    async (req, res) => {

        try {

            const shop = req.shopifyShop;

            const shopRecord = await getShopRecord(shop);

            if (!shopRecord) {

                return res.status(404).json({

                    success: false,
                    available: false,
                    error: "Shop record not found."

                });

            }

            const accessToken =
                await getValidAccessToken(shop, shopRecord);

            const policyResult =
                await getShopPolicies(shop, accessToken);

            return res.json({

                success: true,
                available: policyResult.available

            });

        } catch (error) {

            console.error(
                "Compliance status check error:",
                error
            );

            return res.status(500).json({

                success: false,
                available: false,
                error: "Unable to check compliance audit availability."

            });

        }

    }
);

// ==================================================
// SHOPIFY CONNECTION STATUS
// GET /api/shop-status
// ==================================================

router.get(
    "/shop-status",
    requireShopifyAuth,
    async (req, res) => {
        try {
            const shop = req.shopifyShop;
            const shopRecord = await getShopRecord(shop);

            if (!shopRecord) {
                return res.status(404).json({
                    connected: false,
                    success: false,
                    error: "Shop not found. Connect Shopify first."
                });
            }

            await getValidAccessToken(
                shop,
                shopRecord
            );

            return res.json({
                connected: true,
                success: true,
                shop
            });

        } catch (error) {
            console.error("Shopify connection check failed:", error);

            return res.status(500).json({
                connected: false,
                success: false,
                error: "Unable to verify the Shopify connection."
            });
        }
    }
);

// ==================================================
// API HEALTH CHECK
// GET /api/test
//
// Public health check. Does not reveal store information.
// ==================================================

router.get(
    "/test",
    (req, res) => {
        return res.json({
            success: true,
            message: "Auditly Pro API is working",
            architecture: "Supabase → Shopify API",
            shopifyApiVersion: SHOPIFY_API_VERSION
        });
    }
);

// ==================================================
// EXPORT
// ==================================================

module.exports = router;
