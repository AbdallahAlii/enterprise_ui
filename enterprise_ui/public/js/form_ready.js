/**
 * Pure Enterprise Form readiness states.
 * Shared by form_enhancer.js and node tests. No DOM, no Frappe.
 *
 * native  — not an Enterprise form (disabled, opt-out, dialog, non-form)
 * pending — eligible form shown, essential classes not applied yet
 * ready   — essential form class, density, and grid/layout markers applied
 * failed  — enhancer failed; do not keep the page covered
 */
(function (root, factory) {
	const api = factory();
	if (typeof module !== "undefined" && module.exports) {
		module.exports = api;
	}
	if (root) root.enterprise_ui_form_ready = api;
})(typeof window !== "undefined" ? window : globalThis, function () {
	"use strict";

	function readinessAfter(event, current, ctx) {
		const input = ctx || {};
		const state = current || "";
		if (event === "show") {
			if (!input.eligible) return "native";
			/* Same container, same document: keep the enhanced form. A different
			   document of that DocType must wait until its own fields are painted. */
			if (state === "ready" && input.sameDocument) return "ready";
			return "pending";
		}
		if (event === "enhanced") {
			return input.eligible === false ? "native" : "ready";
		}
		if (event === "opt-out" || event === "disabled") return "native";
		if (event === "error" || event === "failsafe") return "failed";
		if (event === "refresh") {
			if (state === "ready" || state === "native" || state === "failed") return state;
			return state;
		}
		return state;
	}

	function isReadyState(state) {
		return state !== "pending";
	}

	/**
	 * Failsafe may keep waiting only while the form layout has not mounted.
	 * A global ajax counter includes shell, notifications, and other pages.
	 */
	function shouldExtendFailsafe(ctx) {
		/* The previous document's .form-layout is still in the shared container
		   while the next document is loading. That is not "layout ready". */
		if (ctx && ctx.documentPending) return true;
		return !(ctx && ctx.layoutReady);
	}

	return {
		readinessAfter: readinessAfter,
		isReadyState: isReadyState,
		shouldExtendFailsafe: shouldExtendFailsafe,
	};
});
