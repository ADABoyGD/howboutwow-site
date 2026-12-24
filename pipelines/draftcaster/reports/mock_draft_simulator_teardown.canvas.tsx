import { Page, Section, Text, Table, Rows, Quote, LinkCards, Segmented, Select, Input, Grid, ProsCons, Callout, useState, useMemo } from "grok/canvas";
import type { ChangeEvent } from "grok/canvas";

type Sim = {
  name: string;
  group: "Core" | "Challenger";
  cost: string;
  boards: string;
  cpu: string;
  cpuTrades: string;
  playerTrades: string;
  future: string;
  multi: string;
  grading: string;
  sharing: string;
  praise: string;
  complaints: string;
};

const SIMS: Sim[] = [
  { name: "PFN / PFSN", group: "Core", cost: "Free, no signup, ad-supported", boards: "PFN board plus analyst boards (Infante, Cummings); redrafts 2020 to 2026", cpu: "Weighs prospect value against team roster needs; team needs shown in priority order on the clock", cpuTrades: "Yes, in every direction per FAQ", playerTrades: "No (picks only)", future: "Yes, with protections", multi: "Public and private rooms", grading: "Grades view present; formula not published", sharing: "Screenshot or results view", praise: "Called the best free sim by many r/NFL_Draft users; clean layout, free multiplayer, deeper player measurables", complaints: "Trade offers sometimes unrealistic, no clear read on what a fair deal is, clunky trade flow, heavy mobile ads" },
  { name: "PFF", group: "Core", cost: "Full access needs PFF+ ($24.99/mo or $119.99/yr per StickToTheModel)", boards: "PFF board, public consensus, blend, Big Board Builder", cpu: "Sliders from team needs to BPA, positional value weighting, randomness", cpuTrades: "Reviewers say no", playerTrades: "Yes (PFF+)", future: "Yes", multi: "Private rooms with invite code", grading: "PFF college grades, expected slot, big board, positional value, team needs", sharing: "Copy, download, share to social", praise: "Best UI and no ads for subscribers; proprietary grades; community draft trend charts", complaints: "Paywall on trades and later rounds; fewer sliders in 2026; stale updates in March 2025; analysis slow to arrive" },
  { name: "NFL Draft Buzz", group: "Core", cost: "Free; account to save multi-team drafts", boards: "Buzz board or consensus for CPU teams; classes 2024 to 2027", cpu: "Randomness setting for surprises and reaches", cpuTrades: "Yes, toggle", playerTrades: "Not stated", future: "Not stated", multi: "Draft Rooms up to 32 users, timers, chat", grading: "Per team: overall plus Value, Need, Trades, Future; steals and reaches", sharing: "Save, copy draft link, Draft Wall", praise: "Nice layout, seamless player profile pop-outs, five trade charts, acceptance gauge", complaints: "Interface called too busy; own rankings seen as not updated enough; buggy as hell (2025 comment)" },
  { name: "NFL Mock Draft Database", group: "Core", cost: "Free sim Round 1 only; Mock+ $6.99, $9.99, $19.99 per month", boards: "Consensus from aggregated mocks; expert and custom boards on Gold", cpu: "Not published on pages that loaded", cpuTrades: "Not stated", playerTrades: "No", future: "Not stated", multi: "Draft Room listed in navigation", grading: "Draft grades pages on site", sharing: "Public mock pages; recap images on Gold", praise: "Easy to use, pick reasoning notes, saved drafts, strong consensus big board, frequent updates", complaints: "Free tier limited to Round 1, trade charts and undo paid, heavy ads, desktop crashes reported" },
  { name: "Fanspeak On The Clock", group: "Core", cost: "Free one-team drafts; advanced features by daily pass; Premium $59.99/yr ($24.99 first year) per June 2026", boards: "Fanspeak Consensus 2027 (396), about 14 boards, custom boards", cpu: "Classic or Pos Value + Scarcity model; strategy slider; randomness and variance (Premium)", cpuTrades: "Yes: Off, Realistic, Chaos", playerTrades: "Yes, with cap checks and held players", future: "Yes, dated to draft year", multi: "No live multiplayer found", grading: "Per-pick ledger: value, fit, cost; class grade", sharing: "Result cards, download", praise: "Most CPU tuning controls; Scout odds; Ask Price quotes; transparent grading ledger", complaints: "Feb 2026 review found little player info and trades locked; rebuilt Sept to Dec 2026" },
  { name: "StickToTheModel", group: "Challenger", cost: "1 draft a day, 3 with free account, unlimited with Pro", boards: "7 boards for 2027", cpu: "AI trained on 1M+ user drafts; Realistic, Balanced, Chaos", cpuTrades: "Yes", playerTrades: "Yes", future: "Up to two years", multi: "Rooms with a code", grading: "Per-pick and class grades", sharing: "Public link and image cards", praise: "Accurate trade values, undo, scheme fit info, shareable links", complaints: "Daily free cap; 2025 grading complaints about need and late picks" },
  { name: "Mock Draft Hero", group: "Challenger", cost: "Free, no ads or paywall (maintainer)", boards: "Time-decay consensus, CSV upload, community boards", cpu: "Board rank, need, randomness; editable team needs", cpuTrades: "Not stated", playerTrades: "Yes, but AI does not value players", future: "Up to two years", multi: "No", grading: "On TODO list as of Jan 2026", sharing: "Image, PDF, CSV export", praise: "Ranked No. 2 of nine by A to Z Sports; trade fairness meter; board selector", complaints: "UI less intuitive; in-progress draft lost on refresh" },
  { name: "The Draft Network", group: "Challenger", cost: "Basic free with account; trades and saving on Premium (June 2026)", boards: "TDN boards; custom with premium", cpu: "Not verified", cpuTrades: "Not stated", playerTrades: "No", future: "Up to three years (2022 review)", multi: "Not stated", grading: "Not verified", sharing: "Not verified", praise: "Best scouting reports, readable during the mock", complaints: "Trades paywalled; 2023 review cited frequent rejected trades" },
  { name: "Drafttek DraftSim", group: "Challenger", cost: "Free, no signup", boards: "Drafttek Consensus", cpu: "Scenario tool: change up to 5 picks, model recalculates 256", cpuTrades: "No", playerTrades: "No", future: "Via Trade Planning Assistant", multi: "No", grading: "Reach and value tags", sharing: "X graphic, post text", praise: "Fast what-if scenarios", complaints: "Not a pick-by-pick draft room" },
];

const FEEDBACK = [
  { kind: "Praise", sim: "PFN", text: "PFSN is far and away the best. It has the best rankings, the best player profiles, the best UI and is the easiest to use.", who: "u/Spiritual-Fig-9807, r/NFL_Draft, Apr 2025" },
  { kind: "Praise", sim: "PFN", text: "PFN has always been the best sim. It's not even close. The trades can be a little unrealistic, but if you want to keep realism just don't accept a trade that sounds too good to be true.", who: "u/MikeConleyIsLegend, r/NFL_Draft, Apr 2026" },
  { kind: "Praise", sim: "PFN", text: "I like PFSN in part because I have never had to search for anything. All the options are clearly laid out and easy to find.", who: "u/trumptrain69420, r/NFL_Draft, Sep 2026" },
  { kind: "Praise", sim: "PFN", text: "Love it. Seriously the best mock draft sim out there. Love the multi-user feature.", who: "u/Severe_Week_2109, r/NFL_Draft, Apr 2024" },
  { kind: "Praise", sim: "PFN", text: "The Pro Football Networks mock draft simulator is the best one out there IMO", who: "@BriD3621 on X, Dec 13, 2026" },
  { kind: "Praise", sim: "PFF", text: "PFF has a better UX (esp if you pay for it), but honestly PFSN's big board the past couple years has been closer to reality than PFF's.", who: "r/NFL_Draft, Oct 2025" },
  { kind: "Praise", sim: "MDDB", text: "I love using NFLMockDraftDatabase. Super easy to use, ability to write down pick reasoning, and has an online server to save past drafts.", who: "u/ShockDodge, r/NFL_Draft, Jan 2025" },
  { kind: "Praise", sim: "MDDB", text: "The Mock Draft Database has the best big board imo.", who: "@n0mad_sc0tt on X, Mar 2026" },
  { kind: "Praise", sim: "NFL Draft Buzz", text: "NFL Draft Buzz has a really nice layout but buggy as hell.", who: "u/Thedownside12, r/NFL_Draft, Jan 2025" },
  { kind: "Praise", sim: "StickToTheModel", text: "Love the reverse last pick function, and have noticed good changes in the big board, as well as player info corrections, trade values are accurate, well done.", who: "u/whiteafterlaborday, r/NFL_Draft, Apr 2025" },
  { kind: "Complaint", sim: "PFN", text: "thats why i dont accept trades in pfn/mock draft simulator feels like most of them are unrealistic. ill get offers in the first round trading up five places and they'll give me like 5 drafts on top of that", who: "@depperndisguise on X, Feb 2026" },
  { kind: "Complaint", sim: "PFN", text: "For the love of goodness, don't make it a mystery what trade compensation is needed to finalize a deal. PFN is the worst with this", who: "u/No_Communication3432, r/NFL_Draft, Jan 2025" },
  { kind: "Complaint", sim: "PFN", text: "Yeah, the trades are kind of clunky and the boards can be all over the place, but it's functionally the most reliable and accessible IMO.", who: "u/sfzen, r/NFL_Draft, Apr 2026" },
  { kind: "Complaint", sim: "PFN", text: "I then still ended up getting Jalen Carter (at 8th!) plus Quentin Johnston, Broderick Jones and five(!) 2024 first rounders out of it. The number 1 pick turned into 8 firsts.", who: "u/Smart-Appearance6609, r/chicagobears, Feb 2023" },
  { kind: "Complaint", sim: "PFN", text: "Whichever board y'all use is pretty far off the chalkier ones and jacks up the outcomes of mock sims in my experience", who: "Reply to PFN CEO on LinkedIn, Apr 2025" },
  { kind: "Complaint", sim: "PFF", text: "There used to be more customization sliders you could tinker with to dial in the draft you wanted to do. This year, you only get 3 sliders to adjust.", who: "u/Kaner_95, r/NFL_Draft, Apr 2026" },
  { kind: "Complaint", sim: "PFF", text: "It's insane that the sim that costs money is the least updated one on the internet. It hasn't updated picks / trades / rankings since March 6", who: "u/3elieveIt, r/NFL_Draft, Mar 2025" },
  { kind: "Complaint", sim: "PFF", text: "the PFF trade system was outrageous. You could end up with Sauce Gardner, Jeffrey Simmons, and 11 3rd round picks", who: "darthseinfeld, CowboysZone, Apr 2023" },
  { kind: "Complaint", sim: "StickToTheModel", text: "I had a B- until my last 2 picks so I took the highest ranked remaining players (at positions that I didn't need at all) and my grade bumped to an A.", who: "u/WarrenMulaney, r/NFL_Draft, Apr 2025" },
  { kind: "Request", sim: "All", text: "A way of knowing what each team needs to offer for a trade to be fair and accepted. This is huge because for most sims you have to blindly guess and a lot of good trade offers get declined for no reason.", who: "r/NFL_Draft ideal simulator list, Feb 2021" },
  { kind: "Request", sim: "All", text: "Choice of big board: It would be great to have to option to pick a solid industry consensus board, import your own board, or go with the host site's rankings.", who: "r/NFL_Draft ideal simulator list, Feb 2021" },
  { kind: "Request", sim: "All", text: "Sound a dynamic big board (ability to weigh diff people's boards or add your adjustments?)", who: "u/Confident-Garlic-311, r/NFL_Draft, Jan 2025" },
  { kind: "Request", sim: "All", text: "trade logic with % acceptance (historic trades for ref?)", who: "u/Confident-Garlic-311, r/NFL_Draft, Jan 2025" },
  { kind: "Request", sim: "All", text: "Game theory - player runs, jump rivals, etc", who: "u/Confident-Garlic-311, r/NFL_Draft, Sep 2026" },
];

const IDEAS = [
  { bucket: "AI Realism and GM Personalities", items: ["Front-office personality per CPU team: trade frequency, trade-down habit, QB premium, positional tendencies", "Positional runs and rivals who jump you, powered by CPU-to-CPU trades", "Role-level positions (slot vs outside CB, guard vs center) so needs are not skewed", "Duplicate-position guards and editable, dated team needs"] },
  { bucket: "Anti-Cheese Trade Engine and Cap/Player Integration", items: ["Show both sides' value on every offer, with a selectable chart and a range based on real trades", "Realistic trades only mode that blocks lopsided deals in both directions", "Future picks priced by projected slot, not a flat discount", "Player trades with cap, dead money and contract checks; Ask Price quotes; filters for future picks"] },
  { bucket: "Consensus + Custom Boards and In-Draft Scouting Cards", items: ["Default consensus board (the 300-deep Draftcaster board), switchable to any outlet, custom or CSV board", "Last-updated stamp plus riser and faller tags", "Weighted board blending", "Scouting card per prospect: measurables, strengths, weaknesses, scheme fit, range, availability odds"] },
  { bucket: "Grading and Post-Draft Breakdowns", items: ["Visible per-pick ledger: value, need, positional value, trade cost", "No reward for best-available picks that ignore need; limit late-round grade swings", "Grade CPU teams too; show steals, reaches, needs left open, trade surplus, projected depth chart", "Rewind to any earlier pick to test the other choice"] },
  { bucket: "Mobile UX / Live War Rooms / Creator and Podcast Sharing", items: ["Ad-light mobile room with autosave", "Live war rooms with timers, chat, commissioner and spectator mode", "Shareable links and social-sized image cards", "Creator mode: host board as a selectable board, listener rooms, broadcast-ready recap with grades and trade log"] },
];

const TOP = [
  { title: "Transparent, realistic trade pricing both ways", detail: "Users still call offers unrealistic or cannot tell what a fair deal is." },
  { title: "Distinct CPU GM personalities", detail: "CPU-to-CPU trades exist, but no sim clearly models visible front-office tendencies." },
  { title: "Consensus plus custom boards with update stamps", detail: "Users complain about boards that drift from the chalk or lag updates." },
  { title: "Explainable grading that respects need", detail: "Users caught grading systems rewarding best-available late picks." },
  { title: "Creator and audience war rooms", detail: "Multiplayer exists, but none is built for a host drafting live with listeners." },
  { title: "Full roster context", detail: "Cap and veterans in trades are emerging but metered or unvalued." },
  { title: "Clean mobile with link sharing", detail: "Reviewers flag heavy mobile ads and screenshot-only sharing on the biggest free sim." },
];

export default function App() {
  const [group, setGroup] = useState<string>("All");
  const [pick, setPick] = useState<string>("PFN / PFSN");
  const [kind, setKind] = useState<string>("All");
  const [q, setQ] = useState<string>("");
  const [bucket, setBucket] = useState<string>("All");

  const shown = SIMS.filter((s) => group === "All" || s.group === group);
  const sel = SIMS.find((s) => s.name === pick) ?? SIMS[0];
  const fb = useMemo(() => FEEDBACK.filter((f) => (kind === "All" || f.kind === kind) && (q.trim() === "" || (f.text + " " + f.sim + " " + f.who).toLowerCase().includes(q.trim().toLowerCase()))), [kind, q]);
  const ideas = IDEAS.filter((b) => bucket === "All" || b.bucket === bucket);

  return (
    <Page title="NFL Mock Draft Simulator Teardown & Improvement Blueprint" summary="How the top 2027 NFL mock draft simulators work, what users praise and complain about, and how to build a better one. Researched December 19, 2026." width="wide">
      <Section heading="The short version">
        <Text>PFN leads on free, fast, unlimited drafting with multiplayer. PFF leads on data but keeps trades and grades behind PFF+. Fanspeak, NFL Draft Buzz and StickToTheModel lead on CPU-to-CPU trades and tuning. The biggest openings are realistic and transparent trades, distinct GM behavior, fresh consensus boards with scouting cards, explainable grading, and creator-friendly sharing.</Text>
      </Section>

      <Section heading="Simulator comparison" caption="Filter by core simulators or challengers, then pick a simulator for its full profile.">
        <Segmented value={group} onChange={(v: string) => setGroup(v)} options={["All", "Core", "Challenger"]} />
        <Table
          columns={["Simulator", "Cost", "CPU-to-CPU trades", "Player trades", "Multiplayer", "Grading"]}
          rows={shown.map((s) => [s.name, s.cost, s.cpuTrades, s.playerTrades, s.multi, s.grading])}
        />
        <Select label="Simulator detail" value={pick} onChange={(v: string) => setPick(v)} options={SIMS.map((s) => s.name)} />
        <Rows rows={[
          { title: "Big boards", detail: sel.boards },
          { title: "CPU drafting", detail: sel.cpu },
          { title: "Trades", detail: "CPU-to-CPU: " + sel.cpuTrades + ". Players: " + sel.playerTrades + ". Future picks: " + sel.future },
          { title: "Grading and sharing", detail: sel.grading + ". Sharing: " + sel.sharing },
        ]} />
        <ProsCons pros={[sel.praise]} cons={[sel.complaints]} prosHeading="Praised for" consHeading="Criticized for" />
      </Section>

      <Section heading="How they work under the hood">
        <Rows rows={[
          { title: "Big boards", detail: "PFN uses its own and analyst boards. PFF offers PFF, consensus, blend or custom. MDDB and Fanspeak default to consensus boards with many alternates. StickToTheModel offers 7 boards; Mock Draft Hero uses time-decay consensus and CSV uploads." },
          { title: "CPU drafting engine", detail: "All weigh board value against team needs. Fanspeak's Pos Value + Scarcity model adds positional value, scarcity, starter upgrade and contender or rebuilder posture. PFF, Fanspeak and Mock Draft Hero expose need and randomness controls." },
          { title: "Trade engine", detail: "PFN uses the Rich Hill chart with future picks downgraded a round and an acceptance allowance. PFF uses PFF and Jimmy Johnson charts with an override. Draft Buzz offers five charts and an acceptance gauge. Fanspeak adds cap checks, held players and Ask Price quotes." },
          { title: "Grading", detail: "PFF grades on its college grades, expected slot, big board, positional value and needs. Fanspeak scores each pick from 82 on value, fit and cost. Draft Buzz grades Value, Need, Trades and Future per team. StickToTheModel grades value vs consensus, need and expected slot." },
          { title: "Monetization", detail: "PFN and Draft Buzz are free with ads. PFF+ gates the full sim. MDDB free stops at Round 1. Fanspeak and StickToTheModel meter advanced features with daily passes." },
        ]} />
      </Section>

      <Section heading="User praise, complaints and requests" caption="Reddit comment quotes come from search-indexed excerpts, because Reddit blocked direct comment loads. Older quotes are labeled by year.">
        <Grid columns={2}>
          <Segmented value={kind} onChange={(v: string) => setKind(v)} options={["All", "Praise", "Complaint", "Request"]} />
          <Input label="Search feedback" value={q} onChange={(v: string) => setQ(v)} placeholder="Try trades, paywall, board" />
        </Grid>
        {fb.length > 0 ? (
          <Table columns={["Type", "Simulator", "Quote", "Source"]} rows={fb.map((f) => [f.kind, f.sim, f.text, f.who])} />
        ) : (
          <Text>No feedback matches that search.</Text>
        )}
      </Section>

      <Section heading="Improvement blueprint">
        <Select label="Bucket" value={bucket} onChange={(v: string) => setBucket(v)} options={["All", ...IDEAS.map((b) => b.bucket)]} />
        {ideas.map((b) => (
          <Rows key={b.bucket} rows={b.items.map((it, i) => ({ lead: String(i + 1), title: it, meta: b.bucket }))} />
        ))}
      </Section>

      <Section heading="Top differentiators nobody fully nails">
        <Rows rows={TOP.map((t, i) => ({ lead: String(i + 1), title: t.title, detail: t.detail }))} />
        <Callout tone="info" lead="Creator angle">A radio or podcast host could publish a board, host a live listener draft, and export a segment-ready recap. No simulator reviewed is built around that.</Callout>
      </Section>

      <Section heading="Sources">
        <LinkCards items={[
          { title: "PFN simulator", href: "https://www.profootballnetwork.com/mockdraft" },
          { title: "PFF simulator FAQ", href: "https://www.pff.com/draft/nfl-mock-draft-simulator" },
          { title: "NFL Draft Buzz simulator", href: "https://www.nfldraftbuzz.com/simulator" },
          { title: "MDDB pricing", href: "https://www.nflmockdraftdatabase.com/pricing" },
          { title: "Fanspeak 2027 tutorial", href: "https://fanspeak.com/ontheclock-nfl-mock-draft-simulator/setup" },
          { title: "StickToTheModel comparison", href: "https://sticktothemodel.com/blog/best-nfl-mock-draft-simulators" },
          { title: "A to Z Sports ranking", href: "https://atozsports.com/nfl-draft/nfl-mock-draft-simulators-ranking-best-mock-draft-tools-2026-nfl-draft/" },
          { title: "Grading the Mock Draft Simulators (Reddit)", href: "https://www.reddit.com/r/NFL_Draft/comments/12upzh6/grading_the_mock_draft_simulators/" },
        ]} />
      </Section>
    </Page>
  );
}
