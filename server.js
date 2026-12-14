"use strict";
require("dotenv").config();
const express = require("express");
const path = require("node:path");
const { rateLimit } = require("express-rate-limit");
const helmet = require("helmet");

function createApp({ stripe = null, baseUrl = "http://localhost:3000" } = {}) {
    const app = express();
    app.disable("x-powered-by");
    app.use(helmet({contentSecurityPolicy: {directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'"],
        imgSrc: ["'self'", "https://cdn-icons-png.flaticon.com"],
        connectSrc: ["'self'"],
        upgradeInsecureRequests: null
    }}}));
    app.use(express.json({limit: "4kb"}));
    for (const file of ["index.html", "style.css", "main.js"]) {
        app.get(file === "index.html" ? "/" : "/" + file, (req, res) => res.sendFile(path.join(__dirname, file)));
    }
    app.get("/checkout-status", (req, res) => res.json({available: Boolean(stripe), mode: "test"}));
    app.post("/create-payment-intent", rateLimit({windowMs: 60_000, limit: 10}), async (req, res) => {
        const amount = req.body?.amount;
        if (!Number.isSafeInteger(amount) || amount < 100 || amount > 100000) {
            return res.status(400).json({error: "Enter a test donation between $1 and $1,000."});
        }
        if (!stripe) return res.status(503).json({error: "Test checkout is not configured."});
        try {
            const session = await stripe.checkout.sessions.create({
                payment_method_types: ["card"],
                line_items: [{price_data: {currency: "usd", product_data: {name: "Test donation"}, unit_amount: amount}, quantity: 1}],
                mode: "payment",
                success_url: baseUrl + "/success",
                cancel_url: baseUrl + "/cancel"
            });
            const checkout = new URL(session.url);
            if (checkout.protocol !== "https:" || checkout.hostname !== "checkout.stripe.com") throw new Error("Unexpected checkout URL");
            res.json({url: checkout.href});
        } catch {
            res.status(502).json({error: "Test checkout could not be created."});
        }
    });
    app.get("/success", (req, res) => res.type("text").send("Returned from test checkout. This page is not proof of payment."));
    app.get("/cancel", (req, res) => res.type("text").send("Test checkout canceled."));
    return app;
}

if (require.main === module) {
    const key = process.env.STRIPE_SECRET_KEY || "";
    if (key && !key.startsWith("sk_test_")) {
        console.error("This educational prototype accepts test-mode keys only.");
        process.exit(1);
    }
    const stripe = key ? require("stripe")(key) : null;
    const port = 3000;
    createApp({stripe, baseUrl: "http://localhost:" + port}).listen(port, "127.0.0.1", () => {
        console.log("Test-mode prototype: http://localhost:" + port);
    });
}
module.exports = {createApp};
