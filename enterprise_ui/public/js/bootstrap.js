/**
 * bootstrap.js — early Enterprise UI boot (tokens + lifecycle bind).
 * Loaded before form enhancer via the bundle entry.
 */
(function () {
	"use strict";

	if (window.__enterprise_ui_boot_loaded) return;
	window.__enterprise_ui_boot_loaded = true;

	function ready(fn) {
		if (window.frappe && frappe.ready) {
			frappe.ready(fn);
			return;
		}
		if (document.readyState === "loading") {
			document.addEventListener("DOMContentLoaded", fn);
		} else {
			fn();
		}
	}

	const INLINE_ACTIONS = {
		Save: "Saving…",
		Submit: "Submitting…",
		Cancel: "Cancelling…",
		Update: "Updating…",
		Amend: "Amending…",
	};

	function actionKey(action) {
		const raw = String(action || "Save");
		return raw.charAt(0).toUpperCase() + raw.slice(1);
	}

	function buttonNode(btn) {
		if (!btn) return null;
		if (btn.jquery) return btn.get(0) || null;
		if (btn.nodeType === 1) return btn;
		return null;
	}

	/* Label only the button frappe.ui.form.save was given. Freeze, is_saving,
	   callbacks, and frappe.call itself stay on Frappe's path. */
	function installInlineSave() {
		const api = window.frappe && frappe.ui && frappe.ui.form;
		if (!api || typeof api.save !== "function" || api.save.__euiInline) return;
		const original = api.save;
		function wrapped(frm, action, callback, btn) {
			const node = buttonNode(btn);
			const alreadyBusy = !!(node && (node.disabled || node.classList.contains("eui-btn-busy")));
			let stored = "";
			if (node && !alreadyBusy) {
				stored = node.textContent || "";
				node.classList.add("eui-btn-busy");
				node.textContent = __(INLINE_ACTIONS[actionKey(action)] || INLINE_ACTIONS.Save);
			}
			let restored = false;
			const finish = function () {
				if (restored || !node || alreadyBusy) return;
				restored = true;
				node.classList.remove("eui-btn-busy");
				if (stored) node.textContent = stored;
			};
			if (node && !alreadyBusy && window.MutationObserver) {
				const observer = new MutationObserver(function () {
					if (!node.disabled) {
						observer.disconnect();
						finish();
					}
				});
				observer.observe(node, { attributes: true, attributeFilter: ["disabled"] });
			}
			const wrappedCallback =
				typeof callback === "function"
					? function () {
							finish();
							return callback.apply(this, arguments);
						}
					: callback;
			try {
				const out = original.call(api, frm, action, wrappedCallback, btn);
				if (!api.is_saving) finish();
				return out;
			} catch (e) {
				finish();
				throw e;
			}
		}
		wrapped.__euiInline = true;
		api.save = wrapped;
	}

	function start() {
		if (!window.enterprise_ui || !enterprise_ui.config) return;
		enterprise_ui.config.applyCssVariables();
		installInlineSave();
		if (enterprise_ui.form && enterprise_ui.form.bind) {
			enterprise_ui.form.bind();
		}

		// If a form is already open (rare race), enhance it.
		try {
			const cur = window.cur_frm;
			if (cur && enterprise_ui.form) {
				enterprise_ui.form.enhanceFrm(cur);
			}
		} catch (e) {
			/* ignore */
		}
	}

	ready(start);
})();
