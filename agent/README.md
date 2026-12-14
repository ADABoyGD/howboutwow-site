# Howard, the HowBoutHoward voice agent

Howard is the talking Cowboys broadcaster on howboutwow.com. The small chat window sits on the home page and on his own page, /howbouthoward/. On the home page fans tap the "Talk to Howard" button in the bottom-right corner, which opens the window and starts the call. On /howbouthoward/ the same panel sits big on the page. The one button reads "Talk to Howard" to start and "Hang up" during a call, and a status line with a colored light says what is happening: getting Howard on the line, your turn (Howard is listening), Howard is talking, or call ended. There is a typing box under the button that works with or without a call, and a written transcript of both sides.

## What runs where

- **Voice, listening and the conversation:** ElevenLabs Conversational AI, agent "Howard (HowBoutHoward)", id `agent_2201m9sg3f4sfwztnz663edqkq6y`. Voice: Andrew, Fifties Announcer (stock ElevenLabs library voice, vintage American broadcaster sound; no voice clone). Brain: Gemini 3.5 Flash inside ElevenLabs. Clock: Central time.
- **On the site:** `tools/build-site.js` adds Howard's talk panel (`public/js/howard.js`, which loads the ElevenLabs browser SDK `@elevenlabs/client` 1.42.1 from unpkg on the first tap) to the home page as a corner window and to /howbouthoward/ inline when `voice_agent.agent_id` is set in `content/site.json`. It also builds /howbouthoward/, with art slots: drop animated art into `public/howbouthoward/art/` named `hero` and `scene-1` to `scene-3` (see the README there). Delete that `voice_agent` block to take Howard off the site. The store pages are hand-built HTML and don't get the panel.
- **Microphone:** `vercel.json` allows the microphone for the site's own pages (`microphone=(self)`). Without that the browser blocks Howard from hearing anyone.
- **Fresh news:** every build writes `public/data/wow-brief.json` (latest headlines, the 10 newest posts with summaries, the 8 newest episodes). Howard calls it through the `get_wow_brief` tool whenever a fan asks about anything current. Muse's daily commits rebuild the site, so the brief stays current with no extra work.

## Files here

- `prompt.md`: Howard's personality and rules. The live copy is in ElevenLabs; this is the source of truth for edits.
- `knowledge/*.md`: the four knowledge docs loaded into the agent (show and hosts, Cowboys history, the 2026 season through Dec 13, Dallas sports history). The season doc goes stale; the brief covers what's new. Refresh the season doc in ElevenLabs before next season.

## Running the brain on Muse

Muse (Meta's Muse Spark model) can be Howard's brain. The voice can't move: Muse has no text-to-speech or real-time voice, so ElevenLabs keeps doing the listening and talking either way.

1. Get a Meta Model API key (api.meta.ai). This is billed by Meta per token, separately from a Muse app plan.
2. In ElevenLabs, add the key as a workspace secret (Agents, Secrets). Don't paste it anywhere else, and never into this repo.
3. In Howard's LLM setting choose Custom LLM: URL `https://api.meta.ai/v1`, model `muse-spark-1.3`, API key = that secret, API type Chat Completions.
4. Test a few questions. To go back, switch the LLM back to Gemini 3.5 Flash.
