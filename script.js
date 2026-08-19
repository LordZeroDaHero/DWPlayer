/* =====================================================
   DYNAMIC REALTIME MUSIC SPECTRUM ANALYZER
===================================================== */

const canvas = document.getElementById("visualizer");

const ctx = canvas.getContext("2d");

const audio = document.getElementById("audio");

const playButton = document.getElementById("play");

const previousButton =
    document.getElementById("previous");

const nextButton =
    document.getElementById("next");

const stopButton =
    document.getElementById("stop");

const repeatButton =
    document.getElementById("repeat");

const uploadButton =
    document.getElementById("upload");

const fileInput =
    document.getElementById("fileInput");

const progressContainer =
    document.getElementById("progressContainer");

const progress =
    document.getElementById("progress");

const songTitle =
    document.getElementById("songTitle");

const songArtist =
    document.getElementById("songArtist");

const frequencyRange =
    document.getElementById("frequencyRange");

const leftMeter =
    document.getElementById("leftMeter");

const rightMeter =
    document.getElementById("rightMeter");

const deltaMeter =
    document.getElementById("deltaMeter");


/* =====================================================
   SONGS
===================================================== */

const songs = [

    {
        title: "Dreamscape",
        artist: "Neon Waves",
        src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3"
    },

    {
        title: "Midnight Drive",
        artist: "City Lights",
        src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-2.mp3"
    },

    {
        title: "Afterglow",
        artist: "Lunar Echo",
        src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-3.mp3"
    },

    {
        title: "Ocean Motion",
        artist: "Blue Horizon",
        src: "https://www.soundhelix.com/examples/mp3/SoundHelix-Song-4.mp3"
    }

];


let currentSong = 0;

let audioContext = null;

let analyser = null;

let source = null;

let frequencyData = null;

let timeData = null;

let playing = false;

let repeat = false;


/* =====================================================
   CANVAS RESOLUTION
===================================================== */

function resizeCanvas() {

    const pixelRatio =
        window.devicePixelRatio || 1;

    canvas.width =
        canvas.clientWidth * pixelRatio;

    canvas.height =
        canvas.clientHeight * pixelRatio;

    ctx.setTransform(
        pixelRatio,
        0,
        0,
        pixelRatio,
        0,
        0
    );
}

window.addEventListener(
    "resize",
    resizeCanvas
);

resizeCanvas();


/* =====================================================
   AUDIO ENGINE
===================================================== */

function createAudioEngine() {

    if (audioContext) {
        return;
    }

    audioContext =
        new (
            window.AudioContext ||
            window.webkitAudioContext
        )();


    /*
        FFT = Fast Fourier Transform.

        4096 gives us a detailed frequency spectrum.
    */

    analyser =
        audioContext.createAnalyser();

    analyser.fftSize = 4096;

    analyser.smoothingTimeConstant = 0.78;

    analyser.minDecibels = -90;

    analyser.maxDecibels = -10;


    /*
        Connect:

        AUDIO
          ↓
        ANALYSER
          ↓
        SPEAKERS
    */

    source =
        audioContext.createMediaElementSource(
            audio
        );

    source.connect(analyser);

    analyser.connect(
        audioContext.destination
    );


    frequencyData =
        new Uint8Array(
            analyser.frequencyBinCount
        );


    timeData =
        new Uint8Array(
            analyser.fftSize
        );
}


/* =====================================================
   LOAD SONG
===================================================== */

function loadSong(index, autoplay = false) {

    currentSong =
        (index + songs.length) %
        songs.length;


    const song =
        songs[currentSong];


    audio.src = song.src;

    audio.load();


    songTitle.textContent =
        song.title;

    songArtist.textContent =
        song.artist;


    if (autoplay) {

        playAudio();

    }
}


/* =====================================================
   PLAY
===================================================== */

async function playAudio() {

    createAudioEngine();


    if (
        audioContext.state ===
        "suspended"
    ) {

        await audioContext.resume();

    }


    try {

        await audio.play();

        playing = true;

        playButton.textContent = "Ⅱ";

    } catch (error) {

        console.log(
            "Audio playback error:",
            error
        );

    }
}


/* =====================================================
   PAUSE
===================================================== */

function pauseAudio() {

    audio.pause();

    playing = false;

    playButton.textContent = "▶";
}


/* =====================================================
   PLAY BUTTON
===================================================== */

playButton.addEventListener(
    "click",
    () => {

        if (playing) {

            pauseAudio();

        } else {

            playAudio();

        }

    }
);


/* =====================================================
   PREVIOUS / NEXT
===================================================== */

previousButton.addEventListener(
    "click",
    () => {

        loadSong(
            currentSong - 1,
            true
        );

    }
);


nextButton.addEventListener(
    "click",
    () => {

        loadSong(
            currentSong + 1,
            true
        );

    }
);


/* =====================================================
   STOP
===================================================== */

stopButton.addEventListener(
    "click",
    () => {

        pauseAudio();

        audio.currentTime = 0;

    }
);


/* =====================================================
   REPEAT
===================================================== */

repeatButton.addEventListener(
    "click",
    () => {

        repeat = !repeat;

        audio.loop = repeat;

        repeatButton.style.color =
            repeat ? "#ff3a19" : "#bbb";

    }
);


/* =====================================================
   AUTO NEXT
===================================================== */

audio.addEventListener(
    "ended",
    () => {

        if (!repeat) {

            loadSong(
                currentSong + 1,
                true
            );

        }

    }
);


/* =====================================================
   PROGRESS
===================================================== */

audio.addEventListener(
    "timeupdate",
    () => {

        if (!audio.duration) {
            return;
        }

        const percentage =
            audio.currentTime /
            audio.duration *
            100;


        progress.style.width =
            percentage + "%";

    }
);


/* =====================================================
   SEEK
===================================================== */

progressContainer.addEventListener(
    "click",
    event => {

        if (!audio.duration) {
            return;
        }


        const rect =
            progressContainer
                .getBoundingClientRect();


        const percentage =
            (
                event.clientX -
                rect.left
            ) / rect.width;


        audio.currentTime =
            percentage *
            audio.duration;

    }
);


/* =====================================================
   FILE UPLOAD
===================================================== */

uploadButton.addEventListener(
    "click",
    () => {

        fileInput.click();

    }
);


fileInput.addEventListener(
    "change",
    event => {

        const file =
            event.target.files[0];


        if (!file) {
            return;
        }


        audio.src =
            URL.createObjectURL(file);


        songTitle.textContent =
            file.name;

        songArtist.textContent =
            "Local audio file";


        playAudio();

    }
);


/* =====================================================
   FREQUENCY HELPERS
===================================================== */

function frequencyToIndex(
    frequency
) {

    return Math.round(
        frequency /
        (audioContext.sampleRate / 2) *
        frequencyData.length
    );

}


function getFrequencyValue(
    frequency
) {

    const index =
        frequencyToIndex(
            frequency
        );


    return frequencyData[
        Math.min(
            index,
            frequencyData.length - 1
        )
    ];

}


/* =====================================================
   MAIN VISUALIZER
===================================================== */

function drawVisualizer() {

    requestAnimationFrame(
        drawVisualizer
    );


    const width =
        canvas.clientWidth;

    const height =
        canvas.clientHeight;


    /*
        Black background
    */

    ctx.fillStyle = "#000";

    ctx.fillRect(
        0,
        0,
        width,
        height
    );


    if (!analyser) {

        drawIdle(
            width,
            height
        );

        return;

    }


    /*
        Get REAL audio data.
    */

    analyser.getByteFrequencyData(
        frequencyData
    );


    analyser.getByteTimeDomainData(
        timeData
    );


    drawSpectrum(
        width,
        height
    );


    drawWaveform(
        width,
        height
    );


    drawGrid(
        width,
        height
    );


    drawTunnel(
        width,
        height
    );


    updateMeters();

}


/* =====================================================
   SPECTRUM
===================================================== */

function drawSpectrum(
    width,
    height
) {

    const horizon =
        height * .48;


    /*
        Main red frequency spectrum
    */

    const gradient =
        ctx.createLinearGradient(
            0,
            horizon,
            0,
            height
        );


    gradient.addColorStop(
        0,
        "rgba(255,30,0,.95)"
    );

    gradient.addColorStop(
        .15,
        "rgba(255,40,0,.75)"
    );

    gradient.addColorStop(
        .5,
        "rgba(120,0,20,.5)"
    );

    gradient.addColorStop(
        1,
        "rgba(0,0,0,0)"
    );


    ctx.fillStyle =
        gradient;


    ctx.beginPath();

    ctx.moveTo(
        0,
        horizon
    );


    /*
        Use logarithmic frequency
        distribution so bass,
        mids and highs are visible.
    */

    for (
        let x = 0;
        x < width;
        x++
    ) {

        const normalized =
            x / width;


        const index =
            Math.floor(
                Math.pow(
                    normalized,
                    2.2
                ) *
                frequencyData.length
            );


        const value =
            frequencyData[
                Math.min(
                    index,
                    frequencyData.length - 1
                )
            ] / 255;


        /*
            Boost the visible spectrum.
        */

        const amplitude =
            Math.pow(
                value,
                1.65
            );


        const y =
            horizon -
            amplitude *
            height *
            .28;


        ctx.lineTo(
            x,
            y
        );

    }


    ctx.lineTo(
        width,
        horizon
    );

    ctx.closePath();

    ctx.fill();


    /*
        Bright spectrum outline
    */

    ctx.beginPath();

    for (
        let x = 0;
        x < width;
        x++
    ) {

        const normalized =
            x / width;


        const index =
            Math.floor(
                Math.pow(
                    normalized,
                    2.2
                ) *
                frequencyData.length
            );


        const value =
            frequencyData[
                Math.min(
                    index,
                    frequencyData.length - 1
                )
            ] / 255;


        const amplitude =
            Math.pow(
                value,
                1.45
            );


        const y =
            horizon -
            amplitude *
            height *
            .28;


        if (x === 0) {

            ctx.moveTo(
                x,
                y
            );

        } else {

            ctx.lineTo(
                x,
                y
            );

        }

    }


    ctx.strokeStyle =
        "#ff2100";

    ctx.lineWidth = 1.4;

    ctx.stroke();


    /*
        Hot yellow/orange peaks.
    */

    ctx.globalCompositeOperation =
        "lighter";


    for (
        let x = 0;
        x < width;
        x += 2
    ) {

        const index =
            Math.floor(
                Math.pow(
                    x / width,
                    2
                ) *
                frequencyData.length *
                .35
            );


        const value =
            frequencyData[
                Math.min(
                    index,
                    frequencyData.length - 1
                )
            ] / 255;


        if (value > .55) {

            const y =
                horizon -
                value *
                height *
                .28;


            ctx.fillStyle =
                `rgba(
                    255,
                    ${Math.floor(
                        80 + value * 170
                    )},
                    0,
                    ${value}
                )`;


            ctx.fillRect(
                x,
                y,
                2,
                horizon - y
            );

        }

    }


    ctx.globalCompositeOperation =
        "source-over";
}


/* =====================================================
   REAL WAVEFORM
====================================================== */

function drawWaveform(
    width,
    height
) {

    const center =
        height * .48;


    ctx.beginPath();


    for (
        let x = 0;
        x < width;
        x++
    ) {

        const index =
            Math.floor(
                x /
                width *
                timeData.length
            );


        const value =
            (
                timeData[index] -
                128
            ) / 128;


        const y =
            center +
            value *
            height *
            .08;


        if (x === 0) {

            ctx.moveTo(
                x,
                y
            );

        } else {

            ctx.lineTo(
                x,
                y
            );

        }

    }


    ctx.strokeStyle =
        "rgba(255,220,50,.75)";

    ctx.lineWidth = 1;

    ctx.stroke();
}


/* =====================================================
   GRID
===================================================== */

function drawGrid(
    width,
    height
) {

    const horizon =
        height * .48;


    ctx.lineWidth = 1;


    /*
        Horizontal grid
    */

    for (
        let y = horizon + 8;
        y < height;
        y += 17
    ) {

        ctx.strokeStyle =
            "rgba(255,25,10,.13)";


        ctx.beginPath();

        ctx.moveTo(
            0,
            y
        );

        ctx.lineTo(
            width,
            y
        );

        ctx.stroke();

    }


    /*
        Perspective lines
    */

    const center =
        width / 2;


    for (
        let x = -width;
        x < width * 2;
        x += 35
    ) {

        ctx.strokeStyle =
            "rgba(255,20,10,.1)";


        ctx.beginPath();

        ctx.moveTo(
            center,
            horizon
        );

        ctx.lineTo(
            x,
            height
        );

        ctx.stroke();

    }

}


/* =====================================================
   PERSPECTIVE TUNNEL
===================================================== */

function drawTunnel(
    width,
    height
) {

    const center =
        width / 2;

    const horizon =
        height * .48;


    for (
        let i = 0;
        i < 18;
        i++
    ) {

        const y =
            horizon +
            i * i *
            1.35;


        ctx.beginPath();


        ctx.moveTo(
            0,
            horizon
        );


        ctx.bezierCurveTo(
            width * .25,
            horizon,
            center - width * .3,
            y,
            center,
            y
        );


        ctx.moveTo(
            width,
            horizon
        );


        ctx.bezierCurveTo(
            width * .75,
            horizon,
            center + width * .3,
            y,
            center,
            y
        );


        ctx.strokeStyle =
            `rgba(
                255,
                ${Math.max(
                    20,
                    80 - i * 3
                )},
                15,
                .28
            )`;


        ctx.stroke();

    }


    /*
        Central glow
    */

    const glow =
        ctx.createRadialGradient(
            center,
            horizon,
            0,
            center,
            horizon,
            height * .65
        );


    glow.addColorStop(
        0,
        "rgba(255,30,0,.15)"
    );

    glow.addColorStop(
        1,
        "rgba(0,0,0,0)"
    );


    ctx.fillStyle =
        glow;


    ctx.fillRect(
        0,
        horizon,
        width,
        height - horizon
    );

}


/* =====================================================
   IDLE VISUALIZATION
===================================================== */

function drawIdle(
    width,
    height
) {

    const horizon =
        height * .48;


    drawGrid(
        width,
        height
    );

    drawTunnel(
        width,
        height
    );


    ctx.strokeStyle =
        "#350500";

    ctx.beginPath();

    ctx.moveTo(
        0,
        horizon
    );

    ctx.lineTo(
        width,
        horizon
    );

    ctx.stroke();

}


/* =====================================================
   AUDIO METERS
===================================================== */

function updateMeters() {

    if (!frequencyData) {
        return;
    }


    let total = 0;

    let peak = 0;


    for (
        let i = 0;
        i < frequencyData.length;
        i++
    ) {

        const value =
            frequencyData[i] / 255;


        total += value;

        peak =
            Math.max(
                peak,
                value
            );

    }


    const average =
        total /
        frequencyData.length;


    /*
        Convert approximate amplitude
        into dBFS.
    */

    const db =
        20 *
        Math.log10(
            Math.max(
                average,
                .00001
            )
        );


    const formatted =
        db.toFixed(3);


    leftMeter.textContent =
        formatted +
        " dBFS";


    rightMeter.textContent =
        (
            db +
            .1
        ).toFixed(3) +
        " dBFS";


    deltaMeter.textContent =
        (
            peak *
            6
        ).toFixed(3) +
        " dBA";


    /*
        Determine visible frequency range.
    */

    const low =
        getDominantFrequency(
            20,
            500
        );


    const high =
        getDominantFrequency(
            500,
            18000
        );


    frequencyRange.textContent =
        `${Math.round(low).toLocaleString()} - ${Math.round(high).toLocaleString()} Hz`;

}


/* =====================================================
   DOMINANT FREQUENCY
===================================================== */

function getDominantFrequency(
    minFrequency,
    maxFrequency
) {

    const minIndex =
        frequencyToIndex(
            minFrequency
        );


    const maxIndex =
        Math.min(
            frequencyToIndex(
                maxFrequency
            ),
            frequencyData.length - 1
        );


    let highest = 0;

    let highestIndex =
        minIndex;


    for (
        let i = minIndex;
        i <= maxIndex;
        i++
    ) {

        if (
            frequencyData[i] >
            highest
        ) {

            highest =
                frequencyData[i];

            highestIndex =
                i;

        }

    }


    return (
        highestIndex /
        frequencyData.length
    ) *
    (
        audioContext.sampleRate / 2
    );

}


/* =====================================================
   FREQUENCY → ARRAY INDEX
===================================================== */

function frequencyToIndex(
    frequency
) {

    return Math.round(
        frequency /
        (
            audioContext.sampleRate / 2
        ) *
        frequencyData.length
    );

}


/* =====================================================
   KEYBOARD
===================================================== */

document.addEventListener(
    "keydown",
    event => {

        if (
            event.code ===
            "Space"
        ) {

            event.preventDefault();

            if (playing) {

                pauseAudio();

            } else {

                playAudio();

            }

        }


        if (
            event.key ===
            "ArrowLeft"
        ) {

            loadSong(
                currentSong - 1,
                true
            );

        }


        if (
            event.key ===
            "ArrowRight"
        ) {

            loadSong(
                currentSong + 1,
                true
            );

        }

    }
);


/* =====================================================
   START
===================================================== */

loadSong(0);

drawVisualizer();