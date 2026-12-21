/* =========================================================
   PAPPRITO
   CHECKOUT SYSTEM
   Firebase Realtime Database
   Path: /orders
========================================================= */

"use strict";


/* =========================================================
   CONFIGURATION
========================================================= */

const CHECKOUT_CART_STORAGE = "pappritoMenuCart";

const CHECKOUT_DELIVERY_FEE = 0;


/* =========================================================
   STATE
========================================================= */

let checkoutCart = [];

let checkoutSubtotal = 0;
let checkoutDeliveryFee = 0;
let checkoutGrandTotal = 0;

let isSubmittingOrder = false;


/* =========================================================
   DOM READY
========================================================= */

document.addEventListener("DOMContentLoaded", function () {

    initializeCheckoutPage();

});


/* =========================================================
   INITIALIZE
========================================================= */

function initializeCheckoutPage() {

    bindCheckoutEvents();

    loadCheckoutCart();

    updateNotesCounter();

    setupDefaultOrderType();

    updateCheckoutSummary();

}


/* =========================================================
   FIREBASE DATABASE
========================================================= */

function getCheckoutDatabase() {

    if (typeof firebase === "undefined") {
        throw new Error("Firebase SDK is not loaded.");
    }

    if (
        typeof db === "undefined" ||
        !db ||
        typeof db.ref !== "function"
    ) {
        throw new Error(
            "Firebase database 'db' is not available."
        );
    }

    return db;
}


/* =========================================================
   EVENTS
========================================================= */

function bindCheckoutEvents() {

    const backToMenuBtn =
        document.getElementById("backToMenuBtn");

    const editCartBtn =
        document.getElementById("editCartBtn");

    const emptyCartMenuBtn =
        document.getElementById("emptyCartMenuBtn");

    const placeOrderBtn =
        document.getElementById("placeOrderBtn");

    const placeOrderMobileBtn =
        document.getElementById("placeOrderMobileBtn");

    const successMenuBtn =
        document.getElementById("successMenuBtn");

    const successCloseBtn =
        document.getElementById("successCloseBtn");

    const orderNotes =
        document.getElementById("orderNotes");


    /* ---------------------------------------------------------
       BACK TO MENU
    --------------------------------------------------------- */

    if (backToMenuBtn) {

        backToMenuBtn.addEventListener(
            "click",
            function () {

                window.location.href = "menu.html";

            }
        );

    }


    /* ---------------------------------------------------------
       EDIT CART
    --------------------------------------------------------- */

    if (editCartBtn) {

        editCartBtn.addEventListener(
            "click",
            function () {

                window.location.href = "menu.html";

            }
        );

    }


    /* ---------------------------------------------------------
       EMPTY CART
    --------------------------------------------------------- */

    if (emptyCartMenuBtn) {

        emptyCartMenuBtn.addEventListener(
            "click",
            function () {

                window.location.href = "menu.html";

            }
        );

    }


    /* ---------------------------------------------------------
       PLACE ORDER
    --------------------------------------------------------- */

    if (placeOrderBtn) {

        placeOrderBtn.onclick = submitOrder;

    }


    if (placeOrderMobileBtn) {

        placeOrderMobileBtn.onclick = submitOrder;

    }


    /* ---------------------------------------------------------
       SUCCESS
    --------------------------------------------------------- */

    if (successMenuBtn) {

        successMenuBtn.addEventListener(
            "click",
            function () {

                window.location.href = "menu.html";

            }
        );

    }


    if (successCloseBtn) {

        successCloseBtn.addEventListener(
            "click",
            closeSuccessModal
        );

    }


    /* ---------------------------------------------------------
       ORDER TYPE
    --------------------------------------------------------- */

    const orderTypeInputs =
        document.querySelectorAll(
            'input[name="orderType"]'
        );

    orderTypeInputs.forEach(function (input) {

        input.addEventListener(
            "change",
            handleOrderTypeChange
        );

    });


    /* ---------------------------------------------------------
       PAYMENT
    --------------------------------------------------------- */

    const paymentInputs =
        document.querySelectorAll(
            'input[name="paymentMethod"]'
        );

    paymentInputs.forEach(function (input) {

        input.addEventListener(
            "change",
            function () {

                clearFieldError("paymentMethodError");

            }
        );

    });


    /* ---------------------------------------------------------
       CUSTOMER INPUTS
    --------------------------------------------------------- */

    const customerName =
        document.getElementById("customerName");

    const customerMobile =
        document.getElementById("customerMobile");

    const customerBranch =
        document.getElementById("customerBranch");

    const tableNumber =
        document.getElementById("tableNumber");

    const deliveryAddress =
        document.getElementById("deliveryAddress");

    const agreeTerms =
        document.getElementById("agreeTerms");


    if (customerName) {

        customerName.addEventListener(
            "input",
            function () {
                clearFieldError("customerNameError");
            }
        );

    }


    if (customerMobile) {

        customerMobile.addEventListener(
            "input",
            function () {

                this.value =
                    this.value.replace(
                        /[^0-9+\-\s]/g,
                        ""
                    );

                clearFieldError(
                    "customerMobileError"
                );

            }
        );

    }


    if (customerBranch) {

        customerBranch.addEventListener(
            "change",
            function () {

                clearFieldError(
                    "customerBranchError"
                );

            }
        );

    }


    if (tableNumber) {

        tableNumber.addEventListener(
            "input",
            function () {

                clearFieldError(
                    "tableNumberError"
                );

            }
        );

    }


    if (deliveryAddress) {

        deliveryAddress.addEventListener(
            "input",
            function () {

                clearFieldError(
                    "deliveryAddressError"
                );

            }
        );

    }


    if (agreeTerms) {

        agreeTerms.addEventListener(
            "change",
            function () {

                clearFieldError(
                    "agreeTermsError"
                );

            }
        );

    }


    /* ---------------------------------------------------------
       NOTES COUNTER
    --------------------------------------------------------- */

    if (orderNotes) {

        orderNotes.addEventListener(
            "input",
            updateNotesCounter
        );

    }


    /* ---------------------------------------------------------
       ESCAPE
    --------------------------------------------------------- */

    document.addEventListener(
        "keydown",
        function (event) {

            if (
                event.key === "Escape" &&
                !isSubmittingOrder
            ) {

                closeSuccessModal();

            }

        }
    );

}


/* =========================================================
   DEFAULT ORDER TYPE
========================================================= */

function setupDefaultOrderType() {

    const firstOrderType =
        document.querySelector(
            'input[name="orderType"]'
        );

    if (firstOrderType) {

        firstOrderType.checked = true;

        handleOrderTypeChange();

    }

}


/* =========================================================
   ORDER TYPE CHANGE
========================================================= */

function handleOrderTypeChange() {

    const selected =
        document.querySelector(
            'input[name="orderType"]:checked'
        );

    const dineInSection =
        document.getElementById("dineInSection");

    const deliverySection =
        document.getElementById("deliverySection");


    if (dineInSection) {

        dineInSection.hidden =
            !selected ||
            selected.value !== "Dine-In";

    }


    if (deliverySection) {

        deliverySection.hidden =
            !selected ||
            selected.value !== "Delivery";

    }


    clearFieldError("orderTypeError");

}


/* =========================================================
   LOAD CART
========================================================= */

function loadCheckoutCart() {

    checkoutCart = [];

    try {

        const savedCart =
            localStorage.getItem(
                CHECKOUT_CART_STORAGE
            );

        if (!savedCart) {

            updateCheckoutSummary();

            return;

        }


        const parsed =
            JSON.parse(savedCart);


        if (!Array.isArray(parsed)) {

            updateCheckoutSummary();

            return;

        }


        checkoutCart =
            parsed
                .filter(function (item) {

                    return (
                        item &&
                        Number(item.quantity) > 0
                    );

                })
                .map(function (item) {

                    return normalizeCheckoutItem(item);

                });


    } catch (error) {

        console.error(
            "PAPPRITO checkout cart error:",
            error
        );

        checkoutCart = [];

    }


    updateCheckoutSummary();

}


/* =========================================================
   NORMALIZE CART ITEM
========================================================= */

function normalizeCheckoutItem(item) {

    const quantity =
        Math.max(
            1,
            Number(item.quantity) || 1
        );


    const productId =
        item.productId ||
        item.id ||
        "";


    const unitPrice =
        getCheckoutItemUnitPrice(item);


    const customization =
        item.customization || null;


    return {

        id:
            item.id ||
            item.cartId ||
            productId,

        cartId:
            item.cartId ||
            item.id ||
            productId,

        productId:
            productId,

        name:
            item.name ||
            "Unnamed Product",

        category:
            item.category ||
            item.categoryName ||
            "",

        categoryName:
            item.categoryName ||
            item.category ||
            "",

        description:
            item.description ||
            "",

        image:
            item.image ||
            item.imageUrl ||
            item.photo ||
            item.thumbnail ||
            "",

        sellingPrice:
            Number(item.sellingPrice) || 0,

        basePrice:
            Number(item.basePrice) ||
            Number(item.sellingPrice) ||
            0,

        unitPrice:
            unitPrice,

        price:
            Number(item.price) ||
            unitPrice,

        quantity:
            quantity,

        total:
            unitPrice * quantity,

        customization:
            customization,

        selectedDrink:
            item.selectedDrink ||
            (
                customization &&
                customization.drink
            ) ||
            null,

        selectedAddons:
            Array.isArray(item.selectedAddons)
                ? item.selectedAddons
                : (
                    customization &&
                    Array.isArray(customization.addons)
                        ? customization.addons
                        : []
                ),

        addedAt:
            item.addedAt ||
            null

    };

}


/* =========================================================
   GET ITEM UNIT PRICE
========================================================= */

function getCheckoutItemUnitPrice(item) {

    if (!item) {
        return 0;
    }


    if (
        item.unitPrice !== undefined &&
        item.unitPrice !== null
    ) {

        const unitPrice =
            Number(item.unitPrice);

        if (!isNaN(unitPrice)) {
            return Math.max(0, unitPrice);
        }

    }


    if (
        item.price !== undefined &&
        item.price !== null
    ) {

        const price =
            Number(item.price);

        if (!isNaN(price)) {

            /*
             * If "price" represents total price and
             * quantity is greater than one, prefer
             * sellingPrice when available.
             */

            if (
                item.sellingPrice !== undefined &&
                item.sellingPrice !== null
            ) {

                const sellingPrice =
                    Number(item.sellingPrice);

                if (!isNaN(sellingPrice)) {
                    return Math.max(
                        0,
                        sellingPrice
                    );
                }

            }

            return Math.max(0, price);

        }

    }


    const sellingPrice =
        Number(item.sellingPrice);

    if (!isNaN(sellingPrice)) {

        return Math.max(
            0,
            sellingPrice
        );

    }


    return 0;

}


/* =========================================================
   UPDATE CHECKOUT SUMMARY
========================================================= */

function updateCheckoutSummary() {

    const checkoutItems =
        document.getElementById(
            "checkoutItems"
        );

    const checkoutEmpty =
        document.getElementById(
            "checkoutEmpty"
        );


    if (!checkoutItems) {
        return;
    }


    /* ---------------------------------------------------------
       EMPTY CART
    --------------------------------------------------------- */

    if (
        !Array.isArray(checkoutCart) ||
        checkoutCart.length === 0
    ) {

        checkoutItems.innerHTML = "";

        if (checkoutEmpty) {
            checkoutEmpty.hidden = false;
        }

        checkoutSubtotal = 0;

        checkoutDeliveryFee = 0;

        checkoutGrandTotal = 0;

        updateSummaryNumbers();

        return;

    }


    if (checkoutEmpty) {
        checkoutEmpty.hidden = true;
    }


    /* ---------------------------------------------------------
       ITEMS
    --------------------------------------------------------- */

    checkoutItems.innerHTML =
        checkoutCart
            .map(function (item) {

                return createCheckoutItemHTML(item);

            })
            .join("");


    /* ---------------------------------------------------------
       TOTALS
    --------------------------------------------------------- */

    checkoutSubtotal =
        checkoutCart.reduce(
            function (total, item) {

                const unitPrice =
                    getCheckoutItemUnitPrice(item);

                const quantity =
                    Math.max(
                        1,
                        Number(item.quantity) || 1
                    );

                return total +
                    unitPrice * quantity;

            },
            0
        );


    const orderType =
        document.querySelector(
            'input[name="orderType"]:checked'
        );


    if (
        orderType &&
        orderType.value === "Delivery"
    ) {

        checkoutDeliveryFee =
            CHECKOUT_DELIVERY_FEE;

    } else {

        checkoutDeliveryFee = 0;

    }


    checkoutGrandTotal =
        checkoutSubtotal +
        checkoutDeliveryFee;


    updateSummaryNumbers();

}


/* =========================================================
   CREATE CHECKOUT ITEM HTML
========================================================= */

function createCheckoutItemHTML(item) {

    const quantity =
        Math.max(
            1,
            Number(item.quantity) || 1
        );


    const unitPrice =
        getCheckoutItemUnitPrice(item);


    const itemTotal =
        unitPrice * quantity;


    const image =
        item.image ||
        "../assets/images/no-product.png";


    let customizationHTML = "";


    const drink =
        getItemDrink(item);


    if (drink) {

        customizationHTML +=
            "Drink: " +
            escapeHTML(
                getOptionName(drink)
            );

    }


    const addons =
        getItemAddons(item);


    if (addons.length > 0) {

        if (customizationHTML) {

            customizationHTML += "<br>";

        }

        customizationHTML +=
            "Add-ons: " +
            escapeHTML(
                addons
                    .map(function (addon) {

                        return getOptionName(addon);

                    })
                    .join(", ")
            );

    }


    return `
        <div class="checkout-item">

            <div class="checkout-item-image">

                <img
                    src="${escapeAttribute(image)}"
                    alt="${escapeAttribute(item.name)}"
                    loading="lazy"
                    onerror="this.src='../assets/images/no-product.png';">

            </div>


            <div class="checkout-item-info">

                <span class="checkout-item-name">
                    ${escapeHTML(item.name)}
                </span>


                ${
                    customizationHTML
                        ? `
                            <div class="checkout-item-customization">
                                ${customizationHTML}
                            </div>
                          `
                        : ""
                }


                <div class="checkout-item-meta">

                    <span class="checkout-item-qty">
                        Qty: ${quantity}
                    </span>

                    <strong class="checkout-item-price">
                        ${formatPeso(itemTotal)}
                    </strong>

                </div>

            </div>

        </div>
    `;

}


/* =========================================================
   CUSTOMIZATION HELPERS
========================================================= */

function getItemDrink(item) {

    if (!item) {
        return null;
    }


    if (
        item.selectedDrink &&
        typeof item.selectedDrink === "object"
    ) {

        return item.selectedDrink;

    }


    if (
        item.customization &&
        item.customization.drink
    ) {

        return item.customization.drink;

    }


    return null;

}


function getItemAddons(item) {

    if (!item) {
        return [];

    }


    if (
        Array.isArray(item.selectedAddons)
    ) {

        return item.selectedAddons;

    }


    if (
        item.customization &&
        Array.isArray(item.customization.addons)
    ) {

        return item.customization.addons;

    }


    return [];

}


function getOptionName(option) {

    if (!option) {
        return "";
    }


    if (typeof option === "string") {
        return option;
    }


    return (
        option.name ||
        option.title ||
        option.label ||
        ""
    );

}


/* =========================================================
   SUMMARY NUMBERS
========================================================= */

function updateSummaryNumbers() {

    const subtotalElement =
        document.getElementById(
            "summarySubtotal"
        );

    const deliveryElement =
        document.getElementById(
            "summaryDelivery"
        );

    const grandTotalElement =
        document.getElementById(
            "summaryGrandTotal"
        );

    const desktopTotal =
        document.getElementById(
            "desktopOrderTotal"
        );

    const mobileTotal =
        document.getElementById(
            "mobileOrderTotal"
        );

    const itemCountElement =
        document.getElementById(
            "summaryItemCount"
        );


    if (subtotalElement) {

        subtotalElement.textContent =
            formatPeso(checkoutSubtotal);

    }


    if (deliveryElement) {

        deliveryElement.textContent =
            checkoutDeliveryFee > 0
                ? formatPeso(checkoutDeliveryFee)
                : "₱0.00";

    }


    if (grandTotalElement) {

        grandTotalElement.textContent =
            formatPeso(checkoutGrandTotal);

    }


    if (desktopTotal) {

        desktopTotal.textContent =
            formatPeso(checkoutGrandTotal);

    }


    if (mobileTotal) {

        mobileTotal.textContent =
            formatPeso(checkoutGrandTotal);

    }


    if (itemCountElement) {

        const count =
            checkoutCart.reduce(
                function (total, item) {

                    return total +
                        (
                            Number(item.quantity) || 0
                        );

                },
                0
            );


        itemCountElement.textContent =
            count === 1
                ? "1 item"
                : count + " items";

    }

}


/* =========================================================
   NOTES COUNTER
========================================================= */

function updateNotesCounter() {

    const notes =
        document.getElementById(
            "orderNotes"
        );

    const counter =
        document.getElementById(
            "notesCharacterCount"
        );


    if (!notes || !counter) {
        return;
    }


    counter.textContent =
        notes.value.length;

}


/* =========================================================
   VALIDATE ORDER
========================================================= */

function validateCheckoutForm() {

    let valid = true;


    clearAllErrors();


    /* ---------------------------------------------------------
       CART
    --------------------------------------------------------- */

    if (
        !Array.isArray(checkoutCart) ||
        checkoutCart.length === 0
    ) {

        showCheckoutToast(
            "Your cart is empty."
        );

        return false;

    }


    /* ---------------------------------------------------------
       CUSTOMER NAME
    --------------------------------------------------------- */

    const customerName =
        document.getElementById(
            "customerName"
        );


    if (
        !customerName ||
        !customerName.value.trim()
    ) {

        setFieldError(
            "customerNameError",
            "Please enter your full name."
        );

        valid = false;

    }


    /* ---------------------------------------------------------
       MOBILE
    --------------------------------------------------------- */

    const customerMobile =
        document.getElementById(
            "customerMobile"
        );


    const mobileValue =
        customerMobile
            ? customerMobile.value.trim()
            : "";


    if (!mobileValue) {

        setFieldError(
            "customerMobileError",
            "Please enter your mobile number."
        );

        valid = false;

    } else if (
        mobileValue.replace(
            /[^0-9]/g,
            ""
        ).length < 8
    ) {

        setFieldError(
            "customerMobileError",
            "Please enter a valid mobile number."
        );

        valid = false;

    }


    /* ---------------------------------------------------------
       BRANCH
    --------------------------------------------------------- */

    const customerBranch =
        document.getElementById(
            "customerBranch"
        );


    if (
        !customerBranch ||
        !customerBranch.value
    ) {

        setFieldError(
            "customerBranchError",
            "Please select a branch."
        );

        valid = false;

    }


    /* ---------------------------------------------------------
       ORDER TYPE
    --------------------------------------------------------- */

    const orderType =
        document.querySelector(
            'input[name="orderType"]:checked'
        );


    if (!orderType) {

        setFieldError(
            "orderTypeError",
            "Please select an order type."
        );

        valid = false;

    } else if (
        orderType.value === "Dine-In"
    ) {

        const tableNumber =
            document.getElementById(
                "tableNumber"
            );


        if (
            !tableNumber ||
            !tableNumber.value.trim()
        ) {

            setFieldError(
                "tableNumberError",
                "Please enter your table number."
            );

            valid = false;

        }

    } else if (
        orderType.value === "Delivery"
    ) {

        const deliveryAddress =
            document.getElementById(
                "deliveryAddress"
            );


        if (
            !deliveryAddress ||
            !deliveryAddress.value.trim()
        ) {

            setFieldError(
                "deliveryAddressError",
                "Please enter your delivery address."
            );

            valid = false;

        }

    }


    /* ---------------------------------------------------------
       PAYMENT
    --------------------------------------------------------- */

    const paymentMethod =
        document.querySelector(
            'input[name="paymentMethod"]:checked'
        );


    if (!paymentMethod) {

        setFieldError(
            "paymentMethodError",
            "Please select a payment method."
        );

        valid = false;

    }


    /* ---------------------------------------------------------
       TERMS
    --------------------------------------------------------- */

    const agreeTerms =
        document.getElementById(
            "agreeTerms"
        );


    if (
        !agreeTerms ||
        !agreeTerms.checked
    ) {

        setFieldError(
            "agreeTermsError",
            "Please confirm the information before placing your order."
        );

        valid = false;

    }


    return valid;

}


/* =========================================================
   SUBMIT ORDER
========================================================= */

async function submitOrder() {

    if (isSubmittingOrder) {
        return;
    }


    if (!validateCheckoutForm()) {

        scrollToFirstError();

        return;

    }


    isSubmittingOrder = true;

    setSubmittingState(true);


    try {

        const database =
            getCheckoutDatabase();


        const customerName =
            document.getElementById(
                "customerName"
            ).value.trim();


        const mobile =
            document.getElementById(
                "customerMobile"
            ).value.trim();


        const branch =
            document.getElementById(
                "customerBranch"
            ).value;


        const selectedOrderType =
            document.querySelector(
                'input[name="orderType"]:checked'
            );


        const orderType =
            selectedOrderType
                ? selectedOrderType.value
                : "";


        const tableNumberElement =
            document.getElementById(
                "tableNumber"
            );


        const deliveryAddressElement =
            document.getElementById(
                "deliveryAddress"
            );


        const tableNumber =
            tableNumberElement &&
            orderType === "Dine-In"
                ? tableNumberElement.value.trim()
                : "";


        const deliveryAddress =
            deliveryAddressElement &&
            orderType === "Delivery"
                ? deliveryAddressElement.value.trim()
                : "";


        const selectedPayment =
            document.querySelector(
                'input[name="paymentMethod"]:checked'
            );


        const paymentMethod =
            selectedPayment
                ? selectedPayment.value
                : "";


        const notesElement =
            document.getElementById(
                "orderNotes"
            );


        const notes =
            notesElement
                ? notesElement.value.trim()
                : "";


        const createdAt =
            Date.now();


        const orderNumber =
            generateOrderNumber(
                new Date(createdAt)
            );


        const orderItems =
            checkoutCart.map(
                function (item) {

                    return buildFirebaseOrderItem(
                        item
                    );

                }
            );


        const orderData = {

            orderId:
                orderNumber,

            firebaseOrderId:
                "",

            customerName:
                customerName,

            mobile:
                mobile,

            branch:
                branch,

            orderType:
                orderType,

            tableNumber:
                tableNumber,

            deliveryAddress:
                deliveryAddress,

            paymentMethod:
                paymentMethod,

            notes:
                notes,

            items:
                orderItems,

            subtotal:
                roundMoney(checkoutSubtotal),

            deliveryFee:
                roundMoney(checkoutDeliveryFee),

            total:
                roundMoney(checkoutGrandTotal),

            status:
                "Pending",

            source:
                "PAPPRITO WEBSITE",

            createdAt:
                createdAt,

            timestamp:
                createdAt

        };


        /* -----------------------------------------------------
           SAVE TO FIREBASE
        ----------------------------------------------------- */

        const ordersRef =
            database.ref("orders");


        const newOrderRef =
            ordersRef.push();


        orderData.firebaseOrderId =
            newOrderRef.key;


        await newOrderRef.set(
            orderData
        );


        /* -----------------------------------------------------
           SUCCESS
        ----------------------------------------------------- */

        clearCheckoutCart();

        showSuccessModal(
            orderNumber
        );


        console.log(
            "PAPPRITO ORDER SUCCESS:",
            orderData
        );


    } catch (error) {

        console.error(
            "PAPPRITO ORDER SUBMISSION ERROR:",
            error
        );


        showCheckoutToast(
            getFirebaseErrorMessage(error)
        );

    } finally {

        isSubmittingOrder = false;

        setSubmittingState(false);

    }

}


/* =========================================================
   BUILD FIREBASE ORDER ITEM
========================================================= */

function buildFirebaseOrderItem(item) {

    const quantity =
        Math.max(
            1,
            Number(item.quantity) || 1
        );


    const unitPrice =
        getCheckoutItemUnitPrice(item);


    const total =
        unitPrice * quantity;


    return {

        id:
            item.id ||
            item.cartId ||
            item.productId ||
            "",

        cartId:
            item.cartId ||
            item.id ||
            "",

        productId:
            item.productId ||
            item.id ||
            "",

        name:
            item.name ||
            "",

        category:
            item.category ||
            item.categoryName ||
            "",

        description:
            item.description ||
            "",

        image:
            item.image ||
            "",

        basePrice:
            roundMoney(
                Number(item.basePrice) || 0
            ),

        unitPrice:
            roundMoney(unitPrice),

        quantity:
            quantity,

        total:
            roundMoney(total),

        customization:
            item.customization || null,

        selectedDrink:
            item.selectedDrink || null,

        selectedAddons:
            Array.isArray(item.selectedAddons)
                ? item.selectedAddons
                : [],

        addedAt:
            item.addedAt || null

    };

}


/* =========================================================
   CLEAR CART
========================================================= */

function clearCheckoutCart() {

    checkoutCart = [];

    try {

        localStorage.removeItem(
            CHECKOUT_CART_STORAGE
        );

    } catch (error) {

        console.error(
            "Unable to clear checkout cart:",
            error
        );

    }


    updateCheckoutSummary();

}


/* =========================================================
   SUBMITTING STATE
========================================================= */

function setSubmittingState(submitting) {

    const desktopButton =
        document.getElementById(
            "placeOrderBtn"
        );

    const mobileButton =
        document.getElementById(
            "placeOrderMobileBtn"
        );


    if (desktopButton) {

        desktopButton.disabled =
            submitting;


        const text =
            desktopButton.querySelector(
                ".place-order-text"
            );

        const loading =
            desktopButton.querySelector(
                ".place-order-loading"
            );


        if (text) {

            text.hidden =
                submitting;

        }


        if (loading) {

            loading.hidden =
                !submitting;

        }

    }


    if (mobileButton) {

        mobileButton.disabled =
            submitting;


        const span =
            mobileButton.querySelector(
                "span:first-child"
            );


        if (span) {

            span.textContent =
                submitting
                    ? "Processing..."
                    : "Place Order";

        }

    }

}


/* =========================================================
   SUCCESS MODAL
========================================================= */

function showSuccessModal(orderNumber) {

    const modal =
        document.getElementById(
            "successModal"
        );


    const orderNumberElement =
        document.getElementById(
            "successOrderNumber"
        );


    if (orderNumberElement) {

        orderNumberElement.textContent =
            orderNumber;

    }


    if (modal) {

        modal.hidden = false;

        document.body.style.overflow =
            "hidden";

    }

}


function closeSuccessModal() {

    const modal =
        document.getElementById(
            "successModal"
        );


    if (!modal) {
        return;
    }


    modal.hidden = true;

    document.body.style.overflow = "";

}


/* =========================================================
   ORDER NUMBER
========================================================= */

function generateOrderNumber(date) {

    const year =
        date.getFullYear();


    const month =
        String(
            date.getMonth() + 1
        ).padStart(2, "0");


    const day =
        String(
            date.getDate()
        ).padStart(2, "0");


    const random =
        Math.floor(
            1000 +
            Math.random() * 9000
        );


    return (
        "PAP-" +
        year +
        month +
        day +
        "-" +
        random
    );

}


/* =========================================================
   FIELD ERRORS
========================================================= */

function setFieldError(
    elementId,
    message
) {

    const element =
        document.getElementById(
            elementId
        );


    if (!element) {
        return;
    }


    element.textContent =
        message;

}


function clearFieldError(elementId) {

    const element =
        document.getElementById(
            elementId
        );


    if (!element) {
        return;
    }


    element.textContent = "";

}


function clearAllErrors() {

    const errors =
        document.querySelectorAll(
            ".field-error"
        );


    errors.forEach(function (element) {

        element.textContent = "";

    });

}


/* =========================================================
   SCROLL TO FIRST ERROR
========================================================= */

function scrollToFirstError() {

    const firstError =
        Array.from(
            document.querySelectorAll(
                ".field-error"
            )
        ).find(function (element) {

            return (
                element.textContent &&
                element.textContent.trim()
            );

        });


    if (!firstError) {
        return;
    }


    const parent =
        firstError.closest(
            ".form-group, .terms-box, .checkout-card"
        );


    const target =
        parent || firstError;


    target.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });

}


/* =========================================================
   TOAST
========================================================= */

let checkoutToastTimer = null;


function showCheckoutToast(message) {

    const toast =
        document.getElementById(
            "checkoutToast"
        );


    const messageElement =
        document.getElementById(
            "checkoutToastMessage"
        );


    if (!toast || !messageElement) {

        alert(message);

        return;

    }


    messageElement.textContent =
        message;


    toast.classList.add("show");


    clearTimeout(
        checkoutToastTimer
    );


    checkoutToastTimer =
        setTimeout(
            function () {

                toast.classList.remove(
                    "show"
                );

            },
            3000
        );

}


/* =========================================================
   FIREBASE ERROR MESSAGE
========================================================= */

function getFirebaseErrorMessage(error) {

    if (!error) {

        return "Unable to place your order.";

    }


    if (
        error.code ===
        "PERMISSION_DENIED"
    ) {

        return (
            "Firebase permission denied. " +
            "Please check your database rules."
        );

    }


    if (
        error.message &&
        error.message.toLowerCase().includes(
            "network"
        )
    ) {

        return (
            "Network error. " +
            "Please check your internet connection."
        );

    }


    if (error.message) {

        return (
            "Unable to place your order: " +
            error.message
        );

    }


    return "Unable to place your order.";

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
   ROUND MONEY
========================================================= */

function roundMoney(amount) {

    return Math.round(
        (Number(amount) || 0) * 100
    ) / 100;

}


/* =========================================================
   HTML ESCAPE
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
   GLOBAL CHECKOUT API
========================================================= */

window.PAPPRITO_CHECKOUT = {

    getCart: function () {

        return checkoutCart;

    },

    getSubtotal: function () {

        return checkoutSubtotal;

    },

    getDeliveryFee: function () {

        return checkoutDeliveryFee;

    },

    getGrandTotal: function () {

        return checkoutGrandTotal;

    },

    reloadCart: function () {

        loadCheckoutCart();

    },

    submitOrder: function () {

        return submitOrder();

    },

    generateOrderNumber:
        generateOrderNumber

};


/* =========================================================
   DEBUG
========================================================= */

window.PAPPRITO_CHECKOUT_DEBUG = {

    cart:
        function () {

            return checkoutCart;

        },

    subtotal:
        function () {

            return checkoutSubtotal;

        },

    deliveryFee:
        function () {

            return checkoutDeliveryFee;

        },

    total:
        function () {

            return checkoutGrandTotal;

        }

};
