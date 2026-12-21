/* ==========================================================
   PAPPRITO WEBSITE
   MENU SYSTEM
   UPDATED VERSION
   PART 1 — CORE + FIREBASE
========================================================== */

let menuCategories = [];
let menuProducts = [];
let selectedCategory = "all";

let selectedProduct = null;
let selectedQuantity = 1;

let menuCart = [];
let menuSearchValue = "";

let menuInitialized = false;

const MENU_CART_STORAGE = "pappritoMenuCart";

const MENU_DEFAULT_IMAGE =
    "../assets/images/no-product.png";


/* ==========================================================
   START
========================================================== */

document.addEventListener(
    "DOMContentLoaded",
    function(){

        startMenu();

    }
);


/* ==========================================================
   START MENU
========================================================== */

async function startMenu(){

    if(menuInitialized){

        return;

    }

    try{

        showMenuLoading();

        await waitForDatabase();

        /*
         * IMPORTANT:
         * PRODUCTS FIRST.
         * Categories must never block products.
         */

        await loadMenuProducts();


        /*
         * Categories are optional.
         */

        try{

            await loadMenuCategories();

        }catch(categoryError){

            console.warn(
                "Categories could not be loaded:",
                categoryError
            );

            menuCategories = [];

            renderMenuCategories();

        }


        loadCart();

        initializeMenuEvents();

        updateCartUI();

        updateMenuResultCount();

        menuInitialized = true;


        console.log(
            "PAPPRITO MENU READY"
        );

        console.log(
            "Products:",
            menuProducts.length
        );

        console.log(
            "Categories:",
            menuCategories.length
        );


    }catch(error){

        console.error(
            "PAPPRITO MENU ERROR:",
            error
        );

        showMenuError(error);

    }

}


/* ==========================================================
   WAIT FOR FIREBASE
========================================================== */

function waitForDatabase(){

    return new Promise(
        function(resolve,reject){

            let attempts = 0;

            const timer =
                setInterval(
                    function(){

                        attempts++;


                        if(
                            typeof db !== "undefined" &&
                            db &&
                            typeof db.ref === "function"
                        ){

                            clearInterval(timer);

                            resolve();

                            return;

                        }


                        if(
                            attempts >= 50
                        ){

                            clearInterval(timer);

                            reject(
                                new Error(
                                    "Firebase database is not available."
                                )
                            );

                        }

                    },
                    100
                );

        }
    );

}


/* ==========================================================
   DATABASE CHECK
========================================================== */

function checkDatabase(){

    if(
        typeof db === "undefined" ||
        !db ||
        typeof db.ref !== "function"
    ){

        throw new Error(
            "Firebase database 'db' is not available."
        );

    }

}


/* ==========================================================
   FORMAT PRICE
========================================================== */

function formatMenuPrice(
    amount
){

    const value =
        Number(amount) || 0;


    return (
        "₱" +
        value.toLocaleString(
            "en-PH",
            {
                minimumFractionDigits:2,
                maximumFractionDigits:2
            }
        )
    );

}


/* ==========================================================
   ESCAPE HTML
========================================================== */

function escapeHTML(
    value
){

    return String(
        value ?? ""
    )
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


/* ==========================================================
   GET PRODUCT IMAGE
========================================================== */

function getMenuProductImage(
    product
){

    if(!product){

        return MENU_DEFAULT_IMAGE;

    }


    return (
        product.image ||
        product.imageUrl ||
        product.photo ||
        product.productImage ||
        MENU_DEFAULT_IMAGE
    );

}


/* ==========================================================
   LOADING
========================================================== */

function showMenuLoading(){

    const container =
        document.getElementById(
            "menu-products"
        );


    if(!container){

        return;

    }


    container.innerHTML = `

        <div class="menu-loading">

            <div class="menu-loading-spinner"></div>

            <p>
                Loading menu...
            </p>

        </div>

    `;

}


/* ==========================================================
   ERROR
========================================================== */

function showMenuError(
    error
){

    console.error(
        error
    );


    const container =
        document.getElementById(
            "menu-products"
        );


    if(!container){

        return;

    }


    container.innerHTML = `

        <div class="menu-empty-state">

            <div class="menu-empty-icon">

                <i class="fa-solid fa-triangle-exclamation"></i>

            </div>

            <h3>
                Unable to load menu
            </h3>

            <p>
                Please refresh the page and try again.
            </p>

            <button
                type="button"
                onclick="refreshMenu()">

                <i class="fa-solid fa-rotate-right"></i>

                Try Again

            </button>

        </div>

    `;

}


/* ==========================================================
   PART 2 — CATEGORIES
========================================================== */


/* ==========================================================
   LOAD CATEGORIES
========================================================== */

async function loadMenuCategories(){

    checkDatabase();


    const snapshot =
        await db
            .ref("categories")
            .once("value");


    menuCategories = [];


    if(
        !snapshot.exists()
    ){

        renderMenuCategories();

        return;

    }


    snapshot.forEach(
        function(child){

            const category =
                child.val() || {};


            category.id =
                child.key;


            const status =
                String(
                    category.status ?? ""
                )
                .trim()
                .toLowerCase();


            const active =
                status === "active" ||
                status === "available" ||
                status === "enabled" ||
                status === "1" ||
                category.status === true;


            if(active){

                menuCategories.push(
                    category
                );

            }

        }
    );


    menuCategories.sort(
        function(a,b){

            const orderA =
                Number(
                    a.sortOrder ??
                    a.order ??
                    9999
                );


            const orderB =
                Number(
                    b.sortOrder ??
                    b.order ??
                    9999
                );


            if(
                orderA !== orderB
            ){

                return orderA - orderB;

            }


            return String(
                a.name ||
                a.categoryName ||
                ""
            )
            .localeCompare(
                String(
                    b.name ||
                    b.categoryName ||
                    ""
                ),
                "en",
                {
                    sensitivity:"base"
                }
            );

        }
    );


    renderMenuCategories();

}


/* ==========================================================
   CATEGORY NAME
========================================================== */

function getMenuCategoryName(
    category
){

    return (
        category.name ||
        category.categoryName ||
        category.title ||
        "Category"
    );

}


/* ==========================================================
   RENDER CATEGORIES
========================================================== */

function renderMenuCategories(){

    const wrapper =
        document.getElementById(
            "menu-category-wrapper"
        );


    if(!wrapper){

        return;

    }


    wrapper.innerHTML = "";


    const allButton =
        document.createElement(
            "button"
        );


    allButton.type =
        "button";


    allButton.className =
        "menu-category-btn active";


    allButton.dataset.category =
        "all";


    allButton.innerHTML = `

        <span>
            All
        </span>

    `;


    wrapper.appendChild(
        allButton
    );


    menuCategories.forEach(
        function(category){

            const button =
                document.createElement(
                    "button"
                );


            button.type =
                "button";


            button.className =
                "menu-category-btn";


            button.dataset.category =
                category.name ||
                category.categoryName ||
                "";


            button.innerHTML = `

                <span>
                    ${escapeHTML(
                        getMenuCategoryName(
                            category
                        )
                    )}
                </span>

            `;


            wrapper.appendChild(
                button
            );

        }
    );


    updateActiveCategory();

}


/* ==========================================================
   ACTIVE CATEGORY
========================================================== */

function updateActiveCategory(){

    const buttons =
        document.querySelectorAll(
            ".menu-category-btn"
        );


    buttons.forEach(
        function(button){

            const category =
                String(
                    button.dataset.category ||
                    ""
                )
                .trim()
                .toLowerCase();


            const selected =
                String(
                    selectedCategory
                )
                .trim()
                .toLowerCase();


            button.classList.toggle(
                "active",
                category === selected
            );

        }
    );

}


/* ==========================================================
   CATEGORY EVENTS
========================================================== */

function initializeCategoryEvents(){

    const wrapper =
        document.getElementById(
            "menu-category-wrapper"
        );


    if(!wrapper){

        return;

    }


    wrapper.addEventListener(
        "click",
        function(event){

            const button =
                event.target.closest(
                    ".menu-category-btn"
                );


            if(!button){

                return;

            }


            selectedCategory =
                button.dataset.category ||
                "all";


            updateActiveCategory();

            renderMenuProducts();

            updateMenuResultCount();

        }
    );

}


/* ==========================================================
   CATEGORY SCROLL
========================================================== */

function initializeCategoryScroll(){

    const wrapper =
        document.getElementById(
            "menu-category-wrapper"
        );


    const left =
        document.getElementById(
            "categoryScrollLeft"
        );


    const right =
        document.getElementById(
            "categoryScrollRight"
        );


    if(
        left &&
        wrapper
    ){

        left.addEventListener(
            "click",
            function(){

                wrapper.scrollBy({
                    left:-280,
                    behavior:"smooth"
                });

            }
        );

    }


    if(
        right &&
        wrapper
    ){

        right.addEventListener(
            "click",
            function(){

                wrapper.scrollBy({
                    left:280,
                    behavior:"smooth"
                });

            }
        );

    }

}


/* ==========================================================
   PART 3 — PRODUCTS
========================================================== */


/* ==========================================================
   LOAD PRODUCTS
========================================================== */

async function loadMenuProducts(){

    checkDatabase();


    const snapshot =
        await db
        .ref("products")
        .once("value");


    menuProducts = [];


    if(
        !snapshot.exists()
    ){

        console.warn(
            "PAPPRITO MENU: No products found."
        );

        renderMenuProducts();

        return;

    }


    snapshot.forEach(
        function(child){

            const product =
                child.val() || {};


            product.id =
                child.key;


            product.categoryName =
                product.categoryName ||
                product.category ||
                "";


            const status =
                String(
                    product.status ?? ""
                )
                .trim()
                .toLowerCase();


            /*
             * Active product.
             */

            const active =
                status === "active" ||
                status === "available" ||
                status === "enabled" ||
                status === "1" ||
                product.status === true;


            if(active){

                menuProducts.push(
                    product
                );

            }

        }
    );


    menuProducts.sort(
        function(a,b){

            return String(
                a.name || ""
            )
            .localeCompare(
                String(
                    b.name || ""
                ),
                "en",
                {
                    sensitivity:"base"
                }
            );

        }
    );


    console.log(
        "PAPPRITO PRODUCTS LOADED:",
        menuProducts.length
    );


    renderMenuProducts();

}


/* ==========================================================
   GET FILTERED PRODUCTS
========================================================== */

function getFilteredProducts(){

    let products =
        menuProducts.slice();


    if(
        selectedCategory !== "all"
    ){

        const selected =
            String(
                selectedCategory
            )
            .trim()
            .toLowerCase();


        products =
            products.filter(
                function(product){

                    return String(
                        product.categoryName ||
                        product.category ||
                        ""
                    )
                    .trim()
                    .toLowerCase() ===
                    selected;

                }
            );

    }


    if(
        menuSearchValue
    ){

        const search =
            String(
                menuSearchValue
            )
            .trim()
            .toLowerCase();


        products =
            products.filter(
                function(product){

                    const name =
                        String(
                            product.name ||
                            ""
                        )
                        .toLowerCase();


                    const description =
                        String(
                            product.description ||
                            ""
                        )
                        .toLowerCase();


                    const category =
                        String(
                            product.categoryName ||
                            product.category ||
                            ""
                        )
                        .toLowerCase();


                    return (
                        name.includes(search) ||
                        description.includes(search) ||
                        category.includes(search)
                    );

                }
            );

    }


    return products;

}


/* ==========================================================
   RENDER PRODUCTS
========================================================== */

function renderMenuProducts(){

    const container =
        document.getElementById(
            "menu-products"
        );


    const empty =
        document.getElementById(
            "menu-empty"
        );


    if(!container){

        return;

    }


    const products =
        getFilteredProducts();


    container.innerHTML = "";


    if(
        products.length === 0
    ){

        if(empty){

            empty.style.display =
                "flex";

        }

        updateMenuResultCount();

        return;

    }


    if(empty){

        empty.style.display =
            "none";

    }


    products.forEach(
        function(product){

            container.insertAdjacentHTML(
                "beforeend",
                createMenuProductHTML(
                    product
                )
            );

        }
    );


    /*
     * Allow the customization module
     * to connect dynamically generated cards.
     */

    if(
        typeof window.connectAllProductCards ===
        "function"
    ){

        setTimeout(
            function(){

                window.connectAllProductCards();

            },
            0
        );

    }


    updateMenuResultCount();

}


/* ==========================================================
   PRODUCT HTML
========================================================== */

function createMenuProductHTML(
    product
){

    const id =
        escapeHTML(
            product.id
        );


    const name =
        escapeHTML(
            product.name ||
            "Product"
        );


    const description =
        escapeHTML(
            product.description ||
            "Freshly prepared with quality ingredients."
        );


    const category =
        escapeHTML(
            product.categoryName ||
            product.category ||
            "Menu"
        );


    const image =
        escapeHTML(
            getMenuProductImage(
                product
            )
        );


    const price =
        Number(
            product.sellingPrice ??
            product.price ??
            product.amount ??
            0
        ) || 0;


    return `

        <article
            class="product-card menu-product-card"
            data-product-card
            data-product-id="${id}">

            <div class="product-card-image">

                <img
                    src="${image}"
                    alt="${name}"
                    loading="lazy">

            </div>


            <div class="product-card-content">

                <span class="product-card-category">

                    ${category}

                </span>


                <h3 class="product-card-name">

                    ${name}

                </h3>


                <p class="product-card-description">

                    ${description}

                </p>


                <div class="product-card-footer">

                    <strong class="product-card-price">

                        ${formatMenuPrice(price)}

                    </strong>


                    <button
                        type="button"
                        class="product-add-btn add-to-cart"
                        data-add-cart
                        aria-label="Add ${name}">

                        <i class="fa-solid fa-plus"></i>

                    </button>

                </div>

            </div>

        </article>

    `;

}


/* ==========================================================
   PRODUCT EVENTS
========================================================== */

function initializeProductEvents(){

    const container =
        document.getElementById(
            "menu-products"
        );


    if(!container){

        return;

    }


    container.addEventListener(
        "click",
        function(event){

            const button =
                event.target.closest(
                    ".product-add-btn, .add-to-cart, [data-add-cart]"
                );


            const card =
                event.target.closest(
                    ".product-card, .menu-product-card, [data-product-card]"
                );


            if(!card){

                return;

            }


            const productId =
                card.dataset.productId;


            if(!productId){

                return;

            }


            const product =
                menuProducts.find(
                    function(item){

                        return String(
                            item.id
                        ) ===
                        String(
                            productId
                        );

                    }
                );


            if(!product){

                return;

            }


            /*
             * The customization module gets
             * first chance for products that
             * contain customization options.
             */

            if(
                button &&
                typeof window.productHasCustomization ===
                "function" &&
                window.productHasCustomization(
                    product
                )
            ){

                event.preventDefault();

                event.stopPropagation();

                if(
                    typeof window.openProductCustomization ===
                    "function"
                ){

                    window.openProductCustomization(
                        product
                    );

                }

                return;

            }


            if(button){

                event.preventDefault();

                openProductModal(
                    productId
                );

                return;

            }


            openProductModal(
                productId
            );

        }
    );

}


/* ==========================================================
   SEARCH
========================================================== */

function initializeMenuSearch(){

    const input =
        document.getElementById(
            "menuSearch"
        );


    const clearButton =
        document.getElementById(
            "clearMenuSearch"
        );


    if(input){

        input.addEventListener(
            "input",
            function(){

                menuSearchValue =
                    input.value || "";


                if(clearButton){

                    clearButton.classList.toggle(
                        "show",
                        Boolean(
                            menuSearchValue
                        )
                    );

                }


                renderMenuProducts();

                updateMenuResultCount();

            }
        );

    }


    if(clearButton){

        clearButton.addEventListener(
            "click",
            function(){

                if(input){

                    input.value = "";

                }


                menuSearchValue = "";

                clearButton.classList.remove(
                    "show"
                );


                renderMenuProducts();

                updateMenuResultCount();

            }
        );

    }

}


/* ==========================================================
   RESET
========================================================== */

function initializeResetButton(){

    const button =
        document.getElementById(
            "resetMenuSearch"
        );


    if(!button){

        return;

    }


    button.addEventListener(
        "click",
        function(){

            resetMenu();

        }
    );

}


/* ==========================================================
   RESET MENU
========================================================== */

function resetMenu(){

    selectedCategory =
        "all";


    menuSearchValue =
        "";


    const input =
        document.getElementById(
            "menuSearch"
        );


    if(input){

        input.value = "";

    }


    const clearButton =
        document.getElementById(
            "clearMenuSearch"
        );


    if(clearButton){

        clearButton.classList.remove(
            "show"
        );

    }


    updateActiveCategory();

    renderMenuProducts();

    updateMenuResultCount();

}


/* ==========================================================
   RESULT COUNT
========================================================== */

function updateMenuResultCount(){

    const element =
        document.getElementById(
            "menu-result-count"
        );


    if(!element){

        return;

    }


    const count =
        getFilteredProducts().length;


    element.textContent =
        count === 1
            ? "1 item"
            : count + " items";

}


/* ==========================================================
   PART 5 — PRODUCT MODAL
========================================================== */


/* ==========================================================
   OPEN MODAL
========================================================== */

function openProductModal(
    productId
){

    const product =
        menuProducts.find(
            function(item){

                return String(
                    item.id
                ) ===
                String(
                    productId
                );

            }
        );


    if(!product){

        console.warn(
            "Product not found:",
            productId
        );

        return;

    }


    selectedProduct =
        product;


    /*
     * FIX:
     * Modal quantity always starts at 1.
     */

    selectedQuantity =
        1;


    const modal =
        document.getElementById(
            "productModal"
        );


    const image =
        document.getElementById(
            "modalImage"
        );


    const category =
        document.getElementById(
            "modalCategory"
        );


    const name =
        document.getElementById(
            "modalName"
        );


    const description =
        document.getElementById(
            "modalDescription"
        );


    const price =
        document.getElementById(
            "modalPrice"
        );


    const quantity =
        document.getElementById(
            "modalQty"
        );


    if(image){

        image.src =
            getMenuProductImage(
                product
            );

        image.alt =
            product.name ||
            "Product";

    }


    if(category){

        category.textContent =
            product.categoryName ||
            "Menu";

    }


    if(name){

        name.textContent =
            product.name ||
            "Product";

    }


    if(description){

        description.textContent =
            product.description ||
            "Freshly prepared with quality ingredients.";

    }


    if(price){

        price.textContent =
            formatMenuPrice(
                product.sellingPrice ??
                product.price ??
                0
            );

    }


    if(quantity){

        quantity.textContent =
            "1";

    }


    updateModalTotal();


    if(modal){

        modal.classList.add(
            "active"
        );


        modal.setAttribute(
            "aria-hidden",
            "false"
        );

    }


    document.body.classList.add(
        "product-modal-open"
    );

}


/* ==========================================================
   CLOSE MODAL
========================================================== */

function closeProductModal(){

    const modal =
        document.getElementById(
            "productModal"
        );


    if(modal){

        modal.classList.remove(
            "active"
        );


        modal.setAttribute(
            "aria-hidden",
            "true"
        );

    }


    document.body.classList.remove(
        "product-modal-open"
    );


    selectedProduct =
        null;


    selectedQuantity =
        1;

}


/* ==========================================================
   MODAL TOTAL
========================================================== */

function updateModalTotal(){

    if(!selectedProduct){

        return;

    }


    const quantity =
        document.getElementById(
            "modalQty"
        );


    const total =
        document.getElementById(
            "modalTotalPrice"
        );


    const price =
        Number(
            selectedProduct.sellingPrice ??
            selectedProduct.price ??
            selectedProduct.amount ??
            0
        ) || 0;


    const calculated =
        price *
        Math.max(
            1,
            selectedQuantity
        );


    if(quantity){

        quantity.textContent =
            Math.max(
                1,
                selectedQuantity
            );

    }


    if(total){

        total.textContent =
            formatMenuPrice(
                calculated
            );

    }

}


/* ==========================================================
   MINUS
========================================================== */

function decreaseModalQuantity(){

    if(!selectedProduct){

        return;

    }


    /*
     * FIX:
     * Never allow quantity below 1.
     */

    if(
        selectedQuantity > 1
    ){

        selectedQuantity--;

    }


    updateModalTotal();

}


/* ==========================================================
   PLUS
========================================================== */

function increaseModalQuantity(){

    if(!selectedProduct){

        return;

    }


    selectedQuantity++;


    updateModalTotal();

}


/* ==========================================================
   ADD TO CART
========================================================== */

function addSelectedProductToCart(){

    if(!selectedProduct){

        return;

    }


    /*
     * Always guarantee a minimum
     * quantity of 1.
     */

    selectedQuantity =
        Math.max(
            1,
            Number(
                selectedQuantity
            ) || 1
        );


    addProductToCart(
        selectedProduct,
        selectedQuantity
    );


    showMenuToast(
        selectedProduct.name +
        " added to cart"
    );


    closeProductModal();


    openCart();

}


/* ==========================================================
   MODAL EVENTS
========================================================== */

function initializeProductModalEvents(){

    const closeButton =
        document.getElementById(
            "closeProductModal"
        );


    const backdrop =
        document.getElementById(
            "productModalBackdrop"
        );


    const minusButton =
        document.getElementById(
            "modalQtyMinus"
        );


    const plusButton =
        document.getElementById(
            "modalQtyPlus"
        );


    const orderButton =
        document.getElementById(
            "modalOrderBtn"
        );


    if(closeButton){

        closeButton.addEventListener(
            "click",
            closeProductModal
        );

    }


    if(backdrop){

        backdrop.addEventListener(
            "click",
            closeProductModal
        );

    }


    if(minusButton){

        minusButton.addEventListener(
            "click",
            decreaseModalQuantity
        );

    }


    if(plusButton){

        plusButton.addEventListener(
            "click",
            increaseModalQuantity
        );

    }


    if(orderButton){

        orderButton.addEventListener(
            "click",
            addSelectedProductToCart
        );

    }

}


/* ==========================================================
   MODAL ESCAPE
========================================================== */

function initializeModalKeyboard(){

    document.addEventListener(
        "keydown",
        function(event){

            if(
                event.key === "Escape"
            ){

                closeProductModal();

            }

        }
    );

}


/* ==========================================================
   PART 6 — CART ENGINE
========================================================== */


/* ==========================================================
   LOAD CART
========================================================== */

function loadCart(){

    try{

        const saved =
            localStorage.getItem(
                MENU_CART_STORAGE
            );


        if(!saved){

            menuCart = [];

            return;

        }


        const parsed =
            JSON.parse(
                saved
            );


        if(
            !Array.isArray(parsed)
        ){

            menuCart = [];

            return;

        }


        menuCart =
            parsed
            .filter(
                function(item){

                    return (
                        item &&
                        (item.id || item.productId) &&
                        Number(
                            item.quantity || 0
                        ) > 0
                    );

                }
            )
            .map(
                function(item){

                    const basePrice =
                        Number(
                            item.sellingPrice ??
                            item.unitPrice ??
                            item.price ??
                            item.basePrice ??
                            0
                        ) || 0;


                    return {

                        ...item,

                        id:
                            item.id ||
                            item.productId,

                        productId:
                            item.productId ||
                            item.id,

                        name:
                            item.name ||
                            "Product",

                        categoryName:
                            item.categoryName ||
                            item.category ||
                            "Menu",

                        description:
                            item.description ||
                            "",

                        image:
                            item.image ||
                            item.imageUrl ||
                            item.photo ||
                            "",

                        sellingPrice:
                            basePrice,

                        unitPrice:
                            Number(
                                item.unitPrice ??
                                basePrice
                            ) || 0,

                        quantity:
                            Math.max(
                                1,
                                Math.floor(
                                    Number(
                                        item.quantity ||
                                        1
                                    )
                                )
                            )

                    };

                }
            );


    }catch(error){

        console.error(
            "CART LOAD ERROR:",
            error
        );


        menuCart = [];

    }

}


/* ==========================================================
   SAVE CART
========================================================== */

function saveCart(){

    try{

        localStorage.setItem(
            MENU_CART_STORAGE,
            JSON.stringify(
                menuCart
            )
        );


    }catch(error){

        console.error(
            "CART SAVE ERROR:",
            error
        );

    }

}


/* ==========================================================
   GET CART ITEM KEY
========================================================== */

function getCartItemKey(
    product
){

    if(!product){

        return "";

    }


    if(product.cartItemId){

        return String(
            product.cartItemId
        );

    }


    const productId =
        product.productId ||
        product.id ||
        "product";


    const drink =
        product.selectedDrink ||
        (
            product.customization &&
            product.customization.drink
        );


    const addons =
        product.selectedAddons ||
        (
            product.customization &&
            product.customization.addons
        ) ||
        [];


    /*
     * Normal product:
     * use the product ID.
     */

    if(
        !drink &&
        (
            !Array.isArray(addons) ||
            addons.length === 0
        )
    ){

        return String(
            productId
        );

    }


    const drinkId =
        drink &&
        drink.id
            ? String(
                drink.id
            )
            : "nodrink";


    const addonIds =
        Array.isArray(addons)
            ? addons
                .map(
                    function(addon){

                        return addon &&
                            addon.id
                            ? String(
                                addon.id
                            )
                            : String(
                                addon &&
                                addon.name ||
                                "addon"
                            );

                    }
                )
                .sort()
                .join("-")
            : "noaddons";


    return (
        String(
            productId
        ) +
        "__" +
        drinkId +
        "__" +
        (
            addonIds ||
            "noaddons"
        )
    );

}


/* ==========================================================
   FIND CART ITEM
========================================================== */

function findCartItem(
    productId,
    cartItemId
){

    const key =
        cartItemId ||
        productId;


    return menuCart.find(
        function(item){

            return (
                String(
                    item.cartItemId ||
                    item.id
                ) ===
                String(
                    key
                )
                ||
                (
                    !cartItemId &&
                    String(
                        item.id
                    ) ===
                    String(
                        key
                    )
                )
            );

        }
    );

}


/* ==========================================================
   ADD PRODUCT
========================================================== */

function addProductToCart(
    product,
    quantity
){

    if(!product){

        return;

    }


    const qty =
        Math.max(
            1,
            Math.floor(
                Number(
                    quantity ||
                    product.quantity ||
                    1
                )
            )
        );


    /*
     * Customized items have their own
     * cart line identity.
     */

    const isCustomized =
        Boolean(
            product.cartItemId ||
            product.customization ||
            product.selectedDrink ||
            product.selectedAddons
        );


    const productId =
        product.productId ||
        product.id;


    if(!productId){

        console.warn(
            "Cannot add product without an ID.",
            product
        );

        return;

    }


    const cartItemId =
        isCustomized
            ? (
                product.cartItemId ||
                getCartItemKey(product) +
                "__" +
                Date.now()
            )
            : String(
                productId
            );


    const existing =
        menuCart.find(
            function(item){

                return String(
                    item.cartItemId ||
                    item.id
                ) ===
                String(
                    cartItemId
                );

            }
        );


    const unitPrice =
        Number(
            product.unitPrice ??
            product.sellingPrice ??
            product.price ??
            0
        ) || 0;


    const image =
        product.image ||
        product.imageUrl ||
        product.photo ||
        "";


    if(existing){

        existing.quantity =
            Number(
                existing.quantity || 0
            ) +
            qty;

    }else{

        menuCart.push({

            ...product,

            id:
                String(
                    productId
                ),

            productId:
                String(
                    productId
                ),

            cartItemId:
                cartItemId,

            name:
                product.name ||
                "Product",

            categoryName:
                product.categoryName ||
                product.category ||
                "Menu",

            description:
                product.description ||
                "",

            image:
                image,

            sellingPrice:
                unitPrice,

            unitPrice:
                unitPrice,

            quantity:
                qty

        });

    }


    saveCart();


    updateCartUI();

}


/* ==========================================================
   INCREASE
========================================================== */

function increaseCartItem(
    productId
){

    const item =
        findCartItem(
            productId
        );


    if(!item){

        return;

    }


    item.quantity =
        Number(
            item.quantity || 0
        )
        +
        1;


    saveCart();


    updateCartUI();

}


/* ==========================================================
   DECREASE
========================================================== */

function decreaseCartItem(
    productId
){

    const item =
        findCartItem(
            productId
        );


    if(!item){

        return;

    }


    if(
        Number(
            item.quantity || 0
        ) <= 1
    ){

        removeFromCart(
            productId
        );

        return;

    }


    item.quantity--;


    saveCart();


    updateCartUI();

}


/* ==========================================================
   REMOVE
========================================================== */

function removeFromCart(
    productId
){

    menuCart =
        menuCart.filter(
            function(item){

                return String(
                    item.cartItemId ||
                    item.id
                ) !==
                String(
                    productId
                );

            }
        );


    saveCart();


    updateCartUI();

}


/* ==========================================================
   CLEAR
========================================================== */

function clearCart(){

    menuCart = [];


    saveCart();


    updateCartUI();

}


/* ==========================================================
   CART QUANTITY
========================================================== */

function getCartQuantity(){

    return menuCart.reduce(
        function(total,item){

            return total +
                Number(
                    item.quantity || 0
                );

        },
        0
    );

}


/* ==========================================================
   SUBTOTAL
========================================================== */

function getCartSubtotal(){

    return menuCart.reduce(
        function(total,item){

            return total +
                (
                    Number(
                        item.unitPrice ??
                        item.sellingPrice ??
                        item.price ??
                        0
                    )
                    *
                    Number(
                        item.quantity || 0
                    )
                );

        },
        0
    );

}


/* ==========================================================
   TOTAL
========================================================== */

function getCartTotal(){

    return getCartSubtotal();

}


/* ==========================================================
   PART 7 — CART DISPLAY + DRAWER
========================================================== */


/* ==========================================================
   RENDER CART ITEMS
========================================================== */

function renderCartItems(){

    const container =
        document.getElementById(
            "cartItems"
        );


    const empty =
        document.getElementById(
            "cartEmpty"
        );


    const summary =
        document.getElementById(
            "cartSummary"
        );


    if(!container){

        return;

    }


    if(
        menuCart.length === 0
    ){

        container.innerHTML = "";


        if(empty){

            empty.style.display =
                "flex";

        }


        if(summary){

            summary.style.display =
                "none";

        }


        return;

    }


    if(empty){

        empty.style.display =
            "none";

    }


    if(summary){

        summary.style.display =
            "block";

    }


    container.innerHTML = "";


    menuCart.forEach(
        function(item){

            container.insertAdjacentHTML(
                "beforeend",
                createCartItemHTML(
                    item
                )
            );

        }
    );

}


/* ==========================================================
   CART ITEM HTML
========================================================== */

function createCartItemHTML(
    item
){

    const id =
        escapeHTML(
            item.cartItemId ||
            item.id
        );


    const name =
        escapeHTML(
            item.name ||
            "Product"
        );


    const image =
        escapeHTML(
            getMenuProductImage(
                item
            )
        );


    const price =
        Number(
            item.unitPrice ??
            item.sellingPrice ??
            item.price ??
            0
        ) || 0;


    const quantity =
        Math.max(
            1,
            Number(
                item.quantity || 1
            )
        );


    const total =
        price *
        quantity;


    let customizationHTML = "";


    if(
        item.customization
    ){

        const drink =
            item.customization.drink;


        const addons =
            Array.isArray(
                item.customization.addons
            )
                ? item.customization.addons
                : [];


        const customizationParts = [];


        if(
            drink &&
            drink.name
        ){

            customizationParts.push(
                "Drink: " +
                escapeHTML(
                    drink.name
                )
            );

        }


        if(
            addons.length
        ){

            customizationParts.push(
                "Add-ons: " +
                addons
                    .map(
                        function(addon){

                            return escapeHTML(
                                addon.name ||
                                ""
                            );

                        }
                    )
                    .join(", ")
            );

        }


        if(
            customizationParts.length
        ){

            customizationHTML = `

                <div class="cart-item-customization">

                    ${customizationParts.join(
                        "<br>"
                    )}

                </div>

            `;

        }

    }


    return `

        <div
            class="cart-item"
            data-cart-id="${id}">

            <div class="cart-item-image">

                <img
                    src="${image}"
                    alt="${name}"
                    loading="lazy">

            </div>


            <div class="cart-item-body">

                <div class="cart-item-name">

                    ${name}

                </div>


                ${customizationHTML}


                <div class="cart-item-price">

                    ${formatMenuPrice(price)}

                </div>


                <div class="cart-item-controls">

                    <div class="cart-item-quantity">

                        <button
                            type="button"
                            class="cart-quantity-btn"
                            onclick="decreaseCartItem('${id}')">

                            <i class="fa-solid fa-minus"></i>

                        </button>


                        <span class="cart-item-qty">

                            ${quantity}

                        </span>


                        <button
                            type="button"
                            class="cart-quantity-btn"
                            onclick="increaseCartItem('${id}')">

                            <i class="fa-solid fa-plus"></i>

                        </button>

                    </div>


                    <strong class="cart-item-total">

                        ${formatMenuPrice(total)}

                    </strong>

                </div>

            </div>


            <button
                type="button"
                class="cart-item-remove"
                onclick="removeFromCart('${id}')"
                aria-label="Remove ${name}">

                <i class="fa-solid fa-trash"></i>

            </button>

        </div>

    `;

}


/* ==========================================================
   UPDATE CART UI
========================================================== */

function updateCartUI(){

    const quantity =
        getCartQuantity();


    const subtotal =
        getCartSubtotal();


    const total =
        getCartTotal();


    const count =
        document.getElementById(
            "cartCount"
        );


    const floatingTotal =
        document.getElementById(
            "cartTotal"
        );


    const subtotalElement =
        document.getElementById(
            "cartSubtotal"
        );


    const deliveryElement =
        document.getElementById(
            "cartDelivery"
        );


    const grandTotal =
        document.getElementById(
            "cartGrandTotal"
        );


    const checkout =
        document.getElementById(
            "checkoutBtn"
        );


    if(count){

        count.textContent =
            quantity;


        count.classList.toggle(
            "show",
            quantity > 0
        );

    }


    if(floatingTotal){

        floatingTotal.textContent =
            formatMenuPrice(
                total
            );

    }


    if(subtotalElement){

        subtotalElement.textContent =
            formatMenuPrice(
                subtotal
            );

    }


    if(deliveryElement){

        deliveryElement.textContent =
            "₱0.00";

    }


    if(grandTotal){

        grandTotal.textContent =
            formatMenuPrice(
                total
            );

    }


    if(checkout){

        checkout.disabled =
            quantity === 0;

    }


    renderCartItems();

}


/* ==========================================================
   OPEN CART
========================================================== */

function openCart(){

    const overlay =
        document.getElementById(
            "cartOverlay"
        );


    const drawer =
        document.getElementById(
            "cartDrawer"
        );


    if(overlay){

        overlay.classList.add(
            "active"
        );

    }


    if(drawer){

        drawer.classList.add(
            "active"
        );

        drawer.setAttribute(
            "aria-hidden",
            "false"
        );

    }


    document.body.classList.add(
        "cart-open"
    );


    updateCartUI();

}


/* ==========================================================
   CLOSE CART
========================================================== */

function closeCart(){

    const overlay =
        document.getElementById(
            "cartOverlay"
        );


    const drawer =
        document.getElementById(
            "cartDrawer"
        );


    if(overlay){

        overlay.classList.remove(
            "active"
        );

    }


    if(drawer){

        drawer.classList.remove(
            "active"
        );

        drawer.setAttribute(
            "aria-hidden",
            "true"
        );

    }


    document.body.classList.remove(
        "cart-open"
    );

}


/* ==========================================================
   TOGGLE CART
========================================================== */

function toggleCart(){

    const drawer =
        document.getElementById(
            "cartDrawer"
        );


    if(
        drawer &&
        drawer.classList.contains(
            "active"
        )
    ){

        closeCart();

    }else{

        openCart();

    }

}


/* ==========================================================
   CART EVENTS
========================================================== */

function initializeCartEvents(){

    const floatingCart =
        document.getElementById(
            "floatingCart"
        );


    const viewCart =
        document.getElementById(
            "viewCartBtn"
        );


    const closeButton =
        document.getElementById(
            "closeCartBtn"
        );


    const overlay =
        document.getElementById(
            "cartOverlay"
        );


    const startOrdering =
        document.getElementById(
            "startOrderingBtn"
        );


    if(floatingCart){

        floatingCart.addEventListener(
            "click",
            function(){

                openCart();

            }
        );

    }


    if(viewCart){

        viewCart.addEventListener(
            "click",
            function(event){

                event.preventDefault();

                openCart();

            }
        );

    }


    if(closeButton){

        closeButton.addEventListener(
            "click",
            closeCart
        );

    }


    if(overlay){

        overlay.addEventListener(
            "click",
            closeCart
        );

    }


    if(startOrdering){

        startOrdering.addEventListener(
            "click",
            function(event){

                event.preventDefault();

                closeCart();

                scrollToProducts();

            }
        );

    }

}


/* ==========================================================
   PART 8 — CHECKOUT + EVENTS
========================================================== */


/* ==========================================================
   CHECKOUT
========================================================== */

function initializeCheckout(){

    const button =
        document.getElementById(
            "checkoutBtn"
        );


    if(!button){

        return;

    }


    /*
     * Prevent duplicate checkout listeners.
     */

    if(
        button.dataset.checkoutInitialized ===
        "true"
    ){

        return;

    }


    button.dataset.checkoutInitialized =
        "true";


    button.addEventListener(
        "click",
        function(event){

            event.preventDefault();


            if(
                menuCart.length === 0
            ){

                showMenuToast(
                    "Your cart is empty"
                );

                return;

            }


            /*
             * Make sure the latest cart
             * is persisted before leaving
             * the menu page.
             */

            saveCart();


            /*
             * menu.html is inside /pages/
             * and checkout.html will also
             * be inside /pages/.
             */

            window.location.href =
                "checkout.html";

        }
    );

}


/* ==========================================================
   KEYBOARD
========================================================== */

function initializeKeyboard(){

    document.addEventListener(
        "keydown",
        function(event){

            if(
                event.key !== "Escape"
            ){

                return;

            }


            closeProductModal();

            closeCart();

        }
    );

}


/* ==========================================================
   IMAGE FALLBACK
========================================================== */

document.addEventListener(
    "error",
    function(event){

        const image =
            event.target;


        if(
            !image ||
            image.tagName !== "IMG"
        ){

            return;

        }


        if(
            image.dataset.fallbackApplied
        ){

            return;

        }


        image.dataset.fallbackApplied =
            "true";


        image.src =
            MENU_DEFAULT_IMAGE;

    },
    true
);


/* ==========================================================
   STORAGE SYNC
========================================================== */

window.addEventListener(
    "storage",
    function(event){

        if(
            event.key !==
            MENU_CART_STORAGE
        ){

            return;

        }


        loadCart();

        updateCartUI();

    }
);


/* ==========================================================
   REFRESH MENU
========================================================== */

async function refreshMenu(){

    try{

        showMenuLoading();


        await loadMenuProducts();


        try{

            await loadMenuCategories();

        }catch(error){

            console.warn(
                "Category refresh failed:",
                error
            );

        }


        updateCartUI();

        updateMenuResultCount();


    }catch(error){

        console.error(
            "MENU REFRESH ERROR:",
            error
        );


        showMenuError(
            error
        );

    }

}


/* ==========================================================
   SCROLL TO PRODUCTS
========================================================== */

function scrollToProducts(){

    const section =
        document.getElementById(
            "menu-items"
        );


    if(!section){

        return;

    }


    const offset =
        90;


    const position =
        section.getBoundingClientRect().top
        +
        window.scrollY
        -
        offset;


    window.scrollTo({

        top:
            Math.max(
                0,
                position
            ),

        behavior:"smooth"

    });

}


/* ==========================================================
   TOAST
========================================================== */

function showMenuToast(
    message
){

    let toast =
        document.querySelector(
            ".menu-toast"
        );


    if(!toast){

        toast =
            document.createElement(
                "div"
            );


        toast.className =
            "menu-toast";


        document.body.appendChild(
            toast
        );

    }


    toast.innerHTML = `

        <i class="fa-solid fa-check"></i>

        <span>
            ${escapeHTML(message)}
        </span>

    `;


    toast.classList.add(
        "show"
    );


    clearTimeout(
        toast._timer
    );


    toast._timer =
        setTimeout(
            function(){

                toast.classList.remove(
                    "show"
                );

            },
            2200
        );

}


/* ==========================================================
   INITIALIZE ALL EVENTS
========================================================== */

function initializeMenuEvents(){

    initializeCategoryEvents();

    initializeCategoryScroll();

    initializeProductEvents();

    initializeMenuSearch();

    initializeResetButton();

    initializeProductModalEvents();

    initializeModalKeyboard();

    initializeCartEvents();

    initializeCheckout();

    initializeKeyboard();

}


/* ==========================================================
   PART 9 — FINAL GLOBAL API
========================================================== */


/* ==========================================================
   GLOBAL FUNCTIONS
========================================================== */

window.openProductModal =
    openProductModal;


window.closeProductModal =
    closeProductModal;


window.increaseModalQuantity =
    increaseModalQuantity;


window.decreaseModalQuantity =
    decreaseModalQuantity;


window.addSelectedProductToCart =
    addSelectedProductToCart;


window.addProductToCart =
    addProductToCart;


window.increaseCartItem =
    increaseCartItem;


window.decreaseCartItem =
    decreaseCartItem;


window.removeFromCart =
    removeFromCart;


window.clearCart =
    clearCart;


window.openCart =
    openCart;


window.closeCart =
    closeCart;


window.toggleCart =
    toggleCart;


window.refreshMenu =
    refreshMenu;


window.resetMenu =
    resetMenu;


/* ==========================================================
   DEBUG
========================================================== */

window.PAPPRITO_MENU = {

    version:
        "UPDATED",

    products:
        function(){

            return menuProducts;

        },

    categories:
        function(){

            return menuCategories;

        },

    cart:
        function(){

            return menuCart;

        },

    selectedProduct:
        function(){

            return selectedProduct;

        },

    refresh:
        refreshMenu

};
