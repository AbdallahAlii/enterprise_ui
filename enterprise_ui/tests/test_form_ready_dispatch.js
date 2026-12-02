/**
 * Regression: same-DocType Form A→B must notify listeners even when state stays "ready".
 * Mirrors commitState dispatch conditions in form_enhancer.js.
 *
 *   node apps/enterprise_ui/enterprise_ui/tests/test_form_ready_dispatch.js
 */
"use strict";

const { readinessAfter } = require("../public/js/form_ready.js");

function assert(cond, msg) {
	if (!cond) throw new Error(msg);
}

function shouldDispatch(prev, next, ctx) {
	const documentChanged = Boolean(ctx && ctx.documentChanged);
	return Boolean(next && next !== "pending" && (prev === "pending" || next !== prev || documentChanged));
}

const pendingToReady = readinessAfter("enhanced", "pending", { eligible: true });
assert(pendingToReady === "ready", "pending enhance becomes ready");
assert(shouldDispatch("pending", pendingToReady, {}), "pending→ready dispatches");

const readyToReady = readinessAfter("enhanced", "ready", { eligible: true });
assert(readyToReady === "ready", "ready→ready stays ready on Form A→B");
assert(!shouldDispatch("ready", readyToReady, {}), "ready→ready without documentChanged does not dispatch");
assert(
	shouldDispatch("ready", readyToReady, { documentChanged: true }),
	"ready→ready with documentChanged dispatches so Shell does not wait 4.5s"
);

console.log("form ready dispatch contract: ok");
