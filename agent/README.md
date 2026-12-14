# The How Bout Wow voice agent

The voice agent is the talking Cowboys fan on howboutwow.com. Fans tap the talk button in the bottom-right corner of any page, allow the microphone, and have a spoken conversation. They can also type.

## What runs where

- **Voice, listening and the conversation:** ElevenLabs Conversational AI, agent "How Bout Wow voice", id `agent_2201m9sg3f4sfwztnz663edqkq6y`. Voice: Andrew, Fifties Announcer (stock ElevenLabs library voice, vintage American broadcaster sound; no voice clone). Brain: Gemini 3.5 Flash inside ElevenLabs. Clock: Central time.
- **On the site:** `tools/build-site.js` adds the ElevenLabs widget to every built page when `voice_agent.agent_id` is set in `content/site.json`. Delete that `voice_agent` block to take the voice agent off the site. The store pages are hand-built HTML and don't get the widget.
- **Microphone:** `vercel.json` allows the microphone for the site's own pages (`microphone=(self)`). Without that the browser blocks the agent from hearing anyone.
- **Fresh news:** every build writes `public/data/wow-brief.json` (latest headlines, the 10 newest posts with summaries, the 8 newest episodes). The agent calls it through the `get_wow_brief` tool whenever a fan asks about anything current. Muse's daily commits rebuild the site, so the brief stays current with no extra work.

## Files here

- `prompt.md`: the agent's personality and rules. The live copy is in ElevenLabs; this is the source of truth for edits.
- `knowledge/*.md`: the four knowledge docs loaded into the agent (show and hosts, Cowboys history, the 2026 season through Dec 13, Dallas sports history). The season doc goes stale; the brief covers what's new. Refresh the season doc in ElevenLabs before next season.

## Running the brain on Muse

Muse (Meta's Muse Spark model) can be the agent's brain. The voice can't move: Muse has no text-to-speech or real-time voice, so ElevenLabs keeps doing the listening and talking either way.

1. Get a Meta Model API key (api.meta.ai). This is billed by Meta per token, separately from a Muse app plan.
2. In ElevenLabs, add the key as a workspace secret (Agents, Secrets). Don't paste it anywhere else, and never into this repo.
3. In the agent's LLM setting choose Custom LLM: URL `https://api.meta.ai/v1`, model `muse-spark-1.3`, API key = that secret, API type Chat Completions.
4. Test a few questions. To go back, switch the LLM back to Gemini 3.5 Flash.
