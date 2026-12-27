<script lang="ts">
    import { onMount } from 'svelte';
    let {
        playing = $bindable(false),
        muted,
        progress = $bindable(0),
        error = $bindable(""),
        onfinish,
    }: {
        playing: boolean;
        muted: boolean;
        progress: number;
        error: string;
        onfinish: () => void;
    } = $props();

    let audio: HTMLAudioElement;
    let request = 0;

    onMount(() => {
        const element = audio;
        return () => {
            request++;
            element.pause();
            element.removeAttribute('src');
            element.load();
        };
    });

    export function pause() {
        request++;
        playing = false;
        audio.pause();
    }

    export function stop() {
        pause();
        audio.removeAttribute("src");
        audio.load();
        progress = 0;
        error = "";
    }

    // Reuse the same audio element across the entire sequence.
    export function play(src?: string) {
        const id = ++request;
        error = "";
        if (src) {
            audio.src = src;
            progress = 0;
        }
        playing = true;
        audio.play().catch((reason: DOMException) => {
            if (id !== request) return;
            playing = false;
            error =
                reason.name === "NotAllowedError"
                    ? "Pulsa reproducir para permitir el audio."
                    : "Audio no disponible. Puedes reintentar o seguir con los subtítulos.";
        });
    }

    function finish() {
        if (!playing || !audio.ended) return;
        playing = false;
        progress = 1;
        onfinish();
    }
</script>

<audio
    bind:this={audio}
    preload="none"
    {muted}
    onended={finish}
    ontimeupdate={() => {
        if (audio.duration) progress = audio.currentTime / audio.duration;
    }}
></audio>
