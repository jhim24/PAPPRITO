/* =========================================================
   PAPPRITO
   PRODUCT CUSTOMIZATION SYSTEM
   Firebase + Menu Cart Integration
========================================================= */

"use strict";


/* =========================================================
   PART 1 — STATE / CONFIG
========================================================= */

let customizationProduct = null;
let customizationQuantity = 1;

let selectedDrink = null;
let selectedAddons = [];

let customizationInitialized = false;

const CUSTOMIZATION_CONFIG = {

    maxAddons: 6,

    defaultQuantity: 1,

    maxQuantity: 99,

    visibleOptions: 4

};

const CUSTOMIZATION_CART_STORAGE =
    "pappritoMenuCart";

const CUSTOMIZATION_FIREBASE_PATH =
    "productCustomizations";


/* =========================================================
   PART 2 — DOM READY
========================================================= */

document.addEventListener(
    "DOMContentLoaded",
    function () {

        initializeProductCustomization();

    }
);


/* =========================================================
   INITIALIZE
========================================================= */

function initializeProductCustomization() {

    if (customizationInitialized) {
        return;
    }

    customizationInitialized = true;

    setupCustomizationEvents();

    connectProductCards();

    observeProductCards();

}


/* =========================================================
   PART 3 — DOM HELPERS
========================================================= */

function getCustomizationElement(id) {

    return document.getElementById(id);

}


/* =========================================================
   EVENT SETUP
========================================================= */

function setupCustomizationEvents() {

    const closeButton =
        getCustomizationElement(
            "customizationClose"
        );

    const minusButton =
        getCustomizationElement(
            "customizationQtyMinus"
        );

    const plusButton =
        getCustomizationElement(
            "customizationQtyPlus"
        );

    const addButton =
        getCustomizationElement(
            "customizationAddBtn"
        );

    const drinkViewMore =
        getCustomizationElement(
            "drinkViewMore"
        );

    const addonViewMore =
        getCustomizationElement(
            "addonViewMore"
        );

    const backdrop =
        getCustomizationElement(
            "productCustomization"
        );


    if (closeButton) {

        closeButton.addEventListener(
            "click",
            closeProductCustomization
        );

    }


    if (minusButton) {

        minusButton.addEventListener(
            "click",
            function () {

                updateCustomizationQuantity(
                    customizationQuantity - 1
                );

            }
        );

    }


    if (plusButton) {

        plusButton.addEventListener(
            "click",
            function () {

                updateCustomizationQuantity(
                    customizationQuantity + 1
                );

            }
        );

    }


    if (addButton) {

        addButton.addEventListener(
            "click",
            function (event) {

                event.preventDefault();

                addCustomizedProductToCart();

            }
        );

    }


    if (drinkViewMore) {

        drinkViewMore.addEventListener(
            "click",
            function () {

                toggleOptionList(
                    "drinkCustomizationOptions",
                    drinkViewMore
                );

            }
        );

    }


    if (addonViewMore) {

        addonViewMore.addEventListener(
            "click",
            function () {

                toggleOptionList(
                    "addonCustomizationOptions",
                    addonViewMore
                );

            }
        );

    }


    if (backdrop) {

        backdrop.addEventListener(
            "click",
            function (event) {

                if (
                    event.target === backdrop
                ) {

                    closeProductCustomization();

                }

            }
        );

    }


    document.addEventListener(
        "keydown",
        function (event) {

            if (
                event.key === "Escape" &&
                backdrop &&
                !backdrop.hidden
            ) {

                closeProductCustomization();

            }

        }
    );

}


/* =========================================================
   PART 4 — OPEN CUSTOMIZATION
========================================================= */

function openProductCustomization(product) {

    if (!product) {
        return;
    }


    customizationProduct =
        product;


    customizationQuantity =
        CUSTOMIZATION_CONFIG.defaultQuantity;


    selectedDrink =
        null;


    selectedAddons =
        [];


    renderCustomizationProduct();

    renderDrinkOptions();

    renderAddonOptions();

    clearCustomizationErrors();

    updateCustomizationQuantity();

    updateCustomizationTotal();

    updateAddButtonState();

    showCustomizationModal();

}


/* =========================================================
   FIREBASE-AWARE OPEN
========================================================= */

async function openProductWithCustomization(product) {

    if (!product) {
        return;
    }


    const prepared =
        await prepareProductCustomization(
            product
        );


    openProductCustomization(
        prepared
    );

}


/* =========================================================
   CLOSE
========================================================= */

function closeProductCustomization() {

    const modal =
        getCustomizationElement(
            "productCustomization"
        );


    if (!modal) {
        return;
    }


    modal.hidden = true;

    modal.classList.remove("active");

    document.body.style.overflow = "";

    customizationProduct = null;

    customizationQuantity =
        CUSTOMIZATION_CONFIG.defaultQuantity;

    selectedDrink = null;

    selectedAddons = [];

}


/* =========================================================
   SHOW MODAL
========================================================= */

function showCustomizationModal() {

    const modal =
        getCustomizationElement(
            "productCustomization"
        );


    if (!modal) {
        return;
    }


    modal.hidden = false;

    modal.classList.add("active");

    document.body.style.overflow = "hidden";

}


/* =========================================================
   PRODUCT INFORMATION
========================================================= */

function getProductName(product) {

    if (!product) {
        return "Product";
    }


    return (
        product.name ||
        product.productName ||
        product.title ||
        "Product"
    );

}


function getProductCategory(product) {

    if (!product) {
        return "";
    }


    return (
        product.categoryName ||
        product.category ||
        product.categoryId ||
        ""
    );

}


function getProductDescription(product) {

    if (!product) {
        return "";
    }


    return (
        product.description ||
        product.details ||
        ""
    );

}


function getProductPrice(product) {

    if (!product) {
        return 0;
    }


    const price =
        Number(
            product.sellingPrice ??
            product.price ??
            product.amount ??
            0
        );


    return isNaN(price)
        ? 0
        : Math.max(0, price);

}


function getProductImage(product) {

    if (!product) {

        return "../assets/images/no-product.png";

    }


    return (
        product.image ||
        product.imageUrl ||
        product.photo ||
        product.thumbnail ||
        "../assets/images/no-product.png"
    );

}


/* =========================================================
   FORMAT PESO
========================================================= */

function formatPeso(amount) {

    const number =
        Number(amount) || 0;


    return (
        "₱" +
        number.toLocaleString(
            "en-PH",
            {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            }
        )
    );

}


/* =========================================================
   RENDER PRODUCT
========================================================= */

function renderCustomizationProduct() {

    if (!customizationProduct) {
        return;
    }


    const title =
        getCustomizationElement(
            "customizationHeaderTitle"
        );

    const image =
        getCustomizationElement(
            "customizationProductImage"
        );

    const category =
        getCustomizationElement(
            "customizationProductCategory"
        );

    const name =
        getCustomizationElement(
            "customizationProductName"
        );

    const description =
        getCustomizationElement(
            "customizationProductDescription"
        );

    const price =
        getCustomizationElement(
            "customizationProductPrice"
        );


    const productName =
        getProductName(
            customizationProduct
        );


    const productCategory =
        getProductCategory(
            customizationProduct
        );


    const productDescription =
        getProductDescription(
            customizationProduct
        );


    const productPrice =
        getProductPrice(
            customizationProduct
        );


    const productImage =
        getProductImage(
            customizationProduct
        );


    if (title) {
        title.textContent =
            "Customize " + productName;
    }


    if (image) {

        image.src =
            productImage;

        image.alt =
            productName;

        image.onerror =
            function () {

                this.src =
                    "../assets/images/no-product.png";

            };

    }


    if (category) {

        category.textContent =
            productCategory;

    }


    if (name) {

        name.textContent =
            productName;

    }


    if (description) {

        description.textContent =
            productDescription;

    }


    if (price) {

        price.textContent =
            formatPeso(productPrice);

    }


    updateRecommendedOption();

}


/* =========================================================
   PART 5 — CUSTOMIZATION DATA
========================================================= */

function getCustomizationData(product) {

    if (!product) {

        return {
            drinks: [],
            addons: []
        };

    }


    const source =
        product.customizations ||
        product.customization ||
        product.options ||
        {};


    let drinks =
        source.drinks ||
        source.drink ||
        product.drinks ||
        [];


    let addons =
        source.addOns ||
        source.addons ||
        source.sides ||
        product.addOns ||
        product.addons ||
        [];


    if (!Array.isArray(drinks)) {

        drinks =
            Object.values(drinks || {});

    }


    if (!Array.isArray(addons)) {

        addons =
            Object.values(addons || {});

    }


    drinks =
        drinks
            .map(normalizeCustomizationOption)
            .filter(function (option) {

                return option.available;

            });


    addons =
        addons
            .map(normalizeCustomizationOption)
            .filter(function (option) {

                return option.available;

            });


    return {
        drinks: drinks,
        addons: addons
    };

}


/* =========================================================
   NORMALIZE OPTION
========================================================= */

function normalizeCustomizationOption(option, index) {

    if (
        typeof option === "string"
    ) {

        return {

            id:
                "option-" + index,

            name:
                option,

            price:
                0,

            popular:
                false,

            description:
                "",

            available:
                true

        };

    }


    option =
        option || {};


    return {

        id:
            option.id ||
            option.key ||
            option.code ||
            "option-" + index,

        name:
            option.name ||
            option.title ||
            option.label ||
            "Option",

        price:
            Number(
                option.price ??
                option.additionalPrice ??
                option.amount ??
                0
            ) || 0,

        popular:
            option.popular === true ||
            option.isPopular === true,

        description:
            option.description ||
            "",

        available:
            option.available !== false &&
            option.status !== "inactive" &&
            option.status !== "disabled"

    };

}


/* =========================================================
   DRINK OPTIONS
========================================================= */

function renderDrinkOptions() {

    const container =
        getCustomizationElement(
            "drinkCustomizationOptions"
        );


    const group =
        getCustomizationElement(
            "drinkCustomizationGroup"
        );


    if (!container) {
        return;
    }


    const data =
        getCustomizationData(
            customizationProduct
        );


    const drinks =
        data.drinks;


    container.innerHTML = "";

    selectedDrink = null;


    if (
        !drinks ||
        drinks.length === 0
    ) {

        container.innerHTML = `
            <div class="no-customization-option">
                No drink options available.
            </div>
        `;


        selectedDrink = {

            id: "default",

            name: "No Drink",

            price: 0

        };


        if (group) {
            group.hidden = false;
        }


        updateCustomizationTotal();

        updateAddButtonState();

        return;

    }


    if (group) {
        group.hidden = false;
    }


    drinks.forEach(
        function (drink, index) {

            const label =
                document.createElement(
                    "label"
                );


            label.className =
                "customization-option";


            label.dataset.optionId =
                drink.id;


            label.innerHTML = `

                <input
                    type="radio"
                    name="pappritoDrink"
                    value="${escapeAttribute(drink.id)}"
                    ${index === 0 ? "checked" : ""}
                >

                <span class="customization-option-content">

                    <span class="customization-option-info">

                        <strong>
                            ${escapeHTML(drink.name)}
                        </strong>

                        ${
                            drink.description
                                ? `
                                    <small>
                                        ${escapeHTML(
                                            drink.description
                                        )}
                                    </small>
                                  `
                                : ""
                        }

                    </span>

                    <span class="customization-option-price">

                        ${
                            drink.price > 0
                                ? "+" +
                                  formatPeso(drink.price)
                                : "Free"
                        }

                    </span>

                </span>

            `;


            container.appendChild(
                label
            );

        }
    );


    const firstDrink =
        drinks[0];


    selectedDrink =
        firstDrink || null;


    setupDrinkEvents(
        container,
        drinks
    );


    updateSelectedDrinkUI();

    updateCustomizationTotal();

    updateAddButtonState();


    initializeOptionVisibility(
        container,
        "drinkViewMore"
    );

}


/* =========================================================
   DRINK EVENTS
========================================================= */

function setupDrinkEvents(
    container,
    drinks
) {

    const radios =
        container.querySelectorAll(
            'input[name="pappritoDrink"]'
        );


    radios.forEach(
        function (radio) {

            radio.addEventListener(
                "change",
                function () {

                    const selected =
                        drinks.find(
                            function (drink) {

                                return (
                                    String(drink.id) ===
                                    String(radio.value)
                                );

                            }
                        );


                    selectedDrink =
                        selected || null;


                    updateSelectedDrinkUI();

                    updateCustomizationTotal();

                    updateAddButtonState();

                    clearDrinkError();

                }
            );

        }
    );

}


/* =========================================================
   DRINK UI
========================================================= */

function updateSelectedDrinkUI() {

    const container =
        getCustomizationElement(
            "drinkCustomizationOptions"
        );


    if (!container) {
        return;
    }


    container
        .querySelectorAll(
            ".customization-option"
        )
        .forEach(
            function (element) {

                const input =
                    element.querySelector(
                        "input"
                    );


                element.classList.toggle(
                    "selected",
                    Boolean(
                        input &&
                        input.checked
                    )
                );

            }
        );

}


/* =========================================================
   ADD-ON OPTIONS
========================================================= */

function renderAddonOptions() {

    const container =
        getCustomizationElement(
            "addonCustomizationOptions"
        );


    const group =
        getCustomizationElement(
            "addonCustomizationGroup"
        );


    const limit =
        getCustomizationElement(
            "addonSelectionLimit"
        );


    if (!container) {
        return;
    }


    const data =
        getCustomizationData(
            customizationProduct
        );


    const addons =
        data.addons;


    container.innerHTML = "";

    selectedAddons = [];


    if (
        !addons ||
        addons.length === 0
    ) {

        container.innerHTML = `
            <div class="no-customization-option">
                No add-on options available.
            </div>
        `;


        if (group) {
            group.hidden = false;
        }


        if (limit) {
            limit.textContent = "";
        }


        updateCustomizationTotal();

        return;

    }


    if (group) {
        group.hidden = false;
    }


    if (limit) {

        limit.textContent =
            "Choose up to " +
            CUSTOMIZATION_CONFIG.maxAddons +
            " add-ons";

    }


    addons.forEach(
        function (addon) {

            const label =
                document.createElement(
                    "label"
                );


            label.className =
                "customization-option addon-option";


            label.dataset.optionId =
                addon.id;


            label.innerHTML = `

                <input
                    type="checkbox"
                    value="${escapeAttribute(addon.id)}"
                >

                <span class="customization-option-content">

                    <span class="customization-option-info">

                        <strong>
                            ${escapeHTML(addon.name)}
                        </strong>

                        ${
                            addon.description
                                ? `
                                    <small>
                                        ${escapeHTML(
                                            addon.description
                                        )}
                                    </small>
                                  `
                                : ""
                        }

                    </span>

                    <span class="customization-option-price">

                        ${
                            addon.price > 0
                                ? "+" +
                                  formatPeso(addon.price)
                                : "Free"
                        }

                    </span>

                </span>

            `;


            container.appendChild(
                label
            );

        }
    );


    setupAddonEvents(
        container,
        addons
    );


    updateSelectedAddonUI();


    updateCustomizationTotal();


    initializeOptionVisibility(
        container,
        "addonViewMore"
    );

}


/* =========================================================
   ADD-ON EVENTS
========================================================= */

function setupAddonEvents(
    container,
    addons
) {

    const checkboxes =
        container.querySelectorAll(
            'input[type="checkbox"]'
        );


    checkboxes.forEach(
        function (checkbox) {

            checkbox.addEventListener(
                "change",
                function () {

                    const selected =
                        addons.find(
                            function (addon) {

                                return (
                                    String(addon.id) ===
                                    String(checkbox.value)
                                );

                            }
                        );


                    if (!selected) {
                        return;
                    }


                    if (checkbox.checked) {

                        if (
                            selectedAddons.length >=
                            CUSTOMIZATION_CONFIG.maxAddons
                        ) {

                            checkbox.checked =
                                false;


                            showAddonError(
                                "You can select up to " +
                                CUSTOMIZATION_CONFIG.maxAddons +
                                " add-ons."
                            );


                            return;

                        }


                        selectedAddons.push(
                            selected
                        );

                    } else {

                        selectedAddons =
                            selectedAddons.filter(
                                function (addon) {

                                    return (
                                        String(addon.id) !==
                                        String(selected.id)
                                    );

                                }
                            );

                    }


                    updateSelectedAddonUI();

                    updateCustomizationTotal();

                    clearAddonError();

                }
            );

        }
    );

}


/* =========================================================
   ADD-ON UI
========================================================= */

function updateSelectedAddonUI() {

    const container =
        getCustomizationElement(
            "addonCustomizationOptions"
        );


    if (!container) {
        return;
    }


    container
        .querySelectorAll(
            ".customization-option"
        )
        .forEach(
            function (element) {

                const input =
                    element.querySelector(
                        "input"
                    );


                element.classList.toggle(
                    "selected",
                    Boolean(
                        input &&
                        input.checked
                    )
                );

            }
        );

}


/* =========================================================
   QUANTITY
========================================================= */

function updateCustomizationQuantity(
    quantity
) {

    let value =
        Number(quantity);


    if (
        !Number.isFinite(value)
    ) {

        value =
            CUSTOMIZATION_CONFIG.defaultQuantity;

    }


    value =
        Math.max(
            1,
            Math.min(
                CUSTOMIZATION_CONFIG.maxQuantity,
                Math.floor(value)
            )
        );


    customizationQuantity =
        value;


    const quantityElement =
        getCustomizationElement(
            "customizationQty"
        );


    if (quantityElement) {

        quantityElement.textContent =
            customizationQuantity;

    }


    updateCustomizationTotal();

}


/* =========================================================
   TOTAL
========================================================= */

function updateCustomizationTotal() {

    if (!customizationProduct) {
        return;
    }


    const basePrice =
        getProductPrice(
            customizationProduct
        );


    const drinkPrice =
        selectedDrink
            ? Number(
                selectedDrink.price
              ) || 0
            : 0;


    const addonPrice =
        selectedAddons.reduce(
            function (total, addon) {

                return total +
                    (
                        Number(addon.price) || 0
                    );

            },
            0
        );


    const unitPrice =
        basePrice +
        drinkPrice +
        addonPrice;


    const total =
        unitPrice *
        customizationQuantity;


    const totalElement =
        getCustomizationElement(
            "customizationAddTotal"
        );


    if (totalElement) {

        totalElement.textContent =
            formatPeso(total);

    }


    const priceElement =
        getCustomizationElement(
            "customizationProductPrice"
        );


    if (priceElement) {

        priceElement.textContent =
            formatPeso(unitPrice);

    }


    return {
        basePrice: basePrice,
        drinkPrice: drinkPrice,
        addonPrice: addonPrice,
        unitPrice: unitPrice,
        total: total
    };

}


/* =========================================================
   ADD BUTTON STATE
========================================================= */

function updateAddButtonState() {

    const button =
        getCustomizationElement(
            "customizationAddBtn"
        );


    if (!button) {
        return;
    }


    const data =
        getCustomizationData(
            customizationProduct
        );


    const requiresDrink =
        data.drinks.length > 0;


    const validDrink =
        !requiresDrink ||
        Boolean(selectedDrink);


    button.disabled =
        !customizationProduct ||
        !validDrink;

}


/* =========================================================
   ADD CUSTOMIZED PRODUCT TO CART
========================================================= */

function addCustomizedProductToCart() {

    if (!customizationProduct) {
        return;
    }


    clearCustomizationErrors();


    const data =
        getCustomizationData(
            customizationProduct
        );


    if (
        data.drinks.length > 0 &&
        !selectedDrink
    ) {

        showDrinkError(
            "Please select a drink."
        );

        return;

    }


    const calculation =
        updateCustomizationTotal();


    const productId =
        customizationProduct.id ||
        customizationProduct.productId ||
        customizationProduct.code ||
        "";


    const cartId =
        createCustomizedCartId(
            productId,
            selectedDrink,
            selectedAddons
        );


    const cartItem = {

        id:
            cartId,

        cartId:
            cartId,

        productId:
            productId,

        name:
            getProductName(
                customizationProduct
            ),

        image:
            getProductImage(
                customizationProduct
            ),

        category:
            getProductCategory(
                customizationProduct
            ),

        categoryName:
            getProductCategory(
                customizationProduct
            ),

        description:
            getProductDescription(
                customizationProduct
            ),

        basePrice:
            calculation.basePrice,

        unitPrice:
            calculation.unitPrice,

        price:
            calculation.unitPrice,

        total:
            calculation.total,

        sellingPrice:
            calculation.unitPrice,

        quantity:
            customizationQuantity,

        customization: {

            drink:
                selectedDrink || null,

            addons:
                selectedAddons.slice()

        },

        selectedDrink:
            selectedDrink || null,

        selectedAddons:
            selectedAddons.slice(),

        addedAt:
            Date.now()

    };


    /*
     * FIRST:
     * Use the main menu cart integration.
     */

    if (
        typeof window.addCustomizedItemToCart ===
        "function"
    ) {

        window.addCustomizedItemToCart(
            cartItem
        );

    } else {

        /*
         * FALLBACK:
         * Direct localStorage save.
         */

        saveCustomizedCartFallback(
            cartItem
        );

    }


    showCustomizationSuccess();

}


/* =========================================================
   CREATE CART ID
========================================================= */

function createCustomizedCartId(
    productId,
    drink,
    addons
) {

    const drinkId =
        drink
            ? (
                drink.id ||
                drink.name ||
                "nodrink"
              )
            : "nodrink";


    const addonIds =
        Array.isArray(addons)
            ? addons
                .map(
                    function (addon) {

                        return (
                            addon.id ||
                            addon.name ||
                            ""
                        );

                    }
                )
                .sort()
                .join("-")
            : "noaddons";


    return (
        "custom-" +
        sanitizeCartKey(productId) +
        "-" +
        sanitizeCartKey(drinkId) +
        "-" +
        sanitizeCartKey(addonIds)
    );

}


/* =========================================================
   SANITIZE CART KEY
========================================================= */

function sanitizeCartKey(value) {

    return String(value || "item")
        .toLowerCase()
        .replace(
            /[^a-z0-9_-]+/g,
            "-"
        )
        .replace(
            /^-+|-+$/g,
            ""
        );

}


/* =========================================================
   FALLBACK CART
========================================================= */

function saveCustomizedCartFallback(
    cartItem
) {

    let cart = [];


    try {

        const saved =
            localStorage.getItem(
                CUSTOMIZATION_CART_STORAGE
            );


        if (saved) {

            const parsed =
                JSON.parse(saved);


            if (Array.isArray(parsed)) {

                cart = parsed;

            }

        }

    } catch (error) {

        console.error(
            "PAPPRITO customization cart read error:",
            error
        );

    }


    const existingIndex =
        cart.findIndex(
            function (item) {

                return (
                    String(
                        item.cartId ||
                        item.id
                    ) ===
                    String(
                        cartItem.cartId ||
                        cartItem.id
                    )
                );

            }
        );


    if (existingIndex >= 0) {

        cart[existingIndex].quantity =
            (
                Number(
                    cart[existingIndex].quantity
                ) || 0
            ) +
            (
                Number(
                    cartItem.quantity
                ) || 1
            );


        cart[existingIndex].total =
            (
                Number(
                    cart[existingIndex].unitPrice
                ) || 0
            ) *
            cart[existingIndex].quantity;

    } else {

        cart.push(cartItem);

    }


    localStorage.setItem(
        CUSTOMIZATION_CART_STORAGE,
        JSON.stringify(cart)
    );


    window.dispatchEvent(
        new CustomEvent(
            "pappritoCartUpdated",
            {
                detail: {
                    cart: cart
                }
            }
        )
    );

}


/* =========================================================
   SUCCESS MESSAGE
========================================================= */

function showCustomizationSuccess() {

    const success =
        getCustomizationElement(
            "customizationSuccess"
        );


    if (success) {

        success.hidden = false;

        success.classList.add(
            "show"
        );

    }


    setTimeout(
        function () {

            if (success) {

                success.hidden = true;

                success.classList.remove(
                    "show"
                );

            }


            closeProductCustomization();

            /*
             * Open the cart after successful add.
             */

            if (
                typeof window.openCartDrawer ===
                "function"
            ) {

                window.openCartDrawer();

            } else if (
                typeof window.openCart ===
                "function"
            ) {

                window.openCart();

            }

        },
        650
    );

}


/* =========================================================
   RECOMMENDED OPTION
========================================================= */

function updateRecommendedOption() {

    const wrapper =
        getCustomizationElement(
            "customizationRecommended"
        );


    const option =
        getCustomizationElement(
            "customizationRecommendedOption"
        );


    const name =
        getCustomizationElement(
            "customizationRecommendedName"
        );


    const price =
        getCustomizationElement(
            "customizationRecommendedPrice"
        );


    const input =
        getCustomizationElement(
            "customizationRecommendedInput"
        );


    if (!wrapper) {
        return;
    }


    const data =
        getCustomizationData(
            customizationProduct
        );


    const recommended =
        data.drinks.find(
            function (drink) {

                return drink.popular === true;

            }
        );


    if (!recommended) {

        wrapper.hidden = true;

        return;

    }


    wrapper.hidden = false;


    if (option) {

        option.textContent =
            "Recommended";

    }


    if (name) {

        name.textContent =
            recommended.name;

    }


    if (price) {

        price.textContent =
            recommended.price > 0
                ? "+" +
                  formatPeso(
                      recommended.price
                  )
                : "Free";

    }


    if (input) {

        input.checked =
            Boolean(
                selectedDrink &&
                String(selectedDrink.id) ===
                String(recommended.id)
            );


        input.onchange =
            function () {

                if (input.checked) {

                    selectedDrink =
                        recommended;

                    updateSelectedDrinkUI();

                    updateCustomizationTotal();

                    updateAddButtonState();

                }

            };

    }

}


/* =========================================================
   VIEW MORE
========================================================= */

function initializeOptionVisibility(
    container,
    buttonId
) {

    if (!container) {
        return;
    }


    const button =
        getCustomizationElement(
            buttonId
        );


    if (!button) {
        return;
    }


    const options =
        Array.from(
            container.children
        );


    if (
        options.length <=
        CUSTOMIZATION_CONFIG.visibleOptions
    ) {

        button.hidden = true;

        options.forEach(
            function (option) {

                option.style.display = "";

            }
        );

        return;

    }


    button.hidden = false;


    options.forEach(
        function (option, index) {

            option.style.display =
                index <
                CUSTOMIZATION_CONFIG.visibleOptions
                    ? ""
                    : "none";

        }
    );


    button.dataset.expanded =
        "false";

}


function toggleOptionList(
    containerId,
    button
) {

    const container =
        getCustomizationElement(
            containerId
        );


    if (!container || !button) {
        return;
    }


    const expanded =
        button.dataset.expanded === "true";


    const options =
        Array.from(
            container.children
        );


    options.forEach(
        function (option, index) {

            option.style.display =
                expanded &&
                index >=
                CUSTOMIZATION_CONFIG.visibleOptions
                    ? "none"
                    : "";

        }
    );


    button.dataset.expanded =
        expanded
            ? "false"
            : "true";


    button.textContent =
        expanded
            ? "View More"
            : "View Less";

}


/* =========================================================
   ERROR HANDLING
========================================================= */

function clearCustomizationErrors() {

    clearDrinkError();

    clearAddonError();

}


function clearDrinkError() {

    const element =
        getCustomizationElement(
            "drinkCustomizationError"
        );


    if (element) {

        element.textContent = "";

    }

}


function clearAddonError() {

    const element =
        getCustomizationElement(
            "addonCustomizationError"
        );


    if (element) {

        element.textContent = "";

    }

}


function showDrinkError(message) {

    const element =
        getCustomizationElement(
            "drinkCustomizationError"
        );


    if (element) {

        element.textContent =
            message;

    }

}


function showAddonError(message) {

    const element =
        getCustomizationElement(
            "addonCustomizationError"
        );


    if (element) {

        element.textContent =
            message;

    }

}


/* =========================================================
   PART 6 — PRODUCT CARD CONNECTION
========================================================= */

function productHasCustomization(product) {

    const data =
        getCustomizationData(product);


    return (
        data.drinks.length > 0 ||
        data.addons.length > 0
    );

}


function handleProductSelection(product) {

    if (!product) {
        return;
    }


    if (
        productHasCustomization(product)
    ) {

        if (
            typeof window.openProductWithCustomization ===
            "function"
        ) {

            window.openProductWithCustomization(
                product
            );

        } else {

            openProductCustomization(
                product
            );

        }


        return;

    }


    if (
        typeof window.addProductToCart ===
        "function"
    ) {

        window.addProductToCart(
            product,
            1
        );

        return;

    }


    if (
        typeof window.addToCart ===
        "function"
    ) {

        window.addToCart(
            product,
            1
        );

    }

}


/* =========================================================
   CONNECT PRODUCT CARD
========================================================= */

function connectProductCard(
    card,
    product
) {

    if (!card || !product) {
        return;
    }


    card._pappritoProduct =
        product;


    const buttons =
        card.querySelectorAll(
            '[data-add-to-cart], ' +
            '.add-to-cart-btn, ' +
            '.product-add-btn, ' +
            '.menu-add-btn'
        );


    buttons.forEach(
        function (button) {

            if (
                button.dataset.customizationConnected ===
                "true"
            ) {

                return;

            }


            if (
                productHasCustomization(product)
            ) {

                button.dataset.customizationConnected =
                    "true";


                button.addEventListener(
                    "click",
                    function (event) {

                        event.preventDefault();

                        event.stopPropagation();

                        handleProductSelection(
                            product
                        );

                    },
                    true
                );

            }

        }
    );

}


/* =========================================================
   CONNECT ALL PRODUCT CARDS
========================================================= */

function connectProductCards() {

    const cards =
        document.querySelectorAll(
            ".product-card, " +
            ".menu-product-card, " +
            ".menu-card, " +
            "[data-product-card]"
        );


    cards.forEach(
        function (card) {

            let product =
                card._pappritoProduct ||
                card.product ||
                null;


            if (!product) {

                const productId =
                    card.dataset.productId ||
                    card.dataset.id;


                if (
                    productId &&
                    Array.isArray(
                        window.menuProducts
                    )
                ) {

                    product =
                        window.menuProducts.find(
                            function (item) {

                                return (
                                    String(
                                        item.id
                                    ) ===
                                    String(
                                        productId
                                    )
                                );

                            }
                        );

                }

            }


            if (product) {

                connectProductCard(
                    card,
                    product
                );

            }

        }
    );

}


/* =========================================================
   OBSERVE PRODUCT CARDS
========================================================= */

function observeProductCards() {

    const container =
        document.getElementById(
            "menu-products"
        );


    if (!container) {
        return;
    }


    if (
        typeof MutationObserver ===
        "undefined"
    ) {

        return;

    }


    const observer =
        new MutationObserver(
            function () {

                connectProductCards();

            }
        );


    observer.observe(
        container,
        {
            childList: true,
            subtree: true
        }
    );

}


/* =========================================================
   PART 7 — FIREBASE CUSTOMIZATION
========================================================= */

function getCustomizationDatabase() {

    if (
        typeof firebase ===
        "undefined"
    ) {

        return null;

    }


    try {

        if (
            typeof db !==
            "undefined" &&
            db &&
            typeof db.ref ===
            "function"
        ) {

            return db;

        }


        if (
            firebase.database
        ) {

            return firebase.database();

        }

    } catch (error) {

        console.error(
            "PAPPRITO customization Firebase error:",
            error
        );

    }


    return null;

}


/* =========================================================
   LOAD FIREBASE CUSTOMIZATION
========================================================= */

async function loadFirebaseCustomization(
    product
) {

    if (!product) {
        return null;
    }


    const productId =
        product.id ||
        product.productId ||
        product.code;


    if (!productId) {

        return (
            product.customizations ||
            product.customization ||
            product.options ||
            null
        );

    }


    const database =
        getCustomizationDatabase();


    if (!database) {

        return (
            product.customizations ||
            product.customization ||
            product.options ||
            null
        );

    }


    try {

        const snapshot =
            await database
                .ref(
                    CUSTOMIZATION_FIREBASE_PATH +
                    "/" +
                    productId
                )
                .once("value");


        const firebaseData =
            snapshot.val();


        if (firebaseData) {

            return firebaseData;

        }

    } catch (error) {

        console.warn(
            "Unable to load Firebase customization:",
            error
        );

    }


    return (
        product.customizations ||
        product.customization ||
        product.options ||
        null
    );

}


/* =========================================================
   PREPARE PRODUCT
========================================================= */

async function prepareProductCustomization(
    product
) {

    if (!product) {
        return product;
    }


    try {

        const customization =
            await loadFirebaseCustomization(
                product
            );


        if (customization) {

            return {
                ...product,

                customizations:
                    customization

            };

        }

    } catch (error) {

        console.warn(
            "PAPPRITO customization preparation error:",
            error
        );

    }


    return product;

}


/* =========================================================
   REFRESH CUSTOMIZATION
========================================================= */

async function refreshProductCustomizationOptions(
    product
) {

    if (!product) {
        return null;
    }


    const prepared =
        await prepareProductCustomization(
            product
        );


    if (
        customizationProduct &&
        String(
            customizationProduct.id ||
            customizationProduct.productId
        ) ===
        String(
            prepared.id ||
            prepared.productId
        )
    ) {

        customizationProduct =
            prepared;


        renderDrinkOptions();

        renderAddonOptions();

        updateRecommendedOption();

        updateCustomizationTotal();

        updateAddButtonState();

    }


    return prepared;

}


/* =========================================================
   SAVE CUSTOMIZATION
========================================================= */

async function saveProductCustomization(
    productId,
    data
) {

    if (!productId) {

        throw new Error(
            "Product ID is required."
        );

    }


    const database =
        getCustomizationDatabase();


    if (!database) {

        throw new Error(
            "Firebase database is unavailable."
        );

    }


    await database
        .ref(
            CUSTOMIZATION_FIREBASE_PATH +
            "/" +
            productId
        )
        .set(
            data || {}
        );


    return true;

}


/* =========================================================
   DELETE CUSTOMIZATION
========================================================= */

async function deleteProductCustomization(
    productId
) {

    if (!productId) {

        throw new Error(
            "Product ID is required."
        );

    }


    const database =
        getCustomizationDatabase();


    if (!database) {

        throw new Error(
            "Firebase database is unavailable."
        );

    }


    await database
        .ref(
            CUSTOMIZATION_FIREBASE_PATH +
            "/" +
            productId
        )
        .remove();


    return true;

}


/* =========================================================
   GET CUSTOMIZATION
========================================================= */

async function getProductCustomization(
    productId
) {

    if (!productId) {
        return null;
    }


    const database =
        getCustomizationDatabase();


    if (!database) {
        return null;
    }


    const snapshot =
        await database
            .ref(
                CUSTOMIZATION_FIREBASE_PATH +
                "/" +
                productId
            )
            .once("value");


    return snapshot.val();

}


/* =========================================================
   ESCAPE HELPERS
========================================================= */

function escapeHTML(value) {

    if (
        value === null ||
        value === undefined
    ) {

        return "";

    }


    return String(value)
        .replace(
            /&/g,
            "&amp;"
        )
        .replace(
            /</g,
            "&lt;"
        )
        .replace(
            />/g,
            "&gt;"
        )
        .replace(
            /"/g,
            "&quot;"
        )
        .replace(
            /'/g,
            "&#039;"
        );

}


function escapeAttribute(value) {

    return escapeHTML(value);

}


/* =========================================================
   GLOBAL API
========================================================= */

window.openProductCustomization =
    openProductCustomization;


window.closeProductCustomization =
    closeProductCustomization;


window.openProductWithCustomization =
    openProductWithCustomization;


window.productHasCustomization =
    productHasCustomization;


window.handleProductSelection =
    handleProductSelection;


window.connectProductCard =
    connectProductCard;


window.connectAllProductCards =
    connectProductCards;


window.addCustomizedProductToCart =
    addCustomizedProductToCart;


window.saveProductCustomization =
    saveProductCustomization;


window.deleteProductCustomization =
    deleteProductCustomization;


window.getProductCustomization =
    getProductCustomization;


window.refreshProductCustomizationOptions =
    refreshProductCustomizationOptions;


/* =========================================================
   DEBUG API
========================================================= */

window.PAPPRITO_CUSTOMIZATION = {

    getProduct:
        function () {

            return customizationProduct;

        },

    getQuantity:
        function () {

            return customizationQuantity;

        },

    getDrink:
        function () {

            return selectedDrink;

        },

    getAddons:
        function () {

            return selectedAddons;

        },

    calculate:
        function () {

            return updateCustomizationTotal();

        }

};
