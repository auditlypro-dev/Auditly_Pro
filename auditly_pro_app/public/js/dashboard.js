
// ==========================================
// AUDITLY PRO
// PREMIUM DASHBOARD JAVASCRIPT
// ==========================================

document.addEventListener("DOMContentLoaded", () => {

    console.log("🚀 Auditly Pro dashboard loaded");

    // ==========================================
    // ELEMENTS
    // ==========================================

    const statusElement =
        document.getElementById("status");

    const shopElement =
        document.getElementById("shop");

    const connectStatus =
        document.getElementById("connect-status");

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

    const promotionButton =
        document.getElementById("promotion-audit");

    // ==========================================
    // SHOP PARAMETER
    // ==========================================

    const params =
        new URLSearchParams(window.location.search);

    const shop =
        params.get("shop");

    console.log("Shop parameter:", shop);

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
    // SERVER STATUS
    // ==========================================

    async function checkServerStatus() {

        if (!statusElement) return;

        try {

            const response =
                await fetch("/api/test");

            if (!response.ok) {
                throw new Error(
                    `Server returned ${response.status}`
                );
            }

            await response.json();

            statusElement.innerHTML =
                "System Online";

        } catch (error) {

            console.error("Server status:", error);

            statusElement.innerHTML =
                "Server Offline";
        }
    }

    // ==========================================
    // SHOPIFY CONNECTION
    // ==========================================

    async function checkShopifyConnection() {

        if (!shopElement) return;

        if (!shop) {

            shopElement.innerHTML =
                "Shopify Store Not Connected";

            if (connectStatus) {
                connectStatus.innerHTML =
                    "Connect your Shopify store to begin.";
            }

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

            console.log("Shopify connection:", data);

            if (
                data.connected === true ||
                data.success === true
            ) {

                const storeName =
                    data.shop || shop;

                shopElement.innerHTML =
                    `🟢 ${escapeHtml(storeName)}`;

                if (connectStatus) {

                    connectStatus.innerHTML =
                        `🟢 Connected: ${escapeHtml(storeName)}`;
                }

            } else {

                shopElement.innerHTML =
                    "Shopify Not Connected";

                if (connectStatus) {

                    connectStatus.innerHTML =
                        "🔴 Shopify connection not confirmed.";
                }
            }

        } catch (error) {

            console.error("Shopify connection:", error);

            shopElement.innerHTML =
                `🟡 ${escapeHtml(shop)}`;

            if (connectStatus) {

                connectStatus.innerHTML =
                    `🟡 ${escapeHtml(shop)}`;
            }
        }
    }

    // ==========================================
    // COMPLIANCE AVAILABILITY
    // ==========================================

    async function checkComplianceAvailability() {

        if (!complianceStatusElement) return;

        if (!shop) {

            complianceStatusElement.innerHTML =
                "Connect your Shopify store first.";

            return;
        }

        complianceStatusElement.innerHTML =
            "Checking compliance availability...";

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
                "Compliance availability:",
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

            console.error("Compliance status:", error);

            complianceStatusElement.innerHTML =
                "🟡 Unable to verify compliance availability.";
        }
    }

    // ==========================================
    // SUBSCRIPTION
    // ==========================================

    async function checkSubscription() {

        if (!subscriptionElement) return;

        if (!shop) {

            subscriptionElement.innerHTML =
                "Connect your Shopify store first.";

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

            console.log("Subscription:", data);

            if (
                data.active === true ||
                data.subscribed === true
            ) {

                subscriptionElement.innerHTML =
                    "🟢 Subscription Active";

                if (trialButton) {
                    trialButton.style.display = "none";
                }

            } else {

                subscriptionElement.innerHTML =
                    "🟡 No Active Subscription";

                if (trialButton) {
                    trialButton.style.display = "";
                }
            }

        } catch (error) {

            console.error("Subscription status:", error);

            subscriptionElement.innerHTML =
                "🟡 Subscription status unavailable";

            if (trialButton) {
                trialButton.style.display = "";
            }
        }
    }

    // ==========================================
    // CONNECT SHOPIFY
    // ==========================================

    function connectShopify() {

        let storeName = shop;

        if (!storeName) {

            storeName = prompt(
                "Enter your Shopify store address:\nExample: your-store.myshopify.com"
            );
        }

        if (!storeName) return;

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
                        "🟢 Subscription Active";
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

            console.error("Billing error:", error);

            alert(
                error.message ||
                "Unable to open Shopify Billing."
            );

            if (trialButton) {

                trialButton.disabled = false;

                trialButton.innerText =
                    "Start Free Trial";
            }
        }
    }

    // ==========================================
    // UPDATE DASHBOARD STATISTICS
    // ==========================================

    function updateDashboardStats(data) {

        if (!data) return;

        const summary =
            data.summary &&
            typeof data.summary === "object"
                ? data.summary
                : {};

        const score =
            data.score ??
            data.auditScore ??
            data.overallScore;

        // SCORE

        const scoreElement =
            document.getElementById("dashboard-score");

        const ratingElement =
            document.getElementById("dashboard-rating");

        if (
            scoreElement &&
            score !== undefined &&
            score !== null
        ) {

            scoreElement.textContent = score;

            const numericScore =
                Number(score);

            const ring =
                document.querySelector(".score-ring");

            if (
                ring &&
                Number.isFinite(numericScore)
            ) {

                const safeScore =
                    Math.max(
                        0,
                        Math.min(100, numericScore)
                    );

                ring.style.background =
                    `conic-gradient(
                        #12ad79 ${safeScore * 3.6}deg,
                        #dceee8 ${safeScore * 3.6}deg
                    )`;
            }
        }

        if (ratingElement) {

            ratingElement.textContent =
                data.rating ||
                (
                    Number(score) >= 90
                        ? "✓ Excellent"
                        : "Audit Complete"
                );
        }

        // STORE HEALTH MESSAGE

        const healthMessage =
            document.getElementById("health-message");

        if (healthMessage) {

            const issueCount =
                Array.isArray(data.findings)
                    ? data.findings.length
                    : Array.isArray(data.issues)
                        ? data.issues.length
                        : 0;

            healthMessage.textContent =
                `${issueCount} reported findings. Review your audit results and recommendations below.`;
        }

        // PRODUCTS

        const productsCount =
            document.getElementById("products-count");

        if (
            productsCount &&
            summary.totalProducts !== undefined
        ) {

            productsCount.textContent =
                summary.totalProducts;
        }

        // POLICIES


function updateDashboardStats(data) {

    if (!data) return;

    const summary =
        data.summary &&
        typeof data.summary === "object"
            ? data.summary
            : {};

    const score =
        data.score ??
        data.auditScore ??
        data.overallScore;

    // FINDINGS

    // Prefer findings to avoid counting the same
    // results twice if both arrays are supplied.

    const findings =
        Array.isArray(data.findings)
            ? data.findings
            : Array.isArray(data.issues)
                ? data.issues
                : [];

    // SCORE

    const scoreElement =
        document.getElementById("dashboard-score");

    const ratingElement =
        document.getElementById("dashboard-rating");

    if (
        scoreElement &&
        score !== undefined &&
        score !== null
    ) {

        scoreElement.textContent = score;

        const numericScore =
            Number(score);

        const ring =
            document.querySelector(".score-ring");

        if (
            ring &&
            Number.isFinite(numericScore)
        ) {

            const safeScore =
                Math.max(
                    0,
                    Math.min(100, numericScore)
                );

            ring.style.background =
                `conic-gradient(
                    #12ad79 ${safeScore * 3.6}deg,
                    #dceee8 ${safeScore * 3.6}deg
                )`;
        }
    }

    if (ratingElement) {

        ratingElement.textContent =
            data.rating ||
            (
                Number(score) >= 90
                    ? "✓ Excellent"
                    : "Audit Complete"
            );
    }

    // STORE HEALTH MESSAGE

    const healthMessage =
        document.getElementById("health-message");

    if (healthMessage) {

        healthMessage.textContent =
            `${findings.length} reported findings. Review your audit results and recommendations below.`;
    }

    // PRODUCTS SCANNED

    const productsCount =
        document.getElementById("products-count");

    if (
        productsCount &&
        summary.totalProducts !== undefined
    ) {

        productsCount.textContent =
            summary.totalProducts;
    }

    // PRODUCT ISSUES

    const productFindings =
        findings.filter((finding) => {

            if (!finding || typeof finding !== "object") {
                return false;
            }

            return Boolean(
                finding.productId ||
                finding.productTitle
            );
        });

    const uniqueProducts = new Map();

    productFindings.forEach((finding) => {

        const key =
            String(
                finding.productId ||
                finding.productTitle
            );

        if (!uniqueProducts.has(key)) {
            uniqueProducts.set(key, finding);
        }
    });

    const productIssueCount =
        summary.productsWithIssues !== undefined
            ? summary.productsWithIssues
            : uniqueProducts.size;

    const productIssuesCountElement =
        document.getElementById(
            "products-issues-count"
        );

    const productIssuesDetail =
        document.getElementById(
            "products-issues-detail"
        );

    if (productIssuesCountElement) {

        productIssuesCountElement.textContent =
            productIssueCount;
    }

    if (productIssuesDetail) {

        if (uniqueProducts.size > 0) {

            productIssuesDetail.textContent =
                Array.from(uniqueProducts.values())
                    .slice(0, 3)
                    .map((finding) =>
                        finding.productTitle ||
                        "Product with reported issues"
                    )
                    .join(" • ");

        } else {

            productIssuesDetail.textContent =
                Number(productIssueCount) > 0
                    ? "Products with issues were identified in this audit."
                    : "No product issues identified.";
        }
    }

    // POLICIES CHECKED

    const policiesCount =
        document.getElementById("policies-count");

    if (
        policiesCount &&
        summary.policiesFound !== undefined
    ) {

        policiesCount.textContent =
            summary.policiesFound;
    }

    // POLICY ISSUES

    const policyFindings =
        findings.filter((finding) => {

            if (!finding || typeof finding !== "object") {
                return false;
            }

            const category =
                String(
                    finding.category ||
                    finding.type ||
                    ""
                ).toLowerCase();

            return Boolean(
                finding.policyName ||
                finding.policy ||
                finding.policyType ||
                category.includes("policy")
            );
        });

    const policyIssueCount =
        summary.policiesMissing !== undefined
            ? summary.policiesMissing
            : policyFindings.length;

    const policyIssuesCountElement =
        document.getElementById(
            "policies-issues-count"
        );

    const policyIssuesDetail =
        document.getElementById(
            "policies-issues-detail"
        );

    if (policyIssuesCountElement) {

        policyIssuesCountElement.textContent =
            policyIssueCount;
    }

    if (policyIssuesDetail) {

        if (policyFindings.length > 0) {

            policyIssuesDetail.textContent =
                policyFindings
                    .slice(0, 3)
                    .map((finding) =>
                        finding.policyName ||
                        finding.policy ||
                        finding.policyType ||
                        finding.title ||
                        "Policy finding"
                    )
                    .join(" • ");

        } else {

            policyIssuesDetail.textContent =
                Number(policyIssueCount) > 0
                    ? "Policy issues were identified in this audit."
                    : "No missing policies identified.";
        }
    }

    // APPS AND INTEGRATIONS

    // App auditing is not currently included
    // in the audit summary.

    const appsCount =
        document.getElementById("apps-count");

    const appsIssuesDetail =
        document.getElementById(
            "apps-issues-detail"
        );

    if (appsCount) {
        appsCount.textContent = "—";
    }

    if (appsIssuesDetail) {

        appsIssuesDetail.textContent =
            "App auditing isn't available in the current audit yet.";
    }

    // CRITICAL ISSUES

    const criticalCount =
        document.getElementById("critical-count");

    const criticalMessage =
        document.getElementById("critical-message");

    const criticalIssues =
        findings.filter((finding) => {

            if (!finding || typeof finding !== "object") {
                return false;
            }

            return String(
                finding.severity || ""
            ).toLowerCase() === "critical";
        });

    if (criticalCount) {

        criticalCount.textContent =
            criticalIssues.length;
    }

    if (criticalMessage) {

        criticalMessage.textContent =
            criticalIssues.length === 0
                ? "No Critical Findings"
                : "Requires Attention";
    }

    // CRITICAL FLIP-CARD DETAILS

    const criticalIssuesDetail =
        document.getElementById(
            "critical-issues-detail"
        );

    if (criticalIssuesDetail) {

        criticalIssuesDetail.textContent =
            criticalIssues.length;
    }

    // OLD CHART SCORE COMPATIBILITY

    const chartScore =
        document.getElementById("chart-score");

    if (
        chartScore &&
        score !== undefined &&
        score !== null
    ) {

        chartScore.textContent =
            `${score}/100`;

        chartScore.style.display =
            "block";
    }

}


    // ==========================================
    // UPDATE TOP RECOMMENDATIONS
    // ==========================================

    function updateTopRecommendations(recommendations) {

        const container =
            document.getElementById(
                "top-recommendations"
            );

        if (!container) return;

        if (
            !Array.isArray(recommendations) ||
            recommendations.length === 0
        ) {

            container.innerHTML = `
                <div class="empty-recommendations">
                    No recommendations were returned by this audit.
                </div>
            `;

            return;
        }

        container.innerHTML =
            recommendations.slice(0, 3).map((item) => {

                const recommendation =
                    typeof item === "string"
                        ? item
                        : (
                            item.recommendation ||
                            item.title ||
                            item.message ||
                            item.description ||
                            "Review recommendation"
                        );

                const priority =
                    typeof item === "object" &&
                    item
                        ? String(
                            item.priority || "Medium"
                        )
                        : "Medium";

                const normalizedPriority =
                    priority.toLowerCase();

                const priorityClass =
                    normalizedPriority === "high"
                        ? "priority-high"
                        : normalizedPriority === "low"
                            ? "priority-low"
                            : "priority-medium";

                return `
                    <div class="recommendation-row">

                        <span class="priority-label ${priorityClass}">
                            ${escapeHtml(priority)}
                        </span>

                        <span class="recommendation-text">
                            ${escapeHtml(recommendation)}
                        </span>

                        <span class="recommendation-arrow">
                            ›
                        </span>

                    </div>
                `;

            }).join("");
    }


    // ==========================================
    // RENDER PRODUCT AND GENERAL FINDINGS
    // ==========================================

    function renderFindings(findings) {

        if (!resultsElement) return;

        if (
            !Array.isArray(findings) ||
            findings.length === 0
        ) {
            return;
        }

        const productGroups = new Map();
        const generalFindings = [];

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
                        imageAlt:
                            finding.productImageAlt || productTitle,
                        issues: []
                    });
                }

                const product =
                    productGroups.get(productId);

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

        const validShop =
            typeof shop === "string" &&
            /^[a-z0-9][a-z0-9-]*\.myshopify\.com$/i.test(shop);

        let productHtml = "";

        productGroups.forEach((product) => {

            const idMatch =
                String(product.id).match(
                    /(?:gid:\/\/shopify\/Product\/)?(\d+)$/
                );

            let productLink = "";
            let productPreview = "";

            if (validShop && idMatch) {

                const storeHandle =
                    shop.replace(
                        /\.myshopify\.com$/i,
                        ""
                    );

                const productUrl =
                    `https://admin.shopify.com/store/${storeHandle}/products/${idMatch[1]}`;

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
                        >

                            <img
                                src="${escapeHtml(product.imageUrl)}"
                                alt="${escapeHtml(
                                    product.imageAlt || product.title
                                )}"
                                loading="lazy"
                                style="
                                    width:90px;
                                    height:90px;
                                    object-fit:contain;
                                    border-radius:8px;
                                    border:1px solid #ddd;
                                    background:white;
                                    margin:8px 0;
                                "
                            >

                        </a>

                    `;

                } else {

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
                                ${escapeHtml(
                                    finding.category || "General"
                                )}
                            </small>

                            <br>

                            <small>
                                Severity:
                                ${escapeHtml(
                                    finding.severity || "info"
                                )}
                            </small>

                        </div>

                    `;

                }).join("");

            productHtml += `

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

        const generalHtml =
            generalFindings.map((finding) => {

                const message =
                    finding.message ||
                    finding.description ||
                    finding.issue ||
                    finding.title ||
                    "Issue Found";

                const category =
                    finding.category || "General";

                const severity =
                    finding.severity || "info";

                let actionLinkHtml = "";

                // Preserve validated Shopify policy links.

                if (
                    typeof finding.actionUrl === "string"
                ) {

                    try {

                        const actionUrl =
                            new URL(finding.actionUrl);

                        const validPolicyLink =
                            actionUrl.protocol === "https:" &&
                            actionUrl.hostname === "admin.shopify.com" &&
                            /^\/store\/[a-z0-9-]+\/settings\/legal\/?$/i.test(
                                actionUrl.pathname
                            );

                        if (validPolicyLink) {

                            const actionLabel =
                                finding.actionLabel ||
                                "Review policy in Shopify Admin";

                            actionLinkHtml = `

                                <p style="margin-top:10px;">

                                    <a
                                        href="${escapeHtml(actionUrl.href)}"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        ${escapeHtml(actionLabel)} ↗
                                    </a>

                                </p>

                            `;
                        }

                    } catch (error) {

                        console.warn(
                            "Invalid policy action URL:",
                            error
                        );
                    }
                }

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

                        ${actionLinkHtml}

                    </div>

                `;

            }).join("");

        if (!productHtml && !generalHtml) {
            return;
        }

        resultsElement.innerHTML += `

            <div class="audit-section">

                <h3>Issues Found</h3>

                ${
                    productHtml
                        ? `
                            <h4>Product Issues</h4>
                            ${productHtml}
                          `
                        : ""
                }

                ${
                    generalHtml
                        ? `
                            <h4>Store-Wide Issues</h4>
                            ${generalHtml}
                          `
                        : ""
                }

            </div>

        `;
    }


    // ==========================================
    // RENDER FULL RECOMMENDATIONS
    // ==========================================

    function renderRecommendations(recommendations) {

        if (!resultsElement) return;

        if (
            !Array.isArray(recommendations) ||
            recommendations.length === 0
        ) {
            return;
        }

        const recommendationsHtml =
            recommendations.map((item) => {

                if (typeof item === "string") {

                    return `

                        <div class="recommendation">

                            <strong>
                                💡 Recommendation
                            </strong>

                            <p>
                                ${escapeHtml(item)}
                            </p>

                        </div>

                    `;
                }

                if (
                    !item ||
                    typeof item !== "object"
                ) {
                    return "";
                }

                const title =
                    item.title ||
                    item.name ||
                    item.recommendation ||
                    "Recommendation";

                const description =
                    item.description ||
                    item.message ||
                    item.details ||
                    "";

                const priority =
                    item.priority || "";

                const category =
                    item.category || "";

                return `

                    <div class="recommendation">

                        <strong>
                            💡 ${escapeHtml(title)}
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

        if (!recommendationsHtml) return;

        resultsElement.innerHTML += `

            <div class="audit-section">

                <h3>Recommendations</h3>

                ${recommendationsHtml}

            </div>

        `;
    }


    // ==========================================
    // RENDER COMPLETE AUDIT RESULTS
    // ==========================================

    function renderAuditResults(data) {

        if (!resultsElement) return;

        resultsElement.innerHTML = "";

        if (!data) {

            resultsElement.innerHTML =
                "<p>No audit results were returned.</p>";

            return;
        }

        updateDashboardStats(data);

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

        // SUMMARY

        if (
            data.summary &&
            typeof data.summary === "object"
        ) {

            const summary = data.summary;

            if (complianceStatusElement) {

                complianceStatusElement.innerHTML =
                    summary.complianceAuditAvailable === true
                        ? "🟢 Compliance audit available."
                        : "🟡 Compliance availability could not be confirmed.";
            }

            resultsElement.innerHTML += `

                <div class="audit-section">

                    <h3>Audit Summary</h3>

                    <p>
                        <strong>Total Products:</strong>
                        ${escapeHtml(
                            summary.totalProducts ?? 0
                        )}
                    </p>

                    <p>
                        <strong>Products With Issues:</strong>
                        ${escapeHtml(
                            summary.productsWithIssues ?? 0
                        )}
                    </p>

                    <p>
                        <strong>Policies Found:</strong>
                        ${escapeHtml(
                            summary.policiesFound ?? 0
                        )}
                    </p>

                    <p>
                        <strong>Policies Missing:</strong>
                        ${escapeHtml(
                            summary.policiesMissing ?? 0
                        )}
                    </p>

                </div>

            `;

        } else if (data.summary) {

            resultsElement.innerHTML += `

                <div class="audit-section">

                    <h3>Audit Summary</h3>

                    <p>
                        ${escapeHtml(data.summary)}
                    </p>

                </div>

            `;
        }

        // FINDINGS

        const findings =
            data.findings ||
            data.issues ||
            [];

        renderFindings(findings);

        // RECOMMENDATIONS

        const recommendations =
            data.recommendations ||
            data.recommendation ||
            [];

        renderRecommendations(recommendations);

        updateTopRecommendations(
            Array.isArray(recommendations)
                ? recommendations
                : []
        );

        // FALLBACK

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

        console.log("🔍 Running Auditly Pro audit");

        if (!shop) {

            alert(
                "Please connect your Shopify store first."
            );

            return;
        }

        if (auditButton) {

            auditButton.disabled = true;

            auditButton.innerText =
                "Running Audit...";
        }

        if (promotionButton) {
            promotionButton.disabled = true;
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

            if (resultsElement) {

                resultsElement.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });
            }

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
                    "▶ Run New Audit →";
            }

            if (promotionButton) {
                promotionButton.disabled = false;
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

    if (promotionButton) {

        promotionButton.addEventListener(
            "click",
            runStoreAudit
        );
    }


// ==========================================
// AUDITLY PRO FLIP CARDS
// ==========================================

document.querySelectorAll(".flip-card").forEach((card) => {

    function flipCard() {

        const isFlipped =
            card.classList.toggle("is-flipped");

        card.setAttribute(
            "aria-pressed",
            String(isFlipped)
        );
    }

    // PHONE TAP AND MOUSE CLICK

    card.addEventListener("click", (event) => {

        // Allow links on the back of cards
        // to work without flipping the card.

        if (event.target.closest("a")) {
            return;
        }

        flipCard();
    });

    // KEYBOARD ACCESSIBILITY

    card.addEventListener("keydown", (event) => {

        if (
            event.key === "Enter" ||
            event.key === " "
        ) {

            event.preventDefault();
            flipCard();
        }
    });

});

    // ==========================================
    // AUDITLY PRO — LARGE AUDIT HISTORY GRAPH
    // ==========================================

    async function loadAuditHistoryCharts() {

        const periodSelect =
            document.getElementById(
                "audit-history-period"
            );

        const chart =
            document.getElementById(
                "audit-history-large-chart"
            );

        const status =
            document.getElementById(
                "audit-history-large-status"
            );

        const latestScore =
            document.getElementById(
                "history-latest-score"
            );

        const totalAudits =
            document.getElementById(
                "history-total-audits"
            );

        const firstAudit =
            document.getElementById(
                "history-first-audit"
            );

        if (!chart) return;

        async function loadHistory(period) {

            if (status) {
                status.textContent =
                    "Loading audit history...";
            }

            try {

                const response =
                    await fetch(
                        `/api/audit-history?period=${encodeURIComponent(period)}`,
                        {
                            method: "GET",
                            cache: "no-store"
                        }
                    );

                if (!response.ok) {

                    throw new Error(
                        `History request failed: ${response.status}`
                    );
                }

                const data =
                    await response.json();

                if (
                    !data ||
                    data.success !== true ||
                    !Array.isArray(data.history)
                ) {

                    throw new Error(
                        "Invalid audit history response."
                    );
                }

                const history =
                    data.history.filter((record) => {

                        return (
                            record &&
                            Number.isFinite(
                                Number(record.score)
                            ) &&
                            record.audit_date &&
                            !Number.isNaN(
                                new Date(record.audit_date).getTime()
                            )
                        );

                    });

                drawLargeAuditHistory(history);

            } catch (error) {

                console.error(
                    "Audit history loading error:",
                    error
                );

                chart.innerHTML = `
                    <text
                        x="450"
                        y="150"
                        text-anchor="middle"
                        fill="#c0392b"
                        font-size="15"
                    >
                        Unable to load audit history
                    </text>
                `;

                if (status) {
                    status.textContent =
                        "Audit history could not be loaded. Please try again.";
                }

            }
        }

        function drawLargeAuditHistory(history) {

            const width = 900;
            const height = 300;

            const left = 45;
            const right = 25;
            const top = 25;
            const bottom = 45;

            const chartWidth =
                width - left - right;

            const chartHeight =
                height - top - bottom;

            if (latestScore) {
                latestScore.textContent =
                    history.length
                        ? `${history[history.length - 1].score}/100`
                        : "—";
            }

            if (totalAudits) {
                totalAudits.textContent =
                    history.length;
            }

            if (firstAudit) {

                firstAudit.textContent =
                    history.length
                        ? new Date(
                            history[0].audit_date
                        ).toLocaleDateString()
                        : "—";
            }

            if (history.length === 0) {

                chart.innerHTML = `
                    <text
                        x="450"
                        y="145"
                        text-anchor="middle"
                        fill="#718096"
                        font-size="16"
                    >
                        Complete an audit to begin building your history
                    </text>
                `;

                if (status) {
                    status.textContent =
                        "No saved audits found for this period.";
                }

                return;
            }

            const dates =
                history.map((record) =>
                    new Date(record.audit_date).getTime()
                );

            const firstDate =
                Math.min(...dates);

            const lastDate =
                Math.max(...dates);

            const points =
                history.map((record, index) => {

                    const date =
                        new Date(record.audit_date).getTime();

                    const x =
                        firstDate === lastDate
                            ? left + chartWidth / 2
                            : left +
                                (
                                    (date - firstDate) /
                                    (lastDate - firstDate)
                                ) * chartWidth;

                    const score =
                        Math.max(
                            0,
                            Math.min(
                                100,
                                Number(record.score)
                            )
                        );

                    const y =
                        top +
                        (
                            (100 - score) / 100
                        ) * chartHeight;

                    return {
                        x,
                        y,
                        score,
                        date
                    };

                });

            let svg = "";

            // HORIZONTAL GRID LINES

            [0, 25, 50, 75, 100].forEach((value) => {

                const y =
                    top +
                    (
                        (100 - value) / 100
                    ) * chartHeight;

                svg += `
                    <line
                        x1="${left}"
                        y1="${y}"
                        x2="${width - right}"
                        y2="${y}"
                        stroke="#e5eaf1"
                        stroke-width="1"
                    />

                    <text
                        x="32"
                        y="${y + 4}"
                        text-anchor="end"
                        fill="#718096"
                        font-size="11"
                    >
                        ${value}
                    </text>
                `;

            });

            // SCORE LINE

            if (points.length > 1) {

                const coordinates =
                    points.map((point) =>
                        `${point.x},${point.y}`
                    ).join(" ");

                svg += `
                    <polyline
                        points="${coordinates}"
                        fill="none"
                        stroke="#1689d5"
                        stroke-width="4"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                    />
                `;
            }

            // AUDIT SCORE POINTS

            points.forEach((point) => {

                svg += `
                    <circle
                        cx="${point.x}"
                        cy="${point.y}"
                        r="5"
                        fill="#ffffff"
                        stroke="#1689d5"
                        stroke-width="3"
                    />
                `;

            });

            // FIRST AND LAST DATE LABELS

            const firstLabel =
                new Date(
                    points[0].date
                ).toLocaleDateString(
                    undefined,
                    {
                        month: "short",
                        day: "numeric",
                        year: "2-digit"
                    }
                );

            const lastLabel =
                new Date(
                    points[points.length - 1].date
                ).toLocaleDateString(
                    undefined,
                    {
                        month: "short",
                        day: "numeric",
                        year: "2-digit"
                    }
                );

            svg += `
                <text
                    x="${left}"
                    y="${height - 12}"
                    fill="#718096"
                    font-size="11"
                >
                    ${firstLabel}
                </text>

                <text
                    x="${width - right}"
                    y="${height - 12}"
                    text-anchor="end"
                    fill="#718096"
                    font-size="11"
                >
                    ${lastLabel}
                </text>
            `;

            chart.innerHTML = svg;

            if (status) {

                status.textContent =
                    `${history.length} completed audit${history.length === 1 ? "" : "s"} displayed.`;
            }
        }

        // PERIOD SELECTOR

        if (
            periodSelect &&
            !periodSelect.dataset.listenerAttached
        ) {

            periodSelect.addEventListener(
                "change",
                () => {
                    loadHistory(periodSelect.value);
                }
            );

            periodSelect.dataset.listenerAttached =
                "true";
        }

        await loadHistory(
            periodSelect
                ? periodSelect.value
                : "1m"
        );
    }

    // ==========================================
    // INITIALIZE DASHBOARD
    // ==========================================

    
async function initializeDashboard() {

    try {

        console.log(
            "Starting Shopify token exchange..."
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
                "Shopify token exchange not completed:",
                response.status
            );

        } else {

            const data =
                await response.json();

            console.log(
                "Shopify token exchange:",
                data
            );
        }

    } catch (error) {

        console.warn(
            "Shopify token exchange error:",
            error
        );
    }

    await checkServerStatus();

    await checkShopifyConnection();

    await checkComplianceAvailability();

    await checkSubscription();

    // LOAD SAVED AUDIT HISTORY

    if (typeof loadAuditHistoryCharts === "function") {

        await loadAuditHistoryCharts();

    }

    console.log(
        "✅ Auditly Pro dashboard initialized"
    );
}
