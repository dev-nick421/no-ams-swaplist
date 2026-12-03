# No-AMS-Swaplist

![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg) ![Vue 3](https://img.shields.io/badge/Vue-3-42b883?logo=vuedotjs&logoColor=white) ![Docker](https://img.shields.io/badge/Docker-ready-2496ED?logo=docker&logoColor=white)

Multicolor printing on a Bambu Lab printer without an AMS means swapping filament by hand. The printer pauses, but it never tells you which color goes in next since it just knows the external one and Bambu Studio has no list of the swaps which means you'd have to go layer by layer in the slice and remember or write it down.

This tool does exactly that. Drop a sliced `.gcode.3mf` or `.gcode` file and get every swap at a glance. Its super easy and simple. 

![Preview](assets/preview.jpg)

## Run

**[Open the app](https://dev-nick421.github.io/no-ams-swaplist/)**

**or** 
build it

```bash
npm install
npm run build
```
and use `dist/index.html` its a single file that also works offline.

**or** 
just use docker in your homelab:

```bash
docker compose up -d
```

and open http://localhost:7927.

To use another port, copy `.env.example` to `.env` and change `PORT`.

## Usage

In Bambu Studio, use **Export plate sliced file** and drop the result into the page. 
Click a swap to tick it off.


Tested with Bambu Studio 2.x on the A1 and P2S. 
UI follows browser language (EN / DE).

## License

[MIT](LICENSE)
