const test = require("node:test");
const assert = require("node:assert/strict");
const {createApp} = require("../server");
async function withServer(app, fn) {
    const server = app.listen(0, "127.0.0.1");
    try {
        await new Promise(resolve => server.once("listening", resolve));
        await fn("http://127.0.0.1:" + server.address().port);
    } finally { await new Promise(resolve => server.close(resolve)); }
}
const post = (url, amount) => fetch(url + "/create-payment-intent", {method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({amount})});
test("unconfigured clone serves UI, refuses checkout and validates amounts", async () => {
    await withServer(createApp(), async url => {
        assert.equal((await fetch(url)).status, 200);
        assert.deepEqual(await (await fetch(url + "/checkout-status")).json(), {available:false,mode:"test"});
        assert.equal((await post(url, 100)).status, 503);
        assert.equal((await post(url, -1)).status, 400);
        assert.equal((await post(url, 1.5)).status, 400);
        assert.equal((await fetch(url + "/.env")).status, 404);
    });
});
test("fake provider receives validated cents and returns approved checkout URL", async () => {
    let payload;
    const stripe = {checkout:{sessions:{create:async args => {payload=args; return {url:"https://checkout.stripe.com/example"};}}}};
    await withServer(createApp({stripe}), async url => {
        const result = await post(url, 250);
        assert.equal(result.status, 200);
        assert.equal(payload.line_items[0].price_data.unit_amount, 250);
        assert.equal((await result.json()).url, "https://checkout.stripe.com/example");
    });
});
