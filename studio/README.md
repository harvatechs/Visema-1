# Visema Studio

Visema Studio is a private, single-operator web application by Asimov Super Intelligence Lab. The shipped UI uses React, TypeScript and Material UI with a Material 3 theme. It serves its own fonts and icons.

## Existing workstation

In PowerShell from Studio, run .\start.ps1 and open http://127.0.0.1:7860/. If it is already running, open that address directly. Use Ctrl+C to stop a foreground instance.

The default Visema-1 Beta backend uses the public Visema-1 visual inference package on CPU at beam 4. Visema-LTS is disabled. The private workstation also has a research-only two-decoder integration. For authorized noncommercial research only, stop the first process and run .\start.ps1 -ResearchFusion. Check the terminal for the research indicator. This path requires the sibling LocalResearch and Main folders. It is excluded from the portable distribution. Never enable it for production.

## Portable Windows installation

Use Windows x64, Python 3.11 and FFmpeg with ffprobe, libx264 and H.264 decoding on PATH. The release archive includes compiled static assets and a Visema source wheel. It excludes the sample, private research plugin, model assets and all recordings. Extract the archive and run these commands from its root.

~~~powershell
py -3.11 -m venv .venv
$wheel = (Get-ChildItem wheels/*.whl).FullName
.\.venv\Scripts\python.exe -m pip install -r requirements-windows.txt $wheel
$env:VISEMA_HOME = 'C:\models\visema'
.\start.ps1
~~~

Supply compatible assets with the appropriate permissions. The asset directory must contain Visema-1.safetensors with model_name Visema-1 metadata and the three files visema/unigram5000.model, visema/unigram5000_units.txt and visema/20words_mean_face.npy. Set STUDIO_SAMPLE to an authorized sample path if desired. The sample button is hidden when absent.

Run a single Uvicorn worker. Jobs and model state live in the worker process. One inference runs at a time. A concurrent submission receives HTTP 409. Up to eight retained sessions are supported. /api/status exposes ready and loaded separately. The model loads on the first submission. The terminal shows server process CPU as a fraction of all logical processors, resident memory and decoded frames per second. FFmpeg is a separate process.

## Working with clips

Use authorized footage of one visible, front-facing English speaker. Drop a video or choose Upload video. FFmpeg reads MP4, MOV, WebM and AVI with supported codecs. Limits are 256 MiB and 0.32–300 seconds. Prepared video is muted and runs at 25 fps, up to 1280 pixels on the longest side. Compatible source H.264 streams are remuxed. Other sources are converted and can produce slightly different predictions. Tracking and speech recognition run in roughly five-second windows. The model receives no audio.

The display shows measured elapsed processing time after upload, rounded to hundredths at completion. Progress weights tracking at 25% and decoding at 75%. ETA uses the current job's completed windows or a previous warm run. No estimate is shown without a measured rate. ETA can change and is not a deadline. Cancellation is cooperative at frame and inference boundaries.

The lip overlay follows 40 inner and outer landmark points. It disappears when tracking is lost. The timeline plots normalized lip opening or audio peaks where a track is present. It does not synthesize audio. Click any timestamp to seek. Individual words use estimated CTC alignment when available. TXT and SRT export preserve the predictions with sentence casing. Check transcripts manually. Occlusions, multiple speakers, silence and words that look alike can cause errors.

## Storage and deployment limits

Uploads go to the machine running the server. The original is deleted after processing. Muted previews and in-memory results expire after 30 minutes, with a cleanup pass every minute. New video clears the current job. A browser tab saves the job token and display name in session storage for refresh recovery. Only display settings persist in local storage. Session links grant temporary access. Do not share them. An abrupt process termination can leave temporary files in the operating system temp directory.

The launcher binds loopback. Keep this build on a trusted workstation. It does not include accounts, tenant isolation, durable queues, public ingress, or a hardened sandbox for untrusted media. Any network deployment needs appropriate authentication, TLS, origin and host configuration, upload controls, isolated decoding and data retention review. STUDIO_HOSTS is a comma-separated allowlist. The static bundle expects same-origin /api routes and HTTP byte-range playback. Do not serve the project root.

Confirm separate rights for the model, media and any plugin before distribution or commercial use. The bundled wheel contains its own license and notice. The UI dependency notices are in THIRD-PARTY.txt. The local demonstration clip is for research use only.

## Developer checks

Use Node 24 and npm. Run npm ci and npm run build to type-check and rebuild dist. npm run dev proxies /api to the running service. The workstation browser tests use installed Chrome, the local server and the original private test fixture.

~~~powershell
npm test
node tests/mobile.mjs
..\Main\.venv\Scripts\python.exe tests/research.py
~~~

The last test needs the private research environment. Tests write screenshots and exports to checks. The mobile test generates a repeated clip with a test tone to check seeking and audio peaks. It does not measure general transcription accuracy. All browser tests used Chrome on Windows. Touch and reduced motion were emulated. Check vibration timing, platform gestures and video codecs on target hardware.
