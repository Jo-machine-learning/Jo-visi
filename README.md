# Jo-visi

<p align="center">
  <img src="assets/visi/banner.webp" width="100%" alt="Seven Visi characters used by Jo">
</p>

**Made BY JAW Studio**

Jo is a small Windows desktop companion built with the [visi](https://github.com/joshkim456/visi) avatar renderer by joshkim456. JAW Studio adapted the avatar into an Electron desktop app with local chat, reactions and optional performance monitoring.

## AI chat

John Amin of JAW Studio integrated a real, locally running large language model (LLM) into Jo. It generates conversational replies and can review measured resource usage to suggest processes for the user to consider closing. Jo uses an existing model through llama.cpp.

After starting Jo, click the tray icon or right-click Jo and choose **Talk to Jo**. A chat window opens where you can type messages and receive replies from the local LLM.

Local chat requires the llama.cpp server and a GGUF model described in **Enable local AI** below. Without them, Jo can handle basic built-in commands and reports when local AI is unavailable.

The chat interface lives in `chat.jsx` and `chat.css`. The Electron chat handler is in `desktop.cjs`, and model requests are in `local-ai.cjs`.
## Features

### Local LLM and conversation

- Chat with Jo using a locally installed llama.cpp server and GGUF model.
- Jo uses the model to review resource readings and suggest a process for you to consider closing.
- Built-in commands handle basic actions. Windows speech can select an installed Arabic voice for Arabic replies.

### CPU, GPU and RAM monitoring

- View CPU utilization, GPU engine utilization, RAM usage, available memory and free disk space from the tray menu.
- See the five processes using the most RAM.
- Jo can suggest an app during sustained high resource usage. Background processes using at least 400 MB for five minutes can also be reviewed.
- You choose whether to end a process. Ending it can discard unsaved work. GPU readings depend on Windows performance counters.

### Display and recovery

- Save and restore the desktop wallpaper. Jo can offer to restore it if the configured file disappears.
- Request a Windows graphics refresh or restart Windows after confirmation.

### Device activity indicator

A small green dot appears above Jo while local AI reviews, chat generation, or device maintenance actions are running. It disappears when the task finishes.

### Desktop companion

- Drag the transparent avatar across monitors. Jo follows the pointer and can ask to return home.
- Expressions, gestures, activity controls and a small community of figures react to work and play contexts.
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