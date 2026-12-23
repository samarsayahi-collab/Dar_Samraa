document.addEventListener("DOMContentLoaded", () => {
    const STORAGE_KEY = "dar_samra_cart_v1";
    const FORMSPREE_ENDPOINT = "https://formspree.io/f/mnpvolod";;

    // --- 1. Navigation mobile (Bulma burger) ---
    const burgers = document.querySelectorAll(".navbar-burger");
    burgers.forEach((burger) => {
        burger.addEventListener("click", () => {
            const targetId = burger.dataset.target;
            const target = targetId ? document.getElementById(targetId) : null;
            const isActive = burger.classList.toggle("is-active");

            burger.setAttribute("aria-expanded", String(isActive));
            if (target) {
                target.classList.toggle("is-active", isActive);
            }
        });
    });

    document.querySelectorAll(".navbar-menu .navbar-item").forEach((link) => {
        link.addEventListener("click", () => {
            const menu = link.closest(".navbar-menu");
            const burger = document.querySelector(".navbar-burger");
            if (menu && menu.classList.contains("is-active")) {
                menu.classList.remove("is-active");
                if (burger) {
                    burger.classList.remove("is-active");
                    burger.setAttribute("aria-expanded", "false");
                }
            }
        });
    });

    // --- 2. État du panier ---
    const cartCountEl = document.getElementById("cart-count");
    const cartCountInlineEl = document.getElementById("cart-count-inline");
    const cartItemsEl = document.getElementById("cart-items");
    const cartTotalEl = document.getElementById("cart-total");
    const orderForm = document.getElementById("order-form");
    const orderStatus = document.getElementById("order-status");

    function loadCart() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            const parsed = raw ? JSON.parse(raw) : [];
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }

    let cart = loadCart();

    function saveCart() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
        } catch {
            // Stockage indisponible
        }
    }

    function escapeHtml(value) {
        return String(value)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
    }

    function setStatus(message, type = "is-success") {
        if (!orderStatus) return;
        orderStatus.textContent = message;
        orderStatus.classList.remove("is-success", "is-danger", "is-info");
        if (message) {
            orderStatus.classList.add(type);
        }
    }

    function getCartTotal() {
        return cart.reduce((sum, item) => sum + Number(item.price || 0), 0);
    }

    function renderCart() {
        const countText = String(cart.length);
        if (cartCountEl) cartCountEl.textContent = countText;
        if (cartCountInlineEl) cartCountInlineEl.textContent = countText;

        if (!cartItemsEl || !cartTotalEl) return;

        if (cart.length === 0) {
            cartItemsEl.innerHTML = "<li>Aucune œuvre sélectionnée pour le moment.</li>";
            cartTotalEl.textContent = "0";
            return;
        }

        cartItemsEl.innerHTML = cart
            .map(
                (item, index) => `
                <li class="is-flex is-justify-content-space-between is-align-items-center mb-2">
                    <span>${index + 1}. ${escapeHtml(item.title)} — <strong>${Number(item.price)} TND</strong></span>
                    <button
                        type="button"
                        class="button is-small is-light remove-from-cart"
                        data-index="${index}"
                        aria-label="Retirer ${escapeHtml(item.title)}"
                    >
                        Retirer
                    </button>
                </li>`
            )
            .join("");

        cartTotalEl.textContent = String(getCartTotal());
    }

    function addToCart(title, price) {
        cart.push({ title: title || "Œuvre", price: Number(price || 0) });
        saveCart();
        renderCart();
        setStatus(`"${title}" a été ajouté au panier.`, "is-success");
    }

    // --- 3. Boutons "Ajouter au panier" ---
    document.querySelectorAll(".add-to-cart").forEach((btn) => {
        btn.addEventListener("click", () => {
            addToCart(btn.dataset.title, btn.dataset.price);
        });
    });

    // --- 4. Retirer un article ---
    if (cartItemsEl) {
        cartItemsEl.addEventListener("click", (event) => {
            const target = event.target;
            if (!(target instanceof HTMLElement)) return;
            const btn = target.closest(".remove-from-cart");
            if (!btn) return;

            const index = Number(btn.dataset.index);
            if (!Number.isNaN(index) && index >= 0 && index < cart.length) {
                const [removed] = cart.splice(index, 1);
                saveCart();
                renderCart();
                setStatus(`"${removed.title}" a été retiré du panier.`, "is-info");
            }
        });
    }

    // --- 5. Filtres de galerie (shop.html) ---
    const filterButtons = document.querySelectorAll(".shop-filter");
    const shopItems = document.querySelectorAll(".shop-item");

    filterButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
            const category = btn.dataset.category || "all";

            filterButtons.forEach((b) => {
                b.classList.remove("is-active", "is-primary");
                b.classList.add("is-light");
            });
            btn.classList.remove("is-light");
            btn.classList.add("is-active", "is-primary");

            shopItems.forEach((item) => {
                const match = category === "all" || item.dataset.category === category;
                item.classList.toggle("is-hidden", !match);
            });
        });
    });

    // --- 6. Modale d'aperçu détaillée ---
    const modal = document.getElementById("preview-modal");
    const previewTitle = document.getElementById("preview-title");
    const previewImage = document.getElementById("preview-image");
    const previewDesc = document.getElementById("preview-desc");
    const previewPrice = document.getElementById("preview-price");
    const previewAddBtn = document.getElementById("preview-add-btn");
    let currentPreview = null;

    function openModal(item) {
        currentPreview = item;
        if (previewTitle) previewTitle.textContent = item.title;
        if (previewImage) {
            previewImage.src = item.image;
            previewImage.alt = item.title;
        }
        if (previewDesc) previewDesc.textContent = item.desc;
        if (previewPrice) previewPrice.textContent = `${item.price} TND`;
        if (modal) modal.classList.add("is-active");
    }

    function closeModal() {
        if (modal) modal.classList.remove("is-active");
        currentPreview = null;
    }

    document.querySelectorAll(".open-preview").forEach((btn) => {
        btn.addEventListener("click", () => {
            openModal({
                title: btn.dataset.title || "Œuvre",
                image: btn.dataset.image || "",
                desc: btn.dataset.desc || "",
                price: Number(btn.dataset.price || 0)
            });
        });
    });

    if (previewAddBtn) {
        previewAddBtn.addEventListener("click", () => {
            if (!currentPreview) return;
            addToCart(currentPreview.title, currentPreview.price);
            closeModal();
        });
    }

    ["close-preview", "cancel-preview"].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener("click", closeModal);
    });

    const backdrop = modal ? modal.querySelector(".modal-background") : null;
    if (backdrop) backdrop.addEventListener("click", closeModal);

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && modal && modal.classList.contains("is-active")) {
            closeModal();
        }
    });

    // --- 7. Validation du formulaire de commande (Formspree) ---
    if (orderForm) {
        orderForm.addEventListener("submit", async (event) => {
            event.preventDefault();

            if (cart.length === 0) {
                setStatus("Ajoutez au moins une œuvre avant d'envoyer la demande.", "is-danger");
                return;
            }

            const nomInput = document.getElementById("client-nom");
            const emailInput = document.getElementById("client-email");
            const adresseInput = document.getElementById("client-adresse");
            const detailsInput = document.getElementById("commande-details");
            const totalInput = document.getElementById("commande-total");
            const submitBtn = orderForm.querySelector('button[type="submit"]');

            const nom = nomInput ? nomInput.value.trim() : "";
            const email = emailInput ? emailInput.value.trim() : "";
            const adresse = adresseInput ? adresseInput.value.trim() : "";
            const nbItems = cart.length;
            const total = getCartTotal();
            const resumePanier = cart
                .map((item, i) => `${i + 1}. ${item.title} (${Number(item.price)} TND)`)
                .join(" | ");

            if (detailsInput) detailsInput.value = resumePanier;
            if (totalInput) totalInput.value = `${total} TND`;

            if (FORMSPREE_ENDPOINT.endsWith("VOTRE_ID")) {
                setStatus("Remplace VOTRE_ID par ton endpoint Formspree dans js/script.js.", "is-info");
                return;
            }

            if (submitBtn) submitBtn.disabled = true;
            setStatus("Envoi de la commande en cours...", "is-info");

            try {
                const response = await fetch(FORMSPREE_ENDPOINT, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "Accept": "application/json"
                    },
                    body: JSON.stringify({
                        nom,
                        email,
                        adresse,
                        nombre_oeuvres: nbItems,
                        total_tnd: total,
                        oeuvres: resumePanier
                    })
                });

                if (!response.ok) {
                    throw new Error("Erreur réseau Formspree");
                }

                setStatus(
                    `Merci ${nom || "cher client"}, votre demande (${nbItems} œuvre(s), total ${total} TND) a été envoyée par e-mail.`,
                    "is-success"
                );

                cart = [];
                saveCart();
                renderCart();
                orderForm.reset();
            } catch {
                setStatus("Impossible d'envoyer la commande pour le moment. Réessaie plus tard.", "is-danger");
            } finally {
                if (submitBtn) submitBtn.disabled = false;
            }
        });
    }

    renderCart();
});