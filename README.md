# Jo-visi

**Made BY JAW Studio**

Jo is a small Windows desktop companion built with the [visi](https://github.com/joshkim456/visi) avatar renderer by joshkim456. JAW Studio adapted the avatar into an Electron desktop app with local chat, reactions and optional performance monitoring.

## Features

- Transparent, draggable desktop avatar with pointer tracking across displays. Jo lives on one display at a time and can return to its home display after asking.
- Expressions, gestures, activity controls and a small community of figures that react to work and play contexts.
- Local chat through a separately installed llama.cpp server and GGUF model. Windows text-to-speech selects an Arabic voice when one is installed for Arabic replies.
- Optional CPU, GPU, RAM and disk-space readings. Jo can ask about processes during sustained resource pressure or about background apps using at least 400 MB for five minutes. The local model may decline to suggest an action.
- Ending a suggested process requires confirmation and can lose unsaved work. GPU readings depend on Windows performance counters.
- Display recovery controls can save and restore a wallpaper, request a graphics refresh or restart Windows with confirmation. A missing wallpaper file can trigger a restore prompt.
- Tray controls for visibility, speech, monitoring and recovery.

## Requirements

- Windows 10 or 11, Node.js 20 or newer and npm.
- .NET Framework 4.x with the 64-bit C# compiler and Windows UI Automation assemblies.
- Optional for local AI chat and suggestions: a compatible llama.cpp Windows `llama-server.exe` and a GGUF instruct model. Model and runtime files are not included.

## Run locally

```powershell
git clone https://github.com/Jo-machine-learning/Jo-visi.git
cd Jo-visi
npm ci
npm run build
npm start
```

Right-click Jo or use the tray icon for controls. The native helpers are built from the included C# source. Run the build again after changing UI or native source.

## Enable local AI

Download a compatible [llama.cpp release](https://github.com/ggml-org/llama.cpp/releases) and a GGUF instruct model, such as [Qwen2.5 1.5B Instruct GGUF](https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF). Keep the server and its accompanying libraries together. Check their respective licenses.

Set these environment variables in the shell before starting Jo

```powershell
$env:JO_LLAMA_SERVER = 'D:\llama\llama-server.exe'
$env:JO_MODEL_PATH = 'D:\models\qwen.gguf'
npm start
```

Alternatively, place the model at `local-ai/qwen.gguf` and the server distribution under `local-ai/runtime/`. Without a model, Jo still supports basic built-in replies and desktop controls. AI suggestions are unavailable until the model starts.

## Development

`npm run dev` opens the Vite web development server for the interface. Use `npm run build` and `npm start` to exercise the Electron desktop integration on Windows.

## Attribution

The avatar renderer is [visi](https://github.com/joshkim456/visi) by joshkim456, distributed under MIT. See [LICENSE](LICENSE) and [NOTICE.md](NOTICE.md). Desktop integration and adaptations by **JAW Studio**.

Made BY JAW Studio.

## Developer

John Amin · JAW Studio · Egypt
Made BY JAW Studio.

## Character gallery

The following original character artwork comes from [visi by joshkim456](https://github.com/joshkim456/visi), under MIT.

| Keeper | Visitor | Sprout | Sentinel | Lantern | Flame | Warden |
| --- | --- | --- | --- | --- | --- | --- |
| ![Keeper](assets/visi/figures/keeper.webp) | ![Visitor](assets/visi/figures/visitor.webp) | ![Sprout](assets/visi/figures/sprout.webp) | ![Sentinel](assets/visi/figures/sentinel.webp) | ![Lantern](assets/visi/figures/lantern.webp) | ![Flame](assets/visi/figures/flame.webp) | ![Warden](assets/visi/figures/warden.webp) |

![Visi expressions](assets/visi/feelings.webp)