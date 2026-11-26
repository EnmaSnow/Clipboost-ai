
const status = document.querySelector("#status");
const analyze = document.querySelector("#analyze");
const urlInput = document.querySelector("#url");
const fileInput = document.querySelector("#file");

let video;
let videoURL;
let recording = false;
let recorder;
let animationFrame;

const controls = document.createElement("section");
controls.style.cssText =
  "margin-top:20px;display:none;gap:12px;flex-direction:column";

controls.innerHTML = `
  <h3>Video clip editor</h3>
  <video id="preview" controls playsinline
    style="width:100%;max-height:400px;border-radius:12px;background:#000">
  </video>

  <label>Clip start (seconds)
    <input id="start" type="number" min="0" step="0.1" value="0"
      style="width:100%;padding:10px">
  </label>

  <label>Clip end (seconds)
    <input id="end" type="number" min="0" step="0.1" value="10"
      style="width:100%;padding:10px">
  </label>

  <button id="export">Create and download clip</button>
  <p id="clip-status"></p>
`;

document.querySelector(".panel").appendChild(controls);

const preview = controls.querySelector("#preview");
const startInput = controls.querySelector("#start");
const endInput = controls.querySelector("#end");
const exportButton = controls.querySelector("#export");
const clipStatus = controls.querySelector("#clip-status");

function showStatus(message) {
  status.textContent = message;
}

function loadVideo(file) {
  if (!file || !file.type.startsWith("video/")) {
    showStatus("Please select a valid video file.");
    return;
  }

  if (videoURL) URL.revokeObjectURL(videoURL);

  videoURL = URL.createObjectURL(file);
  preview.src = videoURL;
  controls.style.display = "flex";

  preview.onloadedmetadata = () => {
    video = preview;
    startInput.value = 0;
    endInput.value = Math.floor(video.duration);
    endInput.max = video.duration;
    showStatus("Video ready. Choose your clip start and end.");
  };
}

fileInput.addEventListener("change", event => {
  loadVideo(event.target.files[0]);
});

analyze.addEventListener("click", () => {
  const value = urlInput.value.trim();

  if (value) {
    showStatus(
      "Direct YouTube processing is not available yet. " +
      "Please upload a video file from your phone."
    );
  } else {
    showStatus("Please upload a video file first.");
  }
});

exportButton.addEventListener("click", async () => {
  if (!video || recording) return;

  const start = Number(startInput.value);
  const end = Number(endInput.value);

  if (
    !Number.isFinite(start) ||
    !Number.isFinite(end) ||
    start < 0 ||
    end <= start ||
    end > video.duration
  ) {
    clipStatus.textContent = "Please enter valid start and end times.";
    return;
  }

  if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) {
    clipStatus.textContent =
      "Your browser does not support video export. Try Chrome.";
    return;
  }

  const canvas = document.createElement("canvas");
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;

  const ctx = canvas.getContext("2d");
  const canvasStream = canvas.captureStream(30);

  let audioTracks = [];

  if (video.captureStream) {
    const sourceStream = video.captureStream();
    audioTracks = sourceStream.getAudioTracks();
  }

  const outputStream = new MediaStream([
    ...canvasStream.getVideoTracks(),
    ...audioTracks
  ]);

  let mimeType = "";

  if (MediaRecorder.isTypeSupported("video/webm;codecs=vp9")) {
    mimeType = "video/webm;codecs=vp9";
  } else if (MediaRecorder.isTypeSupported("video/webm;codecs=vp8")) {
    mimeType = "video/webm;codecs=vp8";
  } else {
    mimeType = "video/webm";
  }

  const chunks = [];

  try {
    recorder = new MediaRecorder(outputStream, { mimeType });
  } catch {
    clipStatus.textContent = "Unable to start video export.";
    return;
  }

  recording = true;
  exportButton.disabled = true;
  clipStatus.textContent = "Creating your clip. Keep this page open...";

  recorder.ondataavailable = event => {
    if (event.data.size > 0) chunks.push(event.data);
  };

  recorder.onstop = () => {
    recording = false;
    exportButton.disabled = false;

    cancelAnimationFrame(animationFrame);
    outputStream.getTracks().forEach(track => track.stop());

    const blob = new Blob(chunks, { type: mimeType });
    const downloadURL = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = downloadURL;
    link.download = "clipboost-clip.webm";
    link.click();

    setTimeout(() => URL.revokeObjectURL(downloadURL), 60000);

    clipStatus.textContent =
      "Your clip is ready! Check your Downloads folder.";
  };

  const drawFrame = () => {
    if (!recording) return;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    animationFrame = requestAnimationFrame(drawFrame);
  };

  video.pause();
  video.currentTime = start;

  video.onseeked = async () => {
    video.onseeked = null;

    drawFrame();

    recorder.start();

    try {
      await video.play();
    } catch {
      recorder.stop();
      clipStatus.textContent = "Please tap Play and try again.";
      return;
    }

    const checkEnd = () => {
      if (!recording) return;

      if (video.currentTime >= end || video.ended) {
        video.pause();
        recorder.stop();
        return;
      }

      requestAnimationFrame(checkEnd);
    };

    checkEnd();
  };
});
