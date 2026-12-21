/* ==========================================================
   PAPPRITO WEBSITE
   BUSINESS HOURS
   ----------------------------------------------------------
   File:
   assets/js/business-hours.js

   PURPOSE:
   - Read Business Hours from the SAME Firestore used by HRIS
   - Read systemSettings/businessHours
   - Read systemSettings/specialSchedules
   - Display Rotunda Main
   - Display Mahogany
   - Show Open Now / Closed Now
   - Apply Holiday / Special Schedule
   - Update Header and Footer
   - Automatically refresh every minute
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
    getDoc
} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";


/* ==========================================================
   FIREBASE CONFIG
   ----------------------------------------------------------
   SAME FIREBASE PROJECT USED BY PAPPRITO HRIS
========================================================== */

const firebaseConfig = {

    apiKey:
        "AIzaSyAV9T5w_1azmPHIJcZpraXP06ITt7jHeuA",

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
========================================================== */

const app =
    getApps().length
        ? getApps()[0]
        : initializeApp(firebaseConfig);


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
   GET MANILA DATE/TIME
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

        hour:
            Number(
                values.hour
            ),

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


    /*
       Create date only to determine
       weekday.
    */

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
   GET BUSINESS HOURS FROM FIRESTORE
   ----------------------------------------------------------
   SAME DOCUMENT AS HRIS:

   systemSettings/businessHours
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
            "Error loading Business Hours from Firestore:",
            error
        );

        return null;

    }

}


/* ==========================================================
   GET SPECIAL SCHEDULES
   ----------------------------------------------------------
   SAME DOCUMENT AS HRIS:

   systemSettings/specialSchedules

   Expected:

   {
       schedules: {
           schedule_20261225: {...},
           schedule_20261231: {...}
       }
   }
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

       Example:
       18:00 → 02:00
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
                "Closed";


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
       SPECIAL NAME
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
   UPDATE WEBSITE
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
           Rotunda Main is used as the compact default.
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

        console.error(
            "Business Hours initialization failed:",
            error
        );


        const fallback = {

            hoursText:
                "Hours unavailable",

            statusText:
                "",

            statusClass:
                "",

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

}


/* ==========================================================
   AUTO REFRESH
========================================================== */

function startBusinessHoursRefresh() {

    /*
       Refresh every 60 seconds.

       Example:

       9:59 PM
       Open Now

       10:00 PM
       Closed Now
    */

    setInterval(

        loadBusinessHours,

        60 * 1000

    );

}


/* ==========================================================
   INITIALIZE
========================================================== */

function initializeBusinessHours() {

    loadBusinessHours();

    startBusinessHoursRefresh();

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
