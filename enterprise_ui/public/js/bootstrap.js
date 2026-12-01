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

	function installInlineActions() {
		if (!window.frappe || !frappe.call || frappe.call.__euiInline) return;
		const original = frappe.call;
		function wrapped(opts) {
			const method = opts && opts.method;
			const action = opts && opts.args && opts.args.action;
			const inline =
				method === "frappe.desk.form.save.savedocs" ||
				method === "frappe.desk.form.save.cancel" ||
				method === "frappe.desk.form.save.submit";
			if (inline) {
				opts.freeze = false;
				const label = __(INLINE_ACTIONS[action] || INLINE_ACTIONS.Save);
				const btn = opts.btn;
				if (btn) {
					const $btn = $(btn);
					if (!$btn.data("euiLabel")) $btn.data("euiLabel", $btn.text());
					$btn.addClass("eui-btn-busy").text(label);
				}
				const prevAlways = opts.always;
				opts.always = function () {
					if (btn) {
						const $btn = $(btn);
						$btn.removeClass("eui-btn-busy");
						const stored = $btn.data("euiLabel");
						if (stored) $btn.text(stored);
					}
					if (typeof prevAlways === "function") return prevAlways.apply(this, arguments);
				};
			}
			return original.call(frappe, opts);
		}
		wrapped.__euiInline = true;
		frappe.call = wrapped;
	}

	function start() {
		if (!window.enterprise_ui || !enterprise_ui.config) return;
		enterprise_ui.config.applyCssVariables();
		installInlineActions();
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
