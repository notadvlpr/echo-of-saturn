# Echo of Saturn

A **SEGA Saturn SCSP DSP (Yamaha YMF292-F) Emulator** built in [Cmajor](https://cmajor.dev/).

Part of a retro console series aimed at building tools for an *alternative 90s rave* sound, **Echo of Saturn** recreates the gritty character of the Saturn's sound DSP—complete with 16-bit pseudo-floating-point sound RAM quantization, 13-bit coefficient arithmetic, 24-bit hard saturation, and a SEGA Saturn controller-inspired interface. Generated with **Gemini 4 Hydrogen**.

## Features

* **4 SCSP Microprograms:** Switch between **Hall Reverb** (4-tap prime FDN with Hadamard feedback and 4 series `TEMP` all-pass diffusers), **Stereo Chorus/Flanger**, **Ping-Pong Echo** (4-tap rhythmic subdivisions), and **Early Reflections** (8 prime-spaced taps with a modulated diffuser).
* **Hardware Arithmetic & DRAM Modeling:** Emulates `RBL` external sound RAM sizes (`8K / 185 ms`, `16K / 371 ms`, `32K / 743 ms`, `64K / 1486 ms`), **16-bit Pseudo-Float** / **Raw 16-bit Linear** / **Clean 24-bit Bypass** quantization modes, 13-bit quantized `COEF` MAC operations, `FRC_REG` fractional delay interpolation, and 24-bit saturation clamping (`MIXS` input drive).
* **Saturn Controller UI:** Navigate 3 parameter banks (**DSP Engine**, **Tone & Mod**, **SCSP Hardware**) on the LCD display using the interactive **D-Pad**, **6-button cluster** (`X`/`Y` bank switching, `Z` reset, `A` next parameter, `B`/`C` adjust), mouse wheel, or keyboard arrows/`Tab`, with live `EXP` and `24B CLIP!` telemetry.

## How to Use

1. **Download Cmajor:** Install the Cmajor tools/plugin from [cmajor.dev](https://cmajor.dev/) (or the Cmajor extension in VS Code).
2. **Download the code:** Clone this repository or download and unzip the release files (keep `EchoOfSaturn.cmajorpatch`, `EchoOfSaturn.cmajor`, and `index.js` in the same folder).
3. **Load the patch:** Open `EchoOfSaturn.cmajorpatch` in Cmajor or load it as an audio effect inside the Cmajor plugin in your host/DAW.

## Known Limitations & Notes

* **Cmajor wrapper format:** Shipped as a raw Cmajor patch rather than a compiled native plugin binary, so standard VST3/CLAP host integration features depend on the Cmajor wrapper (including shared UI window/drag quirks).
* **Emulation approximation:** The microprograms model the general SCSP register structure and quantization quirks rather than cycle-exact YMF292-F hardware execution.

## Roadmap & Contributing

* **Community contributions welcome:** If you have deep knowledge of the **SEGA Saturn SCSP / Yamaha YMF292-F** (or retro console DSP hardware in general), PRs and ideas for more accurate emulation are very welcome across this whole retro series!
* Export and ship native **VST3** and **CLAP** builds in a future release.

## License

MIT