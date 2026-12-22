
// ==========================================
// AUDITLY PRO DASHBOARD JAVASCRIPT
// ==========================================

document.addEventListener("DOMContentLoaded", () => {

    console.log("🚀 Auditly Pro dashboard.js loaded");

    console.log(
        "Shopify App Bridge:",
        window.shopify
    );

    // ==========================================
    // ELEMENTS
    // ==========================================

    const statusElement =
        document.getElementById("status");

    const shopElement =
        document.getElementById("shop");

    const subscriptionElement =
        document.getElementById("subscription");

    const resultsElement =
        document.getElementById("audit-results");

    const complianceStatusElement =
        document.getElementById("compliance-status");

    const connectButton =
        document.getElementById("connect-shopify");

    const trialButton =
        document.getElementById("start-trial");

    const auditButton =
        document.getElementById("run-audit");

    // ==========================================
    // GET SHOP PARAMETER
    // ==========================================

    const params =
        new URLSearchParams(window.location.search);

    const shop =
        params.get("shop");

    console.log(
        "Shop parameter:",
        shop
    );

    // ==========================================
    // HTML ESCAPE
    // ==========================================

    function escapeHtml(value) {

        if (
            value === null ||
            value === undefined
        ) {
            return "";
        }

        return String(value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");

    }

    // ==========================================
    // CHECK SERVER STATUS
    // ==========================================

    async function checkServerStatus() {

        if (!statusElement) {
            return;
        }

        try {

            const response =
                await fetch("/api/test");

            if (!response.ok) {

                throw new Error(
                    `Server returned ${response.status}`
                );

            }

            const data =
                await response.json();

            console.log(
                "Server status:",
                data
            );

            statusElement.innerHTML =
                "🟢 Online";

        } catch (error) {

            console.error(
                "Server status error:",
                error
            );

            statusElement.innerHTML =
                "🔴 Offline";

        }

    }

    // ==========================================
    // CHECK SHOPIFY CONNECTION
    // ==========================================

    async function checkShopifyConnection() {

        if (!shopElement) {
            return;
        }

        if (!shop) {

            shopElement.innerHTML =
                "⚠️ Shopify store not connected";

            return;

        }

        try {

            const response =
                await fetch(
                    `/api/shop-status?shop=${encodeURIComponent(shop)}`
                );

            if (!response.ok) {

                throw new Error(
                    `Shop status returned ${response.status}`
                );

            }

            const data =
                await response.json();

            console.log(
                "Shopify connection:",
                data
            );

            if (
                data.connected === true ||
                data.success === true
            ) {

                shopElement.innerHTML =
                    `🟢 Connected: ${escapeHtml(
                        data.shop || shop
                    )}`;

            } else {

                shopElement.innerHTML =
                    "🔴 Shopify store not connected";

            }

        } catch (error) {

            console.error(
                "Shopify connection error:",
                error
            );

            shopElement.innerHTML =
                `🟡 ${escapeHtml(shop)}`;

        }

    }

    // ==========================================
    // CHECK COMPLIANCE AUDIT AVAILABILITY
    // ==========================================

    async function checkComplianceAvailability() {

        if (!complianceStatusElement) {
            return;
        }

        if (!shop) {

            complianceStatusElement.innerHTML =
                "⚠️ Connect your Shopify store first.";

            return;

        }

        complianceStatusElement.innerHTML =
            "🔄 Checking compliance audit availability...";

        try {

            const response =
                await fetch(
                    `/api/compliance-status?shop=${encodeURIComponent(shop)}`
                );

            if (!response.ok) {

                throw new Error(
                    `Compliance status returned ${response.status}`
                );

            }

            const data =
                await response.json();

            console.log(
                "Compliance audit availability:",
                data
            );

            if (data.success !== true) {

                throw new Error(
                    "Unable to verify compliance availability."
                );

            }

            if (data.available === true) {

                complianceStatusElement.innerHTML =
                    "🟢 Available — Your store can be checked for compliance issues.";

            } else {

                complianceStatusElement.innerHTML =
                    "🟡 Currently unavailable — Shopify policy access could not be confirmed.";

            }

        } catch (error) {

            console.error(
                "Compliance availability error:",
                error
            );

            complianceStatusElement.innerHTML =
                "🟡 Unable to verify compliance audit availability.";

        }

    }

    // ==========================================
    // CHECK SUBSCRIPTION
    // ==========================================

    async function checkSubscription() {

        if (!subscriptionElement) {
            return;
        }

        if (!shop) {

            subscriptionElement.innerHTML =
                "⚠️ Connect your Shopify store first.";

            if (trialButton) {
                trialButton.style.display = "";
            }

            return;

        }

        try {

            const response =
                await fetch(
                    `/billing/status?shop=${encodeURIComponent(shop)}`
                );

            if (!response.ok) {

                throw new Error(
                    `Billing status returned ${response.status}`
                );

            }

            const data =
                await response.json();

            console.log(
                "Subscription status:",
                data
            );

            if (
                data.active === true ||
                data.subscribed === true
            ) {

                subscriptionElement.innerHTML =
                    "🟢 Auditly Pro subscription active";

                if (trialButton) {
                    trialButton.style.display = "none";
                }

            } else {

                subscriptionElement.innerHTML =
                    "🟡 No active subscription";

                if (trialButton) {
                    trialButton.style.display = "";
                }

            }

        } catch (error) {

            console.error(
                "Subscription status error:",
                error
            );

            subscriptionElement.innerHTML =
                "🟡 Subscription status unavailable";

            if (trialButton) {
                trialButton.style.display = "";
            }

        }

    }

    // ==========================================
    // CONNECT SHOPIFY STORE
    // ==========================================

    function connectShopify() {

        console.log("Connect Shopify clicked");

        let storeName = shop;

        if (!storeName) {

            storeName = prompt(
                "Enter your Shopify store address:\nExample: your-store.myshopify.com"
            );

        }

        if (!storeName) {
            return;
        }

        storeName = storeName
            .trim()
            .toLowerCase()
            .replace(/^https?:\/\//, "")
            .replace(/\/.*$/, "");

        const validShop =
            /^[a-z0-9][a-z0-9-]*\.myshopify\.com$/.test(storeName);

        if (!validShop) {

            alert(
                "Invalid Shopify store address.\n\nPlease enter an address like:\nyour-store.myshopify.com"
            );

            return;

        }

        window.location.href =
            `/auth/install?shop=${encodeURIComponent(storeName)}`;

    }

    // ==========================================
    // START FREE TRIAL
    // ==========================================

    async function startTrial() {

        console.log("Start free trial clicked");

        if (!shop) {

            alert(
                "Please connect your Shopify store first."
            );

            return;

        }

        if (trialButton) {

            trialButton.disabled = true;

            trialButton.innerText =
                "Opening Shopify Billing...";

        }

        try {

            const response =
                await fetch(
                    "/billing/upgrade",
                    {
                        method: "POST"
                    }
                );

            const data =
                await response.json();

            if (!response.ok || !data.success) {

                throw new Error(
                    data.error ||
                    "Unable to open Shopify Billing."
                );

            }

            if (data.alreadySubscribed) {

                if (subscriptionElement) {

                    subscriptionElement.innerHTML =
                        "🟢 Auditly Pro subscription active";

                }

                if (trialButton) {
                    trialButton.style.display = "none";
                }

                return;

            }

            if (!data.pricingUrl) {

                throw new Error(
                    "Shopify did not provide a pricing page address."
                );

            }

            window.open(
                data.pricingUrl,
                "_top"
            );

        } catch (error) {

            console.error(
                "Billing error:",
                error
            );

            alert(
                error.message ||
                "Unable to open Shopify Billing."
            );

            if (trialButton) {

                trialButton.disabled = false;

                trialButton.innerText =
                    "🚀 Start 7-Day Free Trial";

            }

        }

    }

    
    // ==========================================
    // RENDER FINDINGS
    // ==========================================

    function renderFindings(findings) {

        if (!resultsElement) {
            return;
        }

        if (
            !Array.isArray(findings) ||
            findings.length === 0
        ) {
            return;
        }

        const productGroups = new Map();
        const generalFindings = [];

        // ======================================
        // ORGANIZE FINDINGS BY PRODUCT
        // ======================================

        findings.forEach((finding) => {

            if (typeof finding === "string") {

                generalFindings.push({
                    message: finding,
                    category: "General",
                    severity: "info"
                });

                return;

            }

            if (!finding || typeof finding !== "object") {
                return;
            }

            const productId = finding.productId;
            const productTitle = finding.productTitle;

            if (productId && productTitle) {

                if (!productGroups.has(productId)) {

                    productGroups.set(productId, {
                        title: productTitle,
                        id: productId,
                        issues: []
                    });

                }

                productGroups.get(productId).issues.push(finding);

            } else {

                generalFindings.push(finding);

            }

        });

        // ======================================
        // RENDER PRODUCT FINDINGS
        // ======================================

        let productFindingsHtml = "";

        const validShop =
            typeof shop === "string" &&
            /^[a-z0-9][a-z0-9-]*\.myshopify\.com$/i.test(shop);

        productGroups.forEach((product) => {

            // Extract numeric Shopify product ID
            const idMatch =
                String(product.id).match(
                    /(?:gid:\/\/shopify\/Product\/)?(\d+)$/
                );

            let productLink = "";

            if (validShop && idMatch) {

                const productUrl =
                    `https://${shop}/admin/products/${idMatch[1]}`;

                productLink = `

                    <a
                        href="${escapeHtml(productUrl)}"
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        View product in Shopify ↗
                    </a>

                `;

            }

            const issuesHtml =
                product.issues.map((finding) => {

                    const category =
                        finding.category || "General";

                    const severity =
                        finding.severity || "info";

                    const message =
                        finding.message ||
                        finding.description ||
                        finding.issue ||
                        finding.title ||
                        "Issue Found";

                    return `

                        <div class="finding">

                            <strong>
                                ⚠️ ${escapeHtml(message)}
                            </strong>

                            <br>

                            <small>
                                Category:
                                ${escapeHtml(category)}
                            </small>

                            <br>

                            <small>
                                Severity:
                                ${escapeHtml(severity)}
                            </small>

                        </div>

                    `;

                }).join("");

            productFindingsHtml += `

                <div class="finding">

                    <h4>
                        📦 ${escapeHtml(product.title)}
                    </h4>

                    ${issuesHtml}

                    ${productLink}

                </div>

            `;

        });

        // ======================================
        // RENDER GENERAL / STORE-WIDE FINDINGS
        // ======================================

        const generalFindingsHtml =
            generalFindings.map((finding) => {

                const category =
                    finding.category || "General";

                const severity =
                    finding.severity || "info";

                const message =
                    finding.message ||
                    finding.description ||
                    finding.issue ||
                    finding.title ||
                    "Issue Found";

                return `

                    <div class="finding">

                        <strong>
                            ⚠️ ${escapeHtml(message)}
                        </strong>

                        <br>

                        <small>
                            Category:
                            ${escapeHtml(category)}
                        </small>

                        <br>

                        <small>
                            Severity:
                            ${escapeHtml(severity)}
                        </small>

                    </div>

                `;

            }).join("");

        // ======================================
        // DISPLAY RESULTS
        // ======================================

        resultsElement.innerHTML += `

            <div class="audit-section">

                <h3>Issues Found</h3>

                ${
                    productFindingsHtml
                        ? `
                            <h4>Product Issues</h4>
                            ${productFindingsHtml}
                          `
                        : ""
                }

                ${
                    generalFindingsHtml
                        ? `
                            <h4>Store-Wide Issues</h4>
                            ${generalFindingsHtml}
                          `

    // ==========================================
    // RENDER FINDINGS
    // ==========================================

    function renderFindings(findings) {

        if (!resultsElement) {
            return;
        }

        if (
            !Array.isArray(findings) ||
            findings.length === 0
        ) {
            return;
        }

        const productGroups = new Map();
        const generalFindings = [];

        // ======================================
        // ORGANIZE FINDINGS BY PRODUCT
        // ======================================

        findings.forEach((finding) => {

            if (typeof finding === "string") {

                generalFindings.push({
                    message: finding,
                    category: "General",
                    severity: "info"
                });

                return;

            }

            if (!finding || typeof finding !== "object") {
                return;
            }

            const productId = finding.productId;
            const productTitle = finding.productTitle;

            if (productId && productTitle) {

                if (!productGroups.has(productId)) {

                    productGroups.set(productId, {
                        title: productTitle,
                        id: productId,
                        imageUrl: finding.productImage || null,
                        imageAlt: finding.productImageAlt || productTitle,
                        issues: []
                    });

                }

                const product =
                    productGroups.get(productId);

                // Preserve image information
                // if it is available on a finding.

                if (
                    !product.imageUrl &&
                    finding.productImage
                ) {

                    product.imageUrl =
                        finding.productImage;

                    product.imageAlt =
                        finding.productImageAlt || productTitle;

                }

                product.issues.push(finding);

            } else {

                generalFindings.push(finding);

            }

        });

        // ======================================
        // RENDER PRODUCT FINDINGS
        // ======================================

        let productFindingsHtml = "";

        const validShop =
            typeof shop === "string" &&
            /^[a-z0-9][a-z0-9-]*\.myshopify\.com$/i.test(shop);

        productGroups.forEach((product) => {

            // Extract numeric Shopify product ID

            const idMatch =
                String(product.id).match(
                    /(?:gid:\/\/shopify\/Product\/)?(\d+)$/
                );

            let productLink = "";

            let productPreview = "";

            if (validShop && idMatch) {

                const productUrl =
                    `https://${shop}/admin/products/${idMatch[1]}`;

                // Use actual Shopify featured image
                // as the clickable product link.

                if (
                    typeof product.imageUrl === "string" &&
                    /^https:\/\//i.test(product.imageUrl)
                ) {

                    productPreview = `

                        <a
                            href="${escapeHtml(productUrl)}"
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label="View ${escapeHtml(product.title)} in Shopify"
                            style="
                                display: inline-block;
                                margin: 8px 0 12px;
                            "
                        >

                            <img
                                src="${escapeHtml(product.imageUrl)}"
                                alt="${escapeHtml(product.imageAlt || product.title)}"
                                loading="lazy"
                                style="
                                    width: 90px;
                                    height: 90px;
                                    object-fit: contain;
                                    border-radius: 8px;
                                    border: 1px solid #dddddd;
                                    background: #ffffff;
                                    display: block;
                                "
                            >

                        </a>

                    `;

                } else {

                    // Fallback when no product image exists.

                    productLink = `

                        <a
                            href="${escapeHtml(productUrl)}"
                            target="_blank"
                            rel="noopener noreferrer"
                        >
                            View product in Shopify ↗
                        </a>

                    `;

                }

            }

            const issuesHtml =
                product.issues.map((finding) => {

                    const category =
                        finding.category || "General";

                    const severity =
                        finding.severity || "info";

                    const message =
                        finding.message ||
                        finding.description ||
                        finding.issue ||
                        finding.title ||
                        "Issue Found";

                    return `

                        <div class="finding">

                            <strong>
                                ⚠️ ${escapeHtml(message)}
                            </strong>

                            <br>

                            <small>
                                Category:
                                ${escapeHtml(category)}
                            </small>

                            <br>

                            <small>
                                Severity:
                                ${escapeHtml(severity)}
                            </small>

                        </div>

                    `;

                }).join("");

            productFindingsHtml += `

                <div class="finding">

                    <h4>
                        📦 ${escapeHtml(product.title)}
                    </h4>

                    ${productPreview}

                    ${issuesHtml}

                    ${productLink}

                </div>

            `;

        });

        // ======================================
        // RENDER GENERAL / STORE-WIDE FINDINGS
        // ======================================

        const generalFindingsHtml =
            generalFindings.map((finding) => {

                const category =
                    finding.category || "General";

                const severity =
                    finding.severity || "info";

                const message =
                    finding.message ||
                    finding.description ||
                    finding.issue ||
                    finding.title ||
                    "Issue Found";

                return `

                    <div class="finding">

                        <strong>
                            ⚠️ ${escapeHtml(message)}
                        </strong>

                        <br>

                        <small>
                            Category:
                            ${escapeHtml(category)}
                        </small>

                        <br>

                        <small>
                            Severity:
                            ${escapeHtml(severity)}
                        </small>

                    </div>

                `;

            }).join("");

        // ======================================
        // DISPLAY RESULTS
        // ======================================

        resultsElement.innerHTML += `

            <div class="audit-section">

                <h3>Issues Found</h3>

                ${
                    productFindingsHtml
                        ? `
                            <h4>Product Issues</h4>
                            ${productFindingsHtml}
                          `
                        : ""
                }

                ${
                    generalFindingsHtml
                        ? `
                            <h4>Store-Wide Issues</h4>
                            ${generalFindingsHtml}
                          `
                        : ""
                }

            </div>

        `;

    }

    // ==========================================
    // RENDER RECOMMENDATIONS
    // ==========================================

    function renderRecommendations(recommendations) {

        if (!resultsElement) {
            return;
        }

        if (
            !Array.isArray(recommendations) ||
            recommendations.length === 0
        ) {
            return;
        }

        const recommendationsHtml =
            recommendations.map((recommendation) => {

                if (typeof recommendation === "string") {

                    return `

                        <div class="recommendation">

                            <strong>
                                💡 Recommendation
                            </strong>

                            <p>
                                ${escapeHtml(recommendation)}
                            </p>

                        </div>

                    `;

                }

                const title =
                    recommendation.title ||
                    recommendation.name ||
                    recommendation.recommendation ||
                    "Recommendation";

                const description =
                    recommendation.description ||
                    recommendation.message ||
                    recommendation.details ||
                    "";

                const priority =
                    recommendation.priority || "";

                const category =
                    recommendation.category || "";

                return `

                    <div class="recommendation">

                        <strong>
                            💡
                            ${escapeHtml(title)}
                        </strong>

                        ${
                            priority
                                ? `
                                    <br>

                                    <small>
                                        Priority:
                                        ${escapeHtml(priority)}
                                    </small>
                                  `
                                : ""
                        }

                        ${
                            category
                                ? `
                                    <br>

                                    <small>
                                        Category:
                                        ${escapeHtml(category)}
                                    </small>
                                  `
                                : ""
                        }

                        ${
                            description
                                ? `
                                    <p>
                                        ${escapeHtml(description)}
                                    </p>
                                  `
                                : ""
                        }

                    </div>

                `;

            }).join("");

        resultsElement.innerHTML += `

            <div class="audit-section">

                <h3>Recommendations</h3>

                ${recommendationsHtml}

            </div>

        `;

    }

    // ==========================================
    // RENDER AUDIT RESULTS
    // ==========================================

    function renderAuditResults(data) {

        if (!resultsElement) {
            return;
        }

        resultsElement.innerHTML = "";

        if (!data) {

            resultsElement.innerHTML = `

                <div class="audit-section">

                    <h3>Audit Results</h3>

                    <p>No audit results were returned.</p>

                </div>

            `;

            return;

        }

        // ==========================================
        // AUDIT SCORE
        // ==========================================

        const score =
            data.score ??
            data.auditScore ??
            data.overallScore;

        if (
            score !== undefined &&
            score !== null
        ) {

            resultsElement.innerHTML += `

                <div class="audit-section">

                    <h2>
                        Audit Score:
                        ${escapeHtml(score)}/100
                    </h2>

                    ${
                        data.rating
                            ? `
                                <p>
                                    <strong>Rating:</strong>
                                    ${escapeHtml(data.rating)}
                                </p>
                              `
                            : ""
                    }

                </div>

            `;

        }

        // ==========================================
        // SUMMARY
        // ==========================================
if (
            data.summary &&
            typeof data.summary === "object"
        ) {

            const summary = data.summary;

            // Update Compliance Audit Status

            if (complianceStatusElement) {

                if (
                    summary.complianceAuditAvailable === true
                ) {

                    complianceStatusElement.innerHTML =
                        "🟢 Available — Your store can be checked for compliance issues.";

                } else {

                    complianceStatusElement.innerHTML =
                        "🟡 Currently unavailable — Shopify policy access could not be confirmed.";

                }

            }

            resultsElement.innerHTML += `

                <div class="audit-section">

                    <h3>Summary</h3>

                    <p>
                        <strong>Total Products:</strong>
                        ${escapeHtml(summary.totalProducts ?? 0)}
                    </p>

                    <p>
                        <strong>Products With Issues:</strong>
                        ${escapeHtml(summary.productsWithIssues ?? 0)}
                    </p>

                    <p>
                        <strong>Policies Found:</strong>
                        ${escapeHtml(summary.policiesFound ?? 0)}
                    </p>

                    <p>
                        <strong>Policies Missing:</strong>
                        ${escapeHtml(summary.policiesMissing ?? 0)}
                    </p>

                </div>

            `;

        } else if (data.summary) {

            resultsElement.innerHTML += `

                <div class="audit-section">

                    <h3>Summary</h3>

                    <p>
                        ${escapeHtml(data.summary)}
                    </p>

                </div>

            `;

        }

        // ==========================================
        // FINDINGS
        // ==========================================

        renderFindings(
            data.findings ||
            data.issues ||
            []
        );

        // ==========================================
        // RECOMMENDATIONS
        // ==========================================

        renderRecommendations(
            data.recommendations ||
            data.recommendation ||
            []
        );

        // ==========================================
        // FALLBACK
        // ==========================================

        if (
            (!Array.isArray(data.findings) ||
                data.findings.length === 0) &&

            (!Array.isArray(data.issues) ||
                data.issues.length === 0) &&

            (!Array.isArray(data.recommendations) ||
                data.recommendations.length === 0) &&

            (!Array.isArray(data.recommendation) ||
                data.recommendation.length === 0) &&

            !data.summary &&

            score === undefined
        ) {

            resultsElement.innerHTML += `

                <div class="audit-section">

                    <h3>Audit Results</h3>

                    <pre>
${escapeHtml(
    JSON.stringify(data, null, 2)
)}
                    </pre>

                </div>

            `;

        }

    }

    // ==========================================
    // RUN STORE AUDIT
    // ==========================================

    async function runStoreAudit() {

        console.log(
            "🔍 Run Store Audit clicked"
        );

        if (!shop) {

            alert(
                "Please connect your Shopify store first."
            );

            return;

        }

        if (auditButton) {

            auditButton.disabled = true;

            auditButton.innerText =
                "🔍 Running Audit...";

        }

        if (resultsElement) {

            resultsElement.innerHTML = `

                <div class="audit-section">

                    <h3>Store Audit</h3>

                    <p>
                        🔄 Analyzing your Shopify store...
                    </p>

                </div>

            `;

        }

        try {

            const response =
                await fetch(
                    `/api/audit?shop=${encodeURIComponent(shop)}`,
                    {
                        method: "POST"
                    }
                );

            if (!response.ok) {

                throw new Error(
                    `Audit request returned ${response.status}`
                );

            }

            const data =
                await response.json();

            console.log(
                "Audit results:",
                data
            );

            if (data.success === false) {

                throw new Error(
                    data.error ||
                    "The audit could not be completed."
                );

            }

            renderAuditResults(data);

        } catch (error) {

            console.error(
                "Store audit error:",
                error
            );

            if (resultsElement) {

                resultsElement.innerHTML = `

                    <div class="audit-section">

                        <h3>Audit Error</h3>

                        <p>
                            ❌
                            ${escapeHtml(
                                error.message ||
                                "Unable to run the store audit."
                            )}
                        </p>

                    </div>

                `;

            }

        } finally {

            if (auditButton) {

                auditButton.disabled = false;

                auditButton.innerText =
                    "🔍 Run Store Audit";

            }

        }

                    }

    // ==========================================
    // BUTTON EVENTS
    // ==========================================

    if (connectButton) {

        connectButton.addEventListener(
            "click",
            connectShopify
        );

    }

    if (trialButton) {

        trialButton.addEventListener(
            "click",
            startTrial
        );

    }

    if (auditButton) {

        auditButton.addEventListener(
            "click",
            runStoreAudit
        );

    }

    // ==========================================
    // INITIALIZE DASHBOARD
    // ==========================================

    async function initializeDashboard() {

        try {

            console.log(
                "🔐 Starting Shopify token exchange..."
            );

            const response =
                await fetch(
                    "/auth/token-exchange",
                    {
                        method: "POST"
                    }
                );

            if (!response.ok) {

                console.warn(
                    "⚠️ Shopify token exchange was not completed:",
                    response.status
                );

            } else {

                const data =
                    await response.json();

                console.log(
                    "✅ Shopify token exchange:",
                    data
                );

            }

        } catch (error) {

            console.warn(
                "⚠️ Shopify token exchange error:",
                error
            );

        }

        await checkServerStatus();

        await checkShopifyConnection();

        await checkComplianceAvailability();

        await checkSubscription();

        console.log(
            "✅ Auditly Pro dashboard initialized"
        );

    }

    initializeDashboard();

});

                        
