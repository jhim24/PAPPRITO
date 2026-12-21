/* ==========================================================
   PAPPRITO WEBSITE
   BUSINESS HOURS
   ----------------------------------------------------------
   File:
   assets/js/business-hours.js

   Purpose:
   - Read Business Hours from PAPPRITO Firebase RTDB
   - Display Rotunda Main and Mahogany hours
   - Show Open / Closed status
   - Apply Special / Holiday Schedule
   - Update Header and Footer
   - Use Asia/Manila time
   - Automatically refresh status
========================================================== */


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
   DAYS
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
   MANILA TIMEZONE
========================================================== */

const PAPPRITO_TIMEZONE = "Asia/Manila";


/* ==========================================================
   GET MANILA DATE/TIME
========================================================== */

function getManilaDateTime() {

    const now = new Date();

    const formatter = new Intl.DateTimeFormat(
        "en-US",
        {
            timeZone: PAPPRITO_TIMEZONE,
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: false
        }
    );

    const parts = formatter.formatToParts(now);

    const values = {};

    parts.forEach(part => {

        if (part.type !== "literal") {

            values[part.type] = part.value;

        }

    });

    return {

        year: Number(values.year),

        month: Number(values.month),

        day: Number(values.day),

        hour: Number(values.hour),

        minute: Number(values.minute),

        second: Number(values.second)

    };

}


/* ==========================================================
   GET CURRENT DAY
========================================================== */

function getCurrentDay() {

    const dateTime =
        getManilaDateTime();

    const date =
        new Date(
            dateTime.year,
            dateTime.month - 1,
            dateTime.day
        );

    return DAY_NAMES[
        date.getDay()
    ];

}


/* ==========================================================
   GET CURRENT DATE
   FORMAT:
   YYYY-MM-DD
========================================================== */

function getCurrentDate() {

    const dateTime =
        getManilaDateTime();

    return (

        String(dateTime.year) +

        "-" +

        String(dateTime.month)
            .padStart(2, "0") +

        "-" +

        String(dateTime.day)
            .padStart(2, "0")

    );

}


/* ==========================================================
   GET CURRENT MINUTES
========================================================== */

function getCurrentMinutes() {

    const dateTime =
        getManilaDateTime();

    return (

        dateTime.hour * 60 +

        dateTime.minute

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

    if (parts.length < 2) {

        return time;

    }

    let hour =
        Number(parts[0]);

    const minute =
        String(parts[1]).padStart(2, "0");

    const period =
        hour >= 12
            ? "PM"
            : "AM";

    hour =
        hour % 12;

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

    return (

        `${formatTime(hours.openingTime)} – ` +

        `${formatTime(hours.closingTime)}`

    );

}


/* ==========================================================
   GET BUSINESS HOURS FROM RTDB
==========================================================

   Expected Firebase structure:

   businessHours
      ├── rotunda
      │    ├── monday
      │    ├── tuesday
      │    └── ...
      │
      └── mahogany
           ├── monday
           ├── tuesday
           └── ...

========================================================== */

async function getBusinessHours() {

    try {

        if (
            typeof firebase === "undefined"
        ) {

            console.error(
                "Firebase is not loaded."
            );

            return null;

        }

        const snapshot =
            await firebase
                .database()
                .ref("businessHours")
                .once("value");

        if (!snapshot.exists()) {

            console.warn(
                "PAPPRITO Business Hours data does not exist."
            );

            return null;

        }

        return snapshot.val();

    } catch (error) {

        console.error(
            "Error loading Business Hours:",
            error
        );

        return null;

    }

}


/* ==========================================================
   GET SPECIAL SCHEDULES FROM RTDB
==========================================================

   Expected Firebase structure:

   specialSchedules
       └── schedules
            ├── schedule_...
            ├── schedule_...
            └── ...

========================================================== */

async function getSpecialSchedules() {

    try {

        if (
            typeof firebase === "undefined"
        ) {

            console.error(
                "Firebase is not loaded."
            );

            return [];

        }

        const snapshot =
            await firebase
                .database()
                .ref("specialSchedules/schedules")
                .once("value");

        if (!snapshot.exists()) {

            return [];

        }

        const data =
            snapshot.val();

        if (!data) {

            return [];

        }

        return Object.values(data);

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

    if (!Array.isArray(schedules)) {

        return null;

    }


    /* ======================================================
       EXACT BRANCH HAS PRIORITY
    ====================================================== */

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


    /* ======================================================
       ALL BRANCHES
    ====================================================== */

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
   CONVERT HH:MM TO MINUTES
========================================================== */

function timeToMinutes(time) {

    if (!time) {

        return null;

    }

    const parts =
        String(time).split(":");

    if (parts.length < 2) {

        return null;

    }

    const hour =
        Number(parts[0]);

    const minute =
        Number(parts[1]);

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


    /* ======================================================
       SAME-DAY SCHEDULE
    ====================================================== */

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


    /* ======================================================
       OVERNIGHT SCHEDULE
       Example:
       18:00 → 02:00
    ====================================================== */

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


    /*
       Opening and closing are equal.
       Treat as closed.
    */

    return false;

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

    let specialText = "";


    /* ======================================================
       SPECIAL / HOLIDAY
    ====================================================== */

    if (specialSchedule) {

        const specialName =
            specialSchedule.name ||
            "Special Schedule";


        /* ==================================================
           CLOSED
        ================================================== */

        if (
            specialSchedule.type === "closed"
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


        /* ==================================================
           SPECIAL OPEN HOURS
        ================================================== */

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

            <span class="business-hours-dot"></span>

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
       SPECIAL / HOLIDAY NAME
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
   GET WEBSITE DEFAULT BRANCH
========================================================== */

function getWebsiteBranch() {

    return "rotunda";

}


/* ==========================================================
   CREATE FALLBACK DISPLAY
========================================================== */

function createFallbackDisplay() {

    return {

        hoursText:
            "Hours unavailable",

        statusText:
            "",

        statusClass:
            "",

        specialText:
            ""

    };

}


/* ==========================================================
   LOAD BUSINESS HOURS
========================================================== */

async function loadBusinessHours() {

    try {

        const [
            businessHours,
            specialSchedules
        ] = await Promise.all([

            getBusinessHours(),

            getSpecialSchedules()

        ]);


        /* ==================================================
           UPDATE BOTH BRANCHES
        ================================================== */

        Object.keys(BRANCHES)
            .forEach(branch => {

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
                    "PAPPRITO Branch Hours:",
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

            });


        /* ==================================================
           HEADER / FOOTER
           --------------------------------------------------
           Header and Footer use Rotunda Main as the
           compact default website branch.
        ================================================== */

        const defaultBranch =
            getWebsiteBranch();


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


    } catch (error) {

        console.error(
            "Business Hours initialization failed:",
            error
        );


        const fallback =
            createFallbackDisplay();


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
   REFRESH BUSINESS HOURS STATUS
========================================================== */

function startBusinessHoursRefresh() {

    /*
       Refresh every 60 seconds.

       Example:

       9:59 PM
          ↓
       Open Now

       10:00 PM
          ↓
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
    document.readyState === "loading"
) {

    document.addEventListener(
        "DOMContentLoaded",
        initializeBusinessHours
    );

} else {

    initializeBusinessHours();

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

    getManilaDateTime,

    formatTime,

    formatBusinessHours,

    isCurrentlyOpen,

    findTodaySpecialSchedule,

    getTodayRegularSchedule,

    createBusinessHoursDisplay,

    BRANCHES

};
