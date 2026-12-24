/**
 * Security utilities: headers, lightweight rate limiter, safe regex escaping, URL validation.
 */

function securityHeaders(req, res, next) {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader(
        "Permissions-Policy",
        "camera=(), microphone=(), geolocation=()"
    );
    res.removeHeader("X-Powered-By");
    next();
}

function createRateLimiter({ windowMs = 15 * 60 * 1000, max = 30, message } = {}) {
    const hits = new Map();

    // Periodically clean stale entries so memory stays bounded
    const cleanupTimer = setInterval(() => {
        const now = Date.now();
        for (const [key, entry] of hits.entries()) {
            if (entry.resetAt <= now) {
                hits.delete(key);
            }
        }
    }, Math.min(windowMs, 5 * 60 * 1000));

    if (typeof cleanupTimer.unref === "function") {
        cleanupTimer.unref();
    }

    return (req, res, next) => {
        const ip = req.ip || req.socket?.remoteAddress || "unknown";
        const now = Date.now();
        const entry = hits.get(ip);

        if (!entry || entry.resetAt <= now) {
            hits.set(ip, { count: 1, resetAt: now + windowMs });
            return next();
        }

        entry.count += 1;

        if (entry.count > max) {
            const retryAfter = Math.ceil((entry.resetAt - now) / 1000);
            res.setHeader("Retry-After", String(retryAfter));
            return res.status(429).json({
                message:
                    message ||
                    "Too many requests. Please try again later."
            });
        }

        return next();
    };
}

function escapeRegex(value) {
    return String(value || "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function isSafeHttpUrl(rawUrl) {
    if (typeof rawUrl !== "string") return false;
    const trimmed = rawUrl.trim();
    if (!trimmed) return false;
    try {
        const parsed = new URL(trimmed);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch {
        return false;
    }
}

module.exports = {
    securityHeaders,
    createRateLimiter,
    escapeRegex,
    isSafeHttpUrl
};
