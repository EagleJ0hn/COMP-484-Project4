// Game Variables
let map;
let current_index = 0;
let correct_count = 0;
let game_over = false;
let rectangles = [];
let start_time = null;
let timer_interval = null;
let hover_areas = [];

// Settings used to find the location of each building
const csun_center = { lat: 34.2396, lng: -118.5284 };
const zoom_level = 17;
const dev_mode = false;
const show_hints = true;


// Different Locations on Quiz
const locations = [
    {
        name: "Addie Klotz Student Health Center",  // assigned location (F3)
        bounds: { north: 34.23843, south: 34.23802, east: -118.52587, west: -118.52670 }
    },
    {
        name: "Jacaranda Hall",
        bounds: { north: 34.24213, south: 34.24096, east: -118.52780, west: -118.52950 }
    },
    {
        name: "Sierra Hall",
        bounds: { north: 34.23858, south: 34.23806, east: -118.53002, west: -118.53144 }
    },
    {
        name: "University Student Union",
        bounds: { north: 34.24048, south: 34.23968, east: -118.52530, west: -118.52666 }
    },
    {
        name: "Bayramian Hall",
        bounds: { north: 34.24075, south: 34.23987, east: -118.53009, west: -118.53150 }
    }
];


// Creates the Map and starts the game
function initMap() {
    map = new google.maps.Map(document.getElementById("map"), {
        center: csun_center,
        zoom: zoom_level,

        disableDefaultUI: true,
        gestureHandling: "none",
        disableDoubleClickZoom: true,
        keyboardShortcuts: false,
        clickableIcons: false,

        styles: [
            { featureType: "poi", elementType: "labels", stylers: [{ visibility: "off" }] },
            { featureType: "transit", stylers: [{ visibility: "off" }] }
        ]

    });

    if (dev_mode) {
        map.addListener("click", function (event) {
            console.log("lat:", event.latLng.lat().toFixed(5),
                "lng:", event.latLng.lng().toFixed(5));
        });
    }

    map.addListener("dblclick", function (event) {
        checkAnswer(event.latLng);
    });
    if (show_hints) {
        createHoverAreas();
    }
    loadHighScore();
    startGame();
}

// Makes a box over each building so that the user knows where to click
function createHoverAreas() {
    locations.forEach(function (loc) {
        const area = new google.maps.Rectangle({
            bounds: loc.bounds,
            strokeColor: "#000000",
            strokeOpacity: 0,
            strokeWeight: 2,
            fillColor: "#000000",
            fillOpacity: 0.01,
            clickable: true,
            zIndex: 1,
            map: map
        });

        area.addListener("mouseover", function () {
            area.setOptions({ strokeOpacity: 0.9, fillOpacity: 0.3 });
        });

        area.addListener("mouseout", function () {
            area.setOptions({ strokeOpacity: 0, fillOpacity: 0 });
        });

        area.addListener("dblclick", function (event) {
            checkAnswer(event.latLng);
        });
        hover_areas.push(area);
    });
}

// Starts the game and resets everything
function startGame() {
    rectangles.forEach(function (rect) {
        rect.setMap(null);
    });
    rectangles = [];

    current_index = 0;
    correct_count = 0;
    game_over = false;

    $("#log").empty();
    $("#final").empty();
    $("#restart").hide();

    startTimer();
    askQuestion();
}

// Shows the current question on the left panel
function askQuestion() {
    const location = locations[current_index];

    $("<div>").addClass("question").text("Where is " + location.name + "?").appendTo("#log");
}

// Checks if the click was on the correct building
function checkAnswer(clicked_point) {
    if (game_over) {
        return;
    }

    const location = locations[current_index];

    const bounds = new google.maps.LatLngBounds(
        { lat: location.bounds.south, lng: location.bounds.west },
        { lat: location.bounds.north, lng: location.bounds.east }
    );

    const is_correct = bounds.contains(clicked_point);
    const color = is_correct ? "#2e7d32" : "#d22030";

    const rect = new google.maps.Rectangle({
        bounds: location.bounds,
        strokeColor: color,
        strokeOpacity: 0.9,
        strokeWeight: 2,
        fillColor: color,
        fillOpacity: 0.35,
        clickable: false,
        zIndex: 2,
        map: map
    });
    rectangles.push(rect);

    if (is_correct) {
        correct_count++;
        $("<div>").addClass("correct").text("Your answer is correct!!").appendTo("#log");
        animateMap("pulse");
    } else {
        $("<div>").addClass("wrong").text("Sorry wrong location.").appendTo("#log");
        animateMap("shake");
    }

    current_index++;
    if (current_index < locations.length) {
        askQuestion();
    } else {
        endGame();
    }

}

// Shows the final score and the Play Again button
function endGame() {
    const seconds = stopTimer();
    game_over = true;

    const incorrect_count = locations.length - correct_count;

    $("#final").html(correct_count + " Correct, " + incorrect_count + " Incorrect" + "<small>Time: " + seconds.toFixed(1) + " seconds</small>");
    saveHighScore(correct_count, seconds);
    $("#restart").show();


}

// Starts the timer
function startTimer() {
    clearInterval(timer_interval);
    start_time = Date.now();
    $("#timer").text("0.0");

    timer_interval = setInterval(function () {
        const seconds = (Date.now() - start_time) / 1000;
        $("#timer").text(seconds.toFixed(1));
    }, 100);
}

// Stops the timer
function stopTimer() {
    clearInterval(timer_interval);
    const seconds = (Date.now() - start_time) / 1000;
    $("#timer").text(seconds.toFixed(1));
    return seconds;
}

// Gets the saved best score and displays it
function loadHighScore() {
    let best = null;
    try {
        best = JSON.parse(localStorage.getItem("csun_quiz_best"));
    } catch (e) {
        best = null;
    }
    showHighScore(best);
    return best;
}

// Saves the score if it is better than the best score
function saveHighScore(correct, seconds) {
    const best = loadHighScore();
    const is_better = best === null || correct > best.correct || (correct === best.correct && seconds < best.seconds);

    if (is_better) {
        const new_best = { correct: correct, seconds: seconds };
        try {
            localStorage.setItem("csun_quiz_best", JSON.stringify(new_best));
        } catch (e) {

        }
        showHighScore(new_best);
        $("#final small").append("<br>New high score!");
    }
}

// Shows the best score
function showHighScore(best) {
    if (best) {
        $("#high_score").text(best.correct + "/" + locations.length + " in " + best.seconds.toFixed(1) + "s");
    } else {
        $("#high_score").text("--");
    }
}

// Adds animation to the map when you choose a location
function animateMap(class_name) {
    const $map = $("#map");
    $map.removeClass("shake pulse");
    void $map[0].offsetWidth;
    $map.addClass(class_name);
}

$(function () {
    $("#restart").on("click", startGame);
});