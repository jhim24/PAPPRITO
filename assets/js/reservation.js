/* ==========================================================
   PAPPRITO WEB V5
   File        : reservation.js
   Description : Reservation Module
   Version     : 5.1.0
========================================================== */

"use strict";


/* ==========================================================
   CONFIGURATION
========================================================== */

const RESERVATIONS_PATH =
    "reservations";


/* ==========================================================
   DOM READY
========================================================== */

document.addEventListener(
    "DOMContentLoaded",
    function () {

        const bookingForm =
            document.getElementById(
                "bookingForm"
            );


        if (!bookingForm) {
            return;
        }


        /* ==================================================
           SET MINIMUM DATE
        ================================================== */

        setMinimumReservationDate();


        /* ==================================================
           SET DEFAULT TIME LIMITS
        ================================================== */

        setReservationTimeLimits();


        /* ==================================================
           FORM SUBMIT
        ================================================== */

        bookingForm.addEventListener(
            "submit",
            reserveTable
        );

    }
);


/* ==========================================================
   SET MINIMUM RESERVATION DATE
========================================================== */

function setMinimumReservationDate() {

    const dateInput =
        document.getElementById(
            "date"
        );


    if (!dateInput) {
        return;
    }


    const today =
        new Date();


    const year =
        today.getFullYear();


    const month =
        String(
            today.getMonth() + 1
        ).padStart(
            2,
            "0"
        );


    const day =
        String(
            today.getDate()
        ).padStart(
            2,
            "0"
        );


    const todayString =
        `${year}-${month}-${day}`;


    dateInput.min =
        todayString;

}


/* ==========================================================
   SET RESERVATION TIME LIMITS
========================================================== */

function setReservationTimeLimits() {

    const timeInput =
        document.getElementById(
            "time"
        );


    if (!timeInput) {
        return;
    }


    /*
       PAPPRITO opening hours:
       9:00 AM - 10:00 PM
    */

    timeInput.min =
        "09:00";

    timeInput.max =
        "22:00";

}


/* ==========================================================
   RESERVE TABLE
========================================================== */

async function reserveTable(event) {

    event.preventDefault();


    /* ======================================================
       ELEMENTS
    ====================================================== */

    const bookingForm =
        document.getElementById(
            "bookingForm"
        );


    const sendButton =
        document.getElementById(
            "sendReservationBtn"
        );


    const statusBox =
        document.getElementById(
            "reservationStatus"
        );


    const fullnameInput =
        document.getElementById(
            "fullname"
        );


    const mobileInput =
        document.getElementById(
            "mobile"
        );


    const emailInput =
        document.getElementById(
            "email"
        );


    const branchInput =
        document.getElementById(
            "branch"
        );


    const dateInput =
        document.getElementById(
            "date"
        );


    const timeInput =
        document.getElementById(
            "time"
        );


    const guestsInput =
        document.getElementById(
            "guests"
        );


    const messageInput =
        document.getElementById(
            "message"
        );


    const agreeInput =
        document.getElementById(
            "reservationAgree"
        );


    /* ======================================================
       GET VALUES
    ====================================================== */

    const fullname =
        fullnameInput
            ? fullnameInput.value.trim()
            : "";


    const mobile =
        mobileInput
            ? mobileInput.value.trim()
            : "";


    const email =
        emailInput
            ? emailInput.value.trim()
            : "";


    const branch =
        branchInput
            ? branchInput.value
            : "";


    const date =
        dateInput
            ? dateInput.value
            : "";


    const time =
        timeInput
            ? timeInput.value
            : "";


    const guests =
        guestsInput
            ? guestsInput.value
            : "";


    const message =
        messageInput
            ? messageInput.value.trim()
            : "";


    /* ======================================================
       BASIC VALIDATION
    ====================================================== */

    if (!fullname) {

        showReservationStatus(
            "error",
            "Please enter your full name."
        );

        fullnameInput?.focus();

        return;
    }


    if (fullname.length < 2) {

        showReservationStatus(
            "error",
            "Please enter a valid full name."
        );

        fullnameInput?.focus();

        return;
    }


    if (!mobile) {

        showReservationStatus(
            "error",
            "Please enter your mobile number."
        );

        mobileInput?.focus();

        return;
    }


    if (!isValidMobile(mobile)) {

        showReservationStatus(
            "error",
            "Please enter a valid mobile number."
        );

        mobileInput?.focus();

        return;
    }


    /* ======================================================
       EMAIL VALIDATION
    ====================================================== */

    if (
        email &&
        !isValidEmail(email)
    ) {

        showReservationStatus(
            "error",
            "Please enter a valid email address."
        );

        emailInput?.focus();

        return;
    }


    /* ======================================================
       BRANCH
    ====================================================== */

    if (!branch) {

        showReservationStatus(
            "error",
            "Please select a branch."
        );

        branchInput?.focus();

        return;
    }


    /* ======================================================
       DATE
    ====================================================== */

    if (!date) {

        showReservationStatus(
            "error",
            "Please select your reservation date."
        );

        dateInput?.focus();

        return;
    }


    /* ======================================================
       TIME
    ====================================================== */

    if (!time) {

        showReservationStatus(
            "error",
            "Please select your reservation time."
        );

        timeInput?.focus();

        return;
    }


    /* ======================================================
       GUESTS
    ====================================================== */

    if (!guests) {

        showReservationStatus(
            "error",
            "Please select the number of guests."
        );

        guestsInput?.focus();

        return;
    }


    /* ======================================================
       AGREEMENT
    ====================================================== */

    if (
        !agreeInput ||
        !agreeInput.checked
    ) {

        showReservationStatus(
            "error",
            "Please confirm that the reservation information is correct."
        );

        agreeInput?.focus();

        return;
    }


    /* ======================================================
       DATE VALIDATION
    ====================================================== */

    if (!isValidReservationDate(date)) {

        showReservationStatus(
            "error",
            "Please select today or a future reservation date."
        );

        dateInput?.focus();

        return;
    }


    /* ======================================================
       TIME VALIDATION
    ====================================================== */

    if (!isValidReservationTime(time)) {

        showReservationStatus(
            "error",
            "Reservation time must be between 9:00 AM and 10:00 PM."
        );

        timeInput?.focus();

        return;
    }


    /* ======================================================
       FIREBASE CHECK
    ====================================================== */

    if (
        typeof firebase ===
        "undefined"
    ) {

        showReservationStatus(
            "error",
            "Reservation system is currently unavailable. Please try again later."
        );

        console.error(
            "Firebase SDK is not loaded."
        );

        return;
    }


    if (
        typeof db === "undefined" ||
        !db ||
        typeof db.ref !== "function"
    ) {

        showReservationStatus(
            "error",
            "Reservation system is not connected. Please try again later."
        );

        console.error(
            "Firebase database 'db' is not available."
        );

        return;
    }


    /* ======================================================
       PREVENT DOUBLE SUBMIT
    ====================================================== */

    if (
        sendButton &&
        sendButton.disabled
    ) {

        return;
    }


    /* ======================================================
       BUTTON LOADING
    ====================================================== */

    const originalButtonHTML =
        sendButton
            ? sendButton.innerHTML
            : "";


    if (sendButton) {

        sendButton.disabled =
            true;


        sendButton.setAttribute(
            "aria-busy",
            "true"
        );


        sendButton.innerHTML = `
            <i class="fa-solid fa-spinner fa-spin"></i>
            <span>
                Sending Reservation...
            </span>
        `;

    }


    /* ======================================================
       CREATE FIREBASE REFERENCE
    ====================================================== */

    const reservationRef =
        db
            .ref(
                RESERVATIONS_PATH
            )
            .push();


    const firebaseKey =
        reservationRef.key;


    /* ======================================================
       CREATE RESERVATION NUMBER
    ====================================================== */

    const reservationNumber =
        createReservationNumber();


    /* ======================================================
       RESERVATION OBJECT
    ====================================================== */

    const reservation = {

        reservationId:
            reservationNumber,

        firebaseKey:
            firebaseKey,

        fullname:
            fullname,

        mobile:
            mobile,

        email:
            email,

        branch:
            branch,

        date:
            date,

        time:
            time,

        guests:
            guests === "11+"
                ? "11+"
                : Number(guests),

        message:
            message,

        status:
            "Pending",

        source:
            "PAPPRITO WEBSITE",

        createdAt:
            new Date().toISOString(),

        timestamp:
            firebase.database.ServerValue.TIMESTAMP

    };


    /* ======================================================
       SAVE TO FIREBASE
    ====================================================== */

    try {

        await reservationRef.set(
            reservation
        );


        /* ==============================================
           SUCCESS MESSAGE
        =============================================== */

        showReservationStatus(
            "success",
            `
                <strong>
                    Reservation Request Sent!
                </strong>
                <br>
                Thank you, ${escapeHTML(fullname)}.
                <br>
                Reservation No:
                <strong>
                    ${escapeHTML(reservationNumber)}
                </strong>
                <br>
                Our staff will contact you to confirm your booking.
            `
        );


        /* ==============================================
           RESET FORM
        =============================================== */

        bookingForm.reset();


        /* ==============================================
           RESTORE DATE/TIME LIMITS
        =============================================== */

        setMinimumReservationDate();

        setReservationTimeLimits();


        /* ==============================================
           SCROLL STATUS INTO VIEW
        =============================================== */

        if (statusBox) {

            statusBox.scrollIntoView({

                behavior:
                    "smooth",

                block:
                    "center"

            });

        }

    }

    catch (error) {

        console.error(
            "Reservation save error:",
            error
        );


        showReservationStatus(
            "error",
            "We could not send your reservation. Please check your internet connection and try again."
        );

    }


    /* ======================================================
       RESTORE BUTTON
    ====================================================== */

    if (sendButton) {

        sendButton.disabled =
            false;


        sendButton.removeAttribute(
            "aria-busy"
        );


        sendButton.innerHTML =
            originalButtonHTML;

    }

}


/* ==========================================================
   CREATE RESERVATION NUMBER
========================================================== */

function createReservationNumber() {

    const now =
        new Date();


    const year =
        now.getFullYear();


    const month =
        String(
            now.getMonth() + 1
        ).padStart(
            2,
            "0"
        );


    const day =
        String(
            now.getDate()
        ).padStart(
            2,
            "0"
        );


    const randomNumber =
        Math.floor(
            1000 +
            Math.random() * 9000
        );


    return `RES-${year}${month}${day}-${randomNumber}`;

}


/* ==========================================================
   VALIDATE MOBILE
========================================================== */

function isValidMobile(
    mobile
) {

    const cleaned =
        mobile.replace(
            /[\s\-().]/g,
            ""
        );


    /*
       Allows:
       +639123456789
       09123456789
       Other valid international-style numbers
    */

    return /^\+?\d{10,15}$/.test(
        cleaned
    );

}


/* ==========================================================
   VALIDATE EMAIL
========================================================== */

function isValidEmail(
    email
) {

    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        email
    );

}


/* ==========================================================
   VALIDATE DATE
========================================================== */

function isValidReservationDate(
    date
) {

    if (!date) {
        return false;
    }


    const selectedDate =
        new Date(
            `${date}T00:00:00`
        );


    if (
        Number.isNaN(
            selectedDate.getTime()
        )
    ) {

        return false;

    }


    const today =
        new Date();


    today.setHours(
        0,
        0,
        0,
        0
    );


    return selectedDate >= today;

}


/* ==========================================================
   VALIDATE TIME
========================================================== */

function isValidReservationTime(
    time
) {

    if (!time) {
        return false;
    }


    const parts =
        time.split(":");


    if (parts.length < 2) {
        return false;
    }


    const hours =
        Number(parts[0]);


    const minutes =
        Number(parts[1]);


    if (
        Number.isNaN(hours) ||
        Number.isNaN(minutes)
    ) {

        return false;

    }


    const totalMinutes =
        hours * 60 +
        minutes;


    const openingTime =
        9 * 60;


    const closingTime =
        22 * 60;


    return (
        totalMinutes >= openingTime &&
        totalMinutes <= closingTime
    );

}


/* ==========================================================
   SHOW RESERVATION STATUS
========================================================== */

function showReservationStatus(
    type,
    message
) {

    const statusBox =
        document.getElementById(
            "reservationStatus"
        );


    if (!statusBox) {

        const plainMessage =
            String(message)
                .replace(
                    /<[^>]*>/g,
                    ""
                );


        alert(
            plainMessage
        );


        return;
    }


    statusBox.className =
        "reservation-status " +
        type;


    statusBox.innerHTML =
        message;


    statusBox.style.display =
        "block";


    statusBox.setAttribute(
        "role",
        "alert"
    );

}


/* ==========================================================
   ESCAPE HTML
========================================================== */

function escapeHTML(
    value
) {

    const div =
        document.createElement(
            "div"
        );


    div.textContent =
        value;


    return div.innerHTML;

}


/* ==========================================================
   GLOBAL API
========================================================== */

window.reserveTable =
    reserveTable;

window.showReservationStatus =
    showReservationStatus;

window.setMinimumReservationDate =
    setMinimumReservationDate;


/* ==========================================================
   END RESERVATION MODULE
========================================================== */
