/* ==========================================
   PAPPRITO WEBSITE
   BUSINESS HOURS
   Reads Business Hours from PAPPRITO HRIS

   Firebase Project:
   hr-system-38fc3

   Firestore:
   systemSettings/businessHours
   systemSettings/specialSchedules
========================================== */

import {
    initializeApp,
    getApps,
    getApp
} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-app.js";

import {
    getFirestore,
    doc,
    getDoc,
    onSnapshot
} from "https://www.gstatic.com/firebasejs/12.13.0/firebase-firestore.js";


/* ==========================================
   FIREBASE CONFIG
   PAPPRITO HRIS
========================================== */

const firebaseConfig = {

    apiKey:
        "AIzaSyAehoq0teVYHiJ4bkKOgBqIgJZrQpce3k8",

    authDomain:
        "hr-system-38fc3.firebaseapp.com",

    projectId:
        "hr-system-38fc3",

    storageBucket:
        "hr-system-38fc3.firebasestorage.app",

    messagingSenderId:
        "615471610834",

    appId:
        "1:615471610834:web:a0d671d4e3f4c1b57b660b"

};


/* ==========================================
   INITIALIZE DEDICATED FIREBASE APP
========================================== */

const APP_NAME =
    "PAPPRITO_BUSINESS_HOURS";


let businessHoursApp;


try {

    const existingApp =
        getApps().find(
            app => app.name === APP_NAME
        );


    businessHoursApp =
        existingApp
            ? getApp(APP_NAME)
            : initializeApp(
                firebaseConfig,
                APP_NAME
            );

} catch (error) {

    console.error(
        "❌ PAPPRITO Business Hours Firebase initialization failed:",
        error
    );

}


if (!businessHoursApp) {

    console.error(
        "❌ PAPPRITO Business Hours Firebase App is unavailable."
    );

}


const db =
    businessHoursApp
        ? getFirestore(businessHoursApp)
        : null;


/* ==========================================
   FIRESTORE REFERENCES
========================================== */

const businessHoursRef =
    db
        ? doc(
            db,
            "systemSettings",
            "businessHours"
        )
        : null;


const specialSchedulesRef =
    db
        ? doc(
            db,
            "systemSettings",
            "specialSchedules"
        )
        : null;


/* ==========================================
   BRANCHES
========================================== */

const BRANCHES = {

    rotunda:
        "PAPPRITO Rotunda Main",

    mahogany:
        "PAPPRITO Mahogany"

};


/* ==========================================
   TIMEZONE
========================================== */

const TIMEZONE =
    "Asia/Manila";


/* ==========================================
   DAYS
========================================== */

const BUSINESS_DAYS = [

    "sunday",
    "monday",
    "tuesday",
    "wednesday",
    "thursday",
    "friday",
    "saturday"

];


/* ==========================================
   DEFAULT BUSINESS HOURS
========================================== */

const DEFAULT_DAY_SETTINGS = {

    enabled: true,

    openingTime: "10:00",

    closingTime: "22:00"

};


const DEFAULT_BUSINESS_HOURS = {

    monday: {
        ...DEFAULT_DAY_SETTINGS
    },

    tuesday: {
        ...DEFAULT_DAY_SETTINGS
    },

    wednesday: {
        ...DEFAULT_DAY_SETTINGS
    },

    thursday: {
        ...DEFAULT_DAY_SETTINGS
    },

    friday: {
        ...DEFAULT_DAY_SETTINGS
    },

    saturday: {
        ...DEFAULT_DAY_SETTINGS
    },

    sunday: {

        enabled: false,

        openingTime: "10:00",

        closingTime: "22:00"

    }

};


/* ==========================================
   CURRENT DATA
========================================== */

let businessHoursData = {

    rotunda: {},

    mahogany: {}

};


let specialSchedulesData = [];


/* ==========================================
   CREATE DEFAULT BRANCH DATA
========================================== */

function createDefaultBranchHours() {

    return {

        monday: {
            ...DEFAULT_DAY_SETTINGS
        },

        tuesday: {
            ...DEFAULT_DAY_SETTINGS
        },

        wednesday: {
            ...DEFAULT_DAY_SETTINGS
        },

        thursday: {
            ...DEFAULT_DAY_SETTINGS
        },

        friday: {
            ...DEFAULT_DAY_SETTINGS
        },

        saturday: {
            ...DEFAULT_DAY_SETTINGS
        },

        sunday: {

            enabled: false,

            openingTime: "10:00",

            closingTime: "22:00"

        }

    };

}


/* ==========================================
   CREATE DEFAULT ALL BRANCHES
========================================== */

function createDefaultBusinessHours() {

    return {

        rotunda:
            createDefaultBranchHours(),

        mahogany:
            createDefaultBranchHours()

    };

}


/* ==========================================
   MANILA DATE PARTS
========================================== */

function getManilaDateParts(
    date = new Date()
) {

    const formatter =
        new Intl.DateTimeFormat(
            "en-US",
            {

                timeZone:
                    TIMEZONE,

                year:
                    "numeric",

                month:
                    "2-digit",

                day:
                    "2-digit",

                weekday:
                    "long"

            }
        );


    const parts =
        formatter.formatToParts(
            date
        );


    const result = {};


    parts.forEach(
        part => {

            if (
                part.type !== "literal"
            ) {

                result[
                    part.type
                ] =
                    part.value;

            }

        }
    );


    return {

        year:
            Number(
                result.year
            ),

        month:
            Number(
                result.month
            ),

        day:
            Number(
                result.day
            ),

        weekday:
            String(
                result.weekday || ""
            ).toLowerCase()

    };

}


/* ==========================================
   MANILA DATE KEY
   YYYY-MM-DD
========================================== */

function getManilaDateKey(
    date = new Date()
) {

    const parts =
        getManilaDateParts(
            date
        );


    return [

        String(
            parts.year
        ),

        String(
            parts.month
        ).padStart(
            2,
            "0"
        ),

        String(
            parts.day
        ).padStart(
            2,
            "0"
        )

    ].join("-");

}


/* ==========================================
   NORMALIZE DATE VALUE
========================================== */

function normalizeDateKey(
    value
) {

    if (!value) {

        return "";

    }


    const text =
        String(value).trim();


    /*
       Already YYYY-MM-DD
    */

    if (
        /^\d{4}-\d{2}-\d{2}$/.test(
            text
        )
    ) {

        return text;

    }


    /*
       YYYYMMDD
    */

    if (
        /^\d{8}$/.test(
            text
        )
    ) {

        return [

            text.substring(
                0,
                4
            ),

            text.substring(
                4,
                6
            ),

            text.substring(
                6,
                8
            )

        ].join("-");

    }


    return text;

}


/* ==========================================
   TIME TO MINUTES
========================================== */

function timeToMinutes(
    time
) {

    if (
        !time ||
        typeof time !== "string"
    ) {

        return null;

    }


    const parts =
        time.split(":");


    if (
        parts.length !== 2
    ) {

        return null;

    }


    const hours =
        Number(
            parts[0]
        );


    const minutes =
        Number(
            parts[1]
        );


    if (
        Number.isNaN(hours) ||
        Number.isNaN(minutes)
    ) {

        return null;

    }


    return (
        hours * 60 +
        minutes
    );

}


/* ==========================================
   FORMAT TIME
========================================== */

function formatTime(
    time
) {

    if (!time) {

        return "";

    }


    const parts =
        time.split(":");


    if (
        parts.length < 2
    ) {

        return time;

    }


    let hour =
        Number(
            parts[0]
        );


    const minute =
        parts[1];


    const suffix =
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


    return `${hour}:${minute} ${suffix}`;

}


/* ==========================================
   CURRENT MANILA MINUTES
========================================== */

function getCurrentManilaMinutes() {

    const formatter =
        new Intl.DateTimeFormat(
            "en-US",
            {

                timeZone:
                    TIMEZONE,

                hour:
                    "2-digit",

                minute:
                    "2-digit",

                hour12:
                    false

            }
        );


    const parts =
        formatter.formatToParts(
            new Date()
        );


    let hour = 0;

    let minute = 0;


    parts.forEach(
        part => {

            if (
                part.type === "hour"
            ) {

                hour =
                    Number(
                        part.value
                    );

            }


            if (
                part.type === "minute"
            ) {

                minute =
                    Number(
                        part.value
                    );

            }

        }
    );


    /*
       Some browsers may return
       24 for midnight.
    */

    if (
        hour === 24
    ) {

        hour = 0;

    }


    return (
        hour * 60 +
        minute
    );

}


/* ==========================================
   GET TODAY'S SCHEDULE
========================================== */

function getTodaySchedule(
    branch
) {

    const dateParts =
        getManilaDateParts();


    const day =
        dateParts.weekday;


    const branchData =
        businessHoursData[
            branch
        ] ||
        createDefaultBranchHours();


    return (
        branchData[day] ||
        DEFAULT_BUSINESS_HOURS[day]
    );

}


/* ==========================================
   FIND SPECIAL SCHEDULE
========================================== */

function findSpecialSchedule(
    branch
) {

    const todayKey =
        getManilaDateKey();


    if (
        !Array.isArray(
            specialSchedulesData
        )
    ) {

        return null;

    }


    return (
        specialSchedulesData.find(
            schedule => {

                if (!schedule) {

                    return false;

                }


                const scheduleDate =
                    normalizeDateKey(
                        schedule.date
                    );


                if (
                    scheduleDate !==
                    todayKey
                ) {

                    return false;

                }


                if (
                    schedule.branch ===
                    "all"
                ) {

                    return true;

                }


                return (
                    schedule.branch ===
                    branch
                );

            }
        )
        ||
        null
    );

}


/* ==========================================
   CHECK OPEN STATUS
========================================== */

function getBranchStatus(
    branch
) {

    const specialSchedule =
        findSpecialSchedule(
            branch
        );


    /* ------------------------------------------
       SPECIAL SCHEDULE
    ------------------------------------------ */

    if (
        specialSchedule
    ) {

        if (
            specialSchedule.type ===
            "closed"
        ) {

            return {

                isOpen:
                    false,

                status:
                    "CLOSED",

                timeText:
                    "Closed today",

                specialText:
                    specialSchedule.name ||
                    specialSchedule.note ||
                    "Special schedule"

            };

        }


        if (
            specialSchedule.type ===
            "open"
        ) {

            const openingTime =
                specialSchedule.openingTime ||
                "10:00";


            const closingTime =
                specialSchedule.closingTime ||
                "22:00";


            const currentMinutes =
                getCurrentManilaMinutes();


            const openingMinutes =
                timeToMinutes(
                    openingTime
                );


            const closingMinutes =
                timeToMinutes(
                    closingTime
                );


            let isOpen = false;


            if (
                openingMinutes !== null &&
                closingMinutes !== null
            ) {

                if (
                    closingMinutes >
                    openingMinutes
                ) {

                    isOpen =
                        currentMinutes >=
                            openingMinutes &&
                        currentMinutes <
                            closingMinutes;

                } else {

                    /*
                       Overnight schedule
                       e.g. 18:00 - 02:00
                    */

                    isOpen =
                        currentMinutes >=
                            openingMinutes ||
                        currentMinutes <
                            closingMinutes;

                }

            }


            return {

                isOpen,

                status:
                    isOpen
                        ? "OPEN NOW"
                        : "CLOSED",

                timeText:
                    `${formatTime(
                        openingTime
                    )} – ${formatTime(
                        closingTime
                    )}`,

                specialText:
                    specialSchedule.name ||
                    specialSchedule.note ||
                    "Special schedule"

            };

        }

    }


    /* ------------------------------------------
       NORMAL BUSINESS HOURS
    ------------------------------------------ */

    const schedule =
        getTodaySchedule(
            branch
        );


    if (
        !schedule ||
        schedule.enabled === false
    ) {

        return {

            isOpen:
                false,

            status:
                "CLOSED",

            timeText:
                "Closed today",

            specialText:
                ""

        };

    }


    const openingTime =
        schedule.openingTime ||
        "10:00";


    const closingTime =
        schedule.closingTime ||
        "22:00";


    const currentMinutes =
        getCurrentManilaMinutes();


    const openingMinutes =
        timeToMinutes(
            openingTime
        );


    const closingMinutes =
        timeToMinutes(
            closingTime
        );


    let isOpen = false;


    if (
        openingMinutes !== null &&
        closingMinutes !== null
    ) {

        if (
            closingMinutes >
            openingMinutes
        ) {

            isOpen =
                currentMinutes >=
                    openingMinutes &&
                currentMinutes <
                    closingMinutes;

        } else {

            isOpen =
                currentMinutes >=
                    openingMinutes ||
                currentMinutes <
                    closingMinutes;

        }

    }


    return {

        isOpen,

        status:
            isOpen
                ? "OPEN NOW"
                : "CLOSED",

        timeText:
            `${formatTime(
                openingTime
            )} – ${formatTime(
                closingTime
            )}`,

        specialText:
            ""

    };

}


/* ==========================================
   UPDATE HEADER
========================================== */

function updateHeader(
    status
) {

    const element =
        document.getElementById(
            "headerBusinessHours"
        );


    if (!element) {

        return;

    }


    if (
        status.isOpen
    ) {

        element.innerHTML = `

            <i class="fa-solid fa-clock"></i>

            Open now ·
            ${status.timeText}

        `;

    } else {

        element.innerHTML = `

            <i class="fa-solid fa-clock"></i>

            Closed ·
            ${status.timeText}

        `;

    }

}


/* ==========================================
   UPDATE FOOTER
========================================== */

function updateFooter(
    status
) {

    const element =
        document.getElementById(
            "footerBusinessHours"
        );


    if (!element) {

        return;

    }


    if (
        status.isOpen
    ) {

        element.innerHTML = `

            <i class="fa-solid fa-clock"></i>

            Open now ·
            ${status.timeText}

        `;

    } else {

        element.innerHTML = `

            <i class="fa-solid fa-clock"></i>

            Closed ·
            ${status.timeText}

        `;

    }

}


/* ==========================================
   UPDATE BRANCH CARD
========================================== */

function updateBranchCard(
    branch
) {

    const status =
        getBranchStatus(
            branch
        );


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


    /* ------------------------------------------
       CARD
    ------------------------------------------ */

    if (card) {

        card.classList.toggle(
            "is-open",
            status.isOpen
        );


        card.classList.toggle(
            "is-closed",
            !status.isOpen
        );

    }


    /* ------------------------------------------
       STATUS
    ------------------------------------------ */

    if (statusElement) {

        statusElement.innerHTML = `

            <span
                class="business-hours-dot"
            ></span>

            <span>
                ${status.status}
            </span>

        `;

    }


    /* ------------------------------------------
       TIME
    ------------------------------------------ */

    if (timeElement) {

        timeElement.textContent =
            status.timeText;

    }


    /* ------------------------------------------
       SPECIAL
    ------------------------------------------ */

    if (specialElement) {

        if (
            status.specialText
        ) {

            specialElement.textContent =
                status.specialText;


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


/* ==========================================
   UPDATE ALL UI
========================================== */

function updateBusinessHoursUI() {

    const rotundaStatus =
        getBranchStatus(
            "rotunda"
        );


    const mahoganyStatus =
        getBranchStatus(
            "mahogany"
        );


    updateBranchCard(
        "rotunda"
    );


    updateBranchCard(
        "mahogany"
    );


    /*
       Header uses Rotunda
       as the primary branch.
    */

    updateHeader(
        rotundaStatus
    );


    /*
       Footer uses Rotunda
       as the primary branch.
    */

    updateFooter(
        rotundaStatus
    );

}


/* ==========================================
   NORMALIZE BRANCH HOURS
========================================== */

function normalizeBranchHours(
    data
) {

    const result = {};


    BUSINESS_DAYS.forEach(
        day => {

            const savedDay =
                data?.[day];


            if (
                savedDay &&
                typeof savedDay ===
                    "object"
            ) {

                result[day] = {

                    enabled:
                        savedDay.enabled !==
                        false,

                    openingTime:
                        savedDay.openingTime ||
                        DEFAULT_BUSINESS_HOURS[
                            day
                        ].openingTime,

                    closingTime:
                        savedDay.closingTime ||
                        DEFAULT_BUSINESS_HOURS[
                            day
                        ].closingTime

                };

            } else {

                result[day] = {

                    ...DEFAULT_BUSINESS_HOURS[
                        day
                    ]

                };

            }

        }
    );


    return result;

}


/* ==========================================
   APPLY FIRESTORE BUSINESS HOURS
========================================== */

function applyBusinessHoursData(
    data
) {

    businessHoursData = {

        rotunda:
            normalizeBranchHours(
                data?.rotunda
            ),

        mahogany:
            normalizeBranchHours(
                data?.mahogany
            )

    };


    console.log(
        "✅ PAPPRITO Business Hours updated:",
        businessHoursData
    );


    updateBusinessHoursUI();

}


/* ==========================================
   LOAD BUSINESS HOURS
========================================== */

async function loadBusinessHours() {

    if (
        !businessHoursRef
    ) {

        return;

    }


    try {

        const snapshot =
            await getDoc(
                businessHoursRef
            );


        if (
            !snapshot.exists()
        ) {

            console.warn(
                "⚠️ PAPPRITO Business Hours document does not exist."
            );


            businessHoursData =
                createDefaultBusinessHours();


            updateBusinessHoursUI();


            return;

        }


        const data =
            snapshot.data();


        console.log(
            "📥 Business Hours Firestore data:",
            data
        );


        applyBusinessHoursData(
            data
        );


    } catch (error) {

        console.error(
            "❌ Failed to load PAPPRITO Business Hours:",
            error
        );


        const header =
            document.getElementById(
                "headerBusinessHours"
            );


        if (header) {

            header.innerHTML = `

                <i class="fa-solid fa-clock"></i>

                Business hours unavailable

            `;

        }


        const footer =
            document.getElementById(
                "footerBusinessHours"
            );


        if (footer) {

            footer.innerHTML = `

                <i class="fa-solid fa-clock"></i>

                Business hours unavailable

            `;

        }

    }

}


/* ==========================================
   LOAD SPECIAL SCHEDULES
========================================== */

async function loadSpecialSchedules() {

    if (
        !specialSchedulesRef
    ) {

        return;

    }


    try {

        const snapshot =
            await getDoc(
                specialSchedulesRef
            );


        if (
            !snapshot.exists()
        ) {

            specialSchedulesData =
                [];

            updateBusinessHoursUI();

            return;

        }


        const data =
            snapshot.data();


        const schedules =
            data?.schedules;


        if (
            schedules &&
            typeof schedules ===
                "object"
        ) {

            specialSchedulesData =
                Object.values(
                    schedules
                );

        } else {

            specialSchedulesData =
                [];

        }


        updateBusinessHoursUI();


        console.log(
            "📥 PAPPRITO Special Schedules loaded:",
            specialSchedulesData
        );


    } catch (error) {

        console.error(
            "❌ Failed to load PAPPRITO Special Schedules:",
            error
        );


        specialSchedulesData =
            [];


        updateBusinessHoursUI();

    }

}


/* ==========================================
   REAL-TIME BUSINESS HOURS
========================================== */

function listenBusinessHours() {

    if (
        !businessHoursRef
    ) {

        return null;

    }


    return onSnapshot(

        businessHoursRef,

        snapshot => {

            if (
                !snapshot.exists()
            ) {

                businessHoursData =
                    createDefaultBusinessHours();

            } else {

                const data =
                    snapshot.data();


                console.log(
                    "🔄 PAPPRITO Business Hours realtime update:",
                    data
                );


                applyBusinessHoursData(
                    data
                );

            }

        },

        error => {

            console.error(
                "❌ Business Hours realtime listener error:",
                error
            );

        }

    );

}


/* ==========================================
   REAL-TIME SPECIAL SCHEDULES
========================================== */

function listenSpecialSchedules() {

    if (
        !specialSchedulesRef
    ) {

        return null;

    }


    return onSnapshot(

        specialSchedulesRef,

        snapshot => {

            if (
                !snapshot.exists()
            ) {

                specialSchedulesData =
                    [];

            } else {

                const data =
                    snapshot.data();


                const schedules =
                    data?.schedules;


                if (
                    schedules &&
                    typeof schedules ===
                        "object"
                ) {

                    specialSchedulesData =
                        Object.values(
                            schedules
                        );

                } else {

                    specialSchedulesData =
                        [];

                }

            }


            updateBusinessHoursUI();

        },

        error => {

            console.error(
                "❌ Special Schedules realtime listener error:",
                error
            );

        }

    );

}


/* ==========================================
   REFRESH OPEN/CLOSED STATUS
   EVERY MINUTE
========================================== */

function startStatusRefresh() {

    setInterval(

        () => {

            updateBusinessHoursUI();

        },

        60 * 1000

    );

}


/* ==========================================
   INITIALIZE
========================================== */

async function initializeBusinessHours() {

    console.log(
        "🚀 PAPPRITO Business Hours initializing..."
    );


    /*
       Initial Firestore load
    */

    await Promise.all([

        loadBusinessHours(),

        loadSpecialSchedules()

    ]);


    /*
       Realtime listeners
    */

    listenBusinessHours();

    listenSpecialSchedules();


    /*
       Open / Closed status refresh
    */

    startStatusRefresh();


    console.log(
        "✅ PAPPRITO Business Hours initialized."
    );

}


/* ==========================================
   DOM READY
========================================== */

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
