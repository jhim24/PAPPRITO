/* ==========================================================
   PAPPRITO WEBSITE
   BUSINESS HOURS - REAL TIME VERSION
   ----------------------------------------------------------
   File:
   assets/js/business-hours.js

   PURPOSE:
   - Read Business Hours from the SAME Firestore used by HRIS
   - Read systemSettings/businessHours
   - Read systemSettings/specialSchedules
   - Real-time update using onSnapshot()
   - Display Rotunda Main
   - Display Mahogany
   - Show Open Now / Closed Now
   - Apply Holiday / Special Schedule
   - Update Header and Footer
   - Uses Philippines / Asia-Manila time
========================================================== */


/* ==========================================================
   FIREBASE
========================================================== */

import {
    initializeApp,
    getApps
} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-app.js";

import {
    getFirestore,
    doc,
    getDoc,
    onSnapshot
} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";


/* ==========================================================
   FIREBASE CONFIG
   SAME PROJECT USED BY PAPPRITO HRIS
========================================================== */

const firebaseConfig = {

    apiKey:
        "AIzaSyAV9T5w_1azmPHIJcZpraXP06IT7jHeuA",

    authDomain:
        "papprito-orders.firebaseapp.com",

    projectId:
        "papprito-orders",

    storageBucket:
        "papprito-orders.firebasestorage.app",

    messagingSenderId:
        "831941801424",

    appId:
        "1:831941801424:web:40a99cdfb312dac2d275d5"

};


/* ==========================================================
   INITIALIZE FIREBASE
   ----------------------------------------------------------
   Use a dedicated app name so another Firebase app on the
   website will not interfere with this module.
========================================================== */

const APP_NAME =
    "PAPPRITO_BUSINESS_HOURS";


let app =
    getApps().find(
        existingApp =>
            existingApp.name === APP_NAME
    );


if (!app) {

    app =
        initializeApp(
            firebaseConfig,
            APP_NAME
        );

}


/* ==========================================================
   FIRESTORE
========================================================== */

const db =
    getFirestore(app);


/* ==========================================================
   FIRESTORE LOCATIONS
   ----------------------------------------------------------
   SAME LOCATIONS USED BY HRIS settings.js
========================================================== */

const businessHoursRef =
    doc(
        db,
        "systemSettings",
        "businessHours"
    );


const specialSchedulesRef =
    doc(
        db,
        "systemSettings",
        "specialSchedules"
    );


/* ==========================================================
   BRANCHES
========================================================== */

const BRANCHES = {

    rotunda:
        "PAPPRITO Rotunda Main",

    mahogany:
        "PAPPRITO Mahogany"

};


/* ==========================================================
   TIMEZONE
========================================================== */

const PAPPRITO_TIMEZONE =
    "Asia/Manila";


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
   CURRENT MANILA DATE / TIME
========================================================== */

function getManilaDateTime() {

    const now =
        new Date();


    const formatter =
        new Intl.DateTimeFormat(
            "en-US",
            {

                timeZone:
                    PAPPRITO_TIMEZONE,

                year:
                    "numeric",

                month:
                    "2-digit",

                day:
                    "2-digit",

                hour:
                    "2-digit",

                minute:
                    "2-digit",

                second:
                    "2-digit",

                hour12:
                    false

            }
        );


    const parts =
        formatter.formatToParts(
            now
        );


    const values = {};


    parts.forEach(
        part => {

            if (
                part.type !== "literal"
            ) {

                values[
                    part.type
                ] =
                    part.value;

            }

        }
    );


    let hour =
        Number(
            values.hour
        );


    /*
       Some browsers can return "24"
       at midnight when hour12 is false.
    */

    if (
        hour === 24
    ) {

        hour = 0;

    }


    return {

        year:
            Number(
                values.year
            ),

        month:
            Number(
                values.month
            ),

        day:
            Number(
                values.day
            ),

        hour,

        minute:
            Number(
                values.minute
            ),

        second:
            Number(
                values.second
            )

    };

}


/* ==========================================================
   GET CURRENT DATE
   FORMAT:
   YYYY-MM-DD
========================================================== */

function getCurrentDate() {

    const current =
        getManilaDateTime();


    return (

        `${current.year}-` +

        `${String(
            current.month
        ).padStart(2, "0")}-` +

        `${String(
            current.day
        ).padStart(2, "0")}`

    );

}


/* ==========================================================
   GET CURRENT DAY
========================================================== */

function getCurrentDay() {

    const current =
        getManilaDateTime();


    const date =
        new Date(
            Date.UTC(
                current.year,
                current.month - 1,
                current.day
            )
        );


    return DAY_NAMES[
        date.getUTCDay()
    ];

}


/* ==========================================================
   GET CURRENT MINUTES
========================================================== */

function getCurrentMinutes() {

    const current =
        getManilaDateTime();


    return (

        current.hour * 60 +

        current.minute

    );

}


/* ==========================================================
   FORMAT TIME
   24-HOUR → 12-HOUR
========================================================== */

function formatTime(time) {

    if (!time) {

        return "";

    }


    const parts =
        String(time).split(":");


    if (
        parts.length < 2
    ) {

        return String(time);

    }


    let hour =
        Number(
            parts[0]
        );


    const minute =
        String(
            parts[1]
        ).padStart(
            2,
            "0"
        );


    const period =
        hour >= 12
            ? "PM"
            : "AM";


    hour =
        hour % 12;


    if (
        hour === 0
    ) {

        hour = 12;

    }


    return (
        `${hour}:${minute} ${period}`
    );

}


/* ==========================================================
   FORMAT BUSINESS HOURS
========================================================== */

function formatBusinessHours(
    schedule
) {

    if (!schedule) {

        return "Hours unavailable";

    }


    if (
        schedule.enabled === false
    ) {

        return "Closed Today";

    }


    if (
        !schedule.openingTime ||
        !schedule.closingTime
    ) {

        return "Hours unavailable";

    }


    return (

        `${formatTime(
            schedule.openingTime
        )} – ` +

        `${formatTime(
            schedule.closingTime
        )}`

    );

}


/* ==========================================================
   GET BUSINESS HOURS
   ----------------------------------------------------------
   One-time read.
========================================================== */

async function getBusinessHours() {

    try {

        const snapshot =
            await getDoc(
                businessHoursRef
            );


        if (
            !snapshot.exists()
        ) {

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

        const snapshot =
            await getDoc(
                specialSchedulesRef
            );


        if (
            !snapshot.exists()
        ) {

            return [];

        }


        const data =
            snapshot.data();


        if (
            !data ||
            !data.schedules
        ) {

            return [];

        }


        return Object.values(
            data.schedules
        );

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

    const today =
        getCurrentDate();


    if (
        !Array.isArray(schedules)
    ) {

        return null;

    }


    /*
       Branch-specific schedule
       has priority.
    */

    const exactBranch =
        schedules.find(
            schedule =>

                schedule &&

                schedule.date === today &&

                schedule.branch === branch

        );


    if (exactBranch) {

        return exactBranch;

    }


    /*
       All branches.
    */

    const allBranches =
        schedules.find(
            schedule =>

                schedule &&

                schedule.date === today &&

                (
                    schedule.branch === "all" ||

                    schedule.branch === "ALL"
                )

        );


    if (allBranches) {

        return allBranches;

    }


    return null;

}


/* ==========================================================
   GET BRANCH SCHEDULE
========================================================== */

function getBranchSchedule(
    businessHours,
    branch
) {

    if (
        businessHours &&
        businessHours[branch]
    ) {

        return businessHours[
            branch
        ];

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
   CONVERT TIME TO MINUTES
========================================================== */

function timeToMinutes(
    time
) {

    if (!time) {

        return null;

    }


    const parts =
        String(time).split(":");


    if (
        parts.length < 2
    ) {

        return null;

    }


    const hour =
        Number(
            parts[0]
        );


    const minute =
        Number(
            parts[1]
        );


    if (
        Number.isNaN(hour) ||
        Number.isNaN(minute)
    ) {

        return null;

    }


    return (
        hour * 60 +
        minute
    );

}


/* ==========================================================
   DETERMINE OPEN STATUS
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


    const currentMinutes =
        getCurrentMinutes();


    const openingMinutes =
        timeToMinutes(
            schedule.openingTime
        );


    const closingMinutes =
        timeToMinutes(
            schedule.closingTime
        );


    if (
        openingMinutes === null ||
        closingMinutes === null
    ) {

        return false;

    }


    /*
       Normal schedule.
    */

    if (
        closingMinutes >
        openingMinutes
    ) {

        return (

            currentMinutes >=
                openingMinutes &&

            currentMinutes <
                closingMinutes

        );

    }


    /*
       Overnight schedule.
    */

    if (
        closingMinutes <
        openingMinutes
    ) {

        return (

            currentMinutes >=
                openingMinutes ||

            currentMinutes <
                closingMinutes

        );

    }


    return false;

}


/* ==========================================================
   CREATE DISPLAY
========================================================== */

function createBusinessHoursDisplay(
    regularSchedule,
    specialSchedule = null
) {

    let hoursText =
        "";

    let statusText =
        "";

    let statusClass =
        "";

    let specialText =
        "";


    /* ======================================================
       SPECIAL / HOLIDAY
    ====================================================== */

    if (
        specialSchedule
    ) {

        const specialName =
            specialSchedule.name ||
            "Special Schedule";


        /*
           CLOSED
        */

        if (
            specialSchedule.type ===
            "closed"
        ) {

            hoursText =
                "Closed Today";


            statusText =
                "Closed Today";


            statusClass =
                "closed";


            specialText =
                specialName;

        }


        /*
           SPECIAL OPEN
        */

        else {

            const specialHours = {

                enabled: true,

                openingTime:
                    specialSchedule.openingTime,

                closingTime:
                    specialSchedule.closingTime

            };


            hoursText =
                formatBusinessHours(
                    specialHours
                );


            const open =
                isCurrentlyOpen(
                    specialHours
                );


            statusText =
                open
                    ? "Open Now"
                    : "Closed Now";


            statusClass =
                open
                    ? "open"
                    : "closed";


            specialText =
                specialName;

        }

    }


    /* ======================================================
       REGULAR
    ====================================================== */

    else {

        hoursText =
            formatBusinessHours(
                regularSchedule
            );


        const open =
            isCurrentlyOpen(
                regularSchedule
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

        statusClass,

        specialText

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
            class="business-hours-status ${display.statusClass}"
        >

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
            class="business-hours-status ${display.statusClass}"
        >

            ${display.statusText}

        </span>

    `;

}


/* ==========================================================
   UPDATE BRANCH CARD
========================================================== */

function updateBranchCard(
    branch,
    display
) {

    const prefix =
        branch === "rotunda"
            ? "rotunda"
            : "mahogany";


    const card =
        document.getElementById(
            `${prefix}BusinessHoursCard`
        );


    const statusElement =
        document.getElementById(
            `${prefix}BusinessHoursStatus`
        );


    const timeElement =
        document.getElementById(
            `${prefix}BusinessHoursTime`
        );


    const specialElement =
        document.getElementById(
            `${prefix}BusinessHoursSpecial`
        );


    /* ======================================================
       CARD
    ====================================================== */

    if (card) {

        card.classList.remove(
            "open",
            "closed"
        );


        if (
            display.statusClass
        ) {

            card.classList.add(
                display.statusClass
            );

        }

    }


    /* ======================================================
       STATUS
    ====================================================== */

    if (statusElement) {

        statusElement.innerHTML = `

            <span
                class="business-hours-dot"
            ></span>

            <span>

                ${display.statusText}

            </span>

        `;


        statusElement.classList.remove(
            "open",
            "closed"
        );


        if (
            display.statusClass
        ) {

            statusElement.classList.add(
                display.statusClass
            );

        }

    }


    /* ======================================================
       TIME
    ====================================================== */

    if (timeElement) {

        timeElement.textContent =
            display.hoursText;

    }


    /* ======================================================
       SPECIAL
    ====================================================== */

    if (specialElement) {

        if (
            display.specialText
        ) {

            specialElement.textContent =
                display.specialText;


            specialElement.style.display =
                "block";

        } else {

            specialElement.textContent =
                "";


            specialElement.style.display =
                "none";

        }

    }

}


/* ==========================================================
   ERROR DISPLAY
========================================================== */

function showBusinessHoursError(
    error
) {

    console.error(
        "PAPPRITO Business Hours ERROR:",
        error
    );


    const errorText =
        "Business hours unavailable";


    const fallback = {

        hoursText:
            errorText,

        statusText:
            "",

        statusClass:
            "closed",

        specialText:
            ""

    };


    updateHeader(
        fallback
    );


    updateFooter(
        fallback
    );


    updateBranchCard(
        "rotunda",
        fallback
    );


    updateBranchCard(
        "mahogany",
        fallback
    );

}


/* ==========================================================
   UPDATE WEBSITE
========================================================== */

function updateWebsite(
    businessHours,
    specialSchedules
) {

    try {

        /* ==================================================
           BOTH BRANCHES
        ================================================== */

        Object.keys(
            BRANCHES
        ).forEach(
            branch => {

                const regularSchedule =
                    getTodayRegularSchedule(
                        businessHours,
                        branch
                    );


                const specialSchedule =
                    findTodaySpecialSchedule(
                        specialSchedules,
                        branch
                    );


                const display =
                    createBusinessHoursDisplay(
                        regularSchedule,
                        specialSchedule
                    );


                updateBranchCard(
                    branch,
                    display
                );


                console.log(
                    `PAPPRITO ${BRANCHES[branch]}:`,
                    {

                        date:
                            getCurrentDate(),

                        day:
                            getCurrentDay(),

                        regularSchedule,

                        specialSchedule,

                        display

                    }
                );

            }
        );


        /* ==================================================
           HEADER + FOOTER
           --------------------------------------------------
           Rotunda Main is used as compact default.
        ================================================== */

        const defaultBranch =
            "rotunda";


        const defaultSchedule =
            getTodayRegularSchedule(
                businessHours,
                defaultBranch
            );


        const defaultSpecial =
            findTodaySpecialSchedule(
                specialSchedules,
                defaultBranch
            );


        const defaultDisplay =
            createBusinessHoursDisplay(
                defaultSchedule,
                defaultSpecial
            );


        updateHeader(
            defaultDisplay
        );


        updateFooter(
            defaultDisplay
        );


        console.log(
            "PAPPRITO Business Hours updated successfully."
        );

    } catch (error) {

        showBusinessHoursError(
            error
        );

    }

}


/* ==========================================================
   LOAD BUSINESS HOURS
   ----------------------------------------------------------
   ONE-TIME LOAD
========================================================== */

async function loadBusinessHours() {

    try {

        console.log(
            "PAPPRITO Business Hours: Loading Firestore data..."
        );


        const [

            businessHours,

            specialSchedules

        ] = await Promise.all([

            getBusinessHours(),

            getSpecialSchedules()

        ]);


        if (
            !businessHours
        ) {

            throw new Error(
                "Business Hours document is missing or cannot be read."
            );

        }


        updateWebsite(
            businessHours,
            specialSchedules
        );


    } catch (error) {

        showBusinessHoursError(
            error
        );

    }

}


/* ==========================================================
   REAL-TIME LISTENERS
   ----------------------------------------------------------
   HRIS changes will appear on the website automatically.
========================================================== */

let latestBusinessHours =
    null;


let latestSpecialSchedules =
    [];


function updateFromRealtimeData() {

    if (
        !latestBusinessHours
    ) {

        return;

    }


    updateWebsite(
        latestBusinessHours,
        latestSpecialSchedules
    );

}


/* ==========================================================
   START REAL-TIME BUSINESS HOURS
========================================================== */

function startBusinessHoursRealtime() {

    console.log(
        "PAPPRITO Business Hours: Starting Firestore real-time listener..."
    );


    /* ======================================================
       BUSINESS HOURS LISTENER
    ====================================================== */

    onSnapshot(

        businessHoursRef,

        snapshot => {

            console.log(
                "PAPPRITO Business Hours Firestore update received."
            );


            if (
                !snapshot.exists()
            ) {

                showBusinessHoursError(
                    new Error(
                        "systemSettings/businessHours does not exist."
                    )
                );

                return;

            }


            latestBusinessHours =
                snapshot.data();


            updateFromRealtimeData();

        },

        error => {

            console.error(
                "Business Hours Firestore listener error:",
                error
            );


            showBusinessHoursError(
                error
            );

        }

    );


    /* ======================================================
       SPECIAL SCHEDULE LISTENER
    ====================================================== */

    onSnapshot(

        specialSchedulesRef,

        snapshot => {

            console.log(
                "PAPPRITO Special Schedules Firestore update received."
            );


            if (
                snapshot.exists()
            ) {

                const data =
                    snapshot.data();


                latestSpecialSchedules =
                    data &&
                    data.schedules
                        ? Object.values(
                            data.schedules
                        )
                        : [];

            } else {

                latestSpecialSchedules =
                    [];

            }


            updateFromRealtimeData();

        },

        error => {

            console.error(
                "Special Schedules Firestore listener error:",
                error
            );


            /*
               Special schedules are optional.
               Do not completely break regular
               Business Hours if this document
               cannot be read.
            */

            latestSpecialSchedules =
                [];

            updateFromRealtimeData();

        }

    );

}


/* ==========================================================
   INITIALIZE
========================================================== */

function initializeBusinessHours() {

    console.log(
        "PAPPRITO Business Hours initialized."
    );


    /*
       Initial load.
    */

    loadBusinessHours();


    /*
       Start real-time Firestore listeners.
    */

    startBusinessHoursRealtime();

}


if (
    document.readyState ===
    "loading"
) {

    document.addEventListener(
        "DOMContentLoaded",
        initializeBusinessHours
    );

} else {

    initializeBusinessHours();

}


/* ==========================================================
   GLOBAL EXPORT
========================================================== */

window.PAPPRITO_BUSINESS_HOURS = {

    loadBusinessHours,

    getBusinessHours,

    getSpecialSchedules,

    getCurrentDate,

    getCurrentDay,

    getManilaDateTime,

    formatTime,

    formatBusinessHours,

    isCurrentlyOpen,

    findTodaySpecialSchedule,

    getTodayRegularSchedule,

    createBusinessHoursDisplay,

    BRANCHES

};
