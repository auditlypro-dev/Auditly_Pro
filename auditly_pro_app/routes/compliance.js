
const express = require("express");
const crypto = require("crypto");
const { deleteShop } = require("../services/supabase");

const router = express.Router();


// ==========================================
// VERIFY SHOPIFY WEBHOOK HMAC
// ==========================================

function verifyShopifyHmac(req) {

    const secret = process.env.SHOPIFY_API_SECRET;

    if (!secret) {
        console.error("Shopify API secret is missing.");
        return false;
    }

    const hmacHeader =
        req.get("X-Shopify-Hmac-Sha256");

    if (
        typeof hmacHeader !== "string" ||
        !/^[A-Za-z0-9+/]{43}=$/.test(hmacHeader)
    ) {
        return false;
    }

    if (!Buffer.isBuffer(req.body)) {
        return false;
    }

    const calculatedHmac =
        crypto
            .createHmac("sha256", secret)
            .update(req.body)
            .digest();

    const receivedHmac =
        Buffer.from(hmacHeader, "base64");

    if (receivedHmac.length !== calculatedHmac.length) {
        return false;
    }

    return crypto.timingSafeEqual(
        calculatedHmac,
        receivedHmac
    );
}


// ==========================================
// VALIDATE SHOP DOMAIN
// ==========================================

function isValidShopDomain(shop) {

    return (
        typeof shop === "string" &&
        /^[a-z0-9][a-z0-9-]*\.myshopify\.com$/i.test(shop)
    );
}


// ==========================================
// HANDLE SHOPIFY COMPLIANCE WEBHOOKS
// ==========================================

async function handleComplianceWebhook(req, res) {

    if (!verifyShopifyHmac(req)) {

        console.warn("Invalid Shopify webhook HMAC.");

        return res
            .status(401)
            .send("Unauthorized");
    }

    const topic =
        req.get("X-Shopify-Topic");

    let payload;

    try {

        payload = JSON.parse(
            req.body.toString("utf8")
        );

    } catch (error) {

        console.error("Invalid webhook JSON.");

        return res
            .status(400)
            .send("Invalid JSON");
    }

    console.log(
        "Shopify compliance webhook received:",
        topic
    );


    // ------------------------------------------
    // CUSTOMER DATA REQUEST
    // ------------------------------------------

    if (topic === "customers/data_request") {

        console.log(
            "Customer data request received:",
            payload.shop_domain
        );

        // Auditly Pro does not currently
        // store customer or order records.

        return res
            .status(200)
            .send("OK");
    }


    // ------------------------------------------
    // CUSTOMER REDACT
    // ------------------------------------------

    if (topic === "customers/redact") {

        console.log(
            "Customer redaction request received:",
            payload.shop_domain
        );

        // Auditly Pro does not currently
        // store customer or order records.

        return res
            .status(200)
            .send("OK");
    }


    // ------------------------------------------
    // SHOP REDACT
    // ------------------------------------------

    if (topic === "shop/redact") {

        const shop =
            payload.shop_domain;

        if (!isValidShopDomain(shop)) {

            console.error(
                "Invalid shop domain in redaction request."
            );

            return res
                .status(400)
                .send("Invalid shop domain");
        }

        const normalizedShop =
            shop.toLowerCase();

        try {

            await deleteShop(normalizedShop);

            console.log(
                "Shop data deleted:",
                normalizedShop
            );

            return res
                .status(200)
                .send("OK");

        } catch (error) {

            console.error(
                "SHOP REDACTION FAILED:",
                error
            );

            return res
                .status(500)
                .send("Shop deletion failed");
        }
    }


    // ------------------------------------------
    // UNKNOWN COMPLIANCE TOPIC
    // ------------------------------------------

    return res
        .status(200)
        .send("OK");
}


// ==========================================
// ROUTE
// ==========================================

router.post(
    "/",
    express.raw({
        type: "application/json"
    }),
    handleComplianceWebhook
);


module.exports = router;
