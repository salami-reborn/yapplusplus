
(() => {
    let held = false;
    let active = false;
    let timer;
    const del = /^(delete|delete message)$/i;
    const more = /^(more|more options|more actions)$/i;
    const confirm = /^(delete|delete message|yes|confirm|ok|okay)$/i;
    const prompt = /(?:are\s+(?:you|u)\s+sure\s+(?:you|u)\s+want\s+to\s+delete|delete\s+(?:(?:this|the|your)\s+)?message)/i;
    const controls = 'button, [role="button"], [role="menuitem"], a.btn, .btn';
    const editable = 'input, textarea, [contenteditable="true"]';

    function visible(el) {
        return el.getClientRects().length > 0 &&
            getComputedStyle(el).visibility !== "hidden";
    }

    function find(root, pattern) {
        return [...(root?.querySelectorAll(controls) || [])].find(el =>
            !el.disabled &&
            el.getAttribute("aria-disabled") !== "true" &&
            [
                el.getAttribute("aria-label"),
                el.getAttribute("title"),
                el.textContent
            ].some(v => v && pattern.test(v.trim()))
        );
    }

    function reset() {
        held = false;
        clearTimeout(timer);
    }

    function down(e) {
        if (e.key !== "Backspace") return;
        held = true;
        if (!e.target.closest?.(editable)) e.preventDefault();
    }

    function up(e) {
        if (e.key === "Backspace") held = false;
    }

    function dialogs() {
        return [...document.querySelectorAll(
            '.modal, .overlay, .popup, .dialog, [role="dialog"], [role="alertdialog"]'
        )].filter(visible);
    }

    function remove(button) {
        const before = new Set(dialogs());
        const original = window.confirm;

        const override = text =>
            prompt.test(String(text)) || original.call(window, text);

        window.confirm = override;

        try {
            button.click();
        } finally {
            if (window.confirm === override)
                window.confirm = original;
        }

        let tries = 0;

        function check() {
            if (!active) return;

            const buttons = new Set();

            for (const dialog of dialogs()) {
                if (before.has(dialog)) continue;
                if (!prompt.test(dialog.textContent.replace(/\s+/g, " "))) continue;

                const btn = find(dialog, confirm);
                if (btn && visible(btn)) buttons.add(btn);
            }

            if (buttons.size === 1) {
                [...buttons][0].click();
                return;
            }

            if (!buttons.size && ++tries < 40)
                timer = setTimeout(check, 25);
        }

        check();
    }

    function click(e) {
        if (!active || !e.isTrusted) return;

        clearTimeout(timer);

        if (!held || e.button !== 0) return;

        const target = e.target;

        if (!target.closest || target.closest(
            `button, a, ${editable}, .msg-actions`
        )) return;

        const msg = target.closest(".messages .msg[data-message-id]");

        if (!msg || msg.closest("[data-yp-ghost]")) return;

        let actions = msg.querySelector(".msg-actions");
        const block = msg.closest(".msg-block");

        if (!actions && block &&
            block.querySelectorAll(".msg[data-message-id]").length === 1) {
            actions = block.querySelector(".msg-actions");
        }

        const deleteBtn = find(actions, del);
        const moreBtn = find(actions, more);

        if (!deleteBtn && !moreBtn) return;

        e.preventDefault();
        e.stopImmediatePropagation();

        if (deleteBtn) {
            remove(deleteBtn);
            return;
        }

        const menus = () => [...document.querySelectorAll(
            '.ctx-menu, [role="menu"]'
        )].filter(visible);

        const before = new Set(menus());

        moreBtn.click();

        let tries = 0;

        function check() {
            if (!active || !msg.isConnected) return;

            const buttons = [...new Set(
                menus()
                    .filter(menu => !before.has(menu))
                    .map(menu => find(menu, del))
                    .filter(Boolean)
            )];

            if (buttons.length === 1) {
                remove(buttons[0]);
                return;
            }

            if (!buttons.length && ++tries < 20)
                timer = setTimeout(check, 30);
        }

        check();
    }

    window.PluginHost.register({
        id: "quickdelete",
        name: "QuickDelete",
        version: "2.2.1",
        description: "Hold Backspace and click a message to instantly delete it without a confirmation prompt, Made by @Yuta",

        start() {
            if (active) return;
            active = true;

            window.addEventListener("keydown", down, true);
            window.addEventListener("keyup", up, true);
            document.addEventListener("click", click, true);
            window.addEventListener("blur", reset);
        },

        stop() {
            active = false;
            reset();

            window.removeEventListener("keydown", down, true);
            window.removeEventListener("keyup", up, true);
            document.removeEventListener("click", click, true);
            window.removeEventListener("blur", reset);
        }
    });
})();
