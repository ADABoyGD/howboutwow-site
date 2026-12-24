import Link from "next/link";

export default function HomePage() {
  return (
    <main className="home">
      <p className="kicker">Dallas Cowboys podcast</p>
      <h1>HOW BOUT WOW</h1>
      <p className="lede">
        Gavin Dawson and Newbear Lesniewski talk Cowboys football. Their era was an aura. The show is here for how they get it back.
      </p>
      <Link className="play-link" href="/howbout20-0">Play howbout20-0</Link>
      <div className="home-grid">
        <article>
          <h2>howbout20-0</h2>
          <p>Draft 8 Cowboys seasons in about a minute. Chase a 17-0 regular season and a 3-game heartbreak gauntlet.</p>
        </article>
        <article>
          <h2>Daily and unlimited</h2>
          <p>Everyone gets the same Chicago daily. Unlimited runs stay free, with a weekly points board for 20-0 merch.</p>
        </article>
        <article>
          <h2>Cowboys only</h2>
          <p>Player-seasons from 1966 to 2025, trap years included. Legends, starters, and the ones you should have known better than to draft.</p>
        </article>
      </div>
    </main>
  );
}
