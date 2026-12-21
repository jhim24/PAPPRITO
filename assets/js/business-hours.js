/* ==========================================================
   PAPPRITO WEBSITE
   BUSINESS HOURS
   ----------------------------------------------------------
   File:
   assets/js/business-hours.js

   Purpose:
   - Read Business Hours from HRIS Firestore
   - Display current branch hours on website
   - Show Open / Closed status
   - Apply Special / Holiday Schedule
   - Update Header and Footer automatically
========================================================== */


/* ==========================================================
   FIREBASE FIRESTORE
========================================================== */

import {
    initializeApp,
    getApps
} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-app.js";

import {
    getFirestore,
    doc,
    getDoc
} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";


/* ==========================================================
   FIREBASE CONFIG
   ----------------------------------------------------------
   IMPORTANT:
   Replace this configuration with the SAME Firebase project
   configuration used by the PAPPRITO HRIS firebase.js.
========================================================== */

const firebaseConfig = {

    apiKey: "YOUR_HRIS_API_KEY",

    authDomain: "YOUR_HRIS_PROJECT.firebaseapp.com",

    projectId: "YOUR_HRIS_PROJECT",

    storageBucket: "YOUR_HRIS_PROJECT.firebasestorage.app",

    messagingSenderId: "YOUR_HRIS_MESSAGING_SENDER_ID",

    appId: "YOUR_HRIS_APP_ID"

};


/* ==========================================================
   INITIALIZE FIREBASE
========================================================== */

const app = getApps().length
    ? getApps()[0]
    : initializeApp(firebaseConfig);


/* ==========================================================
   FIRESTORE DATABASE
========================================================== */

const db = getFirestore(app);


/* ==========================================================
   BRANCHES
========================================================== */

const BRANCHES = {

    rotunda: "PAPPRITO Rotunda Main",

    mahogany: "PAPPRITO Mahogany"

};


/* ==========================================================
   DEFAULT BUSINESS HOURS
========================================================== */

const DEFAULT_BUSINESS_HOURS = {

    monday: {
        enabled: true,
        openingTime: "10:00",
        closingTime: "22:00"
    },

    tuesday: {
        enabled: true,
        openingTime: "10:00",
        closingTime: "22:00"
    },

    wednesday: {
        enabled: true,
        openingTime: "10:00",
        closingTime: "22:00"
    },

    thursday: {
        enabled: true,
        openingTime: "10:00",
        closingTime: "22:00"
    },

    friday: {
        enabled: true,
        openingTime: "10:00",
        closingTime: "22:00"
    },

    saturday: {
        enabled: true,
        openingTime: "10:00",
        closingTime: "22:00"
    },

    sunday: {
        enabled: false,
        openingTime: "10:00",
        closingTime: "22:00"
    }

};


/* ==========================================================
   DAY NAMES
========================================================== */

const DAY_NAMES = [

    "sunday",
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday"

];


/* ==========================================================
   GET CURRENT DAY
========================================================== */

function getCurrentDay() {

    const today = new Date();

    return DAY_NAMES[today.getDay()];

}


/* ==========================================================
   GET CURRENT DATE
   FORMAT: YYYY-MM-DD
========================================================== */

function getCurrentDate() {

    const today = new Date();

    const year = today.getFullYear();

    const month = String(
        today.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
        today.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;

}


/* ==========================================================
   FORMAT TIME
   24-HOUR → 12-HOUR
========================================================== */

function formatTime(time) {

    if (!time) {
        return "";
    }

    const parts = String(time).split(":");

    if (parts.length < 2) {
        return time;
    }

    let hour = Number(parts[0]);

    const minute = parts[1];

    const period = hour >= 12
        ? "PM"
        : "AM";

    hour = hour % 12;

    if (hour === 0) {
        hour = 12;
    }

    return `${hour}:${minute} ${period}`;

}


/* ==========================================================
   FORMAT BUSINESS HOURS
========================================================== */

function formatBusinessHours(hours) {

    if (!hours) {

        return "Hours unavailable";

    }

    if (hours.enabled === false) {

        return "Closed Today";

    }

    if (
        !hours.openingTime ||
        !hours.closingTime
    ) {

        return "Hours unavailable";

    }

    return `${formatTime(hours.openingTime)} – ${formatTime(hours.closingTime)}`;

}


/* ==========================================================
   GET BUSINESS HOURS FIRESTORE DOCUMENT
========================================================== */

async function getBusinessHours() {

    try {

        const businessHoursRef = doc(
            db,
            "systemSettings",
            "businessHours"
        );

        const snapshot = await getDoc(
            businessHoursRef
        );

        if (!snapshot.exists()) {

            console.warn(
                "PAPPRITO Business Hours document does not exist."
            );

            return null;

        }

        return snapshot.data();

    } catch (error) {

        console.error(
            "Error loading Business Hours:",
            error
        );

        return null;

    }

}


/* ==========================================================
   GET SPECIAL SCHEDULES
========================================================== */

async function getSpecialSchedules() {

    try {

        const specialSchedulesRef = doc(
            db,
            "systemSettings",
            "specialSchedules"
        );

        const snapshot = await getDoc(
            specialSchedulesRef
        );

        if (!snapshot.exists()) {

            return [];

        }

        const data = snapshot.data();

        if (
            !data ||
            !data.schedules
        ) {

            return [];

        }

        const schedules = data.schedules;

        return Object.values(schedules);

    } catch (error) {

        console.error(
            "Error loading Special Schedules:",
            error
        );

        return [];

    }

}


/* ==========================================================
   FIND TODAY'S SPECIAL SCHEDULE
========================================================== */

function findTodaySpecialSchedule(
    schedules,
    branch
) {

    const today = getCurrentDate();

    if (!Array.isArray(schedules)) {

        return null;

    }

    /*
       Priority:

       1. Exact branch
       2. ALL branches
    */

    const exactBranch = schedules.find(
        schedule =>
            schedule &&
            schedule.date === today &&
            schedule.branch === branch
    );

    if (exactBranch) {

        return exactBranch;

    }


    const allBranches = schedules.find(
        schedule =>
            schedule &&
            schedule.date === today &&
            schedule.branch === "all"
    );

    if (allBranches) {

        return allBranches;

    }

    return null;

}


/* ==========================================================
   GET BRANCH BUSINESS HOURS
========================================================== */

function getBranchSchedule(
    businessHours,
    branch
) {

    if (
        businessHours &&
        businessHours[branch]
    ) {

        return businessHours[branch];

    }

    return DEFAULT_BUSINESS_HOURS;

}


/* ==========================================================
   GET TODAY'S REGULAR SCHEDULE
========================================================== */

function getTodayRegularSchedule(
    businessHours,
    branch
) {

    const branchSchedule =
        getBranchSchedule(
            businessHours,
            branch
        );

    const today =
        getCurrentDay();

    return (
        branchSchedule[today] ||
        DEFAULT_BUSINESS_HOURS[today]
    );

}


/* ==========================================================
   DETERMINE CURRENT OPEN STATUS
========================================================== */

function isCurrentlyOpen(
    schedule
) {

    if (
        !schedule ||
        schedule.enabled === false
    ) {

        return false;

    }

    if (
        !schedule.openingTime ||
        !schedule.closingTime
    ) {

        return false;

    }

    const now = new Date();

    const currentMinutes =
        now.getHours() * 60 +
        now.getMinutes();

    const openingParts =
        schedule.openingTime.split(":");

    const closingParts =
        schedule.closingTime.split(":");

    const openingMinutes =
        Number(openingParts[0]) * 60 +
        Number(openingParts[1]);

    const closingMinutes =
        Number(closingParts[0]) * 60 +
        Number(closingParts[1]);


    /*
       Normal schedule
       Example:
       10:00 → 22:00
    */

    if (
        closingMinutes >
        openingMinutes
    ) {

        return (
            currentMinutes >= openingMinutes &&
            currentMinutes < closingMinutes
        );

    }


    /*
       Overnight schedule
       Example:
       18:00 → 02:00
    */

    return (
        currentMinutes >= openingMinutes ||
        currentMinutes < closingMinutes
    );

}


/* ==========================================================
   CREATE BUSINESS HOURS DISPLAY
========================================================== */

function createBusinessHoursDisplay(
    schedule,
    specialSchedule = null
) {

    let hoursText = "";
    let statusText = "";
    let statusClass = "";


    /* ======================================================
       SPECIAL SCHEDULE
    ====================================================== */

    if (specialSchedule) {

        if (
            specialSchedule.type === "closed"
        ) {

            hoursText = "Closed Today";

            statusText = "Closed";

            statusClass = "closed";

        } else {

            hoursText =
                formatBusinessHours({
                    enabled: true,
                    openingTime:
                        specialSchedule.openingTime,
                    closingTime:
                        specialSchedule.closingTime
                });

            const open =
                isCurrentlyOpen({
                    enabled: true,
                    openingTime:
                        specialSchedule.openingTime,
                    closingTime:
                        specialSchedule.closingTime
                });

            statusText =
                open
                    ? "Open Now"
                    : "Closed Now";

            statusClass =
                open
                    ? "open"
                    : "closed";

        }

    }

    /* ======================================================
       REGULAR SCHEDULE
    ====================================================== */

    else {

        hoursText =
            formatBusinessHours(
                schedule
            );

        const open =
            isCurrentlyOpen(
                schedule
            );

        statusText =
            open
                ? "Open Now"
                : "Closed Now";

        statusClass =
            open
                ? "open"
                : "closed";

    }


    return {

        hoursText,
        statusText,
        statusClass

    };

}


/* ==========================================================
   UPDATE HEADER
========================================================== */

function updateHeader(
    display
) {

    const element =
        document.getElementById(
            "headerBusinessHours"
        );

    if (!element) {

        return;

    }


    element.innerHTML = `

        <i class="fa-solid fa-clock"></i>

        <span class="business-hours-text">
            ${display.hoursText}
        </span>

        <span
            class="business-hours-status ${display.statusClass}">
            ${display.statusText}
        </span>

    `;

}


/* ==========================================================
   UPDATE FOOTER
========================================================== */

function updateFooter(
    display
) {

    const element =
        document.getElementById(
            "footerBusinessHours"
        );

    if (!element) {

        return;

    }


    element.innerHTML = `

        <i class="fa-solid fa-clock"></i>

        <span class="business-hours-text">
            ${display.hoursText}
        </span>

        <span
            class="business-hours-status ${display.statusClass}">
            ${display.statusText}
        </span>

    `;

}


/* ==========================================================
   SELECT BRANCH
==========================================================

   Current homepage default:

   PAPPRITO Rotunda Main

   Later we can make this dynamic depending on:
   - selected branch
   - user location
   - branch page
   - reservation branch
========================================================== */

function getWebsiteBranch() {

    /*
       Default branch.
       Change to "mahogany" if the homepage should display
       PAPPRITO Mahogany instead.
    */

    return "rotunda";

}


/* ==========================================================
   LOAD BUSINESS HOURS
========================================================== */

async function loadBusinessHours() {

    try {

        const branch =
            getWebsiteBranch();


        /* ==================================================
           LOAD FIRESTORE DATA
        ================================================== */

        const [
            businessHours,
            specialSchedules
        ] = await Promise.all([

            getBusinessHours(),

            getSpecialSchedules()

        ]);


        /* ==================================================
           REGULAR SCHEDULE
        ================================================== */

        const regularSchedule =
            getTodayRegularSchedule(
                businessHours,
                branch
            );


        /* ==================================================
           SPECIAL / HOLIDAY SCHEDULE
        ================================================== */

        const specialSchedule =
            findTodaySpecialSchedule(
                specialSchedules,
                branch
            );


        /* ==================================================
           FINAL DISPLAY
        ================================================== */

        const display =
            createBusinessHoursDisplay(
                regularSchedule,
                specialSchedule
            );


        /* ==================================================
           UPDATE WEBSITE
        ================================================== */

        updateHeader(
            display
        );

        updateFooter(
            display
        );


        console.log(
            "PAPPRITO Business Hours loaded:",
            {
                branch:
                    BRANCHES[branch],

                date:
                    getCurrentDate(),

                regularSchedule,

                specialSchedule,

                display

            }
        );


    } catch (error) {

        console.error(
            "Business Hours initialization failed:",
            error
        );


        /* ==================================================
           FALLBACK DISPLAY
        ================================================== */

        const fallback = {

            hoursText:
                "Hours unavailable",

            statusText:
                "",

            statusClass:
                ""

        };


        updateHeader(
            fallback
        );

        updateFooter(
            fallback
        );

    }

}


/* ==========================================================
   REFRESH BUSINESS HOURS STATUS
========================================================== */

function startBusinessHoursRefresh() {

    /*
       Update every 60 seconds.

       This is useful because:

       9:59 PM
       ↓
       10:00 PM

       The website will automatically change
       from Open Now → Closed Now.
    */

    setInterval(
        loadBusinessHours,
        60 * 1000
    );

}


/* ==========================================================
   INITIALIZE
========================================================== */

if (
    document.readyState === "loading"
) {

    document.addEventListener(
        "DOMContentLoaded",
        () => {

            loadBusinessHours();

            startBusinessHoursRefresh();

        }
    );

} else {

    loadBusinessHours();

    startBusinessHoursRefresh();

}


/* ==========================================================
   GLOBAL EXPORTS
========================================================== */

window.PAPPRITO_BUSINESS_HOURS = {

    loadBusinessHours,

    getBusinessHours,

    getSpecialSchedules,

    getCurrentDate,

    getCurrentDay,

    formatTime,

    formatBusinessHours,

    isCurrentlyOpen,

    BRANCHES

};
